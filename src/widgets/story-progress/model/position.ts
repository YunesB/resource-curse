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

/** Keep a desktop passage beside its pinned plot. Longer passages scroll
 * between the top and bottom of their own text before the next one takes over.
 * At chapter boundaries, let the text enter and leave with the chart. */
export function passageOffset(
  scroll: number,
  top: number,
  bottom: number,
  viewport: number,
  first: boolean,
  last: boolean,
) {
  if (scroll < top) return first ? 0 : scroll - top
  return last ? 0 : Math.max(0, scroll - Math.max(top, bottom - viewport))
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

/** Store progress between passage anchors independently of the viewport size. */
export function readingPlace(scroll: number, anchors: readonly number[]) {
  // Browsers can round the scroll position down at a fractional anchor.
  const i = stepAt(anchors, scroll + 0.5)
  if (i < 0 || i >= anchors.length - 1) return null
  const fraction = Math.max(0, scroll - anchors[i]) / (anchors[i + 1] - anchors[i])
  return { index: i, fraction }
}

export function scrollForPlace(place: ReturnType<typeof readingPlace>, anchors: readonly number[]) {
  if (!place) return null
  const { index, fraction } = place
  return anchors[index] + fraction * (anchors[index + 1] - anchors[index])
}
