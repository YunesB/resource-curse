import { useState, type ReactNode } from 'react'
import { ChartTooltip } from './chart-tooltip'
import { useWidth } from './use-width'

export type BarRow = {
  key: string
  label: string
  value: number
}

type BarListProps = {
  rows: BarRow[]
  max: number
  formatValue: (v: number) => string
  reference?: { value: number; label: string }
  tooltip: (row: BarRow) => ReactNode
  ariaLabel: string
}

const BAR = 14
const TOP = 22

/** Ranked horizontal bars; value at the tip, a gold reference line across all rows. */
export function BarList({ rows, max, formatValue, reference, tooltip, ariaLabel }: BarListProps) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)

  // narrow screens: the label sits above its bar instead of beside it
  const stacked = width < 480
  const ROW = stacked ? 40 : 30
  const labelW = stacked ? 0 : 196
  const valueW = 64
  const barArea = Math.max(0, width - labelW - valueW)
  const xOf = (v: number) => (v / max) * barArea
  const barMid = (i: number) => TOP + i * ROW + (stacked ? 27 : ROW / 2)

  const height = rows.length * ROW + TOP

  return (
    <div ref={ref} className="relative" role="list" aria-label={ariaLabel}>
      {width > 0 && (
        <svg width={width} height={height} className="chart-svg" aria-hidden>
          {reference && (
            <g>
              <line
                x1={labelW + xOf(reference.value)}
                x2={labelW + xOf(reference.value)}
                y1={14}
                y2={height}
                className="chart-reference"
              />
              <text
                className="halo"
                x={labelW + xOf(reference.value) + 6}
                y={10}
                textAnchor={xOf(reference.value) > barArea * 0.7 ? 'end' : 'start'}
                dx={xOf(reference.value) > barArea * 0.7 ? -12 : 0}
              >
                {reference.label}
              </text>
            </g>
          )}
          {rows.map((r, i) => {
            const w = Math.max(2, xOf(r.value))
            const yMid = barMid(i)
            const isActive = active === i
            return (
              <g key={r.key}>
                <text
                  x={stacked ? 0 : labelW - 12}
                  y={stacked ? yMid - 14 : yMid}
                  dy={stacked ? undefined : '0.32em'}
                  textAnchor={stacked ? 'start' : 'end'}
                  className={isActive ? 'label-strong halo' : 'halo'}
                >
                  {r.label}
                </text>
                <path
                  d={roundedRight(labelW, yMid - BAR / 2, w, BAR, 4)}
                  fill="var(--series-1)"
                  opacity={active === null || isActive ? 1 : 0.55}
                />
                <text x={labelW + w + 8} y={yMid} dy="0.32em" className="halo">
                  {formatValue(r.value)}
                </text>
              </g>
            )
          })}
        </svg>
      )}
      {width > 0 &&
        rows.map((r, i) => (
          <div
            key={r.key}
            role="listitem"
            tabIndex={0}
            aria-label={`${r.label}: ${formatValue(r.value)}`}
            className="absolute left-0 rounded-md outline-offset-0"
            style={{ top: TOP + i * ROW, height: ROW, width }}
            onPointerEnter={() => setActive(i)}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
          />
        ))}
      {active !== null && (
        <ChartTooltip
          x={labelW + xOf(rows[active].value)}
          y={barMid(active)}
          containerWidth={width}
          containerHeight={height}
        >
          {tooltip(rows[active])}
        </ChartTooltip>
      )}
    </div>
  )
}

/** A bar square at the baseline, 4px-rounded at its data end. */
function roundedRight(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2)
  return `M${x},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h - rr}Q${x + w},${y + h} ${x + w - rr},${y + h}H${x}Z`
}
