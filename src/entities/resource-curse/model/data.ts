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

export type PeriodId = 'p1' | 'p2'
export type Mode = 'levels' | 'changes'
export type Strength = 'strong' | 'moderate' | 'weak'

export type Indicator = {
  id: string
  label: string
  group: string
  role: 'card' | 'context' | 'wgi'
  unit: string | null
  /** How a yearly change is taken: log difference, plain difference, or none (no series to test). */
  transform: 'dlog' | 'diff' | null
  /** Expected direction of the link with oil per period, from the cited works. */
  sign: Record<PeriodId, number | null>
  refs: string[]
  note: string | null
  series: Record<string, Series>
}

const indicators = raw.indicators as unknown as Indicator[]
const brent = raw.brent as Record<string, number>

export function indicator(id: string) {
  const found = indicators.find((i) => i.id === id)
  if (!found) throw new Error(`Unknown indicator: ${id}`)
  return found
}

/** The fifteen indicators tested for a link with oil, each with a work behind its expected sign. */
export const CARD_INDICATORS = indicators.filter((i) => i.role === 'card')

export const RULE = raw.rule as { strong: number; moderate: number; minYears: number }
export const SOURCES = raw.sources as unknown as Record<string, Source>

/** Labels short enough for a phone. */
const SHORT_LABEL: Record<string, string> = {
  gdppc: 'ВВП на душу',
  fdi: 'Прямые инвест.',
  wages: 'Зарплаты',
  tax: 'Налоги',
  pit: 'Ставка ИПН',
  cpi: 'Коррупция (ИВК)',
  mil: 'Военные расх.',
}

export const shortLabel = (ind: Indicator) => SHORT_LABEL[ind.id] ?? ind.label

/** The years the story looks at: both decades together. */
export const STORY_YEARS = { from: 2006, to: 2025 }

/** Years with a value for Kazakhstan within the story's years. */
export function kazYears(id: string) {
  const series = indicator(id).series.KAZ ?? {}
  return Object.keys(series)
    .map(Number)
    .filter((y) => y >= STORY_YEARS.from && y <= STORY_YEARS.to && series[y] != null)
    .sort((a, b) => a - b)
}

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

export const STRENGTH_LABEL: Record<Strength, string> = {
  strong: 'сильная связь',
  moderate: 'умеренная связь',
  weak: 'слабая связь',
}

/* ---------- link with oil: one rule for every indicator ---------- */

/** Years in each period. A change needs the year before, so changes start a year later. */
export const RANGES: Record<PeriodId, Record<Mode, [number, number]>> = {
  p1: { levels: [2006, 2016], changes: [2007, 2016] },
  p2: { levels: [2016, 2025], changes: [2017, 2025] },
}

export type LinkPoint = { year: number; x: number; y: number }

export type Link = {
  period: PeriodId
  mode: Mode
  from: number
  to: number
  label: string
  /** x is Brent (or its yearly change), y the indicator (or its yearly change). */
  points: LinkPoint[]
  r: number | null
  sign: number | null
  /** r turned so that positive means «in the expected direction». */
  aligned: number | null
  strength: Strength | null
  slope: number
  intercept: number
}

function byYear(series: Series) {
  const out = new Map<number, number>()
  for (const [year, value] of Object.entries(series)) out.set(Number(year), value)
  return out
}

function yearOnYear(series: Map<number, number>, transform: 'dlog' | 'diff') {
  const out = new Map<number, number>()
  for (const [year, value] of series) {
    const before = series.get(year - 1)
    if (before === undefined) continue
    if (transform === 'diff') out.set(year, value - before)
    else if (before > 0 && value > 0) out.set(year, Math.log(value / before))
  }
  return out
}

function fit(points: LinkPoint[]) {
  const n = points.length
  const mx = points.reduce((s, p) => s + p.x, 0) / n
  const my = points.reduce((s, p) => s + p.y, 0) / n
  let sxy = 0
  let sxx = 0
  let syy = 0
  for (const p of points) {
    sxy += (p.x - mx) * (p.y - my)
    sxx += (p.x - mx) ** 2
    syy += (p.y - my) ** 2
  }
  const slope = sxy / sxx
  return { r: sxy / Math.sqrt(sxx * syy), slope, intercept: my - slope * mx }
}

const BRENT = byYear(brent)
const BRENT_CHANGES = yearOnYear(BRENT, 'dlog')

/**
 * Kazakhstan's link with oil for one indicator: Pearson r against Brent over
 * the period, on levels or on yearly changes, read as strong / moderate / weak
 * in the direction the cited works expect (Cohen 1988 thresholds).
 * `skip` leaves one year out, to see how much that year decides.
 */
export function linkOf(id: string, mode: Mode, period: PeriodId, skip?: number): Link {
  const ind = indicator(id)
  const [from, to] = RANGES[period][mode]
  const own = byYear(ind.series.KAZ ?? {})
  const xs = mode === 'levels' ? BRENT : BRENT_CHANGES
  const ys = mode === 'levels' || !ind.transform ? own : yearOnYear(own, ind.transform)
  const points: LinkPoint[] = []
  for (let year = from; year <= to; year++) {
    const x = xs.get(year)
    const y = ys.get(year)
    if (x !== undefined && y !== undefined && year !== skip) points.push({ year, x, y })
  }
  const sign = ind.sign[period]
  const base = { period, mode, from, to, label: `${from}–${to}`, points, sign }
  if (!ind.transform || sign === null || points.length < RULE.minYears) {
    return { ...base, r: null, aligned: null, strength: null, slope: 0, intercept: 0 }
  }
  const { r, slope, intercept } = fit(points)
  const aligned = r * sign
  const strength: Strength =
    aligned >= RULE.strong ? 'strong' : aligned >= RULE.moderate ? 'moderate' : 'weak'
  return { ...base, r, aligned, strength, slope, intercept }
}

/* ---------- four ways of counting, and the governance indicators ---------- */

export type MethodId = 'levels-p1' | 'changes-p1' | 'levels-p2' | 'changes-p2'

export type Method = { id: MethodId; mode: Mode; period: PeriodId; years: string; how: string }

/** Levels or yearly changes, first or second decade: the four ways chapter 5 compares. */
export const METHODS: Method[] = (['p1', 'p2'] as PeriodId[]).flatMap((period) =>
  (['levels', 'changes'] as Mode[]).map((mode) => {
    const [from, to] = RANGES[period][mode]
    return {
      id: `${mode}-${period}` as MethodId,
      mode,
      period,
      years: `${from}–${to}`,
      how: mode === 'levels' ? 'уровни' : 'изменения',
    }
  }),
)

export const method = (id: MethodId) => METHODS.find((m) => m.id === id)!

const links = new Map<string, Link>()

/** linkOf by method, cached: the board and the matrix ask for the same links many times. */
export function methodLink(id: string, methodId: MethodId) {
  const key = `${id}:${methodId}`
  let found = links.get(key)
  if (!found) {
    const m = method(methodId)
    found = linkOf(id, m.mode, m.period)
    links.set(key, found)
  }
  return found
}

/** Strength of a link under one way of counting, or 'nodata' when it can't be counted. */
export type Level = Strength | 'nodata'

export const levelOf = (id: string, m: MethodId): Level => methodLink(id, m).strength ?? 'nodata'

/** The strength differs between at least two ways of counting that have data. */
export function movesWithMethod(id: string) {
  const levels = new Set(METHODS.map((m) => levelOf(id, m.id)).filter((l) => l !== 'nodata'))
  return levels.size > 1
}

/** Has data under at least one way of counting. */
export const countable = (id: string) => METHODS.some((m) => levelOf(id, m.id) !== 'nodata')

/** Years without which the link's strength would be different. */
export function decidingYears(id: string, methodId: MethodId) {
  const level = methodLink(id, methodId).strength
  if (!level) return []
  return withoutEachYear(id, methodId)
    .filter((d) => d.link.strength !== null && d.link.strength !== level)
    .map((d) => d.year)
}

/** The link counted again without each of its years in turn. */
export function withoutEachYear(id: string, methodId: MethodId) {
  const m = method(methodId)
  return methodLink(id, methodId).points.map((p) => ({
    year: p.year,
    link: linkOf(id, m.mode, m.period, p.year),
  }))
}

export const COUNTRIES = raw.countries as Record<string, string>

/** World Bank governance indicators, in three pairs (Kaufmann, Kraay & Mastruzzi 2010). */
export const GOVERNANCE_PAIRS = [
  'Способность правительства',
  'Уважение к институтам',
  'Выбор и контроль власти',
].map((name) => ({
  name,
  indicators: indicators.filter((i) => i.role === 'wgi' && i.group === name),
}))

/* ---------- Brent × tenge: the worked example of «link with oil» ---------- */

export type OilPoint = {
  year: number
  brent: number
  kzt: number
  /** Yearly log changes; absent for the first year. */
  dBrent?: number
  dKzt?: number
}

const KZT = byYear(indicator('kzt').series.KAZ)
const KZT_CHANGES = yearOnYear(KZT, 'dlog')

export const OIL_POINTS: OilPoint[] = Array.from({ length: 20 }, (_, i) => {
  const year = 2006 + i
  return {
    year,
    brent: BRENT.get(year)!,
    kzt: KZT.get(year)!,
    dBrent: BRENT_CHANGES.get(year),
    dKzt: KZT_CHANGES.get(year),
  }
})

export function oilPoint(year: number) {
  const found = OIL_POINTS.find((p) => p.year === year)
  if (!found) throw new Error(`No data for ${year}`)
  return found
}

/** The tenge's link with oil, both ways of counting, both periods. */
export const KZT_LINKS: Record<Mode, Record<PeriodId, Link>> = {
  levels: { p1: linkOf('kzt', 'levels', 'p1'), p2: linkOf('kzt', 'levels', 'p2') },
  changes: { p1: linkOf('kzt', 'changes', 'p1'), p2: linkOf('kzt', 'changes', 'p2') },
}
