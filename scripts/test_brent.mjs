import assert from 'node:assert/strict'
import test from 'node:test'
import { kazSeries, OIL_POINTS } from '../src/entities/resource-curse/model/data.ts'
import { brentPosition, geometry } from '../src/widgets/oil-chart/model/geometry.ts'
import { SHOCK_KEYS, SHOCK_POINTS } from '../src/widgets/oil-chart/model/shock.ts'
import { STATES } from '../src/widgets/oil-chart/model/states.ts'

test('the core targets the single Brent panel at both sides of the mobile breakpoint', () => {
  for (const [width, height] of [
    [328, 320],
    [559.9, 454.5],
    [560, 455],
    [960, 660],
  ]) {
    const chart = geometry(STATES.brent, Math.floor(width), Math.floor(height))
    const left = width < 560 ? 44 : 56
    const right = Math.floor(width) - (width < 560 ? 16 : 24)
    assert.deepEqual(brentPosition(width, height, 2006, 120), { x: left, y: 40 })
    assert.deepEqual(brentPosition(width, height, 2025, 0), {
      x: right,
      y: Math.floor(height) - 28,
    })
    for (const { year, brent } of OIL_POINTS) {
      const target = brentPosition(width, height, year, brent)
      assert.equal(target.x, chart.xTime(year))
      assert.equal(target.y, chart.yBrent(brent))
    }
  }
})

test('the four 2014–2016 indices share a 2014 baseline of 100', () => {
  assert.deepEqual(SHOCK_KEYS, ['brent', 'exp', 'gdp', 'realgdp'])
  assert.deepEqual(
    SHOCK_POINTS.map((p) => p.year),
    [2014, 2015, 2016],
  )
  for (const key of SHOCK_KEYS) assert.equal(SHOCK_POINTS[0][key], 100, key)
  assert.deepEqual(
    SHOCK_POINTS.map((p) => SHOCK_KEYS.map((key) => Number(p[key].toFixed(1)))),
    [
      [100, 100, 100, 100],
      [52.8, 60.4, 83.3, 101.2],
      [44.1, 50.2, 62, 102.3],
    ],
  )
})

test('each index uses unrounded source levels for the year and its base', () => {
  const oil = Object.fromEntries(OIL_POINTS.map(({ year, brent }) => [year, brent]))
  for (const key of SHOCK_KEYS) {
    const levels = key === 'brent' ? oil : kazSeries(key)
    for (const point of SHOCK_POINTS) {
      const expected = (100 * levels[point.year]) / levels[2014]
      assert.ok(Math.abs(point[key] - expected) < 1e-10, `${key} ${point.year}`)
    }
  }
})
