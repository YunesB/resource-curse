/** Preserve both endpoints. Only print intermediate years when their labels fit. */
export function yearTicks(years: readonly number[], scale: (year: number) => number) {
  if (years.length < 2) return [...years]
  const first = years[0]
  const last = years.at(-1)!
  const ticks = [first]
  const gap = 38
  for (const year of years) {
    if (scale(year) - scale(ticks.at(-1)!) >= gap && scale(last) - scale(year) >= gap)
      ticks.push(year)
  }
  if (last !== first) ticks.push(last)
  return ticks
}
