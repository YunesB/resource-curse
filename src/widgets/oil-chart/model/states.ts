import type { PeriodId } from '@/entities/resource-curse'

export type OilChartState =
  'blank' | 'brent' | 'kzt' | 'figures' | 'events' | 'scatter' | 'p1' | 'p2'

type Callout = { series: 'brent' | 'kzt'; year: number; below?: boolean }

export type StateSpec = {
  /** Years along the x axis, or Brent along it (each year becomes a point). */
  mode: 'time' | 'scatter'
  /** One Brent panel, or Brent over the tenge with a shared year axis. */
  panels: 'brent' | 'both'
  brent: boolean
  kzt: boolean
  dim?: boolean
  markers?: boolean
  emph?: PeriodId
  callouts?: Callout[]
}

export const STATES: Record<OilChartState, StateSpec> = {
  blank: { mode: 'time', panels: 'brent', brent: false, kzt: false },
  brent: {
    mode: 'time',
    panels: 'brent',
    brent: true,
    kzt: false,
    callouts: [
      { series: 'brent', year: 2014 },
      { series: 'brent', year: 2016, below: true },
    ],
  },
  kzt: {
    mode: 'time',
    panels: 'both',
    brent: true,
    kzt: true,
    callouts: [
      { series: 'kzt', year: 2013, below: true },
      { series: 'kzt', year: 2016 },
    ],
  },
  figures: { mode: 'time', panels: 'both', brent: true, kzt: true, dim: true },
  events: { mode: 'time', panels: 'both', brent: true, kzt: true, markers: true },
  scatter: { mode: 'scatter', panels: 'both', brent: false, kzt: true },
  p1: { mode: 'scatter', panels: 'both', brent: false, kzt: true, emph: 'p1' },
  p2: { mode: 'scatter', panels: 'both', brent: false, kzt: true, emph: 'p2' },
}

export const DESCRIBE: Record<OilChartState, string> = {
  blank: 'График цены нефти и курса тенге',
  brent: 'Цена нефти Brent по годам, 2006–2025',
  kzt: 'Цена нефти и курс тенге по годам: две панели с общей шкалой лет',
  figures: 'Цена нефти и курс тенге по годам',
  events: 'Цена нефти и курс тенге по годам, отмечены события 2016, 2022 и 2025 годов',
  scatter:
    'Точечная диаграмма: каждый год — точка, по горизонтали цена нефти, по вертикали курс тенге',
  p1: 'Точечная диаграмма, выделены 2006–2016 годы',
  p2: 'Точечная диаграмма, выделены 2016–2025 годы',
}
