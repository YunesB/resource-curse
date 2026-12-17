export type OilChartState = 'pair' | 'scatter' | 'p1' | 'p2' | 'changes-p1' | 'changes-p2'

// The cover and chapter 1 must share the same target for the last frame of the core.
export const STATES = {
  brent: { panels: 'brent' },
  kzt: { panels: 'both' },
} as const
export type StateSpec = (typeof STATES)[keyof typeof STATES]
