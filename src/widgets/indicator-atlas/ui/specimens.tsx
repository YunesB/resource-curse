import { useId, type CSSProperties } from 'react'
import {
  CHANNEL_NAME,
  ChannelMark,
  type ChannelId,
  type Indicator,
} from '@/entities/resource-curse'

/** Horizontal sections of a core. Draw from the floor up so the front rims occlude the glass behind. */
function Specimen({ items }: { items: Indicator[] }) {
  const id = useId()
  const count = items.length
  const top = 342 - (count - 1) * 24
  return (
    <svg className="ia-core" aria-hidden viewBox="0 0 240 420" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id + 'side'}>
          <stop stopColor="currentColor" />
          <stop offset=".02" stopColor="#091420" />
          <stop offset=".1" stopColor="currentColor" stopOpacity=".66" />
          <stop offset=".16" stopColor="currentColor" stopOpacity=".92" />
          <stop offset=".19" stopColor="white" stopOpacity=".98" />
          <stop offset=".215" stopColor="currentColor" />
          <stop offset=".35" stopColor="currentColor" stopOpacity=".3" />
          <stop offset=".55" stopColor="#101721" />
          <stop offset=".69" stopColor="currentColor" stopOpacity=".16" />
          <stop offset=".84" stopColor="#081320" />
          <stop offset=".93" stopColor="currentColor" stopOpacity=".66" />
          <stop offset=".97" stopColor="#0b1622" />
          <stop offset="1" stopColor="currentColor" />
        </linearGradient>
        <linearGradient id={id + 'lid'} x2=".86" y2=".46">
          <stop stopColor="#0c1620" />
          <stop offset=".28" stopColor="currentColor" stopOpacity=".36" />
          <stop offset=".41" stopColor="#f3ffff" stopOpacity=".65" />
          <stop offset=".64" stopColor="currentColor" stopOpacity=".34" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".06" />
        </linearGradient>
        <radialGradient id={id + 'halo'}>
          <stop stopColor="currentColor" stopOpacity=".4" />
          <stop offset=".68" stopColor="currentColor" stopOpacity=".14" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        <g id={id + 'disc'}>
          <ellipse rx="91" ry="27" fill="#0b131b" />
          <ellipse rx="91" ry="27" fill={`url(#${id}lid)`} />
          <path d="M-91 0a91 27 0 0 0 182 0v15a91 27 0 0 1-182 0Z" fill="#101b25" />
          <path d="M-91 0a91 27 0 0 0 182 0v15a91 27 0 0 1-182 0Z" fill={`url(#${id}side)`} />
          <g fill="none" stroke="currentColor">
            <ellipse rx="91" ry="27" strokeWidth="1.6" />
            <ellipse rx="84" ry="24" opacity=".78" />
            <ellipse rx="70" ry="19" opacity=".45" strokeDasharray="1 4" />
            <path d="M-91 15a91 27 0 0 0 182 0" opacity=".7" />
            <path d="M-91 11a91 27 0 0 0 182 0" opacity=".4" />
            <path d="M-91 1a91 27 0 0 0 182 0" stroke="white" opacity=".55" />
          </g>
        </g>
      </defs>
      <g transform="translate(120 0)">
        <ellipse cy="361" rx="120" ry="54" fill={`url(#${id}halo)`} />
        <g fill="none" stroke="currentColor">
          <ellipse cy="362" rx="107" ry="33" opacity=".32" />
          <ellipse cy="362" rx="117" ry="37" strokeDasharray="1 4" opacity=".5" />
          <path d={`M-103 359V${top}M103 359V${top}`} opacity=".36" strokeDasharray="2 5" />
        </g>
        {items.map((item, i) => (
          <g key={item.id} transform={`translate(0 ${342 - i * 24})`}>
            <path d="M-107 0h8M99 0h8" stroke="currentColor" opacity=".66" />
            <g className="ia-layer" style={{ '--lift': -(i + 1) * 3 + 'px' } as CSSProperties}>
              {item.signSupport === 'planned' ? (
                <g
                  stroke="currentColor"
                  strokeDasharray="7 5"
                  strokeWidth="3"
                  fill="none"
                  transform="translate(0 -15)"
                >
                  <ellipse rx="91" ry="27" />
                  <path d="M-91 0v15a91 27 0 0 0 182 0v-15" />
                </g>
              ) : (
                <use href={'#' + id + 'disc'} />
              )}
            </g>
          </g>
        ))}
        <g transform={`translate(0 ${top})`}>
          <g className="ia-layer" style={{ '--lift': -count * 3 + 'px' } as CSSProperties}>
            <path d="M0 -8V-54" stroke="currentColor" opacity=".75" />
            <circle cy="-8" r="4" fill="currentColor" stroke="#eefaff" />
            <ellipse cy="-8" rx="20" ry="6" fill="none" stroke="currentColor" />
            <text
              textAnchor="middle"
              className="display"
              y="-66"
              fontSize="68"
              fontWeight="530"
              fill="currentColor"
            >
              {count}
            </text>
          </g>
        </g>
      </g>
    </svg>
  )
}

type Props = {
  groups: { channel: ChannelId; items: Indicator[] }[]
  onSelect: (channel: ChannelId) => void
  onExport: () => void
}

export function Specimens({ groups, onSelect, onExport }: Props) {
  return (
    <div className="ia-overview">
      <div className="ia-specimens">
        {groups.map(({ channel, items }) => (
          <button
            type="button"
            key={channel}
            data-channel={channel}
            onClick={() => onSelect(channel)}
            aria-description={`Показателей — ${items.length}. Перейти к показателям`}
          >
            <Specimen items={items} />
            <span>
              <ChannelMark channel={channel} />
              {channel === 'tax' ? 'Бюджет' : CHANNEL_NAME[channel]}
            </span>
          </button>
        ))}
      </div>
      <p className="ia-key">
        <i aria-hidden /> Есть данные <i aria-hidden /> Не хватает данных по годам
      </p>
      <div className="ia-shortcuts">
        <button type="button" className="link" onClick={onExport} aria-haspopup="dialog">
          Пример с экспортом
        </button>
        <a className="link" href="#indicators-signs">
          Сразу к гипотезам →
        </a>
      </div>
    </div>
  )
}
