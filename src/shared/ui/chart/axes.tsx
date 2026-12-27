type Ticks = {
  ticks: readonly number[]
  scale: (value: number) => number
  format?: (value: number) => string
}

/** Keep positions in CSS transforms so rows can follow a changing scale. */
export function GridRows({
  ticks,
  scale,
  format = String,
  x0 = 0,
  x1,
  gap = 8,
  baseline,
}: Ticks & { x0?: number; x1: number; gap?: number; baseline?: number }) {
  return (
    <g className="chart-rows">
      {ticks.map((tick) => (
        <g key={tick} style={{ transform: `translate(${x0}px, ${scale(tick)}px)` }}>
          <line x2={x1 - x0} className={tick === baseline ? 'chart-baseline' : 'chart-grid'} />
          <text x={-gap} textAnchor="end" dy=".33em">
            {format(tick)}
          </text>
        </g>
      ))}
    </g>
  )
}

export function BottomAxis({
  ticks,
  scale,
  format = String,
  y,
  active,
  grid,
}: Ticks & { y: number; active?: number | null; grid?: { top: number; bottom: number } }) {
  return (
    <g className="chart-axis">
      {ticks.map((tick) => (
        <g key={tick} transform={`translate(${scale(tick)} 0)`}>
          {grid && (
            <line
              y1={grid.top}
              y2={grid.bottom}
              className={tick === 0 ? 'chart-baseline' : 'chart-minor'}
            />
          )}
          <text y={y} textAnchor="middle" className={active === tick ? 'chart-active' : undefined}>
            {format(tick)}
          </text>
        </g>
      ))}
    </g>
  )
}
