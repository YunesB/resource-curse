import { memo, useId, useState } from 'react'
import { RANGES, shortLabel } from '@/entities/resource-curse'
import { BOUNDARIES, COMMON_INDICATORS } from '../model/boundaries'
import './boundary-plot.css'

const [start, cut] = RANGES.p1.changes
const end = RANGES.p2.changes[1]

// Each lit disc counts one series. Positions within a stack do not encode identity.
const pitch = 29
const base = (COMMON_INDICATORS.length - 1) * pitch + 13

const Stack = memo(function Stack({ count }: { count: number }) {
  const id = useId()
  return (
    <svg viewBox={`0 0 80 ${base + 43}`} aria-hidden preserveAspectRatio="none">
      <defs>
        <linearGradient id={id + '-metal'}>
          <stop stopColor="#101921" />
          <stop offset=".08" stopColor="#9beaff" />
          <stop offset=".18" stopColor="#4885b7" />
          <stop offset=".34" stopColor="#24436a" />
          <stop offset=".53" stopColor="#1a3856" />
          <stop offset=".86" stopColor="#387ca8" />
          <stop offset=".93" stopColor="#addcff" />
          <stop offset="1" stopColor="#2e537a" />
        </linearGradient>
        <linearGradient id={id + '-top'} x1="0" y1="0" x2="0.35" y2="1">
          <stop stopColor="#31638a" />
          <stop offset="1" stopColor="#95e4ff" />
        </linearGradient>
        <g id={id + '-lit'}>
          <path d="M-34 0A34 11 0 0 0 34 0V20A34 11 0 0 1 -34 20Z" fill={`url(#${id}-metal)`} />
          <path d="M-34 20A34 11 0 0 0 34 20" stroke="currentColor" strokeWidth="1.3" fill="none" />
          <ellipse
            rx="34"
            ry="11"
            stroke="currentColor"
            strokeWidth="1.25"
            fill={`url(#${id}-top)`}
          />
          <ellipse rx="27" ry="8" stroke="#ddfaff" opacity=".38" fill="none" />
        </g>
        <ellipse
          id={id + '-empty'}
          rx="34"
          ry="11"
          stroke="currentColor"
          strokeWidth="1.25"
          fill="none"
        />
      </defs>
      <ellipse
        cx="40"
        cy={base + 27}
        rx="39"
        ry="13"
        fill="#050a10"
        stroke="currentColor"
        strokeOpacity=".4"
      />
      {COMMON_INDICATORS.map((ind, i) => (
        <use
          key={ind.id}
          href={`#${id}-${i < count ? 'lit' : 'empty'}`}
          x={40}
          y={base - pitch * i}
          className={i < count ? 'bs-lit' : 'bs-empty'}
        />
      ))}
    </svg>
  )
})

export function BoundaryPlot() {
  const [year, setYear] = useState(cut)
  const name = useId()
  const { weaker } = BOUNDARIES.find((b) => b.year === year)!
  return (
    <div className="bs">
      <div className="bs-heading" aria-live="polite">
        <p>
          <b className="display">
            {weaker.length} из {COMMON_INDICATORS.length}
          </b>{' '}
          <span>связь слабее</span>
        </p>
        <div>
          {start}–{year}
          <br />
          {year + 1}–{end}
        </div>
      </div>
      <div role="radiogroup" aria-label="Последний год первого периода" className="bs-stacks">
        {BOUNDARIES.map((b) => (
          <label key={b.year}>
            <input
              type="radio"
              className="sr-only"
              name={name}
              checked={year === b.year}
              onChange={() => setYear(b.year)}
              aria-label={`${b.year} год, связь слабее у ${b.weaker.length} из ${COMMON_INDICATORS.length}`}
            />
            <b>{b.weaker.length}</b>
            <Stack count={b.weaker.length} />
            <span>{b.year}</span>
          </label>
        ))}
      </div>
      <p className="bs-names">{weaker.map((ind) => shortLabel(ind, 'changes')).join(' · ')}</p>
    </div>
  )
}
