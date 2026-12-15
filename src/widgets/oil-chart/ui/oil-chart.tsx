import { leastIndex } from 'd3-array'
import { area, line } from 'd3-shape'
import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import {
  KZT_LINKS,
  OIL_POINTS,
  RULE,
  STRENGTH_LABEL,
  formatAgreement,
  formatReason,
  pairYears,
  type Link,
  type OilPoint,
} from '@/entities/resource-curse'
import { formatLogChange, formatNumber, formatSigned } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import { geometry, PANEL_GAP, READOUT_W, toLog } from '../model/geometry'
import { DESCRIBE, STATES, type OilChartState } from '../model/states'
import './oil-chart.css'

/** An event line; `row` 1 lifts the label above a neighbour's. */
export type ChartMarker = { year: number; label: string; row?: 0 | 1 }

type OilChartProps = {
  state: OilChartState
  /** The introductory core already traces this line as its layers turn into years. */
  fromCore?: boolean
  /** Events drawn as vertical lines in the `events` state. */
  markers?: ChartMarker[]
}

const LABELLED: Record<'levels' | 'changes', Set<number>> = {
  levels: new Set([2006, 2008, 2014, 2016, 2020, 2022, 2025]),
  changes: new Set([2009, 2015, 2016, 2020, 2021, 2022]),
}
/** Yearly changes are log differences; the axes are labelled in plain percent. */
const CHANGE_X_TICKS = [-0.4, -0.2, 0, 0.2, 0.5]
const CHANGE_Y_TICKS = [0, 0.2, 0.4]
const pctLabel = (pct: number) =>
  pct === 0 ? '0' : `${pct > 0 ? '+' : '−'}${formatNumber(Math.abs(pct) * 100)}%`

const move = (x: number, y: number): CSSProperties => ({ transform: `translate(${x}px, ${y}px)` })
/** `d` as a CSS property animates between paths; the attribute stays for older browsers. */
const pathStyle = (d: string, opacity: number): CSSProperties =>
  ({ d: `path("${d}")`, opacity }) as CSSProperties

// A missing observation breaks the trajectory instead of joining unrelated years.
const runs: OilPoint[][] = []
for (const point of OIL_POINTS) {
  const last = runs.at(-1)
  if (last && last[last.length - 1].year + 1 === point.year) last.push(point)
  else runs.push([point])
}

function trajectory(x: (point: OilPoint) => number, y: (point: OilPoint) => number) {
  const path = line<OilPoint>().x(x).y(y)
  return runs.map((run) => path(run)).join('')
}

/**
 * Brent and the tenge through 2006–2025, which then collapse into a scatter
 * «Brent × tenge» where the link is measured, first on levels and then on
 * yearly changes. One chart, many states: the marks move between them, so the
 * reader sees where each point comes from.
 */
export function OilChart({ state, markers = [], fromCore = false }: OilChartProps) {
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
  const exploreBrent = fromCore && state === 'brent' && OIL_POINTS.length > 0

  // the Brent line draws itself the first time it appears
  useLayoutEffect(() => {
    const path = brentRef.current
    if (fromCore || !showBrent || drawn.current || !path || !ready) return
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
  }, [fromCore, showBrent, ready])

  if (!g) return <div ref={ref} className="oil-chart" />

  const { xTime, xBrent, xChange, yBrent, yKzt, yChange } = g
  /** Where a year's dot sits in the current state; null when it has no value there. */
  const place = (p: OilPoint): [number, number] | null => {
    if (time) return [xTime(p.year), yKzt(p.kzt)]
    if (mode === 'levels') return [xBrent(p.brent), yKzt(p.kzt)]
    if (p.dBrent === undefined || p.dKzt === undefined) return null
    return [xChange(p.dBrent), yChange(p.dKzt)]
  }

  const brentD = trajectory(
    (p) => xTime(p.year),
    (p) => yBrent(p.brent),
  )
  const kztD = trajectory(
    (p) => xTime(p.year),
    (p) => yKzt(p.kzt),
  )
  const trajD = trajectory(
    (p) => xBrent(p.brent),
    (p) => yKzt(p.kzt),
  )

  const link: Link | null = spec.emph && mode !== 'time' ? KZT_LINKS[mode][spec.emph] : null
  let trendD = 'M0,0'
  if (link && link.r !== null) {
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
    <g style={{ opacity: on ? 1 : 0 }} aria-hidden={!on}>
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
    <g style={{ opacity: on ? 1 : 0 }} aria-hidden={!on}>
      {values.map((v) => (
        <g key={v} style={move(scale(v), g.y1)}>
          <text className="oc-tick" y={20} textAnchor="middle">
            {label(v)}
          </text>
        </g>
      ))}
    </g>
  )

  const kztTitle = mode === 'changes' ? 'Изменение курса тенге к доллару' : 'Тенге за доллар'
  const hoverPos = hover ? place(hover) : null

  return (
    <div
      ref={ref}
      className={`oil-chart${spec.dim ? ' is-dim' : ''}${g.short ? ' is-short' : ''}`}
      data-state={state}
    >
      <svg
        className={exploreBrent ? 'oc-svg is-explorable' : 'oc-svg'}
        viewBox={`0 0 ${W} ${H}`}
        role={exploreBrent ? 'group' : 'img'}
        aria-label={DESCRIBE[state]}
      >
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
          aria-hidden={!showKzt}
        >
          {kztTitle}
        </text>
        <text
          className="oc-title"
          textAnchor="end"
          style={{ ...move(g.x1, g.y1 + 40), opacity: time ? 0 : 1 }}
          aria-hidden={time}
        >
          {mode === 'changes' ? 'Изменение цены Brent за год →' : 'Brent, $ за баррель →'}
        </text>

        <g style={{ opacity: spec.markers ? 1 : 0 }} aria-hidden>
          {markers.map((m) => (
            <g key={m.year} style={move(xTime(m.year), 0)}>
              <line className="oc-marker" y1={g.y0 - 6} y2={g.y1} />
              <text
                className="oc-marker-label"
                y={g.y0 - 12 - (m.row ?? 0) * 14}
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
        <path className="oc-trend" d={trendD} style={{ opacity: link?.r != null ? 1 : 0 }} />
        {exploreBrent && <BrentWash g={g} />}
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
          const labelLeft = x > g.x1 - 36
          return (
            <g key={p.year} className={cls} style={{ ...move(x, y), opacity: visible ? 1 : 0 }}>
              <circle className="v" style={{ r: time ? 2.5 : 6 } as CSSProperties} />
              {!time && LABELLED[mode].has(p.year) && !(g.short && muted) && (
                <text
                  key={mode}
                  className="oc-dot-label"
                  x={labelLeft ? -9 : 9}
                  y={-8}
                  textAnchor={labelLeft ? 'end' : 'start'}
                >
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
            const p = OIL_POINTS.find((point) => point.year === c.year)
            if (!p) return null
            const y = c.series === 'brent' ? yBrent(p.brent) : yKzt(p.kzt)
            // The high plateau just before 2014 needs the space above it on a narrow chart.
            const beside = exploreBrent && !c.below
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
                {!exploreBrent && <circle className="pin" r={4.5} />}
                <text
                  className="lbl"
                  x={beside ? 8 : 0}
                  y={c.below ? 26 : -14}
                  textAnchor={beside ? 'start' : 'middle'}
                >
                  {text}
                </text>
              </g>
            )
          })}
        </g>
        {exploreBrent && <BrentYears g={g} />}
      </svg>

      {!time && (
        <Readout
          key={state}
          link={link}
          width={g.side ? READOUT_W : Math.min(W, 420)}
          style={{ left: g.side ? g.x1 + 28 : 0, top: g.side ? g.y0 : 4 }}
        />
      )}

      {showKzt && hover && hoverPos && (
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
              <> ({formatLogChange(hover.dBrent)})</>
            )}
          </span>
          <span>
            {formatNumber(hover.kzt)} ₸ за $
            {mode === 'changes' && hover.dKzt !== undefined && (
              <> ({formatLogChange(hover.dKzt)})</>
            )}
          </span>
        </div>
      )}
    </div>
  )
}

type OilPlot = { g: ReturnType<typeof geometry> }

function BrentWash({ g }: OilPlot) {
  const id = useId()
  const wash = area<OilPoint>()
    .x((p) => g.xTime(p.year))
    .y0(g.yBrent(0))
    .y1((p) => g.yBrent(p.brent))
  return (
    <g aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="var(--oil)" stopOpacity={0.2} />
          <stop offset="1" stopColor="var(--oil)" stopOpacity={0.01} />
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} d={runs.map((run) => wash(run)).join('')} />
    </g>
  )
}

/** One tab stop for the entire series. The full plot is a touch target, including on phones. */
function BrentYears({ g }: OilPlot) {
  const [active, setActive] = useState<number | null>(null)
  const index = active ?? 0
  const point = OIL_POINTS[index]
  const last = OIL_POINTS.length - 1
  const x = g.xTime(point.year)
  const y = g.yBrent(point.brent)
  const price = formatNumber(point.brent, 2)

  const onPointer = (event: PointerEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const ratio = (event.clientX - box.left) / box.width
    const year = g.xTime.invert(g.x0 - 8 + ratio * (g.x1 - g.x0 + 16))
    setActive(leastIndex(OIL_POINTS, (p) => Math.abs(p.year - year)) ?? null)
  }
  const onKeyDown = (event: KeyboardEvent<SVGRectElement>) => {
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        setActive(Math.min(last, index + 1))
        break
      case 'ArrowLeft':
      case 'ArrowDown':
        setActive(Math.max(0, index - 1))
        break
      case 'Home':
        setActive(0)
        break
      case 'End':
        setActive(last)
        break
      case 'Escape':
        setActive(null)
        break
      default:
        return
    }
    event.preventDefault()
  }

  return (
    <g className="oc-years">
      {active !== null && <line x1={x} x2={x} y1={y} y2={g.y1} className="oc-guide" />}
      {OIL_POINTS.map((p, i) => {
        const marked = STATES.brent.callouts?.some((c) => c.year === p.year)
        return (
          <g key={p.year} transform={`translate(${g.xTime(p.year)} ${g.yBrent(p.brent)})`}>
            {(marked || active === i) && <circle className="oc-halo" r={active === i ? 11 : 9} />}
            <circle className="oc-year" r={active === i ? 6 : marked ? 5 : 3.5} />
          </g>
        )
      })}
      {active !== null && (
        <g
          className="oc-year-tip"
          transform={`translate(${Math.max(60, Math.min(x, g.x1 - 48))} ${Math.max(16, y - 30)})`}
        >
          <rect x={-56} y={-14} width={112} height={28} rx={7} />
          <text textAnchor="middle" dy="0.34em">
            {point.year} · ${price}
          </text>
        </g>
      )}
      <rect
        className="oc-year-track"
        x={g.x0 - 8}
        y={g.y0}
        width={g.x1 - g.x0 + 16}
        height={g.y1 - g.y0}
        fill="transparent"
        role="slider"
        tabIndex={0}
        aria-label="Цена Brent по годам"
        aria-valuemin={OIL_POINTS[0].year}
        aria-valuemax={OIL_POINTS[last].year}
        aria-valuenow={point.year}
        aria-valuetext={`${point.year} год, ${price} доллара за баррель`}
        onPointerDown={onPointer}
        onPointerMove={onPointer}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch') setActive(null)
        }}
        onFocus={() => setActive((i) => i ?? 0)}
        onBlur={() => setActive(null)}
        onKeyDown={onKeyDown}
      />
    </g>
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
  if (!link || link.r === null) {
    return (
      <div className="oc-readout" style={{ ...style, width }}>
        <div className="oc-readout-head">
          <span className="oc-readout-r">r</span>
          <span>коэффициент корреляции</span>
        </div>
        <p className="oc-readout-word">
          {link
            ? `${link.label} · ${formatReason(link)}`
            : 'Знак указывает направление связи. При |r| = 1 точки лежат на одной прямой. При r = 0 линейной связи нет.'}
        </p>
      </div>
    )
  }
  const pos = link.magnitude * 100
  return (
    <div className="oc-readout" style={{ ...style, width }}>
      <div className="oc-readout-head">
        <span className="oc-readout-r">r = {formatSigned(link.r)}</span>
        <span>
          {pairYears(link)} · n = {link.points.length}
        </span>
      </div>
      <p className="oc-bar-cap">
        {STRENGTH_LABEL[link.strength]} · |r| = {formatNumber(link.magnitude, 2)}
      </p>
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
      <p className="oc-readout-word">{formatAgreement(link)}</p>
      <p className="oc-method">
        {link.mode === 'changes' ? 'Δ ln за год · шкалы в процентах' : 'Среднегодовые уровни'}
      </p>
    </div>
  )
}
