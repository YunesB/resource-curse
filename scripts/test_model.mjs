import assert from 'node:assert/strict'
import test from 'node:test'
import { BOUNDARIES, COMMON_INDICATORS } from '../src/widgets/link-shift/model/boundaries.ts'
import { formatLogChange } from '../src/shared/lib/format.ts'
import {
  CARD_INDICATORS,
  KZT_LINKS,
  METHODS,
  OIL_POINTS,
  RULE,
  brentYears,
  countable,
  indicator,
  kazYears,
  linkOf,
  methodLink,
  movesWithMethod,
  pairYears,
  source,
  splitLinks,
  withoutEachYear,
} from '../src/entities/resource-curse/model/data.ts'
import {
  BY_CHANNEL,
  INDICATOR_GROUPS,
  SIGN_HYPOTHESES,
} from '../src/entities/resource-curse/model/channels.ts'
import { META_ANALYSIS, papers } from '../src/widgets/channels-diagram/model/studies.ts'

const periods = ['p1', 'p2']
const years = (link) => link.points.map((p) => p.year)

test('small annual changes keep their direction in the table and tooltip', () => {
  const point = (year) => OIL_POINTS.find((p) => p.year === year)
  assert.equal(formatLogChange(point(2010).dKzt), '−0,1%')
  assert.equal(formatLogChange(point(2011).dKzt), '−0,5%')
  assert.equal(formatLogChange(point(2012).dBrent), '+0,3%')
  assert.equal(formatLogChange(0), '0,0%')
  assert.equal(formatLogChange(-0.00001), 'снижение < 0,1%')
  assert.equal(formatLogChange(0.00001), 'рост < 0,1%')
  assert.equal(formatLogChange(undefined), '—')
})

test('chapter 2 uses one visible mark per paper, not per estimate', () => {
  const { studies, estimates } = META_ANALYSIS
  assert.equal(papers.length, 43)
  assert.equal(estimates, 605)
  const { claim } = source(META_ANALYSIS.source)
  assert.ok(claim.includes(`${studies} работ`) && claim.includes(`${estimates} оценок`))

  for (const [w, h] of [
    [270, 194],
    [336, 322],
    [650, 440],
  ]) {
    const diameter = Math.max(4, 0.0108 * w)
    const radius = (Math.min(0.44 * h, 0.45 * w) * 384) / 612 / 2
    for (const [i, mark] of papers.entries()) {
      const x = (w * mark.x) / 1000
      const y = (h * mark.y) / 1000
      assert.ok(
        Math.abs(x - w / 2) >= radius + diameter / 2 || y >= 0.62 * h + diameter / 2,
        `covered study ${i}`,
      )
      for (const prev of papers.slice(0, i)) {
        const gap = Math.hypot(x - (w * prev.x) / 1000, y - (h * prev.y) / 1000)
        assert.ok(gap > diameter, `overlap at study ${i}`)
      }
    }
  }
})

test('chapter 3 shows one layer per indicator and labels the actual observation windows', () => {
  assert.deepEqual(
    INDICATOR_GROUPS.map(({ channel, members }) => [channel, members.length]),
    [
      ['economy', 10],
      ['tax', 4],
      ['institutions', 1],
    ],
  )
  assert.deepEqual(new Set(BY_CHANNEL), new Set(CARD_INDICATORS))
  assert.equal(INDICATOR_GROUPS.at(-1).members[0].id, 'cpi')
  const windows = {
    exp: [2006, 2024],
    imp: [2006, 2024],
    tax: [2010, 2023],
    debt: [2010, 2023],
    cpi: [2012, 2025],
  }
  for (const { id, signSupport } of CARD_INDICATORS) {
    const planned = id === 'wages' || id === 'pit'
    assert.equal(signSupport === 'planned', planned, id)
    assert.equal(countable(id), !planned, id)
    const [first, last] = windows[id] ?? [2006, 2025]
    assert.deepEqual(
      kazYears(id),
      planned ? [] : Array.from({ length: last - first + 1 }, (_, i) => first + i),
      id,
    )
  }
})

test('chapter 3 arrows describe both periods, independent of observed correlations', () => {
  for (const period of periods) {
    assert.deepEqual(Object.fromEntries(SIGN_HYPOTHESES.map((i) => [i.id, i.sign[period]])), {
      gdp: 1,
      exp: 1,
      imp: 1,
      kzt: -1,
    })
  }
})

test('chapter 4 retains the overlapping level windows and 19 distinct changes', () => {
  assert.deepEqual(
    periods.map((p) => KZT_LINKS.levels[p].points.length),
    [11, 10],
  )
  assert.deepEqual(
    periods.map((p) => KZT_LINKS.changes[p].points.length),
    [10, 9],
  )
  assert.deepEqual(
    periods.flatMap((p) => years(KZT_LINKS.changes[p])),
    brentYears.slice(1),
  )
  assert.deepEqual(
    OIL_POINTS.filter((p) => p.dBrent !== undefined && p.dKzt !== undefined).map((p) => p.year),
    brentYears.slice(1),
  )
  const second = KZT_LINKS.levels.p2
  assert.ok(second.r > 0.55 && second.r < 0.57)
  assert.equal(second.strength, 'strong')
  assert.equal(second.agreement, 'opposite')
})

test('chapter 5 compares the same usable end years under each method', () => {
  assert.deepEqual(
    METHODS.map((m) => m.years),
    ['2007–2016', '2007–2016', '2017–2025', '2017–2025'],
  )
  for (const { id } of CARD_INDICATORS) {
    const pairs = periods.map((p) => {
      const levels = methodLink(id, 'levels-' + p)
      const changes = methodLink(id, 'changes-' + p)
      assert.deepEqual(years(levels), years(changes), id)
      assert.deepEqual(changes, linkOf(id, 'changes', p))
      const available = levels.r !== null && changes.r !== null
      const moved = available && levels.strength !== changes.strength
      assert.equal(movesWithMethod(id, p), moved)
      return { available, moved }
    })
    assert.equal(
      movesWithMethod(id),
      pairs.some((pair) => pair.moved),
    )
    assert.equal(
      countable(id),
      pairs.some((pair) => pair.available),
    )
  }
  assert.equal(pairYears(methodLink('tax', 'levels-p1')), '2011–2016')
  assert.equal(pairYears(methodLink('kzt', 'levels-p2')), '2017–2025')
  assert.equal(methodLink('kzt', 'levels-p2').strength, 'moderate')
})

test('each reported correlation agrees with a separate calculation on the source series', () => {
  const oil = Object.fromEntries(OIL_POINTS.map((p) => [p.year, p.brent]))
  function value(series, year, transform) {
    if (transform === 'dlog') return Math.log(series[year]) - Math.log(series[year - 1])
    if (transform === 'diff') return series[year] - series[year - 1]
    return series[year]
  }
  for (const ind of CARD_INDICATORS) {
    for (const m of METHODS) {
      const link = methodLink(ind.id, m.id)
      if (link.r === null) continue
      const x = years(link).map((y) => value(oil, y, m.mode === 'changes' ? 'dlog' : null))
      const y = years(link).map((y) =>
        value(ind.series.KAZ, y, m.mode === 'changes' ? ind.transform : null),
      )
      // Equivalent Pearson formula using differences over all pairs of observations.
      const cross = (a, b) =>
        a.reduce(
          (sum, ai, i) => sum + a.reduce((acc, aj, j) => acc + (ai - aj) * (b[i] - b[j]), 0),
          0,
        )
      const r = cross(x, y) / Math.sqrt(cross(x, x) * cross(y, y))
      assert.ok(Math.abs(link.r - r) < 1e-11, ind.id + ' ' + m.id)
      assert.equal(link.magnitude, Math.abs(link.r))
      assert.equal(
        link.strength,
        Math.abs(r) >= RULE.strong ? 'strong' : Math.abs(r) >= RULE.moderate ? 'moderate' : 'weak',
      )
      if (ind.sign[m.period] === null) assert.equal(link.agreement, null)
    }
  }
})

test('directional hypotheses do not change the estimate or strength', (t) => {
  const ind = indicator('kzt')
  const original = ind.sign
  t.after(() => {
    ind.sign = original
  })
  for (const [sign, agreement] of [
    [1, 'opposite'],
    [-1, 'matches'],
    [null, null],
  ]) {
    ind.sign = { ...original, p1: sign }
    const link = linkOf('kzt', 'changes', 'p1')
    assert.ok(link.r < -0.67 && link.r > -0.69)
    assert.equal(link.magnitude, -link.r)
    assert.equal(link.strength, 'strong')
    assert.equal(link.agreement, agreement)
  }
})

test('a constant, too few pairs, and a missing series are distinct unavailable estimates', (t) => {
  const ind = indicator('kzt')
  const original = ind.series
  t.after(() => {
    ind.series = original
  })
  ind.series = { KAZ: Object.fromEntries(brentYears.map((y) => [y, 0.1])) }
  for (const mode of ['levels', 'changes']) {
    const link = linkOf('kzt', mode, 'p2')
    assert.equal(link.reason, 'constant')
    for (const key of ['r', 'magnitude', 'strength', 'agreement', 'slope', 'intercept']) {
      assert.equal(link[key], null)
    }
  }
  ind.series = { KAZ: Object.fromEntries(brentYears.slice(0, RULE.minYears).map((y) => [y, y])) }
  assert.equal(linkOf('kzt', 'levels', 'p1').r !== null, true)
  assert.equal(linkOf('kzt', 'changes', 'p1').reason, 'few')
  ind.series = {}
  assert.equal(linkOf('kzt', 'levels', 'p1').reason, 'missing')
})

test('changes never bridge gaps, and logarithms exclude nonpositive endpoints', (t) => {
  const ind = indicator('kzt')
  const original = ind.series
  t.after(() => {
    ind.series = original
  })
  ind.series = { KAZ: { ...original.KAZ, 2008: null, 2012: 0 } }
  const link = linkOf('kzt', 'changes', 'p1')
  assert.equal(pairYears(link), '2007, 2010–2011, 2014–2016')
  assert.ok(link.points.every((p) => Number.isFinite(p.y)))
})

test('removing one pair retains all other pairs even for adjacent changes', () => {
  for (const { id } of CARD_INDICATORS) {
    for (const m of METHODS) {
      const full = methodLink(id, m.id)
      const reduced = withoutEachYear(id, m.id)
      assert.deepEqual(
        reduced.map((d) => d.year),
        years(full),
      )
      for (const { year, link } of reduced) {
        assert.deepEqual(
          link.points,
          full.points.filter((p) => p.year !== year),
        )
        if (link.points.length < RULE.minYears) assert.equal(link.r, null)
      }
    }
  }
})

test('every alternative split partitions the same yearly pairs', () => {
  for (const { id } of CARD_INDICATORS) {
    const first = methodLink(id, 'changes-p1')
    const second = methodLink(id, 'changes-p2')
    assert.deepEqual(splitLinks(id, 2016), { before: first, after: second })
    for (let y = 2013; y <= 2019; y++) {
      const { before, after } = splitLinks(id, y)
      assert.deepEqual([...before.points, ...after.points], [...first.points, ...second.points])
      assert.ok(years(before).every((year) => year <= y))
      assert.ok(years(after).every((year) => year > y))
    }
  }
  assert.throws(() => splitLinks('kzt', 2025), RangeError)
})

test('the boundary chart counts declines in absolute correlation over one common sample', () => {
  assert.deepEqual(
    BOUNDARIES.map((b) => b.year),
    [2013, 2014, 2015, 2016, 2017, 2018, 2019],
  )
  assert.equal(COMMON_INDICATORS.length, 8)
  assert.deepEqual(
    BOUNDARIES.map((b) => b.weaker.length),
    [5, 5, 5, 5, 5, 4, 3],
  )
  for (const { year, weaker } of BOUNDARIES) {
    for (const ind of COMMON_INDICATORS) {
      const { before, after } = splitLinks(ind.id, year)
      assert.notEqual(before.r, null)
      assert.notEqual(after.r, null)
      assert.equal(weaker.includes(ind), Math.abs(before.r) > Math.abs(after.r))
    }
  }
})
