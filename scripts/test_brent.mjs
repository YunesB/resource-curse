import assert from 'node:assert/strict'
import test from 'node:test'
import { OIL_POINTS } from '../src/entities/resource-curse/model/data.ts'
import { brentPosition, geometry } from '../src/widgets/oil-chart/model/geometry.ts'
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
