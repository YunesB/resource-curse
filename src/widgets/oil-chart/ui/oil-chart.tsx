import { scaleLinear } from 'd3-scale'
import { line } from 'd3-shape'
import { type CSSProperties, useLayoutEffect, useRef, useState } from 'react'
import {
  KZT_LINKS,
  OIL_POINTS,
  RULE,
  STRENGTH_LABEL,
  oilPoint,
  type Link,
  type OilPoint,
} from '@/entities/resource-curse'
import { formatNumber, formatSigned, plural } from '@/shared/lib/format'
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
/** Above the plot the readout runs the chart's full width, so its header fits one line. */
const READOUT_ABOVE = 184
const PANEL_GAP = 64
const LABELLED: Record<'levels' | 'changes', Set<number>> = {
  levels: new Set([2006, 2008, 2014, 2016, 2020, 2022, 2025]),
  changes: new Set([2009, 2015, 2016, 2020, 2021, 2022]),
}
/** Yearly changes are log differences; the axes are labelled in plain percent. */
const CHANGE_X_TICKS = [-0.4, -0.2, 0, 0.2, 0.5]
const CHANGE_Y_TICKS = [0, 0.2, 0.4]
const toLog = (pct: number) => Math.log(1 + pct)
const pctLabel = (pct: number) =>
  pct === 0 ? '0' : `${pct > 0 ? '+' : '−'}${formatNumber(Math.abs(pct) * 100)}%`

const move = (x: number, y: number): CSSProperties => ({ transform: `translate(${x}px, ${y}px)` })
/** `d` as a CSS property animates between paths; the attribute stays for older browsers. */
const pathStyle = (d: string, opacity: number): CSSProperties =>
  ({ d: `path("${d}")`, opacity }) as CSSProperties

function geometry(spec: StateSpec, W: number, H: number) {
  const narrow = W < 560
  const m = { t: 40, r: narrow ? 16 : 24, b: 48, l: narrow ? 44 : 56 }
  // the scatters keep room for the link-strength readout: beside them when wide, above when narrow
  const side = W >= 760
  if (spec.mode !== 'time') {
    if (side) m.r += READOUT_W + 28
    else m.t += READOUT_ABOVE
  }
  const x0 = m.l
  const x1 = W - m.r
  const y0 = m.t
  const y1 = H - m.b
  const split = y0 + (y1 - y0 - PANEL_GAP) * 0.42
  const time = spec.mode === 'time'
  return {
    side,
    x0,
    x1,
    y0,
    y1,
    split,
    xTime: scaleLinear([2006, 2025], [x0, x1]),
    xBrent: scaleLinear([30, 120], [x0, x1]),
    xChange: scaleLinear([toLog(-0.5), toLog(0.75)], [x0, x1]),
    yBrent: scaleLinear([0, 120], spec.panels === 'both' ? [split, y0] : [y1, y0]),
    yKzt: scaleLinear([100, 550], time ? [y1, split + PANEL_GAP] : [y1, y0]),
    yChange: scaleLinear([toLog(-0.1), toLog(0.65)], [y1, y0]),
  }
}

/**
 * Brent and the tenge through 2006–2025, which then collapse into a scatter
 * «Brent × tenge» where the link is measured, first on levels and then on
 * yearly changes. One chart, many states: the marks move between them, so the
 * reader sees where each point comes from.
 */
export function OilChart({ state, markers = [] }: OilChartProps) {
  const [ref, { width: W, height: H }] = useSize<HTMLDivElement>()
  const [hover, setHover] = useState<OilPoint | null>(null)
  const brentRef = useRef<SVGPathElement>(null)
  const drawn = useRef(false)
  const spec = STATES[state]
  const ready = W > 0 && H > 0
  const g = ready ? geometry(spec, W, H) : null
  const { mode } = spec
  const time = mode === 'time'
  const showBrent = time && spec.brent
  const showKzt = !time || spec.kzt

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

  const { xTime, xBrent, xChange, yBrent, yKzt, yChange } = g
  /** Where a year's dot sits in the current state; null when it has no value there. */
  const place = (p: OilPoint): [number, number] | null => {
    if (time) return [xTime(p.year), yKzt(p.kzt)]
    if (mode === 'levels') return [xBrent(p.brent), yKzt(p.kzt)]
    if (p.dBrent === undefined || p.dKzt === undefined) return null
    return [xChange(p.dBrent), yChange(p.dKzt)]
  }

  const brentD = line<OilPoint>()
    .x((p) => xTime(p.year))
    .y((p) => yBrent(p.brent))(OIL_POINTS)!
  const kztD = line<OilPoint>()
    .x((p) => xTime(p.year))
    .y((p) => yKzt(p.kzt))(OIL_POINTS)!
  const trajD = line<OilPoint>()
    .x((p) => xBrent(p.brent))
    .y((p) => yKzt(p.kzt))(OIL_POINTS)!

  const link: Link | null = spec.emph && mode !== 'time' ? KZT_LINKS[mode][spec.emph] : null
  let trendD = 'M0,0'
  if (link) {
    const xs = link.points.map((p) => p.x)
    const a = Math.min(...xs)
    const b = Math.max(...xs)
    const fx = mode === 'levels' ? xBrent : xChange
    const fy = mode === 'levels' ? yKzt : yChange
    const y = (x: number) => link.intercept + link.slope * x
    trendD = `M${fx(a)},${fy(y(a))}L${fx(b)},${fy(y(b))}`
  }
  const inLink = (year: number) => !!link && link.points.some((p) => p.year === year)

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

  const kztTitle = mode === 'changes' ? 'Тенге за доллар: изменение за год' : 'Тенге за доллар'
  const hoverPos = hover ? place(hover) : null

  return (
    <div ref={ref} className={`oil-chart${spec.dim ? ' is-dim' : ''}`} data-state={state}>
      <svg className="oc-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={DESCRIBE[state]}>
        {yTicks([0, 40, 80, 120], yBrent, (v) => `$${v}`, showBrent)}
        {yTicks([200, 300, 400, 500], yKzt, (v) => formatNumber(v), showKzt && mode !== 'changes')}
        {yTicks(
          CHANGE_Y_TICKS.map(toLog),
          yChange,
          (v) => pctLabel(Math.exp(v) - 1),
          mode === 'changes',
        )}
        {xTicks([2006, 2010, 2015, 2020, 2025], xTime, String, time)}
        {xTicks([40, 60, 80, 100, 120], xBrent, (v) => `$${v}`, mode === 'levels')}
        {xTicks(
          CHANGE_X_TICKS.map(toLog),
          xChange,
          (v) => pctLabel(Math.exp(v) - 1),
          mode === 'changes',
        )}

        <g style={{ opacity: mode === 'changes' ? 1 : 0 }} aria-hidden>
          <line className="oc-zero" x1={xChange(0)} x2={xChange(0)} y1={g.y0} y2={g.y1} />
          <line className="oc-zero" x1={g.x0} x2={g.x1} y1={yChange(0)} y2={yChange(0)} />
        </g>

        <text className="oc-title" style={{ ...move(8, g.y0 - 18), opacity: showBrent ? 1 : 0 }}>
          Brent, $ за баррель
        </text>
        <text
          className="oc-title"
          style={{ ...move(8, (time ? g.split + PANEL_GAP : g.y0) - 18), opacity: showKzt ? 1 : 0 }}
        >
          {kztTitle}
        </text>
        <text
          className="oc-title"
          textAnchor="end"
          style={{ ...move(g.x1, g.y1 + 40), opacity: time ? 0 : 1 }}
        >
          {mode === 'changes' ? 'Brent: изменение за год →' : 'Brent, $ за баррель →'}
        </text>

        <g style={{ opacity: spec.markers ? 1 : 0 }} aria-hidden>
          {markers.map((m) => (
            <g key={m.year} style={move(xTime(m.year), 0)}>
              <line className="oc-marker" y1={g.y0 - 6} y2={g.y1} />
              <text
                className="oc-marker-label"
                y={g.y0 - 12 - (m.row ?? 0) * 16}
                textAnchor={m.year >= 2024 ? 'end' : 'middle'}
              >
                {m.label}
              </text>
            </g>
          ))}
        </g>

        <path
          className="oc-traj"
          d={trajD}
          style={pathStyle(trajD, mode === 'levels' ? (link ? 0.25 : 0.6) : 0)}
        />
        <path className="oc-trend" d={trendD} style={{ opacity: link ? 1 : 0 }} />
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
          const at = place(p)
          const visible = showKzt && at !== null
          const emph = inLink(p.year)
          const muted = !!link && !emph
          const cls = ['oc-dot', emph && 'is-emph', muted && 'is-muted', !visible && 'is-off']
            .filter(Boolean)
            .join(' ')
          const [x, y] = at ?? [xChange(0), yChange(0)]
          return (
            <g key={p.year} className={cls} style={{ ...move(x, y), opacity: visible ? 1 : 0 }}>
              <circle className="v" style={{ r: time ? 2.5 : 6 } as CSSProperties} />
              {!time && LABELLED[mode].has(p.year) && (
                <text key={mode} className="oc-dot-label" x={9} y={-8}>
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
            const y = c.series === 'brent' ? yBrent(p.brent) : yKzt(p.kzt)
            const text =
              c.series === 'brent'
                ? `${c.year}: $${formatNumber(p.brent)}`
                : `${c.year}: ${formatNumber(p.kzt)} ₸`
            return (
              <g
                key={`${c.series}${c.year}`}
                className={`oc-callout is-${c.series}`}
                style={move(xTime(c.year), y)}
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

      {!time && (
        <Readout
          key={state}
          link={link}
          width={g.side ? READOUT_W : Math.min(W, 420)}
          style={{ left: g.side ? g.x1 + 28 : 0, top: g.side ? g.y0 : g.y0 - READOUT_ABOVE }}
        />
      )}

      {hover && hoverPos && (
        <div
          className="oc-tip"
          style={{
            left: Math.min(hoverPos[0] + 14, W - 160),
            top: Math.max(hoverPos[1] - 70, 0),
          }}
        >
          <b>{hover.year}</b>
          <span>
            Brent ${formatNumber(hover.brent, 1)}
            {mode === 'changes' && hover.dBrent !== undefined && (
              <> ({pctLabel(Math.exp(hover.dBrent) - 1)})</>
            )}
          </span>
          <span>
            {formatNumber(hover.kzt)} ₸ за $
            {mode === 'changes' && hover.dKzt !== undefined && (
              <> ({pctLabel(Math.exp(hover.dKzt) - 1)})</>
            )}
          </span>
        </div>
      )}
    </div>
  )
}

function Readout({
  link,
  width,
  style,
}: {
  link: Link | null
  width: number
  style: CSSProperties
}) {
  if (!link || link.r === null || link.aligned === null || !link.strength) {
    return (
      <div className="oc-readout" style={{ ...style, width }}>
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
  const against = link.aligned < 0
  const pos = Math.max(0, Math.min(1, link.aligned)) * 100
  return (
    <div className="oc-readout" style={{ ...style, width }}>
      <div className="oc-readout-head">
        <span className="oc-readout-r">r = {formatSigned(link.r)}</span>
        <span>
          {link.label} · {link.points.length}{' '}
          {link.mode === 'changes'
            ? plural(link.points.length, 'изменение', 'изменения', 'изменений')
            : plural(link.points.length, 'год', 'года', 'лет')}
        </span>
      </div>
      <p className="oc-bar-cap">сила связи в ожидаемую сторону</p>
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
        {against ? 'знак против ожидаемого: связь слабая' : STRENGTH_LABEL[link.strength]}
      </p>
    </div>
  )
}
