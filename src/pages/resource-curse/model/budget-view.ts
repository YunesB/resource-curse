import { createContext, type Dispatch, type SetStateAction } from 'react'
import { COVERAGE_ROWS, DEFAULT_OMISSION, type Omission } from '@/widgets/data-coverage'
import type { FUND_YEARS, INCOME_YEARS } from './finance'

export type BudgetView = {
  income: (typeof INCOME_YEARS)[number]
  balance: (typeof FUND_YEARS)[number]
  monthly: boolean
  transferYear: number
  relativeToGDP: boolean
  pitAmount: boolean
  coverage: number
  omission: Omission
}

export const defaultBudgetView: BudgetView = {
  income: 2025,
  balance: 2025,
  monthly: false,
  transferYear: 2025,
  relativeToGDP: false,
  pitAmount: false,
  coverage: COVERAGE_ROWS.findIndex((row) => row.id === 'tax'),
  omission: DEFAULT_OMISSION,
}

export const BudgetView = createContext<[BudgetView, Dispatch<SetStateAction<BudgetView>>] | null>(
  null,
)
