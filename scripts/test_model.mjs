import assert from 'node:assert/strict'
import test from 'node:test'
import {
  CANDIDATES,
  WITH_DATA,
  METHOD_MOVERS,
  IN_BOTH,
  METHOD_ONLY,
  WEAKER_ONLY,
  IN_NEITHER,
  WEAKER_ROWS,
  SHIFT_GROUPS,
  SHIFT_ROWS,
} from '../src/widgets/link-shift/model/rows.ts'
import {
  BOUNDARIES,
  ORIGINAL_BOUNDARY,
  LAST_BOUNDARY,
  COMMON_GROUPS,
  FIVE_COMPARISON,
  COMMON_INDICATORS,
  LISTS,
  MEMBERSHIP,
  EXCLUDED,
  EXCLUDED_WEAKER,
} from '../src/widgets/link-shift/model/boundaries.ts'
import { formatLogChange } from '../src/shared/lib/format.ts'
import {
  CARD_INDICATORS,
  KZT_LINKS,
  METHODS,
  OIL_POINTS,
  RULE,
  SPLIT_YEARS,
  brentYears,
  countable,
  comparisonLabel,
  indicator,
  kazYears,
  linkOf,
  methodLink,
  movesWithMethod,
  pairYears,
  rateLink,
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

test('chapter 5 examples use the same years and distinguish growth from acceleration', () => {
  const levels = methodLink('gdppc', 'levels-p1')
  const changes = methodLink('gdppc', 'changes-p1')
  assert.equal(pairYears(levels), '2007–2016')
  assert.equal(levels.strength, 'weak')
  assert.equal(changes.strength, 'strong')
  const earlier = levels.points.find((p) => p.year === 2008)
  const later = levels.points.find((p) => p.year === 2014)
  assert.ok(Math.abs(later.x - earlier.x) < 3 && later.y > earlier.y)
  const example = changes.points.find((p) => p.year === 2011)
  assert.ok(example.x > 0 && example.y > 0)

  const annual = rateLink('growth', 'p2')
  const acceleration = methodLink('growth', 'changes-p2')
  assert.deepEqual(years(annual), years(acceleration))
  assert.equal(annual.r.toFixed(3), '0.338')
  assert.equal(acceleration.r.toFixed(3), '0.650')
  const growth = indicator('growth')
  assert.match(comparisonLabel(growth, 'levels'), /темп роста/)
  assert.match(comparisonLabel(growth, 'changes'), /ускорение/)
  for (const [i, point] of annual.points.entries()) {
    assert.equal(point.y, growth.series.KAZ[point.year])
    assert.equal(acceleration.points[i].y, point.y - growth.series.KAZ[point.year - 1])
  }
})

test('chapter 5 explains which indicators qualify at each stage', () => {
  const available = CARD_INDICATORS.filter((i) => countable(i.id))
  const both = available.filter((i) =>
    periods.every((p) => methodLink(i.id, 'changes-' + p).r !== null),
  )
  assert.deepEqual(
    [CARD_INDICATORS.length, available.length, both.length, COMMON_INDICATORS.length],
    [15, 13, 12, 8],
  )
  assert.equal(available.filter((i) => movesWithMethod(i.id)).length, 8)
  assert.deepEqual(
    available.filter((i) => !both.includes(i)).map((i) => i.id),
    ['cpi'],
  )
  assert.equal(
    both.filter(
      (i) => methodLink(i.id, 'changes-p2').magnitude < methodLink(i.id, 'changes-p1').magnitude,
    ).length,
    8,
  )
  for (const id of ['kzt', 'exp']) {
    assert.equal(methodLink(id, 'changes-p1').strength, 'strong')
    assert.equal(methodLink(id, 'changes-p2').strength, id === 'kzt' ? 'weak' : 'strong')
  }
})

test('only four indicators belong to both groups of eight in chapter 5', () => {
  const ids = (rows) => rows.map(({ ind }) => ind.id).sort()
  assert.deepEqual(ids(METHOD_MOVERS.filter((row) => WEAKER_ROWS.includes(row))), [
    'gdppc',
    'infl',
    'kzt',
    'mil',
  ])
  assert.deepEqual(ids(METHOD_MOVERS.filter((row) => !WEAKER_ROWS.includes(row))), [
    'cpi',
    'fdi',
    'growth',
    'res',
  ])
  assert.deepEqual(ids(WEAKER_ROWS.filter((row) => !METHOD_MOVERS.includes(row))), [
    'debt',
    'exp',
    'gdp',
    'imp',
  ])
})

test('the two-column list accounts for all 13 indicators exactly once', () => {
  const sorted = (rows) => rows.map(({ ind }) => ind.id).sort()
  assert.deepEqual(sorted([...IN_BOTH, ...METHOD_ONLY]), sorted(METHOD_MOVERS))
  assert.deepEqual(sorted([...IN_BOTH, ...WEAKER_ONLY]), sorted(WEAKER_ROWS))
  assert.deepEqual(
    sorted([...IN_BOTH, ...METHOD_ONLY, ...WEAKER_ONLY, ...IN_NEITHER]),
    sorted(WITH_DATA),
  )
  assert.deepEqual(sorted(IN_NEITHER), ['tax'])
  assert.equal(IN_BOTH.length, 4)
  assert.equal(METHOD_ONLY.length, 4)
  assert.equal(WEAKER_ONLY.length, 4)
})

test('the three eights are two results and a fixed sample, with four names in common', () => {
  const ids = (rows) => rows.map(({ ind }) => ind.id).sort()
  assert.deepEqual(ids(MEMBERSHIP), ids(WITH_DATA))
  assert.deepEqual(ids(LISTS.shared), ['gdppc', 'infl', 'kzt', 'mil'])
  assert.deepEqual(ids([...LISTS.shared, ...LISTS.method]), ids(METHOD_MOVERS))
  assert.deepEqual(ids([...LISTS.shared, ...LISTS.weaker]), ids(WEAKER_ROWS))
  assert.deepEqual(
    ids([...LISTS.shared, ...LISTS.eligible]),
    COMMON_INDICATORS.map((i) => i.id).sort(),
  )
  assert.deepEqual(ids(LISTS.eligible), ['fdi', 'gdp', 'growth', 'res'])
  assert.deepEqual(ids(MEMBERSHIP.filter(({ weaker }) => weaker === null)), ['cpi'])
  assert.deepEqual(ids(MEMBERSHIP.filter(({ eligible, weaker }) => eligible && weaker)), [
    'gdp',
    'gdppc',
    'infl',
    'kzt',
    'mil',
  ])
  assert.deepEqual(ids(MEMBERSHIP.filter(({ eligible, weaker }) => eligible && !weaker)), [
    'fdi',
    'growth',
    'res',
  ])
  assert.deepEqual(LAST_BOUNDARY.noLongerWeaker.map((i) => i.id).sort(), ['gdppc', 'infl'])
})

test('chapter 5 separates dropping the base year from changing the comparison', () => {
  const expected = [
    ['-0.56', '-0.64', '-0.68'],
    ['0.56', '0.46', '-0.25'],
  ]
  for (const [index, period] of periods.entries()) {
    const levels = KZT_LINKS.levels[period]
    const sameYears = methodLink('kzt', 'levels-' + period)
    const annual = methodLink('kzt', 'changes-' + period)
    assert.deepEqual(years(levels).slice(1), years(sameYears))
    assert.deepEqual(years(sameYears), years(annual))
    assert.deepEqual(
      [levels, sameYears, annual].map((link) => link.r.toFixed(2)),
      expected[index],
    )
  }
})

test('the eight weaker links include five category drops and three smaller strong links', () => {
  const { lower, same, higher } = SHIFT_GROUPS
  const ids = (rows) => rows.map(({ ind }) => ind.id).sort()
  assert.deepEqual(ids(lower), ['debt', 'gdppc', 'infl', 'kzt', 'mil'])
  assert.deepEqual(ids(same), ['exp', 'gdp', 'imp'])
  assert.ok(
    same.every(({ before, after }) => before.strength === 'strong' && after.strength === 'strong'),
  )
  assert.deepEqual(ids(higher), ['fdi', 'growth', 'res', 'tax'])
  assert.deepEqual(ids([...lower, ...same, ...higher]), ids(SHIFT_ROWS))
  assert.deepEqual(ids(SHIFT_ROWS.filter(({ ind }) => !COMMON_INDICATORS.includes(ind))), [
    'debt',
    'exp',
    'imp',
    'tax',
  ])
  assert.deepEqual(
    COMMON_INDICATORS.filter((ind) => BOUNDARIES.every((b) => b.weaker.includes(ind)))
      .map((i) => i.id)
      .sort(),
    ['gdp', 'kzt', 'mil'],
  )
})

test('reducing the list at the same boundary leaves a different five', () => {
  const ids = (rows) => rows.map(({ ind }) => ind.id).sort()
  assert.deepEqual(ids(CANDIDATES.filter((row) => !WITH_DATA.includes(row))), ['pit', 'wages'])
  const dropped = WITH_DATA.filter((row) => !SHIFT_ROWS.includes(row))
  assert.deepEqual(ids(dropped), ['cpi'])
  assert.deepEqual(years(dropped[0].before), [2013, 2014, 2015, 2016])
  assert.deepEqual(ids(EXCLUDED_WEAKER), ['debt', 'exp', 'imp'])
  assert.deepEqual(ids(EXCLUDED.filter((row) => !EXCLUDED_WEAKER.includes(row))), ['tax'])
  for (const { ind } of EXCLUDED) {
    const after = splitLinks(ind.id, 2019).after
    assert.equal(after.points.length, ['imp', 'exp'].includes(ind.id) ? 5 : 4)
    assert.equal(after.r, null)
  }
  const kept = WEAKER_ROWS.filter((row) => !EXCLUDED.includes(row))
  assert.deepEqual(ids(kept), ['gdp', 'gdppc', 'infl', 'kzt', 'mil'])
  const { both, categoryOnly, allSplitsOnly } = FIVE_COMPARISON
  assert.deepEqual(ids(both), ['gdppc', 'infl', 'kzt', 'mil'])
  assert.deepEqual(ids(categoryOnly), ['debt'])
  assert.deepEqual(ids(allSplitsOnly), ['gdp'])
  assert.deepEqual(ids([...both, ...categoryOnly]), ids(SHIFT_GROUPS.lower))
  assert.deepEqual(ids([...both, ...allSplitsOnly]), ids(kept))
  assert.deepEqual(
    ids(kept),
    BOUNDARIES.find((b) => b.year === 2016)
      .weaker.map((ind) => ind.id)
      .sort(),
  )
  const direct = SHIFT_GROUPS.higher.find((row) => row.ind.id === 'fdi')
  assert.deepEqual([direct.before.r.toFixed(3), direct.after.r.toFixed(3)], ['0.173', '-0.465'])
})

test('the seven splits span the widest symmetric window with six years on both sides', () => {
  const middle = ORIGINAL_BOUNDARY.year
  assert.deepEqual(
    SPLIT_YEARS.map((year) => year - middle),
    [-3, -2, -1, 0, 1, 2, 3],
  )
  assert.deepEqual(
    BOUNDARIES.map((b) => b.year),
    SPLIT_YEARS,
  )
  const last = splitLinks('kzt', LAST_BOUNDARY.year)
  assert.deepEqual(years(last.after), [2020, 2021, 2022, 2023, 2024, 2025])
  assert.equal(last.after.points.length, RULE.minYears)
  const beyond = splitLinks('kzt', LAST_BOUNDARY.year + 1)
  assert.equal(beyond.after.points.length, RULE.minYears - 1)
  assert.equal(beyond.after.r, null)
  // 2012 alone could fit. It has no matching date four years after 2016.
  assert.notEqual(splitLinks('kzt', middle - 4).before.r, null)
})

test('chapter 5 changes the list first, then the boundary, and flags swaps even at the same total', () => {
  const ids = (indicators) => indicators.map(({ id }) => id).sort()
  const { lower, same, higher } = COMMON_GROUPS
  assert.equal(SHIFT_ROWS.length - EXCLUDED.length, 8)
  assert.equal(WEAKER_ROWS.length - EXCLUDED_WEAKER.length, 5)
  assert.deepEqual([lower.length, same.length, higher.length], [4, 1, 3])
  assert.equal(same[0].ind.id, 'gdp')
  assert.equal(ORIGINAL_BOUNDARY.year, 2016)
  assert.deepEqual(ids(ORIGINAL_BOUNDARY.weaker), ids([...lower, ...same].map((row) => row.ind)))
  assert.deepEqual(
    ids(COMMON_INDICATORS),
    ids([...lower, ...same, ...higher].map((row) => row.ind)),
  )
  assert.deepEqual(
    BOUNDARIES.map(({ year, weaker, noLongerWeaker, newlyWeaker }) => [
      year,
      weaker.length,
      ids(noLongerWeaker),
      ids(newlyWeaker),
    ]),
    [
      [2013, 5, ['gdppc'], ['fdi']],
      [2014, 5, ['gdppc'], ['fdi']],
      [2015, 5, [], []],
      [2016, 5, [], []],
      [2017, 5, [], []],
      [2018, 4, ['infl'], []],
      [2019, 3, ['gdppc', 'infl'], []],
    ],
  )
  assert.equal(LAST_BOUNDARY.year, 2019)
  assert.deepEqual(ids(LAST_BOUNDARY.weaker), ['gdp', 'kzt', 'mil'])
})

test('only three indicators change their answer across the seven boundaries', () => {
  const stronger = COMMON_INDICATORS.filter((ind) =>
    BOUNDARIES.every(({ year }) => {
      const { before, after } = splitLinks(ind.id, year)
      return after.magnitude > before.magnitude
    }),
  )
  const mixed = COMMON_INDICATORS.filter(
    (ind) =>
      BOUNDARIES.some((b) => b.weaker.includes(ind)) &&
      BOUNDARIES.some((b) => !b.weaker.includes(ind)),
  )
  assert.deepEqual(stronger.map((ind) => ind.id).sort(), ['growth', 'res'])
  assert.deepEqual(mixed.map((ind) => ind.id).sort(), ['fdi', 'gdppc', 'infl'])
  assert.deepEqual(
    BOUNDARIES.find((b) => b.year === 2013)
      .weaker.map((ind) => ind.id)
      .sort(),
    ['fdi', 'gdp', 'infl', 'kzt', 'mil'],
  )
})

test('chapter 5 compares export volume and revenue over the same years', () => {
  for (const [i, period] of periods.entries()) {
    const volume = rateLink('exportGrowth', period)
    const revenue = methodLink('exp', 'changes-' + period)
    assert.deepEqual(years(volume), years(revenue))
    assert.equal(volume.r.toFixed(3), ['0.660', '0.756'][i])
    assert.equal(revenue.r.toFixed(3), ['0.985', '0.948'][i])
  }
  const { points } = methodLink('exp', 'changes-p2')
  assert.equal(points.length, 8)
  assert.deepEqual(
    points.filter(({ x, y }) => x * y <= 0).map(({ year }) => year),
    [2024],
  )
})

test('the interval comparisons match the endpoints in the WGI data', () => {
  const indicators = ['wgi_cc', 'wgi_ge', 'wgi_va', 'wgi_rl', 'wgi_rq', 'wgi_pv']
  const improved = (year) =>
    indicators.filter((id) => {
      const series = indicator(id).intervals.KAZ
      return series[2025].lower > series[year].upper
    })
  assert.deepEqual(improved(2006), ['wgi_cc', 'wgi_ge'])
  assert.deepEqual(improved(2016), ['wgi_cc'])
  assert.deepEqual(
    indicators.filter((id) => {
      const points = indicator(id).series.KAZ
      return points[2025] > points[2016]
    }),
    ['wgi_cc', 'wgi_ge', 'wgi_rl', 'wgi_rq'],
  )
  const { KAZ, AZE, NOR } = indicator('wgi_cc').intervals
  assert.equal((KAZ[2025].lower - KAZ[2016].upper).toFixed(3), '0.011')
  assert.ok(AZE[2025].upper > KAZ[2025].lower && AZE[2025].lower < KAZ[2025].upper)
  assert.ok(NOR[2025].lower > KAZ[2025].upper)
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
