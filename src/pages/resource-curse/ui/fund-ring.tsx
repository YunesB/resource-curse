import { useId } from 'react'

// Orthographic projection of a circular scale. Angles are proportional to the
// underlying fraction, including when the number in the centre is rounded.
const outer = 182
const inner = 120
const depth = 38

function point(radius: number, degrees: number, drop = 0) {
  const angle = (degrees * Math.PI) / 180
  return `${radius * Math.cos(angle)} ${radius * Math.sin(angle) + drop}`
}
function arc(radius: number, from: number, to: number, drop = 0) {
  return `A${radius} ${radius} 0 ${Math.abs(to - from) > 180 ? 1 : 0} ${to > from ? 1 : 0} ${point(radius, to, drop)}`
}
function face(angle: number) {
  return `M${point(outer, 0)}${arc(outer, 0, angle)} L${point(inner, angle)}${arc(inner, angle, 0)}Z`
}
function wall(radius: number, from: number, to: number) {
  return `M${point(radius, from)}${arc(radius, from, to)} L${point(radius, to, depth)}${arc(radius, to, from, depth)}Z`
}
const ticks = Array.from(
  { length: 100 },
  (_, i) => `M${point(outer - 4, i * 3.6)}L${point(outer - (i % 5 ? 10 : 19), i * 3.6)}`,
).join('')
const ribs = Array.from(
  { length: 149 },
  (_, i) => `M${point(outer, (i + 1) * 1.2, 5)}v${depth - 11}`,
).join('')
const front = wall(outer, 0, 180)
const back = wall(inner, 180, 360)
const surface = face(359.999)

type Props = { fraction: number; value: string; caption?: string }
export function FundRing({ fraction, value, caption }: Props) {
  const id = useId()
  const angle = Math.min(359.999, 360 * fraction)
  const paint = (key: string) => `url(#${id}-${key})`
  return (
    <svg viewBox="0 0 420 380" className="fund-ring" aria-hidden="true">
      <defs>
        <linearGradient id={id + '-wall'}>
          <stop stopColor="#000" stopOpacity=".88" />
          <stop offset=".03" stopColor="#080909" stopOpacity=".65" />
          <stop offset=".14" stopColor="#fff" stopOpacity=".36" />
          <stop offset=".28" stopColor="#080a0b" stopOpacity=".5" />
          <stop offset=".55" stopColor="#080a0b" stopOpacity=".83" />
          <stop offset=".71" stopColor="#170d09" stopOpacity=".41" />
          <stop offset=".865" stopColor="#fff" stopOpacity=".2" />
          <stop offset=".98" stopColor="#180d06" stopOpacity=".75" />
          <stop offset="1" stopColor="#fff" stopOpacity=".18" />
        </linearGradient>
        <linearGradient id={id + '-steel'} x2=".8" y2=".85">
          <stop stopColor="#182027" />
          <stop offset=".2" stopColor="#374149" />
          <stop offset=".37" stopColor="#141a1f" />
          <stop offset=".65" stopColor="#3d494f" />
          <stop offset=".96" stopColor="#161a1d" />
        </linearGradient>
        <linearGradient id={id + '-shine'} x1="0" y1=".3" x2=".8" y2=".9">
          <stop stopColor="#fff" stopOpacity=".3" />
          <stop offset=".19" stopColor="#412b08" stopOpacity=".28" />
          <stop offset=".42" stopColor="#fff" stopOpacity=".1" />
          <stop offset=".7" stopColor="#fff" stopOpacity=".51" />
          <stop offset="1" stopColor="#291808" stopOpacity=".39" />
        </linearGradient>
        <radialGradient id={id + '-shadow'}>
          <stop stopColor="#000" stopOpacity=".95" />
          <stop offset=".78" stopColor="#000" stopOpacity=".7" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + '-bevel'}>
          <stop offset=".66" stopColor="#000" stopOpacity=".51" />
          <stop offset=".68" stopColor="#fff" stopOpacity=".08" />
          <stop offset=".87" stopColor="#fff" stopOpacity="0" />
          <stop offset=".98" stopColor="#000" stopOpacity=".22" />
          <stop offset="1" stopColor="#fff" stopOpacity=".38" />
        </radialGradient>
      </defs>
      <g transform="translate(210 168) scale(1 .82)">
        <ellipse cy="45" rx="210" ry="207" fill={paint('shadow')} />
        <ellipse
          cy="36"
          rx={outer + 3}
          ry={outer + 3}
          fill="#060909"
          stroke="#646e71"
          strokeOpacity=".42"
        />
        <path d={back} fill="#263035" />
        {angle > 180 && <path d={wall(inner, 180, angle)} fill="currentColor" />}
        <path d={back} fill={paint('wall')} opacity=".72" />
        <path d={front} fill="#344149" />
        <path d={wall(outer, 0, Math.min(angle, 180))} fill="currentColor" />
        <path d={front} fill={paint('wall')} />
        <path d={ribs} stroke="black" strokeOpacity=".32" strokeWidth="1.3" />
        <path
          d={`M${point(outer, 0, depth - 4)}${arc(outer, 0, 180, depth - 4)}`}
          fill="none"
          stroke="#fff"
          strokeOpacity=".32"
        />
        <path d={surface} fill={paint('steel')} />
        <g className="fund-fill" key={value}>
          <path d={face(angle)} fill="currentColor" stroke="currentColor" strokeWidth="1.5" />
          <path d={face(angle)} fill={paint('shine')} />
        </g>
        <path d={surface} fill={paint('bevel')} />
        <g fill="none" stroke="#fff">
          {[121, 125, 130, 153, 179, 182].map((r, i) => (
            <circle key={r} r={r} opacity={i % 2 ? 0.15 : 0.33} />
          ))}
          <circle r="199" opacity=".12" strokeDasharray="1 6" />
          <circle r="194" opacity=".1" />
        </g>
        <path d={ticks} stroke="#070b0d" strokeWidth="2.4" opacity=".68" />
        <path d={ticks} stroke="#fff" strokeWidth="1.4" opacity=".48" transform="rotate(.7)" />
        <path
          d={`M${point(inner, 0)}H${outer}M${point(inner, angle)}L${point(outer, angle)}`}
          stroke="#111517"
          strokeWidth="2.4"
        />
        <circle
          r="4.5"
          cx={136 * Math.cos((angle * Math.PI) / 180)}
          cy={136 * Math.sin((angle * Math.PI) / 180)}
          fill="#fff"
        />
      </g>
      <g className="display" textAnchor="middle">
        <text
          x="210"
          y={caption ? 187 : 199}
          fill="var(--ink)"
          fontSize={caption ? 60 : 69}
          fontWeight="580"
          letterSpacing="-3.5"
        >
          {value}
        </text>
        {caption && (
          <text x="210" y="218" fill="currentColor" fontSize="16" letterSpacing=".5">
            {caption}
          </text>
        )}
      </g>
    </svg>
  )
}
