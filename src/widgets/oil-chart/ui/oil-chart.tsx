import { scaleLinear } from 'd3-scale'
import { line } from 'd3-shape'
import { type CSSProperties, useLayoutEffect, useRef, useState } from 'react'
import {
  OIL_POINTS,
  PERIODS,
  RULE,
  STRENGTH_LABEL,
  oilPoint,
  type OilPoint,
} from '@/entities/resource-curse'
import { formatNumber, formatSigned } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import { DESCRIBE, STATES, type OilChartState, type StateSpec } from '../model/states'
import './oil-chart.css'

/** An event line; `row` 1 lifts the label above a neighbour's. */
export type ChartMarker = { year: number; label: string; row?: 0 | 1 }

type OilChartProps = {
  state: OilChartState
  /** Events drawn as vertical lines in the `events` state. */
  markers?: ChartMarker[]
}

const READOUT_W = 260
const READOUT_ABOVE = 186
const LABELLED_YEARS = new Set([2006, 2008, 2014, 2016, 2020, 2022, 2025])
const PANEL_GAP = 64

const move = (x: number, y: number): CSSProperties => ({ transform: `translate(${x}px, ${y}px)` })
/** `d` as a CSS property animates between paths; the attribute stays for older browsers. */
const pathStyle = (d: string, opacity: number): CSSProperties =>
  ({ d: `path("${d}")`, opacity }) as CSSProperties

function geometry(spec: StateSpec, W: number, H: number) {
  const narrow = W < 560
  const m = { t: 40, r: narrow ? 16 : 24, b: 48, l: narrow ? 44 : 56 }
  // the scatter keeps room for the link-strength readout: beside it when wide, above when narrow
  const side = W >= 760
  if (spec.mode === 'scatter') {
    if (side) m.r += READOUT_W + 28
    else m.t += READOUT_ABOVE
  }
  const x0 = m.l
  const x1 = W - m.r
  const y0 = m.t
  const y1 = H - m.b
  const split = y0 + (y1 - y0 - PANEL_GAP) * 0.42
  const time = spec.mode === 'time'
  const both = spec.panels === 'both'
  return {
    side,
    x0,
    x1,
    y0,
    y1,
    split,
    time,
    both,
    xTime: scaleLinear([2006, 2025], [x0, x1]),
    xBrent: scaleLinear([30, 120], [x0, x1]),
    yBrent: scaleLinear([0, 120], both ? [split, y0] : [y1, y0]),
    yKzt: scaleLinear([100, 550], time ? [y1, split + PANEL_GAP] : [y1, y0]),
  }
}

/**
 * Brent and the tenge through 2006–2025, which then collapse into a scatter
 * «Brent × tenge» where the link is measured. One chart, many states: the
 * marks move between them, so the reader sees where each point comes from.
 */
export function OilChart({ state, markers = [] }: OilChartProps) {
  const [ref, { width: W, height: H }] = useSize<HTMLDivElement>()
  const [hover, setHover] = useState<OilPoint | null>(null)
  const brentRef = useRef<SVGPathElement>(null)
  const drawn = useRef(false)
  const spec = STATES[state]
  const ready = W > 0 && H > 0
  const g = ready ? geometry(spec, W, H) : null
  const showBrent = spec.mode === 'time' && spec.brent
  const showKzt = spec.mode === 'scatter' || spec.kzt

  // the Brent line draws itself the first time it appears
  useLayoutEffect(() => {
    const path = brentRef.current
    if (!showBrent || drawn.current || !path || !ready) return
    drawn.current = true
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const length = path.getTotalLength()
    path.style.transition = 'none'
    path.style.strokeDasharray = `${length}`
    path.style.strokeDashoffset = `${length}`
    path.getBoundingClientRect()
    path.style.transition = 'stroke-dashoffset 1.8s ease-in-out, opacity 0.6s ease'
    path.style.strokeDashoffset = '0'
    path.addEventListener(
      'transitionend',
      () => {
        path.style.transition = ''
        path.style.strokeDasharray = ''
        path.style.strokeDashoffset = ''
      },
      { once: true },
    )
  }, [showBrent, ready])

  if (!g) return <div ref={ref} className="oil-chart" />

  const { xTime, xBrent, yBrent, yKzt, time } = g
  const brentD = line<OilPoint>()
    .x((p) => xTime(p.year))
    .y((p) => yBrent(p.brent))(OIL_POINTS)!
  const kztD = line<OilPoint>()
    .x((p) => xTime(p.year))
    .y((p) => yKzt(p.kzt))(OIL_POINTS)!
  const trajD = line<OilPoint>()
    .x((p) => xBrent(p.brent))
    .y((p) => yKzt(p.kzt))(OIL_POINTS)!

  const period = spec.emph ? PERIODS[spec.emph] : null
  let trendD = ''
  if (period) {
    const xs = period.points.map((p) => p.brent)
    const a = Math.min(...xs)
    const b = Math.max(...xs)
    const y = (x: number) => period.intercept + period.slope * x
    trendD = `M${xBrent(a)},${yKzt(y(a))}L${xBrent(b)},${yKzt(y(b))}`
  }

  const yTicks = (
    values: number[],
    scale: (v: number) => number,
    label: (v: number) => string,
    on: boolean,
  ) => (
    <g style={{ opacity: on ? 1 : 0 }}>
      {values.map((v) => (
        <g key={v} style={move(g.x0, scale(v))}>
          <line className="oc-grid" x2={g.x1 - g.x0} />
          <text className="oc-tick" x={-10} dy="0.32em" textAnchor="end">
            {label(v)}
          </text>
        </g>
      ))}
    </g>
  )
  const xTicks = (
    values: number[],
    scale: (v: number) => number,
    label: (v: number) => string,
    on: boolean,
  ) => (
    <g style={{ opacity: on ? 1 : 0 }}>
      {values.map((v) => (
        <g key={v} style={move(scale(v), g.y1)}>
          <text className="oc-tick" y={20} textAnchor="middle">
            {label(v)}
          </text>
        </g>
      ))}
    </g>
  )

  const hoverPos = hover
    ? { x: time ? xTime(hover.year) : xBrent(hover.brent), y: yKzt(hover.kzt) }
    : null

  return (
    <div ref={ref} className={`oil-chart${spec.dim ? ' is-dim' : ''}`} data-state={state}>
      <svg className="oc-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={DESCRIBE[state]}>
        {yTicks([0, 40, 80, 120], yBrent, (v) => `$${v}`, showBrent)}
        {yTicks([200, 300, 400, 500], yKzt, (v) => formatNumber(v), showKzt)}
        {xTicks([2006, 2010, 2015, 2020, 2025], xTime, String, time)}
        {xTicks([40, 60, 80, 100, 120], xBrent, (v) => `$${v}`, !time)}

        <text className="oc-title" style={{ ...move(8, g.y0 - 18), opacity: showBrent ? 1 : 0 }}>
          Brent, $ за баррель
        </text>
        <text
          className="oc-title"
          style={{ ...move(8, (time ? g.split + PANEL_GAP : g.y0) - 18), opacity: showKzt ? 1 : 0 }}
        >
          Тенге за доллар
        </text>
        <text
          className="oc-title"
          textAnchor="end"
          style={{ ...move(g.x1, g.y1 + 40), opacity: time ? 0 : 1 }}
        >
          Brent, $ за баррель →
        </text>

        <g style={{ opacity: spec.markers ? 1 : 0 }} aria-hidden>
          {markers.map((m) => {
            const x = xTime(m.year)
            const anchor = m.year >= 2024 ? 'end' : 'middle'
            return (
              <g key={m.year} style={move(x, 0)}>
                <line className="oc-marker" y1={g.y0 - 6} y2={g.y1} />
                <text
                  className="oc-marker-label"
                  y={g.y0 - 12 - (m.row ?? 0) * 16}
                  textAnchor={anchor}
                >
                  {m.label}
                </text>
              </g>
            )
          })}
        </g>

        <path
          className="oc-traj"
          d={trajD}
          style={pathStyle(trajD, time ? 0 : spec.emph ? 0.25 : 0.6)}
        />
        <path className="oc-trend" d={trendD || 'M0,0'} style={{ opacity: period ? 1 : 0 }} />
        <path
          ref={brentRef}
          className="oc-line oc-brent"
          d={brentD}
          style={pathStyle(brentD, showBrent ? 1 : 0)}
        />
        <path
          className="oc-line oc-kzt"
          d={kztD}
          style={pathStyle(kztD, time && spec.kzt ? 1 : 0)}
        />

        {OIL_POINTS.map((p) => {
          const emph = period ? p[period.id] : false
          const muted = period ? !p[period.id] : false
          const cls = ['oc-dot', emph && 'is-emph', muted && 'is-muted', !showKzt && 'is-off']
            .filter(Boolean)
            .join(' ')
          return (
            <g
              key={p.year}
              className={cls}
              style={{
                ...move(time ? xTime(p.year) : xBrent(p.brent), yKzt(p.kzt)),
                opacity: showKzt ? 1 : 0,
              }}
            >
              <circle className="v" style={{ r: time ? 2.5 : 6 } as CSSProperties} />
              {!time && LABELLED_YEARS.has(p.year) && (
                <text className="oc-dot-label" x={9} y={-8}>
                  {p.year}
                </text>
              )}
              <circle
                className="hit"
                r={13}
                onPointerEnter={() => setHover(p)}
                onPointerLeave={() => setHover(null)}
              />
            </g>
          )
        })}

        <g key={state} aria-hidden>
          {spec.callouts?.map((c) => {
            const p = oilPoint(c.year)
            const x = xTime(c.year)
            const y = c.series === 'brent' ? yBrent(p.brent) : yKzt(p.kzt)
            const text =
              c.series === 'brent'
                ? `${c.year}: $${formatNumber(p.brent)}`
                : `${c.year}: ${formatNumber(p.kzt)} ₸`
            return (
              <g
                key={`${c.series}${c.year}`}
                className={`oc-callout is-${c.series}`}
                style={move(x, y)}
              >
                <circle className="pin" r={4.5} />
                <text className="lbl" y={c.below ? 26 : -14} textAnchor="middle">
                  {text}
                </text>
              </g>
            )
          })}
        </g>
      </svg>

      {spec.mode === 'scatter' && (
        <Readout
          key={spec.emph ?? 'intro'}
          period={spec.emph}
          style={{ left: g.side ? g.x1 + 28 : g.x0, top: g.side ? g.y0 : g.y0 - READOUT_ABOVE }}
        />
      )}

      {hover && hoverPos && (
        <div
          className="oc-tip"
          style={{ left: Math.min(hoverPos.x + 14, W - 150), top: Math.max(hoverPos.y - 70, 0) }}
        >
          <b>{hover.year}</b>
          <span>Brent ${formatNumber(hover.brent, 1)}</span>
          <span>{formatNumber(hover.kzt)} ₸ за $</span>
        </div>
      )}
    </div>
  )
}

function Readout({ period: id, style }: { period?: 'p1' | 'p2'; style: CSSProperties }) {
  if (!id) {
    return (
      <div className="oc-readout" style={{ ...style, width: READOUT_W }}>
        <div className="oc-readout-head">
          <span className="oc-readout-r">r</span>
          <span>коэффициент корреляции</span>
        </div>
        <p className="oc-readout-word">
          Насколько точки ложатся на одну прямую: 0 — никак, ±1 — точно. Знак говорит, в какую
          сторону наклон.
        </p>
      </div>
    )
  }
  const period = PERIODS[id]
  const against = period.aligned < 0
  const pos = Math.max(0, Math.min(1, period.aligned)) * 100
  return (
    <div className="oc-readout" style={{ ...style, width: READOUT_W }}>
      <div className="oc-readout-head">
        <span className="oc-readout-r">r = {formatSigned(period.r)}</span>
        <span>
          {period.label}, {period.points.length} лет
        </span>
      </div>
      <div className="oc-bar" aria-hidden>
        <span className="b weak" style={{ width: `${RULE.moderate * 100}%` }} />
        <span className="b moderate" style={{ width: `${(RULE.strong - RULE.moderate) * 100}%` }} />
        <span className="b strong" style={{ width: `${(1 - RULE.strong) * 100}%` }} />
        <i className="mark" style={{ left: `${pos}%` }} />
      </div>
      <div className="oc-scale" aria-hidden>
        <span style={{ left: 0 }}>0</span>
        <span style={{ left: `${RULE.moderate * 100}%` }}>{formatNumber(RULE.moderate, 1)}</span>
        <span style={{ left: `${RULE.strong * 100}%` }}>{formatNumber(RULE.strong, 1)}</span>
        <span style={{ left: '100%' }}>1</span>
      </div>
      <p className="oc-readout-word">
        {against
          ? 'знак против ожидаемого — слабая связь'
          : `${STRENGTH_LABEL[period.strength]} в ожидаемую сторону`}
      </p>
    </div>
  )
}
