import assert from 'node:assert/strict'
import test from 'node:test'
import { stepAt, storyFraction } from '../src/widgets/story-progress/model/position.ts'

test('the reading line respects exact step boundaries, jumps and reverse scroll', () => {
  const offsets = [340, 812.75, 1100, 1701, 2605]
  assert.deepEqual(
    [0, 340, 812.74, 812.75, 3000, 1190, 339].map((y) => stepAt(offsets, y)),
    [-1, 0, 0, 1, 4, 2, -1],
  )
})

test('six unequal chapters fill equal parts of the meter from cover to materials', () => {
  const stops = [840, 2410, 7024, 8300, 12950, 18700, 22816]
  for (const [i, y] of stops.entries()) {
    assert.equal(storyFraction(stops, y), i / 6)
    if (i) assert.equal(storyFraction(stops, (y + stops[i - 1]) / 2), (i - 0.5) / 6)
  }
  assert.equal(storyFraction(stops, -5), 0)
  assert.equal(storyFraction(stops, 28000), 1)
})

test('a short final chapter finishes when its last screen is in view', () => {
  assert.equal(storyFraction([100, 300, 300], 300), 1)
})
