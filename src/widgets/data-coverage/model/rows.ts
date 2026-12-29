import {
  CARD_INDICATORS,
  INDICATOR_CHANNEL,
  brentYears,
  kazYears,
  methodLink,
  shiftLabel,
  shortLabel,
  withoutEachYear,
  type ChannelId,
} from '@/entities/resource-curse'

import finance from '@/shared/data/finance.json'

export type CoverageGroup = 'oil' | ChannelId | 'fund'

export type CoverageRow = {
  id: string
  label: string
  short: string
  comparison?: string
  group: CoverageGroup
  /** Years with a value for Kazakhstan, 2006–2025. */
  years: number[]
  /** Why a row has no years at all. */
  missing?: string
}

const CHANNELS: ChannelId[] = ['economy', 'tax', 'institutions']

const shortLabels: Record<string, string> = {
  gdppc: 'ВВП на человека',
  exp: 'Выручка',
}
const sourceLabels: Record<string, string> = {
  growth: 'Темп роста реального ВВП, %',
  infl: 'Годовая инфляция, %',
  tax: 'Все налоги центрального правительства, % ВВП',
  gdppc: shortLabels.gdppc,
}

/** Observations in the current release. Annual totals and monthly transfers are distinct. */
export const COVERAGE_ROWS: CoverageRow[] = [
  {
    id: 'brent',
    label: 'Цена нефти Brent',
    short: 'Brent',
    group: 'oil',
    years: brentYears,
  },
  ...CHANNELS.flatMap((channel) =>
    CARD_INDICATORS.filter((i) => INDICATOR_CHANNEL[i.id] === channel).map((ind) => {
      const years = kazYears(ind.id)
      return {
        id: ind.id,
        label: sourceLabels[ind.id] ?? ind.label,
        short: shortLabels[ind.id] ?? shortLabel(ind, 'changes'),
        comparison: ind.id === 'cpi' ? ind.label : shiftLabel(ind),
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

// Only the selected pair of changes drops out. The next pair retains its original base.
export const OMISSION_ROWS = COVERAGE_ROWS.flatMap(({ id, comparison, short }) => {
  if (!comparison) return []
  const full = methodLink(id, 'changes-p2')
  if (full.r === null) return []
  const tests = withoutEachYear(id, 'changes-p2').map(({ year, link }) => ({
    year,
    link,
    changed: link.strength !== null && full.strength !== link.strength,
  }))
  const changed = tests.filter((test) => test.changed).map((test) => test.year)
  return [{ id, comparison, short, full, tests, changed }]
})

// When a shorter series lacks the selected year, show the same fallback in the plot and text.
export function pickOmission(index: number, year: number) {
  const row = OMISSION_ROWS[index]
  const test =
    row.tests.find((t) => t.year === year) ?? row.tests.find((t) => t.changed) ?? row.tests[0]
  return { index, row, test }
}

export type Omission = ReturnType<typeof pickOmission>
export const DEFAULT_OMISSION = pickOmission(
  OMISSION_ROWS.findIndex((row) => row.id === 'imp'),
  2020,
)
