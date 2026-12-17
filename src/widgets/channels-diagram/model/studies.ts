/** Counts from the published meta-analysis, shared by the narrative and diagram. */
export const META_ANALYSIS = { source: 'havranek2016', studies: 43, estimates: 605 } as const

// Leave an opening behind the drop. Space the marks further apart at the
// narrow ends of the ellipse so each study can still be counted on a phone.
export const papers = Array.from({ length: META_ANALYSIS.studies }, (_, i) => {
  const opening = 0.71
  const angle = opening + (i / (META_ANALYSIS.studies - 1)) * 2 * (Math.PI - opening)
  const theta = angle - 0.29 * Math.sin(2 * angle)
  return {
    x: 500 + 405 * Math.sin(theta),
    y: 579 - 116 * Math.cos(theta) - 70 * Math.sin(theta),
  }
})
