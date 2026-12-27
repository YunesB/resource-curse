import { useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { scaleLinear } from 'd3-scale'
import { ChartTooltip } from './chart-tooltip'
import { useWidth } from './use-width'

export type HorizonColumn = {
  key: string | number
  value: number
  color: string
}

type HorizonProps = {
  columns: HorizonColumn[]
  /** Columns to name: index into `columns` + text. */
  labels: { index: number; text: string }[]
  reference: { value: number; label: string }
  tooltip: (index: number) => ReactNode
  ariaLabel: string
  height?: number
  animate?: boolean
}

const M = { top: 24, right: 8, bottom: 6, left: 8 }

/**
 * The signature chart: every district as one column, tallest to shortest, so
 * the country reads as a skyline over a flat horizon line.
 */
export function Horizon({
  columns,
  labels,
  reference,
  tooltip,
  ariaLabel,
  height = 300,
  animate = false,
}: HorizonProps) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)

  const innerW = Math.max(0, width - M.left - M.right)
  const innerH = height - M.top - M.bottom
  const max = Math.max(...columns.map((c) => c.value))
  const y = scaleLinear().domain([0, max]).range([innerH, 0])
  const step = innerW / columns.length
  const gap = step >= 5 ? 2 : step >= 3 ? 1 : 0
  const barW = Math.max(0.6, step - gap)

  const indexAt = (clientX: number, box: DOMRect) =>
    Math.max(0, Math.min(columns.length - 1, Math.floor((clientX - box.left - M.left) / step)))

  const onPointerMove = (e: PointerEvent<SVGSVGElement>) =>
    setActive(indexAt(e.clientX, e.currentTarget.getBoundingClientRect()))
  const onKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    const jump = e.shiftKey ? 10 : 1
    if (e.key === 'ArrowRight') setActive((i) => Math.min(columns.length - 1, (i ?? -1) + jump))
    if (e.key === 'ArrowLeft') setActive((i) => Math.max(0, (i ?? columns.length) - jump))
  }

  const refY = y(reference.value)

  return (
    <div ref={ref} className="relative">
      {width > 0 && (
        <svg
          width={width}
          height={height}
          className="chart-svg"
          role="img"
          aria-label={`${ariaLabel}. Стрелками влево и вправо — по районам, с Shift — по десять.`}
          tabIndex={0}
          onPointerMove={onPointerMove}
          onPointerLeave={() => setActive(null)}
          onFocus={() => setActive(0)}
          onBlur={() => setActive(null)}
          onKeyDown={onKeyDown}
        >
          <g transform={`translate(${M.left},${M.top})`}>
            <g className={animate ? 'grow-up' : undefined}>
              {columns.map((c, i) => {
                const top = y(c.value)
                const h = innerH - top
                const r = Math.min(barW >= 3 ? 2 : 0, h)
                return (
                  <path
                    key={c.key}
                    d={roundedTop(i * step, top, barW, h, r)}
                    fill={c.color}
                    opacity={active === null || active === i ? 1 : 0.6}
                  />
                )
              })}
            </g>
            <line x1={0} x2={innerW} y1={innerH} y2={innerH} className="chart-baseline" />
            <line x1={0} x2={innerW} y1={refY} y2={refY} className="chart-reference" />
            <text x={innerW} y={refY - 8} textAnchor="end" className="label-strong">
              {reference.label}
            </text>
            {labels.map(({ index, text }) => {
              const c = columns[index]
              const cx = index * step + barW / 2
              const cy = y(c.value)
              const toLeft = cx > innerW * 0.6
              const lx = toLeft ? cx - 14 : cx + 14
              // lift the label clear of every column its text runs over
              const textW = text.length * 6.6 + 8
              const from = Math.floor((toLeft ? lx - textW : lx) / step)
              const to = Math.ceil((toLeft ? lx : lx + textW) / step)
              const under = columns.slice(Math.max(0, from), Math.max(0, to + 1))
              const tallest = Math.max(c.value, ...under.map((u) => u.value))
              const ly = Math.min(cy - 10, y(tallest) - 12)
              return (
                <g key={c.key} pointerEvents="none">
                  <path d={`M${cx},${cy - 3}V${ly}H${lx}`} className="chart-leader" />
                  <text
                    x={toLeft ? lx - 4 : lx + 4}
                    y={ly}
                    dy="0.32em"
                    textAnchor={toLeft ? 'end' : 'start'}
                    className="label-strong"
                  >
                    {text}
                  </text>
                </g>
              )
            })}
            {active !== null && (
              <line
                x1={active * step + barW / 2}
                x2={active * step + barW / 2}
                y1={y(columns[active].value) - 4}
                y2={-M.top + 4}
                stroke="var(--ink-2)"
                strokeWidth={1}
                pointerEvents="none"
              />
            )}
          </g>
        </svg>
      )}
      {active !== null && (
        <ChartTooltip
          x={M.left + active * step + barW / 2}
          y={M.top + Math.max(40, y(columns[active].value) - 10)}
          containerWidth={width}
          containerHeight={height}
        >
          {tooltip(active)}
        </ChartTooltip>
      )}
    </div>
  )
}

function roundedTop(x: number, y: number, w: number, h: number, r: number) {
  if (r <= 0) return `M${x},${y + h}V${y}H${x + w}V${y + h}Z`
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
}
