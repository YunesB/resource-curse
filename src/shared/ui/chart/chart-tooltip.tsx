import type { ReactNode } from 'react'

type ChartTooltipProps = {
  x: number
  y: number
  containerWidth: number
  children: ReactNode
}

/** Positioned inside a `relative` chart box; flips left near the right edge. */
export function ChartTooltip({ x, y, containerWidth, children }: ChartTooltipProps) {
  const flip = x > containerWidth * 0.62
  return (
    <div
      className="chart-tooltip"
      style={{
        left: x,
        top: y,
        transform: `translate(${flip ? 'calc(-100% - 14px)' : '14px'}, -50%)`,
      }}
    >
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
