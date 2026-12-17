import assert from 'node:assert/strict'
import test from 'node:test'
import { kazSeries, OIL_POINTS } from '../src/entities/resource-curse/model/data.ts'
import {
  brentPosition,
  geometry,
  coordinates,
  readingFrame,
  yearLabels,
} from '../src/widgets/oil-chart/model/geometry.ts'
import { readingSample } from '../src/widgets/oil-chart/model/reading.ts'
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

test('chapter 4 shares 2016 between levels but counts each annual change once', () => {
  assert.equal(readingSample('pair'), null)
  assert.equal(readingSample('scatter'), null)
  for (const [state, first, last, r] of [
    ['p1', 2006, 2016, -0.56],
    ['p2', 2016, 2025, 0.56],
    ['changes-p1', 2007, 2016, -0.68],
    ['changes-p2', 2017, 2025, -0.25],
  ]) {
    const sample = readingSample(state)
    assert.deepEqual(
      sample.points.map((p) => p.year),
      Array.from({ length: last - first + 1 }, (_, i) => first + i),
      state,
    )
    assert.equal(Number(sample.r.toFixed(2)), r, state)
  }
})

test('omitting a point updates r without recalculating adjacent changes or mutating the sample', () => {
  for (const [state, year, r] of [
    ['p1', 2016, -0.24],
    ['changes-p2', 2023, -0.42],
  ]) {
    const original = structuredClone(readingSample(state))
    const reduced = readingSample(state, year)
    assert.deepEqual(
      reduced.points,
      original.points.filter((p) => p.year !== year),
    )
    assert.equal(Number(reduced.r.toFixed(2)), r, state)
    assert.deepEqual(readingSample(state), original)
  }
})

test('year labels clear nearby dots and the plot edges, including on small screens', () => {
  for (const [w, h] of [
    [270, 168],
    [337, 272],
    [435, 222],
    [646, 373],
    [800, 528],
  ]) {
    for (const mode of ['levels', 'changes']) {
      const g = readingFrame(w, h, mode)
      const marks = OIL_POINTS.flatMap((p) => {
        const at = coordinates(g, p)
        return at ? [{ ...at, year: p.year }] : []
      })
      assert.equal(marks.length, mode === 'changes' ? 19 : 20)
      for (const mark of marks) {
        const period = mark.year <= 2016 ? 'p1' : 'p2'
        const sample = readingSample(mode === 'changes' ? 'changes-' + period : period)
        const tags = yearLabels(g, mark.year, sample)
        assert.equal(tags[0]?.year, mark.year, `${mode} ${w}×${h} ${mark.year}`)
        for (const [i, t] of tags.entries()) {
          assert.ok(
            t.x - t.hw >= g.x0 && t.x + t.hw <= g.x1 && t.y - t.hh >= g.y0 && t.y + t.hh <= g.y1,
          )
          for (const dot of marks) {
            assert.ok(
              Math.abs(t.x - dot.x) > t.hw + g.radius || Math.abs(t.y - dot.y) > t.hh + g.radius,
            )
          }
          for (const prev of tags.slice(0, i)) {
            assert.ok(
              Math.abs(t.x - prev.x) > t.hw + prev.hw || Math.abs(t.y - prev.y) > t.hh + prev.hh,
            )
          }
        }
      }
    }
  }
})
