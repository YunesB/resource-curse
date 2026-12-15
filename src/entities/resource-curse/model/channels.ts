export type ChannelId = 'economy' | 'tax' | 'institutions'

export const CHANNEL_NAME: Record<ChannelId, string> = {
  economy: 'Экономика',
  tax: 'Налоги и бюджет',
  institutions: 'Институты',
}

/** Editorial grouping. Directional hypotheses are recorded separately in the indicators CSV. */
export const INDICATOR_CHANNEL: Record<string, ChannelId> = {
  gdp: 'economy',
  growth: 'economy',
  gdppc: 'economy',
  kzt: 'economy',
  fdi: 'economy',
  infl: 'economy',
  wages: 'economy',
  exp: 'economy',
  imp: 'economy',
  res: 'economy',
  tax: 'tax',
  pit: 'tax',
  debt: 'tax',
  mil: 'tax',
  cpi: 'institutions',
}
