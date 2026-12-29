import finance from '@/shared/data/finance.json'
import { formatNumber } from '@/shared/lib/format'

export const transferAmount = (value: number) =>
  formatNumber(value, Number.isInteger(value) ? 0 : 1)
export const trillions = (billions: number, digits = 2) => formatNumber(billions / 1000, digits)
export const MONTHS = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
]
export const FUND_YEARS = [2023, 2024, 2025] as const
export const INCOME_YEARS = [2024, 2025] as const

// Keep the annual and monthly publications separate. The monthly figures are rounded.
const annualTransfers = new Map<number, number>(
  FUND_YEARS.map((year) => [year, finance.fund[year].transfers]),
)
export const MONTHLY_TRANSFERS = finance.monthly.map(({ year, values }) => ({
  year,
  values,
  total: values.reduce((total, value) => total + value, 0),
  reportedTotal: annualTransfers.get(year),
}))
export const MONTHLY_MAX = Math.max(...MONTHLY_TRANSFERS.flatMap((row) => row.values))
export const ANNUAL_MAX = Math.max(...annualTransfers.values())

export function incomeParts(year: (typeof INCOME_YEARS)[number]) {
  const { revenue_incl_transfers: total, fund_share_pct: share } = finance.revenue[year]
  const fromFund = finance.fund[year].transfers
  return { total, share, fromFund, other: total - fromFund }
}
