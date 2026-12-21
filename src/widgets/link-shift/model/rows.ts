import {
  CARD_INDICATORS,
  INDICATOR_CHANNEL,
  methodLink,
  type ChannelId,
  type Indicator,
  type EstimatedLink,
} from '@/entities/resource-curse'

export type ShiftRow = {
  ind: Indicator
  channel: ChannelId
  before: EstimatedLink
  after: EstimatedLink
}

const CHANNELS: ChannelId[] = ['economy', 'tax', 'institutions']

/**
 * Indicators whose link on yearly changes can be counted in both decades,
 * in channel order: 2007–2016 (before) and 2017–2025 (after).
 */
export const SHIFT_ROWS: ShiftRow[] = CHANNELS.flatMap((channel) =>
  CARD_INDICATORS.filter((i) => INDICATOR_CHANNEL[i.id] === channel).map((ind) => ({
    ind,
    channel,
    before: methodLink(ind.id, 'changes-p1'),
    after: methodLink(ind.id, 'changes-p2'),
  })),
)
  .filter((row): row is ShiftRow => row.before.r !== null && row.after.r !== null)
  // Keep the two examples from the text together on the first page of a small screen.
  .sort((a, b) => Number(isExample(b)) - Number(isExample(a)))

function isExample(row: ShiftRow) {
  return row.ind.id === 'kzt' || row.ind.id === 'exp'
}
