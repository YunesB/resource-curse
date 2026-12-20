/** Last start reached by the reading line, including jumps over several screens. */
export function stepAt(tops: readonly number[], line: number) {
  let lo = 0
  let hi = tops.length
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (tops[mid] <= line) lo = mid + 1
    else hi = mid
  }
  return lo - 1
}

/** Equal segments for chapters of different lengths. The last stop is the end of the story. */
export function storyFraction(stops: readonly number[], scroll: number) {
  const i = stepAt(stops, scroll)
  if (i < 0) return 0
  if (i >= stops.length - 1) return 1
  return (i + (scroll - stops[i]) / (stops[i + 1] - stops[i])) / (stops.length - 1)
}

/** Keep the same passage on screen when reduced motion changes the cover height. */
export function readingPosition(scroll: number, oldStart: number, newStart: number) {
  return scroll < oldStart ? scroll : newStart + (scroll - oldStart)
}
