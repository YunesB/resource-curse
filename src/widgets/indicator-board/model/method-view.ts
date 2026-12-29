import { createContext, type Dispatch, type SetStateAction } from 'react'
import {
  methodLink,
  shiftLabel,
  withoutEachYear,
  type Indicator,
  type Link,
  type MethodId,
  type Mode,
  type PeriodId,
} from '@/entities/resource-curse'

// Keep earlier passages at the same height when a reader opens the next table.
export type MethodView = {
  period: PeriodId
  tables: Partial<Record<MethodId, boolean>>
  omit2015?: boolean
}
export const MethodView = createContext<[MethodView, Dispatch<SetStateAction<MethodView>>] | null>(
  null,
)

// Use the same names in the two counts. Only the changes column subtracts last year's rates.
export function methodLabel(ind: Indicator, mode?: Mode) {
  if (ind.id === 'cpi' || !ind.transform) return ind.label
  if (mode !== 'changes' && ind.id === 'growth') return 'Темп роста ВВП'
  if (mode !== 'changes' && ind.id === 'infl') return 'Инфляция'
  return shiftLabel(ind)
}

// The example, its explanation and the data drawer all need the same set of points.
const without2015 = withoutEachYear('gdppc', 'changes-p1').find((p) => p.year === 2015)!.link
export function incomeSample(method: MethodId, omit2015?: boolean) {
  return method === 'changes-p1' && omit2015 ? without2015 : methodLink('gdppc', method)
}

export function incomeSampleLabel(sample: Link) {
  const mode = sample.mode === 'changes' ? 'Годовые изменения' : 'Сами значения'
  return `${mode} · ${sample.label}${sample === without2015 ? ' без 2015-го' : ''}`
}
