import { scaleLinear } from 'd3-scale'
import {
  OIL_POINTS,
  type Link,
  type OilPoint,
} from '../../../entities/resource-curse/model/data.ts'
import { STATES, type StateSpec } from './states.ts'

export function oilYears(compact: boolean) {
  return compact ? [2006, 2010, 2015, 2020, 2025] : [2006, 2009, 2012, 2015, 2018, 2021, 2025]
}

/** Coordinates of the initial Brent chart, shared with the cover. */
export function geometry(spec: StateSpec, width: number, height: number) {
  const narrow = width < 560
  const x0 = narrow ? 44 : 56
  const x1 = width - (narrow ? 16 : 24)
  const y0 = 40
  const y1 = height - 28
  const split = y0 + (y1 - y0 - 64) * 0.42
  return {
    x0,
    x1,
    y0,
    y1,
    split,
    xTime: scaleLinear([2006, 2025], [x0, x1]),
    yBrent: scaleLinear([0, 120], spec.panels === 'both' ? [split, y0] : [y1, y0]),
  }
}

export function brentPosition(width: number, height: number, year: number, brent: number) {
  const { xTime, yBrent } = geometry(STATES.brent, Math.floor(width), Math.floor(height))
  return { x: xTime(year), y: yBrent(brent) }
}

export type PlotMode = 'time' | 'levels' | 'changes'
export type ReadingFrame = ReturnType<typeof readingFrame>

/** Use one fixed domain per comparison, including when the user omits an extreme point. */
export function readingFrame(w: number, h: number, mode: PlotMode, examples = false) {
  const compact = w < 500 || h < 270
  const short = h < 230
  const time = mode === 'time'
  const changes = mode === 'changes'
  const header = time ? 0 : Math.min(88, Math.max(examples ? 64 : 42, Math.round(h * 0.2)))
  const x0 = compact ? 39 : 55
  const x1 = w - (compact ? 17 : 24)
  const y0 = header + (short ? 20 : compact ? 27 : 37)
  const y1 = h - (short ? 20 : compact ? 24 : 32)
  const split = Math.round((y0 + y1) / 2)
  const gap = short ? 13 : compact ? 17 : 23
  const xDomain = time ? [2006, 2025] : changes ? [-0.53, 0.8].map(Math.log1p) : [30, 120]
  const yDomain = changes ? [-0.12, 0.66].map(Math.log1p) : [90, 560]
  return {
    w,
    h,
    compact,
    short,
    header,
    x0,
    x1,
    y0,
    y1,
    split,
    gap,
    mode,
    radius: short ? 4.4 : compact ? 5.3 : 7.2,
    x: scaleLinear(xDomain, [x0, x1]),
    y: scaleLinear(yDomain, [y1, time ? split + gap : y0]),
    oilY: scaleLinear([0, 120], [split - gap, y0]),
  }
}

export function coordinates(g: ReadingFrame, p: OilPoint) {
  if (g.mode === 'time') return { x: g.x(p.year), y: g.y(p.kzt) }
  if (g.mode === 'levels') return { x: g.x(p.brent), y: g.y(p.kzt) }
  if (p.dBrent === undefined || p.dKzt === undefined) return null
  return { x: g.x(p.dBrent), y: g.y(p.dKzt) }
}

/** Reserve space for the chosen year first. A crowded cluster can rely on the fixed readout. */
export function yearLabels(g: ReadingFrame, selected: number, link: Link | null) {
  const labels: { year: number; x: number; y: number; hw: number; hh: number }[] = []
  if (g.mode === 'time') return labels
  const fit = link?.r != null ? link : null
  const xs = fit?.points.map((p) => g.x(p.x)) ?? []
  const xMin = Math.min(...xs)
  const xMax = Math.max(...xs)
  const points = OIL_POINTS.flatMap((p) => {
    const at = coordinates(g, p)
    return at ? [{ ...at, year: p.year }] : []
  })
  const years = g.compact ? [selected] : [selected, 2016, 2025, 2008, 2021]
  for (const year of new Set(years)) {
    if (link && (year < link.from || year > link.to)) continue
    const point = points.find((p) => p.year === year)
    if (!point) continue
    const active = year === selected
    const hw = active ? (g.compact ? 18 : 25) : 20
    const hh = active ? (g.compact ? 8 : 11) : 9
    const gap = g.radius * (active ? 2 : 1) + 3
    const dx = hw + gap,
      dy = hh + gap
    const horizontal = [
      [dx, 0],
      [-dx, 0],
    ]
    const vertical = [
      [0, -dy],
      [0, dy],
    ]
    // Changes often cluster on the horizontal zero line. Prefer a label above them.
    const offsets = [
      ...(g.mode === 'changes' && !active
        ? [...vertical, ...horizontal]
        : [...horizontal, ...vertical]),
      [hw, -dy],
      [-hw, -dy],
      [hw, dy],
      [-hw, dy],
    ]
    if (active) {
      for (const offset of [dy + 10, dy + 20, dy + 30]) {
        for (const ox of [0, hw, -hw]) offsets.push([ox, -offset], [ox, offset])
      }
      if (g.short) {
        for (const oy of [hh, dy, dy + 5, dy + 10]) {
          for (const ox of [hw / 2, -hw / 2, dx, -dx]) offsets.push([ox, -oy], [ox, oy])
        }
      }
    }
    let fallback
    for (const [ox, oy] of offsets) {
      const x = point.x + ox,
        y = point.y + oy
      if (x - hw < g.x0 || x + hw > g.x1 || y - hh < g.y0 || y + hh > g.y1) continue
      if (
        labels.some((q) => Math.abs(q.x - x) < hw + q.hw + 3 && Math.abs(q.y - y) < hh + q.hh + 3)
      )
        continue
      const overlaps = points.some((q) => {
        const r = q.year === selected ? g.radius * 1.7 : g.radius
        return Math.abs(q.x - x) < hw + r + 1 && Math.abs(q.y - y) < hh + r + 1
      })
      if (overlaps) continue
      const tag = { year, x, y, hw, hh }
      // Avoid covering the fit with text. Keep a fallback for the selected year on tiny plots.
      if (fit && x + hw >= xMin && x - hw <= xMax) {
        const row = (u: number) => g.y(fit.intercept + fit.slope * g.x.invert(u))
        const a = row(Math.max(xMin, x - hw))
        const b = row(Math.min(xMax, x + hw))
        if (y - hh - 2 <= Math.max(a, b) && y + hh + 2 >= Math.min(a, b)) {
          if (active) fallback ??= tag
          continue
        }
      }
      fallback = tag
      break
    }
    if (fallback) labels.push(fallback)
  }
  return labels
}
