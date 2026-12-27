import type { ReactNode } from 'react'

type ChartTooltipProps = {
  x: number
  y: number
  containerWidth: number
  containerHeight: number
  plotLeft?: number
  minY?: number
  children: ReactNode
}

/** Percentages inside translate refer to the tooltip itself. No layout read on hover. */
export function ChartTooltip({
  x,
  y,
  containerWidth,
  containerHeight,
  plotLeft = 0,
  minY = 0,
  children,
}: ChartTooltipProps) {
  const side = x > (containerWidth + plotLeft) / 2 ? `calc(${x - 14}px - 100%)` : `${x + 14}px`
  const left = `clamp(0px, ${side}, ${containerWidth}px - 100%)`
  const top = `clamp(${minY}px, ${y}px - 50%, ${containerHeight}px - 100%)`
  return (
    <div className="chart-tooltip" style={{ transform: `translate(${left}, ${top})` }}>
      {children}
    </div>
  )
}

type TooltipRowProps = {
  value: ReactNode
  label: ReactNode
  color?: string
  shape?: 'line' | 'swatch'
}

/** Value leads, label follows; a short line key (or swatch for fills) carries identity. */
export function TooltipRow({ value, label, color, shape = 'line' }: TooltipRowProps) {
  return (
    <div className="tt-row">
      {color && (
        <span className={shape === 'line' ? 'tt-key' : 'tt-swatch'} style={{ background: color }} />
      )}
      <span>
        <span className="tt-value">{value}</span> <span className="tt-label">{label}</span>
      </span>
    </div>
  )
}

export function TooltipTitle({ children }: { children: ReactNode }) {
  return <div className="mb-1 font-semibold text-ink">{children}</div>
}
