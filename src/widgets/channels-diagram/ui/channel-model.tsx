import { memo, useId } from 'react'
import type { ChannelId } from '@/entities/resource-curse'

const colors = {
  economy: ['#e0f6ff', '#85c8ff', '#448fcd', '#254c73', '#132940'],
  tax: ['#dbfff4', '#7edfc3', '#3f9f8a', '#205c55', '#113632'],
  institutions: ['#f7eaff', '#d0adff', '#a074db', '#594580', '#302448'],
}
const graphite = '#101923'

type Material = {
  light: string
  edge: string
  mid: string
  shade: string
  dark: string
  metal: string
  roof: string
  wall: string
  glass: string
}

function Factory({ light, edge, mid, shade, dark, metal, roof, wall, glass }: Material) {
  return (
    <>
      {/* Two tapered flues behind the sawtooth roof. */}
      {['translate(102 7)', 'translate(130 21) scale(.8)'].map((transform) => (
        <g key={transform} transform={transform}>
          <path d="M-8 0H8L11 54H-11Z" fill={metal} stroke={mid} />
          {[9, 21].map((y) => (
            <path
              key={y}
              transform={`translate(0 ${y})`}
              d="M-9-1Q0 4 9-1V5Q0 10-9 5Z"
              fill={dark}
              stroke={edge}
              strokeWidth=".7"
            />
          ))}
          <path d="M-10 0H10V4Q0 10-10 4Z" fill={metal} stroke={shade} />
          <ellipse rx="10" ry="3.2" fill={dark} stroke={edge} strokeWidth="1.6" />
          <ellipse rx="6.6" ry="1.6" fill={graphite} />
        </g>
      ))}

      {[0, 32, 64].map((x) => (
        <g key={x} transform={`translate(${9 + x} ${42 + x * 0.24})`}>
          <path d="M0 0L46-21L78 1.7L32 22.7Z" fill={roof} stroke={mid} />
          <path d="M8 5.7L54-15.3M16 11.4L62-9.6M24 17L70-4" stroke={shade} />
          <path d="M32 22.7L78 1.7" stroke={dark} strokeWidth="3" />
          <path d="M0 0L46-21" stroke={edge} strokeWidth="2.2" fill="none" />
        </g>
      ))}

      {/* Facade and end wall share a corner at (105,115). */}
      <g transform="matrix(1 .24 0 1 9 92)">
        <path d="M0 0V-50L32-35V-50L64-35V-50L96-35V0Z" fill={wall} stroke={mid} />
        <path d="M0-6H96V0H0Z" fill={dark} />
        <path d="M0-6H96M0-33H96" stroke={mid} />
        {[0, 32, 64].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path d="M0-50L32-35" stroke={light} strokeWidth="1.8" />
            <path d="M2-45L23-35H2Z" fill={dark} />
            <path d="M5-40V-36M10-38V-36" stroke={edge} strokeWidth="2" />
            <path d="M2-32V-6" stroke={mid} strokeWidth="2" />
            <path d="M5-29H30V-17H5Z" fill={graphite} />
            <path d="M6-27H29V-18H6Z" fill={glass} />
            <path d="M13-28V-17M21-28V-17" stroke={dark} strokeWidth="2" />
            <path d="M6-12H20M6-9H20" stroke={dark} strokeWidth="1.5" />
          </g>
        ))}
      </g>
      <g transform="matrix(1 -.46 0 1 105 115)">
        <path d="M0 0V-35H46V0Z" fill={dark} stroke={shade} />
        <path d="M1-32H44M1-6H44M39-32V-6M6-32V-6" stroke={shade} strokeWidth="2" />
        <path d="M11 0V-25H35V0" fill={graphite} stroke={mid} />
        <path d="M13-22H33V-10H13Z" fill={shade} />
        <path d="M13-18H33M13-14H33" stroke={dark} strokeWidth="2" />
        <path d="M12-27H34" stroke={edge} strokeWidth="2" />
      </g>
      <path d="M9 92L105 115L151 94" stroke={mid} fill="none" />
    </>
  )
}

function Treasury({ light, edge, mid, shade, dark, metal, roof, wall, glass }: Material) {
  return (
    <>
      {/* Receding steps below the portico. */}
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${10 + i * 2.5} ${97 - i * 5}) scale(${1 - i * 0.035} 1)`}>
          <path d="M0-5L40-23L140-6L100 12Z" fill={roof} stroke={mid} />
          <path d="M0-5L100 12V17L0 0Z" fill={wall} />
          <path d="M100 12L140-6V-1L100 17Z" fill={dark} />
          <path d="M0-5L100 12L140-6" stroke={edge} strokeWidth="1.3" fill="none" />
        </g>
      ))}

      <g transform="matrix(1 -.44 0 1 105 113)">
        <path d="M0-15V-60H36V-15Z" fill={dark} stroke={mid} />
        {[5, 16, 27].map((x) => (
          <g key={x} transform={`translate(${x} -51)`}>
            <path d="M0 0H5V28H0Z" fill={graphite} />
            <path d="M1 1H4V26H1Z" fill={mid} />
          </g>
        ))}
        <path d="M1-20H36M1-56H36" stroke={mid} strokeWidth="2" />
      </g>
      <g transform="matrix(1 .17 0 1 10 97)">
        <path d="M6-15V-60H95V-15Z" fill={dark} />
        <path d="M6-52H95V-29L6-45Z" fill={graphite} />
        <path d="M43-15V-42H57V-15" fill={graphite} stroke={mid} strokeWidth="2" />
        <path d="M26-44H30V-27H26ZM70-44H74V-27H70Z" fill={glass} />
        {[17, 39, 61, 83].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path d="M-5-54H5L6-20H-6Z" fill={metal} />
            <path d="M-7-23H7V-19H-7ZM-7-55H7V-51H-7Z" fill={metal} stroke={shade} />
            <path d="M-9-59H9V-55H-9ZM-9-19H9V-15H-9Z" fill={wall} stroke={edge} />
            <path d="M-3-50L-4-24" stroke={light} strokeWidth="1.4" />
          </g>
        ))}
        <path d="M2-64H98V-59H2Z" fill={shade} stroke={edge} />
        <path d="M2-64L50-85L98-64Z" fill={wall} stroke={edge} strokeWidth="2.5" />
        <path d="M19-67L50-80L81-67Z" fill={dark} stroke={mid} />
        <circle cy="-72" cx="50" r="4.3" fill={glass} stroke={light} />
      </g>
      <path d="M108 49.7L144 33.7V38.7L108 54.7Z" fill={dark} stroke={mid} />
      <path d="M12 33.3L48 17.3L96 4.5L60 20.5Z" fill={shade} stroke={mid} />
      <path d="M60 20.5L96 4.5L144 33.7L108 49.7Z" fill={roof} stroke={edge} strokeWidth="1.5" />
      <path
        d="M69.6 26.3L105.6 10.3M79.2 32.2L115.2 16.2M88.8 38L124.8 22M98.4 43.9L134.4 27.9"
        stroke={shade}
      />
      <path d="M12 33.3L60 20.5L108 49.7" fill="none" stroke={light} strokeWidth="2.3" />
    </>
  )
}

function Scales({ light, edge, mid, shade, dark, metal, roof, wall, glass }: Material) {
  return (
    <>
      <path d="M51 99H109V105A29 10 0 0 1 51 105Z" fill={metal} stroke={mid} />
      <ellipse cx="80" cy="99" rx="29" ry="10" fill={wall} stroke={edge} strokeWidth="1.5" />
      <path d="M73 83Q72 94 60 97C60 106 100 106 100 97Q88 94 87 83Z" fill={metal} stroke={mid} />
      <ellipse cx="80" cy="84" rx="9" ry="3.5" fill={glass} />
      <path d="M74 84L76 26H84L86 84Q80 88 74 84Z" fill={metal} stroke={mid} />
      <path
        d="M72 35Q80 39 88 35V40Q80 45 72 40ZM72 78Q80 83 88 78V83Q80 88 72 83Z"
        fill={metal}
        stroke={edge}
      />
      <path d="M80 4Q94 18 80 24Q66 18 80 4Z" fill={metal} stroke={edge} />

      {/* The pans hang vertically from the two ends of the inclined beam. */}
      <path
        d="M28 22Q43 26 61 21L80 19L99 25Q117 34 132 31L132 36Q119 41 98 33L80 29L62 29Q41 34 28 27Z"
        fill={wall}
        stroke={mid}
        strokeWidth="1.5"
      />
      <path
        d="M28 22Q43 26 61 21L80 19L99 25Q117 34 132 31"
        fill="none"
        stroke={light}
        strokeWidth="2"
      />
      <circle cx="80" cy="25" r="10" fill={metal} stroke={edge} strokeWidth="1.5" />
      <circle cx="80" cy="25" r="6" fill={dark} stroke={shade} strokeWidth="2" />
      <circle cx="80" cy="25" r="3" fill={light} />
      {['translate(28 24)', 'translate(132 33)'].map((transform) => (
        <g key={transform} transform={transform}>
          <path d="M-22 43L0 0L22 43" fill="none" stroke={edge} strokeWidth="1.7" />
          <path d="M-23 43Q-19 58 0 58Q19 58 23 43Z" fill={metal} stroke={mid} />
          <ellipse cy="43" rx="23" ry="5.5" fill={roof} stroke={light} strokeWidth="1.5" />
          <ellipse cy="43" rx="18" ry="3" fill={dark} />
          <path d="M0 0V49" stroke={edge} strokeWidth="1.7" />
          <circle r="5" fill={glass} stroke={dark} strokeWidth="1.8" />
          <circle r="2.2" fill={dark} />
        </g>
      ))}
    </>
  )
}

const models = { economy: Factory, tax: Treasury, institutions: Scales }

export const ChannelModel = memo(function ChannelModel({ channel }: { channel: ChannelId }) {
  const id = useId()
  const [light, edge, mid, shade, dark] = colors[channel]
  const Model = models[channel]
  return (
    <svg viewBox="0 0 160 120" aria-hidden="true" strokeLinejoin="round">
      <defs>
        <linearGradient id={id + '-metal'}>
          <stop stopColor={shade} />
          <stop offset=".22" stopColor={edge} />
          <stop offset=".3" stopColor={light} />
          <stop offset=".55" stopColor={mid} />
          <stop offset=".85" stopColor={dark} />
          <stop offset="1" stopColor={mid} />
        </linearGradient>
        <linearGradient id={id + '-roof'} x2=".95" y2=".55">
          <stop stopColor={light} />
          <stop offset=".36" stopColor={mid} />
          <stop offset="1" stopColor={shade} />
        </linearGradient>
        <linearGradient id={id + '-wall'} x2=".3" y2="1">
          <stop stopColor={mid} />
          <stop offset=".6" stopColor={shade} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id={id + '-glass'} x2="0" y2="1">
          <stop stopColor={light} />
          <stop offset=".5" stopColor={edge} />
          <stop offset="1" stopColor={mid} />
        </linearGradient>
      </defs>
      <Model
        light={light}
        edge={edge}
        mid={mid}
        shade={shade}
        dark={dark}
        metal={`url(#${id}-metal)`}
        roof={`url(#${id}-roof)`}
        wall={`url(#${id}-wall)`}
        glass={`url(#${id}-glass)`}
      />
    </svg>
  )
})
