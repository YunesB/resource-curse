import { useState, type ReactNode } from 'react'
import { scaleBand, scaleLinear } from 'd3-scale'
import { ChartTooltip } from './chart-tooltip'
import { useWidth } from './use-width'

export type ChangeColumn = { key: string; label: string; value: number }

type ChangeColumnsProps = {
  columns: ChangeColumn[]
  domain: [number, number]
  ticks: number[]
  formatTick: (v: number) => string
  formatValue: (v: number) => string
  /** Keys whose value is printed on the cap. */
  labelled: string[]
  tooltip: (c: ChangeColumn) => ReactNode
  ariaLabel: string
  height?: number
}

const M = { top: 18, right: 8, bottom: 26, left: 44 }

/** Growth above zero in blue, decline below in red, from one baseline at zero. */
export function ChangeColumns({
  columns,
  domain,
  ticks,
  formatTick,
  formatValue,
  labelled,
  tooltip,
  ariaLabel,
  height = 220,
}: ChangeColumnsProps) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)

  const innerW = Math.max(0, width - M.left - M.right)
  const innerH = height - M.top - M.bottom
  const x = scaleBand<string>()
    .domain(columns.map((c) => c.key))
    .range([0, innerW])
    .paddingInner(0.35)
  const y = scaleLinear().domain(domain).range([innerH, 0])
  const barW = Math.min(24, x.bandwidth())
  const zero = y(0)

  const at = (c: ChangeColumn) => (x(c.key) ?? 0) + (x.bandwidth() - barW) / 2

  return (
    <div ref={ref} className="relative">
      {width > 0 && (
        <svg width={width} height={height} className="chart-svg" role="img" aria-label={ariaLabel}>
          <g transform={`translate(${M.left},${M.top})`}>
            {ticks.map((t) => (
              <g key={t} transform={`translate(0,${y(t)})`}>
                <line x2={innerW} className={t === 0 ? 'chart-baseline' : 'chart-grid'} />
                <text x={-8} dy="0.32em" textAnchor="end">
                  {formatTick(t)}
                </text>
              </g>
            ))}
            {columns.map((c, i) => {
              const top = y(Math.max(0, c.value))
              const h = Math.max(1, Math.abs(y(c.value) - zero))
              const up = c.value >= 0
              const isLabelled = labelled.includes(c.key)
              return (
                <g
                  key={c.key}
                  tabIndex={0}
                  aria-label={`${c.label}: ${formatValue(c.value)}`}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                >
                  <rect
                    x={x(c.key)}
                    y={0}
                    width={x.bandwidth()}
                    height={innerH}
                    fill="transparent"
                  />
                  <path
                    d={capped(at(c), up ? top : zero, barW, h, up)}
                    fill={up ? 'var(--pos)' : 'var(--neg)'}
                    opacity={active === null || active === i ? 1 : 0.55}
                  />
                  {isLabelled && (
                    <text
                      x={at(c) + barW / 2}
                      y={up ? top - 6 : zero + h + 13}
                      textAnchor="middle"
                      className="label-strong"
                    >
                      {formatValue(c.value)}
                    </text>
                  )}
                  {(i % 2 === 0 || i === columns.length - 1) && (
                    <text x={at(c) + barW / 2} y={innerH + 18} textAnchor="middle">
                      {c.label}
                    </text>
                  )}
                </g>
              )
            })}
          </g>
        </svg>
      )}
      {active !== null && (
        <ChartTooltip
          x={M.left + at(columns[active]) + barW / 2}
          y={M.top + y(columns[active].value)}
          containerWidth={width}
        >
          {tooltip(columns[active])}
        </ChartTooltip>
      )}
    </div>
  )
}

/** Square at the zero baseline, 4px-rounded at the data end (top if up, bottom if down). */
function capped(x: number, y: number, w: number, h: number, up: boolean) {
  const r = Math.min(4, w / 2, h)
  if (up) {
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
  }
  return `M${x},${y}V${y + h - r}Q${x},${y + h} ${x + r},${y + h}H${x + w - r}Q${x + w},${y + h} ${x + w},${y + h - r}V${y}Z`
}
