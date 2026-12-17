import { CARD_INDICATORS } from './data.ts'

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

/** The atlas, data table and method comparison use the same membership. */
const CHANNELS: ChannelId[] = ['economy', 'tax', 'institutions']
export const INDICATOR_GROUPS = CHANNELS.map((channel) => ({
  channel,
  members: CARD_INDICATORS.filter((i) => INDICATOR_CHANNEL[i.id] === channel),
}))
export const BY_CHANNEL = INDICATOR_GROUPS.flatMap(({ members }) => members)

/** The current data release has one hypothesis across both periods for each of these series. */
export const SIGN_HYPOTHESES = CARD_INDICATORS.filter((i) => i.signSupport === 'indirect').sort(
  (a, b) => b.sign.p1! - a.sign.p1!,
)
