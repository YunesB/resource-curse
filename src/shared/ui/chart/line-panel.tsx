import { useState, type ReactNode } from 'react'
import { scaleLinear } from 'd3-scale'
import { area, curveMonotoneX, line } from 'd3-shape'
import { BottomAxis, GridRows } from './axes'
import { PointMarker } from './point-marker'
import { useYearControl } from './year-control'
import { yearTicks } from './year-ticks'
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
  highlight?: { from: number; to: number; color: string }
  tooltip: (p: LinePoint) => ReactNode
  formatValue?: (value: number) => string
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
  highlight,
  tooltip,
  formatValue = formatTick,
  ariaLabel,
  height = 220,
  color = 'var(--series-1)',
  wash = true,
}: LinePanelProps) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)

  const innerW = Math.max(0, width - M.left - M.right)
  const innerH = Math.max(0, height - M.top - M.bottom)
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
  const years = data.map((d) => d.x)
  const xTicks = yearTicks(
    years.filter((t) => t === years[0] || t % 5 === 0 || t === last.x),
    x,
  )
  const point = data.find((d) => d.x === active)
  const current = point ?? last
  const control = useYearControl({
    min: years[0],
    max: last.x,
    years,
    year: current.x,
    label: 'Год наблюдения',
    valueText: `${current.x} год, ${formatValue(current.y)}`,
    onSelect: setActive,
    onClear: () => setActive(null),
  })

  return (
    <div ref={ref} className="relative">
      {innerW > 0 && innerH > 0 && (
        <svg
          width={width}
          height={height}
          className="chart-svg"
          role="group"
          aria-label={ariaLabel}
        >
          <g transform={`translate(${M.left},${M.top})`} aria-hidden>
            <GridRows
              scale={y}
              ticks={yTicks}
              format={formatTick}
              x1={innerW}
              baseline={yDomain[0]}
            />
            <BottomAxis scale={x} ticks={xTicks} y={innerH + 18} active={active} />
            {highlight && (
              <rect
                x={x(highlight.from)}
                width={x(highlight.to) - x(highlight.from)}
                height={innerH}
                fill={highlight.color}
                opacity={0.17}
              />
            )}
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
            {highlight &&
              data.map((p) =>
                p.x === highlight.from || p.x === highlight.to ? (
                  <circle key={p.x} cx={x(p.x)} cy={y(p.y)} r={3.5} fill={highlight.color} />
                ) : null,
              )}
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
                <line x1={x(point.x)} x2={x(point.x)} y2={innerH} className="chart-guide" />
                <PointMarker x={x(point.x)} y={y(point.y)} color={color} />
              </g>
            )}
          </g>
          <rect
            x={M.left}
            y={M.top}
            width={innerW}
            height={innerH}
            className="chart-track"
            {...control}
          />
        </svg>
      )}
      {point && (
        <ChartTooltip
          x={M.left + x(point.x)}
          y={M.top + y(point.y)}
          containerWidth={width}
          containerHeight={height}
          plotLeft={M.left}
        >
          {tooltip(point)}
        </ChartTooltip>
      )}
    </div>
  )
}
