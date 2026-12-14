import {
  CARD_INDICATORS,
  INDICATOR_CHANNEL,
  OIL_POINTS,
  kazYears,
  shortLabel,
  type ChannelId,
} from '@/entities/resource-curse'

export type CoverageGroup = 'oil' | ChannelId | 'fund'

export type CoverageRow = {
  id: string
  label: string
  short: string
  group: CoverageGroup
  /** Years with a value for Kazakhstan, 2006–2025. */
  years: number[]
  /** Why a row has no years at all. */
  missing?: string
}

const CHANNELS: ChannelId[] = ['economy', 'tax', 'institutions']

/**
 * What the story counts on, year by year: Brent, the fifteen indicators by
 * channel, and the National Fund's inflows and withdrawals. The fund's rows
 * are not in the data yet: the Ministry of Finance and the National Bank
 * publish them in reports, not as a series (docs/story-resource-curse.md).
 */
export const COVERAGE_ROWS: CoverageRow[] = [
  {
    id: 'brent',
    label: 'Brent',
    short: 'Brent',
    group: 'oil',
    years: OIL_POINTS.map((p) => p.year),
  },
  ...CHANNELS.flatMap((channel) =>
    CARD_INDICATORS.filter((i) => INDICATOR_CHANNEL[i.id] === channel).map((ind) => {
      const years = kazYears(ind.id)
      return {
        id: ind.id,
        label: ind.label,
        short: shortLabel(ind),
        group: channel,
        years,
        missing: years.length ? undefined : 'ряда нет',
      }
    }),
  ),
  {
    id: 'fund-in',
    label: 'Поступления в Нацфонд',
    short: 'В Нацфонд',
    group: 'fund',
    years: [],
    missing: 'в отчётах, ряд не собран',
  },
  {
    id: 'fund-out',
    label: 'Изъятия из Нацфонда',
    short: 'Из Нацфонда',
    group: 'fund',
    years: [],
    missing: 'в отчётах, ряд не собран',
  },
]
