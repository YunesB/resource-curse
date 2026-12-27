/** The active observation sits on top of the trace, with a halo in the series color. */
export function PointMarker({
  x = 0,
  y = 0,
  color = 'currentColor',
}: {
  x?: number
  y?: number
  color?: string
}) {
  return (
    <g transform={`translate(${x} ${y})`} fill={color} pointerEvents="none">
      <circle r={11} opacity=".2" />
      <circle r={5} stroke="var(--page)" strokeWidth={1.5} />
    </g>
  )
}
