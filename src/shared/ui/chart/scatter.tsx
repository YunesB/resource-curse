import { useState, type PointerEvent, type ReactNode } from 'react'
import { scaleLinear } from 'd3-scale'
import { ChartTooltip } from './chart-tooltip'
import { useWidth } from './use-width'

export type ScatterPoint = {
  key: string | number
  x: number
  y: number
  label?: string
}

type ScatterProps = {
  points: ScatterPoint[]
  xDomain: [number, number]
  yDomain: [number, number]
  xTicks: number[]
  yTicks: number[]
  formatX: (v: number) => string
  formatY: (v: number) => string
  xTitle: string
  tooltip: (p: ScatterPoint) => ReactNode
  ariaLabel: string
  height?: number
}

const M = { top: 12, right: 16, bottom: 44, left: 52 }
const HIT = 24

/** Dots with a surface ring; the pointer only has to be nearest, not on the dot. */
export function Scatter({
  points,
  xDomain,
  yDomain,
  xTicks,
  yTicks,
  formatX,
  formatY,
  xTitle,
  tooltip,
  ariaLabel,
  height = 300,
}: ScatterProps) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)

  const innerW = Math.max(0, width - M.left - M.right)
  const innerH = height - M.top - M.bottom
  const x = scaleLinear().domain(xDomain).range([0, innerW])
  const y = scaleLinear().domain(yDomain).range([innerH, 0])

  const onPointerMove = (e: PointerEvent<SVGRectElement>) => {
    // the hit rect starts HIT/2 before the plot origin on both axes
    const box = e.currentTarget.getBoundingClientRect()
    const px = e.clientX - box.left - HIT / 2
    const py = e.clientY - box.top - HIT / 2
    let best = -1
    let bestD = HIT * HIT
    points.forEach((p, i) => {
      const d = (x(p.x) - px) ** 2 + (y(p.y) - py) ** 2
      if (d < bestD) {
        bestD = d
        best = i
      }
    })
    setActive(best >= 0 ? best : null)
  }

  const p = active !== null ? points[active] : null

  return (
    <div ref={ref} className="relative">
      {width > 0 && (
        <svg width={width} height={height} className="chart-svg" role="img" aria-label={ariaLabel}>
          <g transform={`translate(${M.left},${M.top})`}>
            {yTicks.map((t) => (
              <g key={t} transform={`translate(0,${y(t)})`}>
                <line x2={innerW} className="chart-grid" />
                <text x={-8} dy="0.32em" textAnchor="end">
                  {formatY(t)}
                </text>
              </g>
            ))}
            <line y1={innerH} y2={innerH} x2={innerW} className="chart-baseline" />
            {xTicks.map((t) => (
              <text key={t} x={x(t)} y={innerH + 18} textAnchor="middle">
                {formatX(t)}
              </text>
            ))}
            <text x={innerW} y={innerH + 38} textAnchor="end">
              {xTitle} →
            </text>
            {points.map((pt, i) => (
              <circle
                key={pt.key}
                cx={x(pt.x)}
                cy={y(pt.y)}
                r={active === i ? 5.5 : 4}
                fill="var(--series-1)"
                stroke="var(--page)"
                strokeWidth={2}
                opacity={active === null || active === i ? 0.9 : 0.45}
              />
            ))}
            {points
              .filter((pt) => pt.label)
              .map((pt) => {
                const toLeft = x(pt.x) > innerW * 0.7
                return (
                  <text
                    key={`l-${pt.key}`}
                    x={x(pt.x) + (toLeft ? -9 : 9)}
                    y={y(pt.y)}
                    dy="0.32em"
                    textAnchor={toLeft ? 'end' : 'start'}
                    className="label-strong"
                    pointerEvents="none"
                  >
                    {pt.label}
                  </text>
                )
              })}
            <rect
              x={-HIT / 2}
              y={-HIT / 2}
              width={innerW + HIT}
              height={innerH + HIT}
              fill="transparent"
              onPointerMove={onPointerMove}
              onPointerLeave={() => setActive(null)}
            />
          </g>
        </svg>
      )}
      {p && (
        <ChartTooltip x={M.left + x(p.x)} y={M.top + y(p.y)} containerWidth={width}>
          {tooltip(p)}
        </ChartTooltip>
      )}
    </div>
  )
}
