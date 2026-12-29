import { useId } from 'react'
import './report-timeline.css'

const milestones = [
  { date: '31 декабря 2024', dateTime: '2024-12-31', label: 'Срок публикации' },
  {
    date: '14 марта 2025',
    dateTime: '2025-03-14',
    label: 'За опоздание EITI приостановила участие Казахстана',
  },
  { date: '30 октября 2025', dateTime: '2025-10-30', label: 'Казахстан выпустил отчёт' },
  { date: '12 ноября 2025', dateTime: '2025-11-12', label: 'EITI восстановила участие страны' },
]

// Each sheet uses the same projection, with its own illuminated cut edge.
const plane = 'matrix(1 .32 -.55 .6 161 14)'

function ReportStack() {
  const id = useId()
  const paint = (name: string) => `url(#${id}-${name})`
  return (
    <svg aria-hidden viewBox="0 0 368 426" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id + '-cover'} x2="1" y2=".7">
          <stop stopColor="#636776" />
          <stop offset=".28" stopColor="#2c303c" />
          <stop offset=".55" stopColor="#1b1b27" />
          <stop offset=".93" stopColor="#343246" />
          <stop offset="1" stopColor="#222432" />
        </linearGradient>
        <linearGradient id={id + '-pane'} x2=".35" y2="1">
          <stop stopColor="#141520" />
          <stop offset=".65" stopColor="#141520" stopOpacity=".94" />
          <stop offset=".96" stopColor="#15131e" stopOpacity=".63" />
          <stop offset="1" stopColor="white" stopOpacity=".16" />
        </linearGradient>
        <linearGradient id={id + '-metal'}>
          <stop stopColor="white" stopOpacity=".75" />
          <stop offset=".06" stopColor="#121418" stopOpacity=".4" />
          <stop offset=".46" stopColor="#121418" stopOpacity=".81" />
          <stop offset=".56" stopColor="white" stopOpacity=".8" />
          <stop offset=".58" stopColor="#111119" stopOpacity=".39" />
          <stop offset=".8" stopColor="#111119" stopOpacity=".73" />
          <stop offset="1" stopColor="white" stopOpacity=".37" />
        </linearGradient>
        <path id={id + '-edge'} d="M12.5 176 206.5 238 355 76v12L206.5 250 12.5 188Z" />
        <g id={id + '-sheet'}>
          <use href={'#' + id + '-edge'} fill="currentColor" />
          <use href={'#' + id + '-edge'} fill={paint('metal')} />
          <path
            d="M12.5 181 206.5 243 355 81m-342.5 104 194 62L355 85"
            fill="none"
            stroke="#0d1016"
            opacity=".52"
          />
          <g transform={plane}>
            <rect width="194" height="270" fill="currentColor" />
            <rect
              width="194"
              height="270"
              fill={paint('pane')}
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M16 194H178M16 206H178M16 218H178M16 230H178M16 242H178M16 254H178"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              opacity=".56"
            />
          </g>
        </g>
      </defs>
      <use href={'#' + id + '-sheet'} y="164" color="var(--accent)" />
      <g className="rt-pages">
        <use href={'#' + id + '-sheet'} y="82" color="var(--amber)" />
      </g>
      <g className="rt-cover">
        <use href={'#' + id + '-edge'} fill="#9093a2" />
        <use href={'#' + id + '-edge'} fill={paint('metal')} />
        <g transform={plane}>
          <rect width="194" height="270" fill={paint('cover')} stroke="#c3c6d4" strokeWidth="1.6" />
          <path d="M10 0V270" stroke="#080911" strokeWidth="4" opacity=".48" />
          <path d="M13 0V270" stroke="white" opacity=".36" />
          <g className="display" fontWeight="640" fill="var(--ink)">
            <text x="24" y="84" fontSize="71">
              EITI
            </text>
            <text x="24" y="146" fontSize="56" fill="var(--amber)">
              2022
            </text>
          </g>
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              transform={`translate(0 ${i * 5})`}
              d="M16 185C72 219 95 133 151 179Q173 197 194 183"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1.8"
              opacity={1 - i * 0.05}
            />
          ))}
        </g>
      </g>
    </svg>
  )
}

export function ReportTimeline() {
  return (
    <figure className="report-timeline">
      <figcaption>
        <span className="sr-only">Отчёт Казахстана за 2022 год.</span>
        <ReportStack />
        Инициатива прозрачности добывающих отраслей (EITI)
      </figcaption>
      <ol>
        {milestones.map(({ date, dateTime, label }) => (
          <li key={dateTime}>
            <time className="display" dateTime={dateTime}>
              {date}
            </time>
            {label}
          </li>
        ))}
      </ol>
    </figure>
  )
}
