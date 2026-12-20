import { scaleLinear } from 'd3-scale'
import { area, line } from 'd3-shape'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import {
  COUNTRIES,
  GOVERNANCE_PAIRS,
  GOVERNANCE_YEARS,
  type Indicator,
} from '@/entities/resource-curse'
import { formatSigned, plural } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import './governance-slopes.css'

export type GovernanceState = 'kaz-2016' | 'kaz-latest' | 'compare'

const [FIRST, MID, LAST] = GOVERNANCE_YEARS
const INDICATORS = GOVERNANCE_PAIRS.flatMap((pair) => pair.indicators)
const OTHERS = ['NOR', 'AZE']
const SHORT: Record<string, string> = {
  wgi_va: 'Право голоса',
  wgi_pv: 'Стабильность',
  wgi_ge: 'Эффективность',
  wgi_rq: 'Регулирование',
  wgi_rl: 'Верховенство закона',
  wgi_cc: 'Контроль коррупции',
}

// Include the full archive in the detail view. A missing year must interrupt the line.
const bounds = INDICATORS.flatMap((ind) => Object.values(ind.intervals!).flatMap(Object.values))
const domain = [
  Math.floor(Math.min(...bounds.map((d) => d.lower)) * 2) / 2,
  Math.ceil(Math.max(...bounds.map((d) => d.upper)) * 2) / 2,
]
const start = Math.min(...INDICATORS.flatMap((ind) => Object.keys(ind.series.KAZ).map(Number)))
const archive = Array.from({ length: LAST - start + 1 }, (_, i) => start + i)
const years = archive.filter((t) => t >= FIRST)

function Key({ iso }: { iso: string }) {
  return (
    <span className="gs-key" data-iso={iso}>
      {COUNTRIES[iso]}
    </span>
  )
}

type View = { ind: Indicator; year: number; compare: boolean }

function Plot({
  ind,
  year,
  compare,
  dates,
  choose,
}: View & {
  dates: boolean
  choose?: (year: number) => void
}) {
  const [ref, size] = useSize<HTMLSpanElement>()
  const id = useId()
  const data = choose ? archive : years
  const w = size.width || 240
  const h = size.height || 80
  const small = w < 230 || h < 54
  const left = choose ? 26 : small ? 17 : 22
  const right = w - (choose ? 17 : small ? 39 : 50)
  const x = scaleLinear([data[0], LAST], [left, right])
  const y = scaleLinear(domain, [h - 3, 3])
  const ticks = h >= 88 ? [-2, -1, 0, 1, 2] : h >= 43 ? [-2, 0, 2] : [0]
  const radius = choose ? 5.8 : small ? 3.4 : 4.6
  const limits = ind.intervals!.KAZ
  const band = area<number>()
    .defined((t) => !!limits[t] && Number.isFinite(ind.series.KAZ[t]))
    .x(x)
    .y0((t) => y(limits[t].lower))
    .y1((t) => y(limits[t].upper))(data)
  const estimate = ind.series.KAZ[year]
  const offset = { transform: `translateX(${x(year)}px)` }
  const axis = choose ? [start, FIRST, MID, LAST] : GOVERNANCE_YEARS

  function trace(iso: string) {
    const row = ind.series[iso]
    const d = line<number>()
      .defined((t) => Number.isFinite(row[t]))
      .x(x)
      .y((t) => y(row[t]))(data)
    return (
      <g key={iso} data-iso={iso}>
        <path className="gs-line" d={d ?? undefined} />
        {(choose ? data : GOVERNANCE_YEARS).map(
          (t) =>
            Number.isFinite(row[t]) && (
              <circle
                key={t}
                cx={x(t)}
                cy={y(row[t])}
                r={choose ? 2.1 : radius * 0.52}
                fill="currentColor"
              />
            ),
        )}
        {choose && Number.isFinite(row[year]) && (
          <circle cx={x(year)} cy={y(row[year])} r="4" fill="currentColor" stroke="#101416" />
        )}
      </g>
    )
  }

  return (
    <span className="gs-plot" ref={ref}>
      <svg aria-hidden viewBox={`0 0 ${w} ${h}`}>
        <defs>
          <radialGradient id={id} cx=".34" cy=".26" r=".77">
            <stop stopColor="#fff" />
            <stop offset=".42" stopColor="#e4caff" />
            <stop offset=".8" stopColor="#bb83ff" />
            <stop offset="1" stopColor="#7450aa" />
          </radialGradient>
          <radialGradient id={id + '-light'}>
            <stop stopColor="var(--accent)" stopOpacity=".82" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </radialGradient>
          <clipPath id={id + '-clip'}>
            <rect
              y={-5}
              width={w}
              height={h + 10}
              className="gs-motion"
              style={{ transform: `scaleX(${choose ? 1 : x(year) / w})` }}
            />
          </clipPath>
        </defs>
        {ticks.map((t) => (
          <g key={t} transform={`translate(0 ${y(t)})`}>
            <path d={`M${left} 0H${right}`} stroke={t === 0 ? '#ffffff55' : '#ffffff19'} />
            <text x={left - 4} dy=".34em" textAnchor="end">
              {formatSigned(t, 0)}
            </text>
          </g>
        ))}
        {dates &&
          axis.map((t) => (
            <text
              key={t}
              x={x(t)}
              y={h + 13}
              textAnchor="middle"
              fill={year === t ? 'var(--accent)' : undefined}
            >
              {t}
            </text>
          ))}
        <g className="gs-motion" style={offset}>
          <path d={`M0 0V${h}`} stroke="var(--accent)" strokeOpacity=".5" strokeDasharray="2 3" />
        </g>
        <g className="gs-others" opacity={compare ? 1 : 0}>
          {OTHERS.map(trace)}
        </g>
        <g clipPath={`url(#${id}-clip)`}>
          <path fill="var(--accent)" fillOpacity=".24" d={band ?? undefined} />
          {!choose &&
            [FIRST, MID].map((t) => (
              <path
                key={t}
                stroke="var(--accent)"
                d={`M${x(t)} ${y(limits[t].lower)}V${y(limits[t].upper)}`}
              />
            ))}
          {trace('KAZ')}
        </g>
        {Number.isFinite(estimate) && (
          <g
            className="gs-motion"
            style={{ transform: `translate(${x(year)}px, ${y(estimate)}px)` }}
          >
            {limits[year] && (
              <path
                stroke="var(--accent)"
                d={`M0 ${y(limits[year].upper) - y(estimate)}V${y(limits[year].lower) - y(estimate)}`}
              />
            )}
            <circle className="gs-halo" fill={`url(#${id}-light)`} r={radius * 3.4} />
            <circle r={radius} fill={`url(#${id})`} stroke="#100e16" strokeWidth=".8" />
            {!choose && (
              <text x={radius + 3} dy=".34em" className="gs-value">
                {formatSigned(estimate)}
              </text>
            )}
          </g>
        )}
      </svg>
      {choose && (
        <input
          type="range"
          min={start}
          max={LAST}
          value={year}
          aria-label="Год наблюдения"
          aria-valuetext={`${year} год`}
          style={{ left, width: right - left }}
          onChange={(event) => choose(event.currentTarget.valueAsNumber)}
          onPointerMove={(event) => {
            if (event.pointerType === 'mouse' && !event.buttons) {
              const rect = event.currentTarget.getBoundingClientRect()
              choose(Math.round(x.invert(event.clientX - rect.left + left)))
            }
          }}
        />
      )}
    </span>
  )
}

function exact(n: number) {
  return (n > 0 ? '+' : '') + String(n).replace('-', '−').replace('.', ',')
}

function Detail({ ind, year: initial, compare, close }: View & { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const title = useId()
  const [year, choose] = useState(initial)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      className="ocp-dialog gs-detail"
      ref={ref}
      aria-labelledby={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close()
      }}
      onClose={(e) => {
        if (!e.currentTarget.open) close()
      }}
    >
      <div>
        <header>
          WGI · {ind.group}
          <button type="button" aria-label="Закрыть" onClick={() => ref.current?.close()}>
            ×
          </button>
        </header>
        <h3 className="display" id={title}>
          {ind.label}
        </h3>
        <p>
          Чем выше оценка EST, тем лучше. Полоса показывает 90%-й доверительный интервал для
          Казахстана.
        </p>
        <Plot ind={ind} year={year} compare={compare} dates choose={choose} />
        <div className="gs-hint">
          <button
            type="button"
            aria-label="Предыдущий год"
            aria-disabled={year === start}
            onClick={() => year > start && choose(year - 1)}
          >
            ←
          </button>
          <strong className="display">{year}</strong>
          <button
            type="button"
            aria-label="Следующий год"
            aria-disabled={year === LAST}
            onClick={() => year < LAST && choose(year + 1)}
          >
            →
          </button>
          <span>Выберите год на графике или стрелками</span>
        </div>
        <div aria-live="polite">
          <span className="sr-only">{year} год</span>
          {(compare ? ['KAZ', ...OTHERS] : ['KAZ']).map((iso) => {
            const v = ind.series[iso][year]
            const interval = ind.intervals![iso][year]
            return (
              <div key={iso} className="gs-reading">
                <Key iso={iso} />
                <strong>{Number.isFinite(v) ? exact(v) : 'Нет данных'}</strong>
                {interval && (
                  <>
                    <span>
                      90% ДИ &nbsp; {exact(interval.lower)} … {exact(interval.upper)}
                    </span>
                    <span>
                      {interval.sources}{' '}
                      {plural(interval.sources, 'источник', 'источника', 'источников')}
                    </span>
                  </>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </dialog>
  )
}

export function GovernanceSlopes({ state }: { state: GovernanceState }) {
  const [selected, select] = useState<Indicator>()
  const compare = state === 'compare'
  const year = state === 'kaz-2016' ? MID : LAST

  return (
    <div className="gs" data-state={state}>
      <div className="gs-legend">
        <span>
          <Key iso="KAZ" /> · <span className="gs-interval">интервал </span>90%
        </span>
        {compare && OTHERS.map((iso) => <Key key={iso} iso={iso} />)}
        <strong className="display">{year}</strong>
      </div>
      <div className="gs-grid">
        {INDICATORS.map((ind, i) => (
          <button
            key={ind.id}
            type="button"
            aria-haspopup="dialog"
            aria-description={`${ind.label}. Казахстан, ${year} год, ${formatSigned(ind.series.KAZ[year])}. Открыть график`}
            onClick={() => select(ind)}
          >
            <span className="gs-head">
              <span>{ind.label}</span>
              <span>{SHORT[ind.id]}</span>
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
                <path d="M2 10L10 2M3 2H10V9" stroke="currentColor" fill="none" strokeWidth="1.4" />
              </svg>
            </span>
            <Plot ind={ind} year={year} compare={compare} dates={i >= 4} />
          </button>
        ))}
      </div>
      {selected && (
        <Detail ind={selected} compare={compare} year={year} close={() => select(undefined)} />
      )}
    </div>
  )
}
