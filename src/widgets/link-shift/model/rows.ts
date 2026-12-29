import {
  countable,
  movesWithMethod,
  methodLink,
  type Indicator,
  type EstimatedLink,
} from '../../../entities/resource-curse/model/data.ts'
import { BY_CHANNEL } from '../../../entities/resource-curse/model/channels.ts'

export type ShiftRow = {
  ind: Indicator
  before: EstimatedLink
  after: EstimatedLink
}

export const CANDIDATES = BY_CHANNEL.map((ind) => ({
  ind,
  before: methodLink(ind.id, 'changes-p1'),
  after: methodLink(ind.id, 'changes-p2'),
}))
export const WITH_DATA = CANDIDATES.filter(({ ind }) => countable(ind.id))
// The comparison of methods needs only one period. It counts category
// changes in either direction, not the drops in magnitude across periods.
export const METHOD_MOVERS = WITH_DATA.filter(({ ind }) => movesWithMethod(ind.id))
export const SHIFT_ROWS = WITH_DATA.filter(
  (row): row is ShiftRow => row.before.r !== null && row.after.r !== null,
).sort((a, b) => Number(isExample(b)) - Number(isExample(a)))

function isExample(row: ShiftRow) {
  return row.ind.id === 'kzt' || row.ind.id === 'exp'
}

// Compare full precision first. A shorter bar need not cross a category threshold.
export const WEAKER_ROWS = SHIFT_ROWS.filter(
  ({ before, after }) => after.magnitude < before.magnitude,
)
// The two counts answer different questions. Derive the overlap from row identity,
// independently of the later sample used for the seven dates.
export const IN_BOTH = WEAKER_ROWS.filter((row) => METHOD_MOVERS.includes(row))
const notWeaker = (row: (typeof WITH_DATA)[number]) =>
  !WEAKER_ROWS.some((candidate) => candidate === row)
export const METHOD_ONLY = METHOD_MOVERS.filter(notWeaker)
export const WEAKER_ONLY = WEAKER_ROWS.filter((row) => !METHOD_MOVERS.includes(row))
export const IN_NEITHER = WITH_DATA.filter((row) => !METHOD_MOVERS.includes(row) && notWeaker(row))
export const SHIFT_GROUPS = {
  lower: WEAKER_ROWS.filter(({ before, after }) => before.strength !== after.strength),
  same: WEAKER_ROWS.filter(({ before, after }) => before.strength === after.strength),
  higher: SHIFT_ROWS.filter(({ before, after }) => after.magnitude > before.magnitude),
}
