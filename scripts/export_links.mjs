/** Use the exact estimator and samples from the page. No values copied from the prose. */
import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import {
  CARD_INDICATORS,
  METHODS,
  indicator,
  methodLink,
  linkOf,
  withoutEachYear,
  splitLinks,
  rateLink,
} from '../src/entities/resource-curse/model/data.ts'

const checkOnly = process.argv.includes('--check')

function csv(name, rows) {
  const field = (v) => {
    const s = String(v ?? '')
    return /[",\r\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s
  }
  const body = rows.map((row) => row.map(field).join(',')).join('\n')
  const file = new URL(`../public/data/resource-curse-${name}.csv`, import.meta.url)
  const content = '\ufeff' + body + '\n'
  if (checkOnly) {
    assert(readFileSync(file, 'utf8') === content, `Stale ${name} CSV. Run npm run data.`)
  } else {
    writeFileSync(file, content)
  }
}

const results = [
  [
    'scope',
    'id',
    'mode',
    'period',
    'window',
    'years',
    'n',
    'x_transform',
    'y_transform',
    'r',
    'abs_r',
    'strength',
    'expected_sign',
    'agreement',
    'reason',
  ],
]
const pairs = [['scope', 'id', 'mode', 'period', 'year', 'x', 'y']]
const sensitivity = [
  ['id', 'period', 'omitted_change_year', 'remaining_n', 'r', 'abs_r', 'strength', 'reason'],
]
function record(scope, id, link) {
  const { mode, period, points, label, r, magnitude, strength, sign, agreement, reason } = link
  const keys = [scope, id, mode, period]
  const diff = mode === 'changes'
  results.push([
    ...keys,
    label,
    points.map((p) => p.year).join(' '),
    points.length,
    diff ? 'dlog' : 'level',
    scope === 'rate' ? 'annual_rate' : diff ? indicator(id).transform : 'level',
    r,
    magnitude,
    strength,
    sign,
    agreement,
    reason,
  ])
  for (const { year, x, y } of points) {
    assert(Number.isFinite(x) && Number.isFinite(y))
    pairs.push([...keys, year, x, y])
  }
}

for (const m of METHODS) {
  record('example', 'kzt', linkOf('kzt', m.mode, m.period))
  for (const { id } of CARD_INDICATORS) {
    const link = methodLink(id, m.id)
    record('matrix', id, link)
    if (m.mode !== 'changes') continue
    assert.deepEqual(
      link.points.map((p) => p.year),
      methodLink(id, `levels-${m.period}`).points.map((p) => p.year),
    )
    if (link.r === null) continue
    for (const { year, link: alt } of withoutEachYear(id, m.id)) {
      sensitivity.push([
        id,
        m.period,
        year,
        alt.points.length,
        alt.r,
        alt.magnitude,
        alt.strength,
        alt.reason,
      ])
    }
  }
  if (m.mode === 'changes') {
    for (const id of ['growth', 'exportGrowth']) record('rate', id, rateLink(id, m.period))
  }
  for (const id of ['realgdp', 'realpc', 'realmanuf', 'nonGold']) {
    record('context', id, methodLink(id, m.id))
  }
}

const split = [
  [
    'id',
    'boundary',
    'before_years',
    'before_n',
    'before_r',
    'after_years',
    'after_n',
    'after_r',
    'delta_abs_r',
  ],
]
for (const { id } of CARD_INDICATORS) {
  for (let boundary = 2013; boundary <= 2019; boundary++) {
    const { before, after } = splitLinks(id, boundary)
    const sample = (l) => [l.points.map((p) => p.year).join(' '), l.points.length, l.r]
    split.push([
      id,
      boundary,
      ...sample(before),
      ...sample(after),
      before.r === null || after.r === null ? null : after.magnitude - before.magnitude,
    ])
  }
}
csv('results', results)
csv('pairs', pairs)
csv('omissions', sensitivity)
csv('boundaries', split)
console.log(
  `${checkOnly ? 'Verified' : 'Exported'} ${results.length - 1} specifications and ${pairs.length - 1} pairs.`,
)
