import {
  CARD_INDICATORS,
  INDICATOR_CHANNEL,
  brentYears,
  kazYears,
  shortLabel,
  type ChannelId,
} from '@/entities/resource-curse'

import finance from '@/shared/data/finance.json'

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

/** Observations in the current release. Annual totals and monthly transfers are distinct. */
export const COVERAGE_ROWS: CoverageRow[] = [
  {
    id: 'brent',
    label: 'Brent',
    short: 'Brent',
    group: 'oil',
    years: brentYears,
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
        missing: years.length ? undefined : ind.id === 'pit' ? 'в хронологии' : 'мера не выбрана',
      }
    }),
  ),
  {
    id: 'fund-in',
    label: 'Поступления в Нацфонд',
    short: 'В Нацфонд',
    group: 'fund',
    years: Object.keys(finance.fund).map(Number),
  },
  {
    id: 'fund-use',
    label: 'Использование Нацфонда',
    short: 'Использование',
    group: 'fund',
    years: Object.keys(finance.fund).map(Number),
  },
  {
    id: 'fund-monthly',
    label: 'Трансферты по месяцам',
    short: 'Трансферты',
    group: 'fund',
    years: finance.monthly.map((row) => row.year),
  },
]
