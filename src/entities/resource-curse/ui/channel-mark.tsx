import { CHANNEL_NAME, type ChannelId } from '../model/channels'

/**
 * Each channel of the resource curse has a shape, so a chart can say which
 * channel it tests without adding another colour.
 */
export function ChannelMark({ channel, size = 12 }: { channel: ChannelId; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      className="inline-block shrink-0 align-[-0.05em]"
      role="img"
      aria-label={CHANNEL_NAME[channel]}
    >
      {channel === 'economy' && <circle cx={6} cy={6} r={5} fill="currentColor" />}
      {channel === 'tax' && (
        <rect x={1.25} y={1.25} width={9.5} height={9.5} rx={1} fill="currentColor" />
      )}
      {channel === 'institutions' && <path d="M6 0.8 11.2 10.6H0.8Z" fill="currentColor" />}
    </svg>
  )
}
