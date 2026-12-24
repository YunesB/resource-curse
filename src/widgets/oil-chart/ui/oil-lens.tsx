import { scaleLinear } from 'd3-scale'
import { area, line } from 'd3-shape'
import { type KeyboardEvent, type PointerEvent, useId, useMemo, useRef, useState } from 'react'
import { OIL_POINTS, oilPoint, type OilPoint } from '@/entities/resource-curse'
import { formatNumber as fmt } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import { geometry } from '../model/geometry'
import { SHOCK_POINTS, type ShockKey, type ShockPoint } from '../model/shock'
import { STATES } from '../model/states'
import './oil-lens.css'

type Scene = 'brent' | 'kzt' | 'shock'
const series = {
  realgdp: { label: 'Реальный ВВП', compact: 'Реал. ВВП', color: '#7edfc3' },
  gdp: { label: 'ВВП в долларах', compact: 'ВВП, $', color: '#85c8ff' },
  exp: { label: 'Экспорт, $', compact: 'Экспорт', color: '#ea9fc2' },
  brent: { label: 'Brent', compact: 'Brent', color: '#f2b967' },
}
const ordered = Object.keys(series) as ShockKey[]
const translate = (x: number, y: number) => ({ transform: `translate(${x}px, ${y}px)` })
const path = (d: string) => ({ d: `path("${d}")` })

function Grid({
  x0,
  x1,
  ticks,
  scale,
}: {
  x0: number
  x1: number
  ticks: number[]
  scale: (n: number) => number
}) {
  return (
    <g className="ol-grid">
      {ticks.map((tick) => (
        <g key={tick} style={translate(x0, scale(tick))}>
          <path d={`M0,0H${x1 - x0}`} />
          <text x={-12} textAnchor="end" dy=".33em">
            {tick}
          </text>
        </g>
      ))}
    </g>
  )
}

/** Collision-free direct labels for the two close endpoints of exports and Brent. */
function Shock({ w, h, year }: { w: number; h: number; year: number }) {
  const compact = w < 520
  const x0 = compact ? 30 : 42,
    x1 = w - (compact ? 125 : 205)
  const y0 = 42,
    y1 = h - 30
  const x = scaleLinear([2014, 2016], [x0, x1])
  const y = scaleLinear([32, 110], [y1, y0])
  const point = SHOCK_POINTS.find((p) => p.year === year)!
  const gap = Math.min(compact ? 24 : 34, (y1 - y0) / 4)
  const labelY = new Map<ShockKey, number>()
  let prev = y0 - gap
  for (const key of ordered) {
    // The first year has a single shared point. Stack the four values from there.
    const target = Math.max(y(point[key]), prev + gap)
    labelY.set(key, target)
    prev = target
  }
  return (
    <g className="ol-shock" aria-hidden>
      <text className="ol-title" y={16}>
        Индексы · 2014 = 100
      </text>
      <text className="ol-date ol-active" x={w - 1} y={16} textAnchor="end">
        {year} год
      </text>
      <Grid x0={x0} x1={x1} ticks={h < 260 ? [40, 70, 100] : [40, 60, 80, 100]} scale={y} />
      <line x1={x0} x2={x1} y1={y(100)} y2={y(100)} stroke="#ffffff50" strokeDasharray="4 5" />
      {SHOCK_POINTS.map((p) => (
        <g key={p.year}>
          <text
            className={year === p.year ? 'ol-active' : ''}
            x={x(p.year)}
            y={y1 + 22}
            textAnchor="middle"
          >
            {p.year}
          </text>
          <line
            x1={x(p.year)}
            x2={x(p.year)}
            y1={y0}
            y2={y1}
            stroke={year === p.year ? '#ffffff42' : '#ffffff14'}
          />
        </g>
      ))}
      {ordered.map((key) => {
        const info = series[key]
        const endY = y(point[key])
        const ly = labelY.get(key)!
        const curve = line<ShockPoint>()
          .x((p) => x(p.year))
          .y((p) => y(p[key]))(SHOCK_POINTS)!
        return (
          <g key={key} color={info.color}>
            <path d={curve} className="ol-trace ol-draw" pathLength={1} />
            {SHOCK_POINTS.slice(1).map((p) => (
              <g key={p.year} transform={`translate(${x(p.year)} ${y(p[key])})`}>
                {year === p.year && <circle r={9} fill="currentColor" opacity=".17" />}
                <circle r={year === p.year ? 4.8 : 3.6} className="ol-node" />
              </g>
            ))}
            <path
              d={`M${x(year) + 5},${endY}H${x1 + 5}L${x1 + (compact ? 12 : 21)},${ly}h5`}
              fill="none"
              stroke="currentColor"
              strokeDasharray={year === 2015 ? '4 3' : undefined}
              opacity={year === 2014 ? 0 : 0.65}
            />
            <text
              className="ol-key"
              x={x1 + (compact ? 20 : 32)}
              y={ly}
              dy=".34em"
              fill="currentColor"
            >
              {compact ? info.compact : info.label}
            </text>
            <text
              className="ol-number"
              x={w - 1}
              y={ly}
              dy=".34em"
              fill="currentColor"
              textAnchor="end"
            >
              {fmt(point[key], 1)}
            </text>
          </g>
        )
      })}
      {year < 2016 && (
        <rect
          x={x(year) + 9}
          y={y0}
          width={x1 - x(year)}
          height={y1 - y0}
          fill="#101416"
          opacity=".62"
        />
      )}
      <circle cx={x0} cy={y(100)} r={5} className="ol-node" color="#fff8ed" />
      {year === 2014 && <circle cx={x0} cy={y(100)} r={11} fill="#ffffff30" />}
    </g>
  )
}

function PriceSeries({
  x,
  y,
  bottom,
  id,
  metric,
  mark,
  focus,
  clip,
}: {
  x: (value: number) => number
  y: (value: number) => number
  bottom: number
  id: string
  metric: 'brent' | 'kzt'
  mark: number | null
  focus: boolean
  clip: string
}) {
  const isOil = metric === 'brent'
  const color = isOil ? series.brent.color : series.gdp.color
  const { curve, fill } = useMemo(() => {
    const curve = line<OilPoint>()
      .x((p) => x(p.year))
      .y((p) => y(p[metric]))(OIL_POINTS)!
    const fill = area<OilPoint>()
      .x((p) => x(p.year))
      .y0(bottom)
      .y1((p) => y(p[metric]))(OIL_POINTS)!
    return { curve, fill }
  }, [x, y, metric, bottom])
  return (
    <g color={color}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={isOil ? 0.21 : 0.26} />
          <stop offset="1" stopColor={color} stopOpacity=".005" />
        </linearGradient>
      </defs>
      <g clipPath={clip}>
        <path className="ol-move" d={fill} style={path(fill)} fill={`url(#${id})`} />
        <path d={curve} style={path(curve)} className="ol-move ol-trace ol-glow" />
        <path d={curve} style={path(curve)} className="ol-move ol-trace" />
      </g>
      {OIL_POINTS.map((p) => {
        const highlight =
          mark !== null ? mark === p.year : focus || p.year === 2014 || p.year === 2016
        return (
          <g className="ol-shift" key={p.year} style={translate(x(p.year), y(p[metric]))}>
            {highlight && <circle r={mark === p.year ? 11 : 9} opacity=".2" fill="currentColor" />}
            <circle className="ol-node" r={highlight ? 4.8 : 3.2} />
          </g>
        )
      })}
    </g>
  )
}

function caption(year: number, scene: Scene) {
  if (scene === 'shock') {
    const p = SHOCK_POINTS.find((d) => d.year === year)!
    return [String(year), ...ordered.map((k) => `${series[k].label} ${fmt(p[k], 1)}`)].join(', ')
  }
  const point = oilPoint(year)
  return (
    `${year} год, Brent ${fmt(point.brent, 2)} доллара за баррель` +
    (scene === 'kzt' ? `, ${fmt(point.kzt, 2)} тенге за доллар` : '')
  )
}

// Changing the highlighted year only affects the markers and readout.
function frame(w: number, h: number, pair: boolean, zoom: boolean) {
  const g = geometry(pair ? STATES.kzt : STATES.brent, w, h)
  const { x0, x1, y0, y1, split } = g
  const short = h < 300
  const mid = pair ? (y0 + y1) / 2 - (short ? 22 : 32) : y1
  const yOil = pair ? scaleLinear([0, 120], [mid, y0]) : g.yBrent
  const tengeTop = pair ? mid + (short ? 43 : 62) : split + 62
  const yKzt = scaleLinear(zoom ? [100, 400] : [100, 550], [y1, tengeTop])
  const x = zoom ? scaleLinear([2013, 2016], [x0, x1]) : g.xTime
  return { x0, x1, y0, y1, short, mid, yOil, tengeTop, yKzt, x }
}

export function OilLens({ scene }: { scene: Scene }) {
  const [ref, { width: w, height: h }] = useSize<HTMLDivElement>()
  const touchStartX = useRef(0)
  const [hover, setHover] = useState<{ mode: string; year: number } | null>(null)
  const [all, setAll] = useState(false)
  const id = useId()
  const pair = scene === 'kzt',
    shock = scene === 'shock'
  const zoom = pair && !all
  const mode = `${scene}-${zoom}`
  const mark = hover?.mode === mode ? hover.year : null
  const year = mark ?? 2016
  const { x0, x1, y0, y1, short, mid, yOil, tengeTop, yKzt, x } = useMemo(
    () => frame(w, h, pair, zoom),
    [w, h, pair, zoom],
  )
  if (w <= 0 || h <= 0) return <div ref={ref} className="oil-lens" />
  const min = shock ? 2014 : zoom ? 2013 : OIL_POINTS[0].year
  const max = shock || zoom ? 2016 : OIL_POINTS.at(-1)!.year
  const set = (v: number) => {
    const next = Math.min(max, Math.max(min, v))
    if (next !== mark) setHover({ mode, year: next })
  }
  const left = shock ? (w < 520 ? 30 : 42) : x0
  const right = shock ? w - (w < 520 ? 125 : 205) : x1
  const xTicks = zoom
    ? [2013, 2014, 2015, 2016]
    : w < 470
      ? [2006, 2010, 2015, 2020, 2025]
      : [2006, 2009, 2012, 2015, 2018, 2021, 2025]
  const pointer = (event: PointerEvent<SVGRectElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const t = (event.clientX - rect.left) / rect.width
    set(Math.round(min + (max - min) * t))
  }
  function keyboard(e: KeyboardEvent<SVGRectElement>) {
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        set(year + 1)
        break
      case 'ArrowLeft':
      case 'ArrowDown':
        set(year - 1)
        break
      case 'Home':
        set(min)
        break
      case 'End':
        set(max)
        break
      case 'Escape':
        setHover(null)
        break
      default:
        return
    }
    e.preventDefault()
  }
  const label = shock
    ? 'Индексы показателей. За 100 принято значение в 2014 году'
    : pair
      ? 'Цена нефти и курс тенге по годам'
      : 'Цена Brent по годам'
  return (
    <div ref={ref} className="oil-lens" data-short={short || undefined}>
      <svg viewBox={`0 0 ${w} ${h}`} role="group" aria-label={label}>
        {shock ? (
          <Shock w={w} h={h} year={year} />
        ) : (
          <g aria-hidden>
            <defs>
              <clipPath id={id + '-lines'}>
                <rect x={x0} y={0} width={x1 - x0} height={h} />
              </clipPath>
              <clipPath id={id + '-window'}>
                <rect x={x0 - 10} y={y0 - 12} width={x1 - x0 + 20} height={y1 - y0 + 22} />
              </clipPath>
            </defs>
            <g className="ol-heading" color={series.brent.color}>
              <path d="M1,12h20" stroke="currentColor" strokeWidth="2.5" />
              <circle cx="11" cy="12" r="3.5" fill="currentColor" />
              <text x="30" y="16" className="ol-title">
                Brent, $ за баррель
              </text>
            </g>
            {!pair && (
              <text className="ol-date" x={w - 1} y="16" textAnchor="end">
                {min} — {max}
              </text>
            )}
            <Grid x0={x0} x1={x1} ticks={pair ? [0, 60, 120] : [0, 30, 60, 90, 120]} scale={yOil} />
            {pair && (
              <g className="ol-arrive">
                <g
                  color={series.gdp.color}
                  transform={`translate(0 ${tengeTop - (short ? 31 : 36)})`}
                >
                  <path d="M1,12h20" stroke="currentColor" strokeWidth="2.5" />
                  <circle cx="11" cy="12" r="3.5" fill="currentColor" />
                  <text x="30" y="16" className="ol-title">
                    Тенге за доллар
                  </text>
                </g>
                <Grid
                  x0={x0}
                  x1={x1}
                  ticks={zoom ? [100, 250, 400] : [100, 325, 550]}
                  scale={yKzt}
                />
              </g>
            )}
            {!zoom && (
              <g className="ol-band">
                <rect
                  x={x(2014)}
                  y={y0}
                  width={x(2016) - x(2014)}
                  height={y1 - y0}
                  fill="#f2b967"
                  opacity=".075"
                />
                {[2014, 2016].map((v) => (
                  <line
                    key={v}
                    x1={x(v)}
                    x2={x(v)}
                    y1={y0}
                    y2={y1}
                    stroke="#e5b77370"
                    strokeDasharray="3 5"
                  />
                ))}
              </g>
            )}
            {xTicks.map((v) => (
              <text
                key={v}
                x={x(v)}
                y={y1 + 22}
                textAnchor="middle"
                className={mark === v ? 'ol-active' : ''}
              >
                {v}
              </text>
            ))}
            <g clipPath={`url(#${id}-window)`}>
              <PriceSeries
                x={x}
                y={yOil}
                bottom={mid}
                metric="brent"
                id={id + '-brent'}
                mark={mark}
                focus={zoom}
                clip={`url(#${id}-lines)`}
              />
              {pair && (
                <g className="ol-arrive">
                  <PriceSeries
                    x={x}
                    y={yKzt}
                    bottom={y1}
                    metric="kzt"
                    id={id + '-kzt'}
                    mark={mark}
                    focus={zoom}
                    clip={`url(#${id}-lines)`}
                  />
                </g>
              )}
            </g>
            {mark === null && !pair && (
              <g className="ol-notes ol-arrive">
                {[2014, 2016].map((v, i) => {
                  const value = oilPoint(v).brent
                  const posX = Math.min(x(v) + 9, w - 82)
                  return (
                    <g key={v} transform={`translate(${posX} ${yOil(value) + (i ? 24 : -24)})`}>
                      <text className="ol-note" y={-3}>
                        {v}
                      </text>
                      <text className="ol-price" y={15}>
                        ${fmt(value, 2)}
                      </text>
                    </g>
                  )
                })}
              </g>
            )}
            {zoom && mark === null && (
              <g className="ol-arrive ol-notes">
                {xTicks.map((v) => (
                  <g
                    key={v}
                    transform={`translate(${x(v)} 0)`}
                    textAnchor={v === 2013 ? 'start' : v === 2016 ? 'end' : 'middle'}
                  >
                    <text
                      x={v === 2015 ? 5 : 0}
                      y={yOil(oilPoint(v).brent) + (v < 2015 ? 21 : -13)}
                      fill={series.brent.color}
                    >
                      ${fmt(oilPoint(v).brent, 1)}
                    </text>
                    <text
                      y={yKzt(oilPoint(v).kzt) + (v === 2016 && y1 - tengeTop < 128 ? 21 : -13)}
                      fill={series.gdp.color}
                    >
                      {fmt(oilPoint(v).kzt, 1)} ₸
                    </text>
                  </g>
                ))}
              </g>
            )}
            {mark !== null && (
              <g className="ol-tooltip">
                <line
                  x1={x(mark)}
                  x2={x(mark)}
                  y1={y0}
                  y2={y1}
                  stroke="#ffffff7d"
                  strokeDasharray="3 3"
                />
                <g
                  transform={`translate(${Math.min(w - 136, Math.max(0, x(mark) + (x(mark) > w / 2 ? -151 : 15)))} ${Math.min(y1 - (pair ? 78 : 60), Math.max(y0, yOil(oilPoint(mark).brent) - 32))})`}
                >
                  <rect
                    width={136}
                    height={pair ? 78 : 60}
                    rx="8"
                    stroke="#505054"
                    fill="#1d2226"
                  />
                  <text x="12" y="21" fill="#fff">
                    {mark}
                  </text>
                  <text x="12" y="43" fill={series.brent.color}>
                    Brent · ${fmt(oilPoint(mark).brent, 2)}
                  </text>
                  {pair && (
                    <text x="12" y="63" fill={series.gdp.color}>
                      Курс · {fmt(oilPoint(mark).kzt, 2)} ₸
                    </text>
                  )}
                </g>
              </g>
            )}
          </g>
        )}
        <rect
          x={left}
          y={y0 - 10}
          width={right - left}
          height={y1 - y0 + 30}
          className="ol-track"
          fill="transparent"
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={year}
          aria-valuetext={caption(year, scene)}
          onPointerDown={(e) => {
            if (e.pointerType === 'touch') touchStartX.current = e.clientX
            else pointer(e)
          }}
          onPointerMove={(e) => {
            // A vertical swipe should not flash a tooltip before the browser takes over.
            if (e.pointerType === 'touch' && Math.abs(e.clientX - touchStartX.current) < 10) return
            pointer(e)
          }}
          onPointerUp={(e) => {
            if (e.pointerType === 'touch') pointer(e)
          }}
          onPointerCancel={() => setHover(null)}
          onPointerLeave={(e) => {
            if (e.pointerType !== 'touch') setHover(null)
          }}
          onFocus={(e) => {
            if (!mark && e.currentTarget.matches(':focus-visible')) set(year)
          }}
          onBlur={() => setHover(null)}
          onKeyDown={keyboard}
        />
      </svg>
      {pair && (
        <button
          type="button"
          className="ol-zoom"
          aria-label={
            all ? '2013–2016. Показать только эти годы' : 'Все 20 лет. Показать весь период'
          }
          onClick={() => {
            setAll((v) => !v)
            setHover(null)
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            aria-hidden
          >
            <circle cx="6.5" cy="6.5" r="5" />
            <path d="M10 10L15 15M4 6.5H9" />
            {all && <path d="M6.5 4V9" />}
          </svg>
          {all ? '2013–2016' : 'Все 20 лет'}
        </button>
      )}
    </div>
  )
}
