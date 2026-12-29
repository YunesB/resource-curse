import { RANGES, SPLIT_YEARS, splitLinks } from '../../../entities/resource-curse/model/data.ts'
import {
  IN_BOTH,
  IN_NEITHER,
  METHOD_MOVERS,
  METHOD_ONLY,
  SHIFT_GROUPS,
  SHIFT_ROWS,
  WEAKER_ONLY,
  WEAKER_ROWS,
  type ShiftRow,
} from './rows.ts'

const originalYear = RANGES.p1.changes[1]

// Every year choice needs the same indicators. First keep the original
// coefficients for that subset, then vary the period boundary.
const common = SHIFT_ROWS.map((row) => ({
  row,
  splits: SPLIT_YEARS.map((year) => splitLinks(row.ind.id, year)),
})).filter(({ splits }) =>
  splits.every(({ before, after }) => before.r !== null && after.r !== null),
)

export const COMMON_INDICATORS = common.map(({ row }) => row.ind)
// Two results and a sample. Eligibility for every date is independent of
// whether the link weakened. Keep the order of the two-list comparison.
export const MEMBERSHIP = [...IN_BOTH, ...METHOD_ONLY, ...WEAKER_ONLY, ...IN_NEITHER].map(
  (row) => ({
    ...row,
    method: METHOD_MOVERS.includes(row),
    weaker: SHIFT_ROWS.some((item) => item === row)
      ? WEAKER_ROWS.some((item) => item === row)
      : null,
    eligible: COMMON_INDICATORS.includes(row.ind),
  }),
)

const shared = MEMBERSHIP.filter(({ method, weaker, eligible }) => method && weaker && eligible)
const rest = MEMBERSHIP.filter((row) => !shared.includes(row))
export const LISTS = {
  shared,
  method: rest.filter((row) => row.method),
  weaker: rest.filter((row) => row.weaker),
  eligible: rest.filter((row) => row.eligible),
}
export const EXCLUDED = SHIFT_ROWS.filter(({ ind }) => !COMMON_INDICATORS.includes(ind))
export const EXCLUDED_WEAKER = WEAKER_ROWS.filter((row) => EXCLUDED.includes(row))
const kept = (row: ShiftRow) => !EXCLUDED.includes(row)
export const COMMON_GROUPS = {
  lower: SHIFT_GROUPS.lower.filter(kept),
  same: SHIFT_GROUPS.same.filter(kept),
  higher: SHIFT_GROUPS.higher.filter(kept),
}
const originalWeaker = WEAKER_ROWS.filter(kept).map(({ ind }) => ind)

// Both groups compare changes across the same two periods. The first
// requires a category drop, the second requires data at all seven splits.
export const FIVE_COMPARISON = {
  both: COMMON_GROUPS.lower,
  categoryOnly: SHIFT_GROUPS.lower.filter((row) => !kept(row)),
  allSplitsOnly: COMMON_GROUPS.same,
}

export const BOUNDARIES = SPLIT_YEARS.map((year, i) => {
  const weaker = common
    .filter(({ splits }) => {
      const { before, after } = splits[i]
      return before.magnitude! > after.magnitude!
    })
    .map(({ row }) => row.ind)
  return {
    year,
    weaker,
    // Equal counts can conceal a change in membership.
    noLongerWeaker: originalWeaker.filter((ind) => !weaker.includes(ind)),
    newlyWeaker: weaker.filter((ind) => !originalWeaker.includes(ind)),
  }
})

export type Boundary = (typeof BOUNDARIES)[number]
export const ORIGINAL_BOUNDARY = BOUNDARIES.find((b) => b.year === originalYear)!
export const LAST_BOUNDARY = BOUNDARIES.at(-1)!
