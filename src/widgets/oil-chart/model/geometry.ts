import { scaleLinear } from 'd3-scale'
import { STATES, type StateSpec } from './states.ts'

export const READOUT_W = 260
export const PANEL_GAP = 64
export const toLog = (pct: number) => Math.log1p(pct)

function frame(spec: StateSpec, W: number, H: number) {
  const narrow = W < 560
  const short = H < 455
  const time = spec.mode === 'time'
  const m = { t: time ? 40 : 32, r: narrow ? 16 : 24, b: time ? 28 : 48, l: narrow ? 44 : 56 }
  // the scatters keep room for the link-strength readout: beside them when wide, above when narrow
  const side = W >= 760 || (H < 285 && W >= 590)
  if (!time) {
    if (side) m.r += READOUT_W + 28
    else m.t += short ? 118 : 164
  }
  const x0 = m.l
  const x1 = W - m.r
  const y0 = m.t
  const y1 = H - m.b
  const split = y0 + (y1 - y0 - PANEL_GAP) * 0.42
  return {
    side,
    short,
    x0,
    x1,
    y0,
    y1,
    split,
    xTime: scaleLinear([2006, 2025], [x0, x1]),
    yBrent: scaleLinear([0, 120], spec.panels === 'both' ? [split, y0] : [y1, y0]),
  }
}

export function geometry(spec: StateSpec, width: number, height: number) {
  const plot = frame(spec, width, height)
  const { x0, x1, y0, y1, split } = plot
  const time = spec.mode === 'time'
  return {
    ...plot,
    xBrent: scaleLinear([30, 120], [x0, x1]),
    xChange: scaleLinear([toLog(-0.5), toLog(0.75)], [x0, x1]),
    yKzt: scaleLinear([100, 550], time ? [y1, split + PANEL_GAP] : [y1, y0]),
    yChange: scaleLinear([toLog(-0.1), toLog(0.65)], [y1, y0]),
  }
}

/** Coordinates in the first chart's local CSS pixels. Match useSize's integer viewBox. */
export function brentPosition(width: number, height: number, year: number, brent: number) {
  const { xTime, yBrent } = frame(STATES.brent, Math.floor(width), Math.floor(height))
  return { x: xTime(year), y: yBrent(brent) }
}
