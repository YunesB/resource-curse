import type { PeriodId } from '@/entities/resource-curse'

export type OilChartState =
  'blank' | 'brent' | 'kzt' | 'pair' | 'scatter' | 'p1' | 'p2' | 'changes-p1' | 'changes-p2'

export type StateSpec = {
  /** Years along x; or Brent along x with each year a point (levels); or both as yearly changes. */
  mode: 'time' | 'levels' | 'changes'
  /** One Brent panel, or Brent over the tenge with a shared year axis. */
  panels: 'brent' | 'both'
  brent: boolean
  kzt: boolean
  emph?: PeriodId
}

const both = { panels: 'both', brent: true, kzt: true } as const
const points = { panels: 'both', brent: false, kzt: true } as const

export const STATES: Record<OilChartState, StateSpec> = {
  blank: { mode: 'time', panels: 'brent', brent: false, kzt: false },
  brent: { mode: 'time', panels: 'brent', brent: true, kzt: false },
  kzt: { mode: 'time', ...both },
  pair: { mode: 'time', ...both },
  scatter: { mode: 'levels', ...points },
  p1: { mode: 'levels', ...points, emph: 'p1' },
  p2: { mode: 'levels', ...points, emph: 'p2' },
  'changes-p1': { mode: 'changes', ...points, emph: 'p1' },
  'changes-p2': { mode: 'changes', ...points, emph: 'p2' },
}

export const DESCRIBE: Record<OilChartState, string> = {
  blank: 'График цены нефти и курса тенге',
  brent: 'Цена нефти Brent по годам, 2006–2025',
  kzt: 'Цена нефти и курс тенге по годам: две панели с общей шкалой лет',
  pair: 'Цена нефти и курс тенге по годам: две панели с общей шкалой лет',
  scatter:
    'Точечная диаграмма: каждый год — точка, по горизонтали цена нефти, по вертикали курс тенге',
  p1: 'Точечная диаграмма цены нефти и курса тенге, выделены 2006–2016 годы',
  p2: 'Точечная диаграмма цены нефти и курса тенге, выделены 2016–2025 годы',
  'changes-p1':
    'Точечная диаграмма изменений за год: по горизонтали цена нефти, по вертикали курс тенге, выделены 2007–2016 годы',
  'changes-p2':
    'Точечная диаграмма изменений за год: по горизонтали цена нефти, по вертикали курс тенге, выделены 2017–2025 годы',
}
