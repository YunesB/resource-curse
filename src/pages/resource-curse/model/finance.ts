import finance from '@/shared/data/finance.json'
import { formatNumber as fmt } from '@/shared/lib/format'

const { revenue, fund, state, consolidated, balance } = finance
const years = [2023, 2024, 2025] as const
const gap = balance[2025]

export type FiscalState = 'income' | 'flows' | 'gap' | 'taxes'

type Panel = {
  heading: string
  unit: string
  labels: string[]
  stacked: boolean
  rows: { name: string; values: number[]; note: string }[]
}

export const FISCAL: Record<FiscalState, Panel> = {
  income: {
    heading: 'Доходы республиканского бюджета',
    unit: 'Доля в доходах с учётом трансфертов, %',
    labels: ['Из Нацфонда', 'Остальные доходы'],
    stacked: true,
    rows: ([2024, 2025] as const).map((year) => ({
      name: String(year),
      values: [revenue[year].fund_share_pct, 100 - revenue[year].fund_share_pct],
      note: `${fmt(fund[year].transfers)} из ${fmt(revenue[year].revenue_incl_transfers, 1)} млрд ₸`,
    })),
  },
  flows: {
    heading: 'Переводы из Нацфонда в бюджет',
    unit: 'Трансферты за год, млрд ₸',
    labels: ['Гарантированный', 'Целевой'],
    stacked: true,
    rows: years.map((year) => ({
      name: String(year),
      values: [fund[year].guaranteed, fund[year].targeted],
      note: `всего ${fmt(fund[year].transfers)} млрд ₸`,
    })),
  },
  gap: {
    heading: 'Ненефтяной дефицит в 2025 году',
    unit: 'Республиканский бюджет, млрд ₸',
    labels: ['Нацфонд', 'Пошлина на экспорт сырой нефти', 'Общий дефицит'],
    stacked: true,
    rows: [
      {
        name: 'Всего',
        values: [fund[2025].transfers, state[2025].crude_export_duty, -gap.overall_balance],
        note: `${fmt(-gap.non_oil_balance, 1)} млрд ₸ · ${fmt(-gap.non_oil_balance_pct_gdp, 1)}% ВВП`,
      },
    ],
  },
  taxes: {
    heading: 'Ненефтяные налоги',
    unit: 'Консолидированный бюджет, %',
    labels: ['Доля во всех налогах', 'Отношение к ВВП'],
    stacked: false,
    rows: years.map((year) => ({
      name: String(year),
      values: [consolidated[year].nonoil_share_pct, consolidated[year].nonoil_gdp_pct],
      note: `${fmt(consolidated[year].nonoil_tax, 1)} млрд ₸`,
    })),
  },
}
