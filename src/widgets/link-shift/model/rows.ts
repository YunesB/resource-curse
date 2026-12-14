import {
  CARD_INDICATORS,
  INDICATOR_CHANNEL,
  methodLink,
  type ChannelId,
  type Indicator,
  type Link,
} from '@/entities/resource-curse'

export type ShiftRow = { ind: Indicator; channel: ChannelId; before: Link; after: Link }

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
).filter((row) => row.before.aligned !== null && row.after.aligned !== null)
