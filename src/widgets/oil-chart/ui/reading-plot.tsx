import { area, line } from 'd3-shape'
import { memo, useId } from 'react'
import { OIL_POINTS, type Link, type OilPoint } from '@/entities/resource-curse'
import { formatLogChange } from '@/shared/lib/format'
import { BottomAxis, GridRows, yearTicks } from '@/shared/ui/chart'
import { coordinates, oilYears, yearLabels, type ReadingFrame } from '../model/geometry'

const translate = (x: number, y: number) => ({ transform: `translate(${x}px, ${y}px)` })
const amber = '#f2b967'
const blue = '#85c8ff'

function Glass({ id, color }: { id: string; color: string }) {
  return (
    <radialGradient id={id} cx=".32" cy=".24" r=".79" color={color}>
      <stop stopColor="#fff" />
      <stop offset=".18" stopColor="currentColor" />
      <stop offset=".53" stopColor="currentColor" stopOpacity=".84" />
      <stop offset=".84" stopColor="currentColor" stopOpacity=".28" />
      <stop offset="1" stopColor="currentColor" stopOpacity=".8" />
    </radialGradient>
  )
}

function Timeline({ g, id }: { g: ReadingFrame; id: string }) {
  const { x, oilY, y, split, gap, x0, x1, y0, y1, short, compact } = g
  const dates = yearTicks(oilYears(compact), x)
  const series = [
    {
      key: 'brent',
      title: 'Brent, $ за баррель',
      scale: oilY,
      top: y0,
      base: split - gap,
      ticks: short ? [40, 100] : [0, 60, 120],
      color: amber,
    },
    {
      key: 'kzt',
      title: 'Тенге за доллар',
      scale: y,
      top: split + gap,
      base: y1,
      ticks: short ? [150, 500] : [100, 300, 500],
      color: blue,
    },
  ] as const
  return (
    <g className="oc-arrive">
      <BottomAxis ticks={dates} scale={x} y={y1 + (short ? 15 : 20)} />
      <rect
        x={x(2016) - g.radius * 1.5}
        width={x(2017) - x(2016) + g.radius * 3}
        y={y0}
        height={y1 - y0}
        fill="var(--ink)"
        fillOpacity=".09"
        stroke="var(--ink)"
        strokeOpacity=".35"
        rx="4"
      />
      <text
        className="oc-title"
        color="var(--ink)"
        x={x(2016.5)}
        y={y0 - (short ? 8 : 13)}
        textAnchor="middle"
      >
        2016–2017
      </text>
      {dates.map((t) => (
        <path
          key={t}
          className="chart-minor"
          d={`M${x(t)} ${y0}V${split - gap} M${x(t)} ${split + gap}V${y1}`}
        />
      ))}
      {series.map(({ key, title, scale, top, base, ticks, color }) => {
        const gradient = id + key
        const path = line<OilPoint>()
          .x((p) => x(p.year))
          .y((p) => scale(p[key]))(OIL_POINTS)!
        const shade = area<OilPoint>()
          .x((p) => x(p.year))
          .y0(base)
          .y1((p) => scale(p[key]))(OIL_POINTS)!
        return (
          <g key={key} color={color}>
            <defs>
              <linearGradient id={gradient} x2="0" y2="1">
                <stop stopColor={color} stopOpacity=".32" />
                <stop offset="1" stopColor={color} stopOpacity=".01" />
              </linearGradient>
            </defs>
            <text className="oc-title" x="1" y={top - (short ? 8 : 13)}>
              {title}
            </text>
            <GridRows ticks={ticks} scale={scale} x0={x0} x1={x1} gap={10} />
            <path fill={`url(#${gradient})`} d={shade} />
            <path d={path} className="oc-glow" />
            <path d={path} className="oc-line" />
          </g>
        )
      })}
    </g>
  )
}

function Axes({ g }: { g: ReadingFrame }) {
  const { x0, x1, y0, y1, x, y, mode, short } = g
  const change = mode === 'changes'
  const xticks = change ? [-0.4, -0.2, 0, 0.2, 0.5].map(Math.log1p) : [40, 60, 80, 100, 120]
  const yticks = change
    ? (y1 - y0 < 65 ? [0, 0.3, 0.6] : [0, 0.2, 0.4, 0.6]).map(Math.log1p)
    : short
      ? [100, 300, 500]
      : [100, 200, 300, 400, 500]
  const label = (v: number) => (change ? formatLogChange(v).replace(',0%', '%') : String(v))
  return (
    <g className="oc-arrive">
      <text x={1} y={y0 - (short ? 8 : 14)} color={blue} className="oc-title">
        {change ? 'Курс доллара за год ↑' : 'Тенге за доллар ↑'}
      </text>
      <text
        x={g.w - 1}
        y={y0 - (short ? 8 : 14)}
        color={amber}
        textAnchor="end"
        className="oc-title"
      >
        {change ? 'Brent за год →' : 'Brent, $ за баррель →'}
      </text>
      <BottomAxis
        ticks={xticks}
        scale={x}
        y={y1 + (short ? 15 : 20)}
        format={label}
        grid={{ top: y0, bottom: y1 }}
      />
      <GridRows
        ticks={yticks}
        scale={y}
        x0={x0}
        x1={x1}
        gap={g.compact ? 6 : 10}
        baseline={0}
        format={label}
      />
    </g>
  )
}

function Fit({ g, link }: { g: ReadingFrame; link: Link }) {
  if (link.r === null) return null
  const xs = link.points.map((p) => p.x)
  const end = (v: number) => `${g.x(v)},${g.y(link.intercept + link.slope * v)}`
  const d = `M${end(Math.min(...xs))}L${end(Math.max(...xs))}`
  return (
    <g color="var(--accent)">
      <path d={d} className="oc-glow" />
      <path d={d} className="oc-line oc-fit" pathLength="1" />
    </g>
  )
}

type PlotProps = { g: ReadingFrame; link: Link | null; selected: OilPoint; omitted?: number }

// Keep the axes, fit and observation marks mounted while just the cursor and labels move.
type LayerProps = Omit<PlotProps, 'selected'> & { id: string }

const Backdrop = memo(function Backdrop({ g, link, omitted, id }: LayerProps) {
  const time = g.mode === 'time'
  return (
    <>
      <defs>
        <Glass id={id + 'oil'} color={amber} />
        <Glass id={id + 'currency'} color={blue} />
        <Glass id={id + 'sample'} color="var(--accent)" />
      </defs>
      {time ? <Timeline g={g} id={id} /> : <Axes key={g.mode} g={g} />}
      {link && <Fit key={`${link.mode}-${link.period}-${omitted}`} g={g} link={link} />}
    </>
  )
})

const Points = memo(function Points({ g, link, omitted, id }: LayerProps) {
  const time = g.mode === 'time'
  const { radius } = g
  const inSample = (year: number) => !link || (year >= link.from && year <= link.to)
  return OIL_POINTS.map((p) => {
    const at = coordinates(g, p)
    const active = inSample(p.year)
    const skip = p.year === omitted
    const xy = at ?? { x: g.x(0), y: g.y(0) }
    const r = time ? radius * 0.6 : active ? radius : radius * 0.64
    return (
      <g key={p.year}>
        <g
          className="oc-point oc-oil"
          style={{ ...translate(xy.x, time ? g.oilY(p.brent) : xy.y), opacity: time ? 1 : 0 }}
        >
          <circle r={radius * 0.6} fill={`url(#${id}oil)`} stroke={amber} />
        </g>
        <g
          className="oc-point"
          style={{ ...translate(xy.x, xy.y), opacity: !at ? 0 : active ? 1 : 0.35 }}
        >
          {skip ? (
            <path d="M-5 -5L5 5M-5 5L5 -5" stroke="#fff" strokeWidth={2} />
          ) : (
            <>
              <circle r={r} fill="#101416" />
              <circle
                r={r}
                fill={active ? `url(#${id}${time ? 'currency' : 'sample'})` : '#5b656d'}
                stroke={time ? blue : active ? 'var(--accent)' : '#c3ced7'}
              />
            </>
          )}
        </g>
      </g>
    )
  })
})

export function ReadingPlot({ g, link, selected, omitted }: PlotProps) {
  const id = useId()
  const time = g.mode === 'time'
  const cursor = coordinates(g, selected)!
  const { radius } = g
  const labels = yearLabels(g, selected.year, link)
  const tag = labels.find((t) => t.year === selected.year)
  const cursorPath = time
    ? `M${cursor.x} ${g.y0}V${g.y1}`
    : `M${g.x0} ${cursor.y}H${cursor.x}V${g.y1}`

  return (
    <svg viewBox={`0 0 ${g.w} ${g.h}`} aria-hidden>
      <Backdrop g={g} link={link} omitted={omitted} id={id} />
      <path d={cursorPath} className="chart-guide" />
      {tag && Math.abs(tag.y - cursor.y) > tag.hh + radius * 2 + 4 && (
        <path
          d={`M${cursor.x} ${cursor.y}L${tag.x} ${tag.y}`}
          stroke="var(--accent)"
          opacity=".6"
        />
      )}
      <Points g={g} link={link} omitted={omitted} id={id} />
      {/* Redraw the chosen point above near-coincident years, without jittering their positions. */}
      {[
        ...(time ? [{ y: g.oilY(selected.brent), color: amber }] : []),
        { y: cursor.y, color: time ? blue : 'var(--accent)' },
      ].map(({ y, color }, i) => (
        <g
          key={selected.year + ':' + i}
          color={color}
          className="oc-point"
          style={translate(cursor.x, y)}
        >
          <circle r={radius * 2.5} fill="currentColor" opacity=".11" />
          <circle r={radius * 1.68} stroke="currentColor" strokeWidth={1.3} fill="none" />
          {omitted !== selected.year && (
            <circle r={radius} fill="currentColor" stroke="#eff6ff" strokeWidth="1.5" />
          )}
        </g>
      ))}
      {labels.map(({ year, x, y }) => (
        <text
          key={year}
          className={year === selected.year ? 'oc-picked oc-year-label' : 'oc-year-label'}
          x={x}
          y={y}
          dy=".32em"
          textAnchor="middle"
        >
          {year}
        </text>
      ))}
    </svg>
  )
}
