import { useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { scaleLinear } from 'd3-scale'
import { area, curveMonotoneX, line } from 'd3-shape'
import { ChartTooltip } from './chart-tooltip'
import { useWidth } from './use-width'

export type LinePoint = { x: number; y: number }

type LinePanelProps = {
  data: LinePoint[]
  yDomain: [number, number]
  yTicks: number[]
  formatTick: (v: number) => string
  /** Text at the line's end, e.g. «×4,4». */
  endLabel?: string
  reference?: { y: number; label: string }
  tooltip: (p: LinePoint) => ReactNode
  ariaLabel: string
  height?: number
  color?: string
  /** Area wash under the line; turn off when the axis does not start at zero. */
  wash?: boolean
}

const M = { top: 14, right: 56, bottom: 26, left: 44 }

/** One series over years: 2px line, 10% wash, crosshair that snaps to the nearest year. */
export function LinePanel({
  data,
  yDomain,
  yTicks,
  formatTick,
  endLabel,
  reference,
  tooltip,
  ariaLabel,
  height = 220,
  color = 'var(--series-1)',
  wash = true,
}: LinePanelProps) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)

  const innerW = Math.max(0, width - M.left - M.right)
  const innerH = height - M.top - M.bottom
  const x = scaleLinear()
    .domain([data[0].x, data[data.length - 1].x])
    .range([0, innerW])
  const y = scaleLinear().domain(yDomain).range([innerH, 0])

  const path = line<LinePoint>()
    .x((d) => x(d.x))
    .y((d) => y(d.y))
    .curve(curveMonotoneX)(data)
  const washPath = area<LinePoint>()
    .x((d) => x(d.x))
    .y0(y(yDomain[0]))
    .y1((d) => y(d.y))
    .curve(curveMonotoneX)(data)

  const last = data[data.length - 1]
  const xTicks = [data[0].x, ...data.filter((d) => d.x % 5 === 0).map((d) => d.x), last.x].filter(
    (v, i, arr) => arr.indexOf(v) === i,
  )

  const onPointerMove = (e: PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const xVal = x.invert(e.clientX - box.left)
    let best = 0
    data.forEach((d, i) => {
      if (Math.abs(d.x - xVal) < Math.abs(data[best].x - xVal)) best = i
    })
    setActive(best)
  }
  const onKeyDown = (e: KeyboardEvent<SVGRectElement>) => {
    if (e.key === 'ArrowRight') setActive((i) => Math.min(data.length - 1, (i ?? -1) + 1))
    if (e.key === 'ArrowLeft') setActive((i) => Math.max(0, (i ?? data.length) - 1))
  }

  const point = active !== null ? data[active] : null

  return (
    <div ref={ref} className="relative">
      {width > 0 && (
        <svg width={width} height={height} className="chart-svg" role="img" aria-label={ariaLabel}>
          <g transform={`translate(${M.left},${M.top})`}>
            {yTicks.map((t) => (
              <g key={t} transform={`translate(0,${y(t)})`}>
                <line x2={innerW} className={t === yDomain[0] ? 'chart-baseline' : 'chart-grid'} />
                <text x={-8} dy="0.32em" textAnchor="end">
                  {formatTick(t)}
                </text>
              </g>
            ))}
            {xTicks.map((t) => (
              <text key={t} x={x(t)} y={innerH + 18} textAnchor="middle">
                {t}
              </text>
            ))}
            {reference && (
              <g>
                <line
                  x1={0}
                  x2={innerW}
                  y1={y(reference.y)}
                  y2={y(reference.y)}
                  className="chart-reference"
                />
                <text x={0} y={y(reference.y) - 6}>
                  {reference.label}
                </text>
              </g>
            )}
            {wash && <path d={washPath ?? ''} fill={color} opacity={0.1} />}
            <path
              d={path ?? ''}
              fill="none"
              stroke={color}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <circle
              cx={x(last.x)}
              cy={y(last.y)}
              r={4}
              fill={color}
              stroke="var(--page)"
              strokeWidth={2}
            />
            {endLabel && (
              <text x={x(last.x) + 10} y={y(last.y)} dy="0.32em" className="label-strong">
                {endLabel}
              </text>
            )}
            {point && (
              <g pointerEvents="none">
                <line
                  x1={x(point.x)}
                  x2={x(point.x)}
                  y1={0}
                  y2={innerH}
                  stroke="var(--ink-2)"
                  strokeWidth={1}
                />
                <circle
                  cx={x(point.x)}
                  cy={y(point.y)}
                  r={4.5}
                  fill={color}
                  stroke="var(--page)"
                  strokeWidth={2}
                />
              </g>
            )}
            <rect
              width={innerW}
              height={innerH}
              fill="transparent"
              tabIndex={0}
              aria-label={`${ariaLabel}: стрелками влево и вправо — по годам`}
              onPointerMove={onPointerMove}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(data.length - 1)}
              onBlur={() => setActive(null)}
              onKeyDown={onKeyDown}
            />
          </g>
        </svg>
      )}
      {point && (
        <ChartTooltip x={M.left + x(point.x)} y={M.top + y(point.y)} containerWidth={width}>
          {tooltip(point)}
        </ChartTooltip>
      )}
    </div>
  )
}
