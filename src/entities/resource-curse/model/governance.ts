import { COUNTRIES, GOVERNANCE_PAIRS } from './data'

const indicators = GOVERNANCE_PAIRS.flatMap((pair) => pair.indicators)
const common = Object.keys(indicators[0].series.KAZ)
  .map(Number)
  .filter((year) =>
    indicators.every((ind) =>
      Object.keys(COUNTRIES).every(
        (iso) => Number.isFinite(ind.series[iso]?.[year]) && ind.intervals?.[iso]?.[year],
      ),
    ),
  )
if (
  indicators.length !== 6 ||
  ![2006, 2016].every((year) => common.includes(year)) ||
  Math.max(...common) <= 2016
) {
  throw new Error('WGI requires six estimates and intervals in each comparison year')
}

export const GOVERNANCE_YEARS = [2006, 2016, Math.max(...common)] as const
