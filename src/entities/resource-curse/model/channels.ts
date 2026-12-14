export type ChannelId = 'economy' | 'tax' | 'institutions'

export const CHANNEL_NAME: Record<ChannelId, string> = {
  economy: 'Экономика',
  tax: 'Налоги и подотчётность',
  institutions: 'Институты',
}
