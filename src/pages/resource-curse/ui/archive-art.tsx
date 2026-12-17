import { useId, type ReactNode } from 'react'
import { OIL_POINTS } from '@/entities/resource-curse'
import './archive-art.css'

// All engraving uses the same 260 × 170 plate. Its front lip is projected
// separately so its vertical thickness does not shear with the surface.
const plane = 'matrix(1 -.34 .96 .56 29 106)'
const lip = 'M34 106 Q34 109 40 112 L180 194 Q192 201 204 197 L441 117 Q447 115 447 112'
const face = lip + ' Q447 109 441 106 L301 24 Q289 17 277 21 L40 101 Q34 103 34 106Z'
const wall = (depth: number) =>
  `${lip} v${depth} q0 3 -6 5 l-237 80 q-12 4 -24 -3 l-140 -82 q-6 -3 -6 -6Z`

const ticks = Array.from({ length: 51 }, (_, i) => `M${88 + i * 2.9} 151v-${i % 5 ? 5 : 11}`).join(
  '',
)
const slots = Array.from({ length: 13 }, (_, i) => `M21 ${26 + i * 10}h11`).join('')
const perforations = Array.from({ length: 46 }, (_, i) => `M${32 + i * 4.4} 154v-6`).join('')

// The raised profile follows the annual Brent prices used in the story.
const peak = Math.max(...OIL_POINTS.map((p) => p.brent))
const points = OIL_POINTS.map(({ year, brent }, i) => ({
  year,
  x: (212 * i) / (OIL_POINTS.length - 1),
  y: (-74 * brent) / peak,
}))
const ridge = points.map(({ x, y }) => `${x},${y}`).join(' ')

export function ArchiveArt() {
  const id = useId()
  const paint = (name: string) => `url(#${id}-${name})`

  function plate(drop: number, depth: number, material: string, edge: string, detail: ReactNode) {
    return (
      <g transform={`translate(0 ${drop})`}>
        <path d={wall(depth)} fill={edge} />
        <path d={wall(depth)} fill={paint('bevel')} />
        <path
          d={lip}
          stroke={edge}
          transform={`translate(0 ${depth})`}
          fill="none"
          strokeOpacity=".65"
        />
        <path d={face} stroke={edge} fill={paint(material)} />
        <g transform={plane} color={edge}>
          <rect
            x="7"
            y="7"
            width="246"
            height="156"
            rx="7"
            stroke="currentColor"
            strokeOpacity=".46"
            fill="none"
          />
          {detail}
        </g>
        <path d={face} fill={paint('reflection')} />
        <path d={lip} stroke="#fff" strokeOpacity=".48" fill="none" />
      </g>
    )
  }

  return (
    <svg className="archive-art" viewBox="0 0 480 330" width="100%" aria-hidden="true">
      <defs>
        <linearGradient id={id + '-bevel'}>
          <stop stopColor="#0a1014" stopOpacity=".8" />
          <stop offset=".012" stopColor="#fff" stopOpacity=".6" />
          <stop offset=".06" stopColor="#10151a" stopOpacity=".45" />
          <stop offset=".24" stopColor="#10151a" stopOpacity=".88" />
          <stop offset=".37" stopColor="#10151a" stopOpacity=".32" />
          <stop offset=".382" stopColor="#fff" stopOpacity=".92" />
          <stop offset=".396" stopColor="#14100b" stopOpacity=".62" />
          <stop offset=".48" stopColor="#10151a" stopOpacity=".83" />
          <stop offset=".69" stopColor="#151515" stopOpacity=".2" />
          <stop offset=".91" stopColor="#10151a" stopOpacity=".72" />
          <stop offset=".99" stopColor="#fff" stopOpacity=".46" />
          <stop offset="1" stopColor="#0a1014" stopOpacity=".85" />
        </linearGradient>
        <linearGradient id={id + '-reflection'} x1="0" y1=".28" x2="1" y2=".54">
          <stop stopColor="#fffaeb" stopOpacity=".54" />
          <stop offset=".18" stopColor="#fffaeb" stopOpacity="0" />
          <stop offset=".43" stopColor="#fffaeb" stopOpacity=".12" />
          <stop offset=".435" stopColor="#fffaeb" stopOpacity=".02" />
          <stop offset=".72" stopColor="#fffaeb" stopOpacity="0" />
          <stop offset=".97" stopColor="#fffaeb" stopOpacity=".33" />
        </linearGradient>
        <radialGradient id={id + '-steel'} cx=".49" cy=".28" r=".75">
          <stop stopColor="#090d10" />
          <stop offset=".66" stopColor="#141b1f" />
          <stop offset=".91" stopColor="#38464c" />
          <stop offset="1" stopColor="#162428" />
        </radialGradient>
        <radialGradient id={id + '-glass'} cx=".42" cy=".29" r=".73">
          <stop stopColor="#09191d" />
          <stop offset=".63" stopColor="#0b3a3c" stopOpacity=".84" />
          <stop offset=".9" stopColor="#45988b" stopOpacity=".8" />
          <stop offset="1" stopColor="#8cead2" />
        </radialGradient>
        <linearGradient id={id + '-gold'} x1=".18" y1=".02" x2=".68" y2="1">
          <stop stopColor="#6e4c29" />
          <stop offset=".18" stopColor="#29201a" />
          <stop offset=".52" stopColor="#47270a" stopOpacity=".87" />
          <stop offset=".78" stopColor="#af6519" stopOpacity=".84" />
          <stop offset="1" stopColor="#ffe1a0" />
        </linearGradient>
        <linearGradient id={id + '-relief'} x2="0" y2="1">
          <stop stopColor="#fff9cd" />
          <stop offset=".15" stopColor="#ffc459" />
          <stop offset=".54" stopColor="#ff961d" stopOpacity=".67" />
          <stop offset="1" stopColor="#e77200" stopOpacity=".12" />
        </linearGradient>
        <radialGradient id={id + '-shadow'}>
          <stop stopOpacity=".92" />
          <stop offset=".58" stopOpacity=".77" />
          <stop offset="1" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + '-glow'}>
          <stop stopColor="#ffbd57" stopOpacity=".6" />
          <stop offset="1" stopColor="#ff911e" stopOpacity="0" />
        </radialGradient>
        <pattern id={id + '-grid'} width="14" height="14" patternUnits="userSpaceOnUse">
          <path d="M14 0H0V14" fill="none" stroke="#fff" strokeOpacity=".42" />
        </pattern>
      </defs>
      <ellipse cx="240" cy="240" rx="235" ry="90" fill={paint('shadow')} />
      <path d="M34 107V210 M447 113V217" stroke="#ccd8de" strokeDasharray="2 5" opacity=".38" />
      {plate(
        100,
        10,
        'steel',
        '#7d939d',
        <>
          <path d={slots} stroke="#10181c" strokeWidth="4" strokeLinecap="round" />
          <path d={perforations} stroke="#11181d" strokeWidth="2.4" />
        </>,
      )}
      <g className="archive-art-glass">
        {plate(
          72,
          5,
          'glass',
          '#7edfc3',
          <>
            <rect x="14" y="14" width="232" height="140" fill={paint('grid')} />
            <path d={slots} stroke="#aeffe7" strokeWidth="3" strokeLinecap="round" />
            <path
              d="M39 144H231 M39 137H164"
              stroke="#aeffe7"
              strokeWidth="2"
              strokeDasharray="16 3"
            />
          </>,
        )}
      </g>
      <g className="archive-art-steel">
        {plate(
          42,
          7,
          'steel',
          '#afbec1',
          <>
            <path d={slots} stroke="#b4ced1" strokeWidth="5" strokeLinecap="round" />
            <path
              d={slots}
              transform="translate(0 -1)"
              stroke="#090f13"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M45 134H237 M45 125H193 M45 116H227"
              stroke="#aab3b5"
              strokeDasharray="17 4"
              strokeWidth="4"
              opacity=".5"
            />
            <path d={perforations} stroke="#a5dfcf" strokeWidth="2" />
          </>,
        )}
      </g>
      <g className="archive-art-gold">
        <ellipse cx="240" cy="116" rx="240" ry="116" fill={paint('glow')} opacity=".75" />
        {plate(
          0,
          6,
          'gold',
          '#ffcd7e',
          <>
            <rect x="14" y="14" width="232" height="112" fill={paint('grid')} />
            <path d="M18 18H242V128H18Z" fill="none" stroke="#ffe5b7" opacity=".57" />
            <path d={ticks} stroke="#fff1c5" strokeWidth="1.6" />
            <text x="24" y="154" className="display" fontSize="24" fontWeight="670" fill="#fff2cb">
              CSV
            </text>
          </>,
        )}
        <g transform="matrix(1 -.34 0 1 162.44 161.68)" strokeLinejoin="round">
          <path d={`M0 0 L${ridge} L212 0Z`} fill={paint('relief')} stroke="#ffe296" />
          <polyline points={ridge} fill="none" stroke="#ffbe51" strokeWidth="8" opacity=".25" />
          <polyline points={ridge} fill="none" stroke="#fff5cb" strokeWidth="2.6" />
          {points.map(({ year, x, y }) => (
            <g key={year}>
              <path d={`M${x} ${y}V0`} stroke="#fff1b8" opacity=".55" />
              <circle cx={x} cy={y} r="2.7" fill="#fffbe4" />
            </g>
          ))}
        </g>
      </g>
    </svg>
  )
}
