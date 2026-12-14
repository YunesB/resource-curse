import raw from '@/shared/data/resource-curse.json'

export type Source = {
  cite: string
  title: string
  year: string
  venue: string | null
  url: string | null
  claim: string
}

export type StoryEvent = { year: number; when: string; text: string; url: string }

type Series = Record<string, number>

type Indicator = {
  id: string
  label: string
  role: string
  sign: { p1: number | null; p2: number | null }
  series: Record<string, Series>
}

const indicators = raw.indicators as unknown as Indicator[]
const brent = raw.brent as Record<string, number>

function indicator(id: string) {
  const found = indicators.find((i) => i.id === id)
  if (!found) throw new Error(`Unknown indicator: ${id}`)
  return found
}

export const RULE = raw.rule as { strong: number; moderate: number; minYears: number }
export const SOURCES = raw.sources as unknown as Record<string, Source>

/** Anchor of a work in the list at the end of the story. */
export const sourceAnchor = (id: string) => `src-${id}`
export const EVENTS = raw.events as StoryEvent[]
export const UPDATED = raw.updated

export function source(id: string) {
  const found = SOURCES[id]
  if (!found) throw new Error(`Unknown source: ${id}`)
  return found
}

/** Kazakhstan's yearly series for an indicator, keyed by year. */
export const kazSeries = (id: string) => indicator(id).series.KAZ

/* ---------- Brent × tenge: the worked example of «link with oil» ---------- */

export type OilPoint = { year: number; brent: number; kzt: number; p1: boolean; p2: boolean }

const kzt = indicator('kzt')

export const OIL_POINTS: OilPoint[] = Array.from({ length: 20 }, (_, i) => {
  const year = 2006 + i
  return {
    year,
    brent: brent[year],
    kzt: kzt.series.KAZ[year],
    p1: year <= 2016,
    p2: year >= 2016,
  }
})

export function oilPoint(year: number) {
  const found = OIL_POINTS.find((p) => p.year === year)
  if (!found) throw new Error(`No data for ${year}`)
  return found
}

export type PeriodId = 'p1' | 'p2'
export type Strength = 'strong' | 'moderate' | 'weak'

export const STRENGTH_LABEL: Record<Strength, string> = {
  strong: 'сильная связь',
  moderate: 'умеренная связь',
  weak: 'слабая связь',
}

export type Period = {
  id: PeriodId
  label: string
  points: OilPoint[]
  /** Expected sign from the literature: −1, a dearer barrel means fewer tenge per dollar. */
  sign: number
  r: number
  /** r turned so that positive means «in the expected direction». */
  aligned: number
  strength: Strength
  slope: number
  intercept: number
}

function fit(points: OilPoint[]) {
  const n = points.length
  const mx = points.reduce((s, p) => s + p.brent, 0) / n
  const my = points.reduce((s, p) => s + p.kzt, 0) / n
  let sxy = 0
  let sxx = 0
  let syy = 0
  for (const p of points) {
    const dx = p.brent - mx
    const dy = p.kzt - my
    sxy += dx * dy
    sxx += dx * dx
    syy += dy * dy
  }
  const slope = sxy / sxx
  return { r: sxy / Math.sqrt(sxx * syy), slope, intercept: my - slope * mx }
}

function period(id: PeriodId): Period {
  const points = OIL_POINTS.filter((p) => p[id])
  const { r, slope, intercept } = fit(points)
  const sign = kzt.sign[id] ?? -1
  const aligned = r * sign
  const strength: Strength =
    aligned >= RULE.strong ? 'strong' : aligned >= RULE.moderate ? 'moderate' : 'weak'
  const label = `${points[0].year}–${points[points.length - 1].year}`
  return { id, label, points, sign, r, aligned, strength, slope, intercept }
}

export const PERIODS: Record<PeriodId, Period> = { p1: period('p1'), p2: period('p2') }
