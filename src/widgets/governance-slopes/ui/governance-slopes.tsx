import { scaleLinear } from 'd3-scale'
import { area, line } from 'd3-shape'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import {
  COUNTRIES,
  GOVERNANCE_PAIRS,
  GOVERNANCE_YEARS,
  type Indicator,
} from '@/entities/resource-curse'
import { formatNumber, formatSigned, plural } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import { BottomAxis, GridRows, yearRange, yearTicks } from '@/shared/ui/chart'
import './governance-slopes.css'

export type GovernanceState = 'kaz-2016' | 'kaz-latest' | 'kaz-overview' | 'compare'

const [FIRST, MID, LAST] = GOVERNANCE_YEARS
const INDICATORS = GOVERNANCE_PAIRS.flatMap((pair) => pair.indicators).sort(
  (a, b) => Number(b.id === 'wgi_cc') - Number(a.id === 'wgi_cc'),
)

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
  base,
  dates,
  choose,
}: View & {
  base?: number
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
        <GridRows
          ticks={ticks}
          scale={y}
          x0={left}
          x1={right}
          gap={4}
          baseline={0}
          format={(t) => formatSigned(t, 0)}
        />
        {dates && <BottomAxis ticks={yearTicks(axis, x)} scale={x} y={h + 13} active={year} />}
        <g className="gs-motion" style={offset}>
          <line y2={h} className="chart-guide" />
        </g>
        {base && <line x1={x(base)} x2={x(base)} y2={h} className="chart-guide" />}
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
          {...yearRange({
            min: start,
            max: LAST,
            year,
            valueText: `${year} год`,
            onSelect: choose,
          })}
          style={{ left, width: right - left }}
        />
      )}
    </span>
  )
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
          Чем выше оценка, тем лучше. Полоса вокруг линии Казахстана показывает погрешность оценки
          (90%-й доверительный интервал). Ноль служит ориентиром шкалы. Среднее по миру может
          отличаться от нуля.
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
                <strong>{Number.isFinite(v) ? formatSigned(v) : 'Нет данных'}</strong>
                {interval && (
                  <>
                    <span>
                      Интервал {formatSigned(interval.lower, 3)} … {formatSigned(interval.upper, 3)}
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

// Keep the scale fixed when changing the indicator or the starting year.
function bandScale(countries: string[], dates: readonly number[]) {
  const intervals = INDICATORS.flatMap((i) =>
    countries.flatMap((iso) => dates.map((year) => i.intervals![iso][year])),
  )
  const min = Math.floor(Math.min(0, ...intervals.map((r) => r.lower)) * 2) / 2
  const max = Math.ceil(Math.max(0, ...intervals.map((r) => r.upper)) * 2) / 2
  return {
    ticks: [...new Set([min, 0, max])],
    position: (v: number) => ((v - min) / (max - min)) * 100 + '%',
  }
}
const countries = ['AZE', 'KAZ', 'NOR']
const timeScale = bandScale(['KAZ'], GOVERNANCE_YEARS)
const countryScale = bandScale(countries, [LAST])

function reading(ind: Indicator, iso: string, year: number) {
  return { iso, year, value: ind.series[iso][year], ...ind.intervals![iso][year] }
}

type Reading = ReturnType<typeof reading>

function Track({ row, scale }: { row: Reading; scale: typeof timeScale }) {
  return (
    <div className="gs-track" aria-hidden>
      <span
        style={{
          left: scale.position(row.lower),
          right: `calc(100% - ${scale.position(row.upper)})`,
        }}
      />
      <i style={{ left: scale.position(row.value) }} />
    </div>
  )
}

function Example() {
  const ind = INDICATORS[0]
  const row = reading(ind, 'KAZ', MID)
  const { position } = timeScale
  return (
    <figure className="gs-example">
      <figcaption>
        <strong className="display">{ind.label}</strong>
        <span>Казахстан · {MID}</span>
      </figcaption>
      <div className="gs-illustration" data-iso="KAZ">
        <div className="gs-score" style={{ left: position(row.value) }}>
          Оценка
          <strong className="display">{formatSigned(row.value)}</strong>
        </div>
        <Track row={row} scale={timeScale} />
        <span className="gs-zero" style={{ left: position(0) }}>
          0
        </span>
        <span className="gs-bound" style={{ left: position(row.lower) }}>
          {formatSigned(row.lower, 3)}
        </span>
        <span className="gs-bound" style={{ left: position(row.upper) }}>
          {formatSigned(row.upper, 3)}
        </span>
        <span className="gs-bounds-label" style={{ left: position(row.value) }}>
          90%-й доверительный интервал
        </span>
      </div>
      <p className="gs-note">
        Правее — оценка выше. Полоса показывает погрешность. Ноль — ориентир шкалы. Среднее по миру
        за год может быть выше или ниже нуля.
      </p>
    </figure>
  )
}

function Comparison({ rows, compare }: { rows: Reading[]; compare: boolean }) {
  const [a, b] = rows
  const gap = Math.max(a.lower, b.lower) - Math.min(a.upper, b.upper)
  const direction = b.value > a.value ? 'выше' : 'ниже'
  const growth = b.lower > a.upper
  return (
    <p className="gs-note" aria-live="polite" aria-atomic="true">
      {compare
        ? `Оценка Казахстана ${direction}, чем у Азербайджана.`
        : `В ${b.year}-м точка ${b.value > a.value ? 'правее' : 'левее'}, оценка ${direction}.`}{' '}
      {gap > 0
        ? gap < 0.02
          ? `Полосы едва разошлись. Зазор ${formatNumber(gap, 3)}.`
          : `Полосы не пересекаются. Между ними ${formatNumber(gap, 3)}.`
        : 'Полосы пересекаются.'}
      {!compare && (growth ? ' Рост засчитываем.' : ' По нашему правилу рост не засчитываем.')}
    </p>
  )
}

type YearChoice = { base: number; choose: (year: number) => void }

function Intervals({
  compare,
  active,
  base,
  choose,
}: YearChoice & { compare: boolean; active: boolean }) {
  const [ind, select] = useState(INDICATORS[0])
  if (!active) return null

  const rows = compare
    ? countries.map((iso) => reading(ind, iso, LAST))
    : [base, LAST].map((year) => reading(ind, 'KAZ', year))
  const scale = compare ? countryScale : timeScale

  return (
    <div className="gs-ranges">
      <div className="gs-pick">
        <select
          aria-label="Какую оценку сравнить"
          value={ind.id}
          onChange={(e) => select(INDICATORS.find((i) => i.id === e.target.value)!)}
        >
          {INDICATORS.map((i) => (
            <option key={i.id} value={i.id}>
              {i.label}
            </option>
          ))}
        </select>
        <span>{compare ? LAST : 'Казахстан'}</span>
      </div>
      {!compare && (
        <div className="gs-years" role="group" aria-label="Какие годы сравнить">
          {[MID, FIRST].map((t) => (
            <button key={t} type="button" aria-pressed={base === t} onClick={() => choose(t)}>
              {t} и {LAST}
            </button>
          ))}
        </div>
      )}
      <div className="gs-numbers gs-scale">
        <span>{compare ? 'Страна' : 'Год'}</span>
        <span>Оценка</span>
        <span>Границы округлены</span>
      </div>
      <div className="gs-bands">
        {scale.ticks.map((t) => (
          <span
            key={t}
            className="gs-tick"
            data-wider={compare && t > 0 ? true : undefined}
            style={{ left: scale.position(t) }}
          >
            {compare && t > 0 && 'Шкала до '}
            {formatSigned(t, Number.isInteger(t) ? 0 : 1)}
          </span>
        ))}
        {rows.map((r, index) => (
          <div key={compare ? r.iso : r.year} className="gs-band" data-iso={r.iso}>
            {index === 0 && (
              <span
                aria-hidden
                className="gs-guide"
                style={{ left: scale.position(r.value < rows[1].value ? r.upper : r.lower) }}
              />
            )}
            <div className="gs-numbers">
              <b>{compare ? COUNTRIES[r.iso] : r.year}</b>
              <b>{formatSigned(r.value)}</b>
              <span>
                {formatSigned(r.lower, 3)} … {formatSigned(r.upper, 3)}
              </span>
            </div>
            <Track row={r} scale={scale} />
          </div>
        ))}
      </div>
      <Comparison rows={rows} compare={compare} />
    </div>
  )
}

function Check() {
  return (
    <b className="gs-check" aria-hidden>
      ✓
    </b>
  )
}

function YearLegend({ base, choose, count }: YearChoice & { count: number }) {
  return (
    <div className="gs-legend gs-year-legend">
      <Check />
      <span>
        <span className="sr-only">Значение галочки. </span>В {LAST}-м вся полоса выше, чем в
      </span>
      <select
        aria-label={`С каким годом сравнить ${LAST} год`}
        value={base}
        onChange={(e) => choose(Number(e.target.value))}
      >
        {[MID, FIRST].map((t) => (
          <option key={t} value={t}>
            {t}-м
          </option>
        ))}
      </select>
      <span className="gs-count" aria-live="polite" aria-atomic="true">
        <span className="sr-only">В сравнении с {base} годом отмечено </span>
        {count} из {INDICATORS.length}
      </span>
    </div>
  )
}

export function GovernanceSlopes({ state: entry }: { state: GovernanceState }) {
  const fromConclusion = entry === 'kaz-overview'
  const state = fromConclusion ? 'kaz-latest' : entry
  const [selected, select] = useState<Indicator>()
  const [overview, showOverview] = useState(fromConclusion)
  const [base, choose] = useState<number>(fromConclusion ? FIRST : MID)
  const example = state === 'kaz-2016'
  const compare = state === 'compare'
  const year = example ? MID : LAST
  const higher =
    state === 'kaz-latest'
      ? INDICATORS.filter((ind) => ind.intervals!.KAZ[LAST].lower > ind.intervals!.KAZ[base].upper)
      : []

  return (
    <div className="gs" data-state={state}>
      <div className="gs-tabs" role="group" aria-label="Вид графика">
        <button type="button" aria-pressed={!overview} onClick={() => showOverview(false)}>
          {example ? 'Как читать шкалу' : compare ? 'Сравнить страны' : 'Сравнить годы'}
        </button>
        <button type="button" aria-pressed={overview} onClick={() => showOverview(true)}>
          Все 6 графиков
        </button>
      </div>
      {!overview && example && <Example />}
      {!example && <Intervals compare={compare} active={!overview} base={base} choose={choose} />}
      {overview && (
        <>
          {state === 'kaz-latest' ? (
            <YearLegend base={base} choose={choose} count={higher.length} />
          ) : (
            <div className="gs-legend">
              <span>
                <Key iso="KAZ" /> · <span className="gs-interval">интервал </span>90%
              </span>
              {compare && OTHERS.map((iso) => <Key key={iso} iso={iso} />)}
              <strong className="display">{year}</strong>
            </div>
          )}
          <div className="gs-grid">
            {INDICATORS.map((ind, i) => (
              <button
                key={ind.id}
                type="button"
                aria-haspopup="dialog"
                aria-label={
                  higher.includes(ind)
                    ? `${ind.label}. В ${LAST} году вся полоса выше, чем в ${base}-м.`
                    : ind.label
                }
                aria-description={`Казахстан, ${year} год, ${formatSigned(ind.series.KAZ[year])}. Открыть график`}
                onClick={() => select(ind)}
              >
                <span className="gs-head">
                  <span>{ind.label}</span>
                  <span>{SHORT[ind.id]}</span>
                  {higher.includes(ind) && <Check />}
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
                    <path
                      d="M2 10L10 2M3 2H10V9"
                      stroke="currentColor"
                      fill="none"
                      strokeWidth="1.4"
                    />
                  </svg>
                </span>
                <Plot
                  ind={ind}
                  year={year}
                  compare={compare}
                  base={state === 'kaz-latest' ? base : undefined}
                  dates={i >= 4}
                />
              </button>
            ))}
          </div>
        </>
      )}
      {selected && (
        <Detail ind={selected} compare={compare} year={year} close={() => select(undefined)} />
      )}
    </div>
  )
}
