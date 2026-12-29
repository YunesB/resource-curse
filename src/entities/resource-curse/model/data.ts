import raw from '../../../shared/data/resource-curse.json' with { type: 'json' }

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
  code: string | null
  source: string
  signSupport: 'indirect' | 'context' | 'planned' | null
  intervals?: Record<string, Record<string, { lower: number; upper: number; sources: number }>>
  /** How a yearly change is taken: log difference, plain difference, or none (no series to test). */
  transform: 'dlog' | 'diff' | null
  /** Optional directional hypothesis, independent of the descriptive correlation. */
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

/** The fifteen indicators discussed, including planned series and ones without a sign hypothesis. */
export const CARD_INDICATORS = indicators.filter((i) => i.role === 'card')

export const RULE = raw.rule as { strong: number; moderate: number; minYears: number }
export const SOURCES = raw.sources as unknown as Record<string, Source>

/** Labels short enough for a phone. */
const SHORT_LABEL: Record<string, string> = {
  gdp: 'ВВП, долл.',
  growth: 'Рост ВВП',
  gdppc: 'ВВП на душу',
  kzt: 'Курс ₸/$',
  res: 'Резервы',
  debt: 'Долг',
  imp: 'Импорт',
  exp: 'Экспорт',
  infl: 'Инфляция',
  fdi: 'Прямые инвест.',
  wages: 'Зарплаты',
  tax: 'Налоги',
  pit: 'Ставка ИПН',
  cpi: 'ИВК',
  mil: 'Военные расх.',
}

export function shortLabel(ind: Indicator, mode?: Mode) {
  if (mode === 'changes' && ind.id === 'growth') return 'Изм. роста ВВП'
  if (mode === 'changes' && ind.id === 'infl') return 'Изм. инфляции'
  return SHORT_LABEL[ind.id] ?? ind.label
}

const summaryLabels: Record<string, string> = {
  kzt: 'Курс доллара',
  gdppc: 'ВВП на человека',
  mil: 'Военные расходы',
  gdp: 'ВВП в долларах',
  exp: 'Выручка от экспорта',
  tax: 'Налоговые сборы',
  growth: 'Изменение темпа роста ВВП',
  fdi: 'Прямые инвестиции',
  infl: 'Изменение инфляции',
}

export function shiftLabel(ind: Indicator) {
  return summaryLabels[ind.id] ?? shortLabel(ind, 'changes')
}

/** Name both quantities in a comparison, especially when the indicator is itself a rate. */
export function comparisonLabel(ind: Indicator, mode: Mode) {
  if (ind.id === 'growth')
    return mode === 'levels'
      ? 'Цена нефти и темп роста реального ВВП'
      : 'Изменение цены нефти и ускорение или замедление роста ВВП'
  if (ind.id === 'infl')
    return mode === 'levels'
      ? 'Цена нефти и годовая инфляция'
      : 'Изменение цены нефти и разница в темпах инфляции'
  const label =
    ind.id === 'kzt'
      ? 'курс доллара в тенге'
      : ind.id === 'exp'
        ? 'выручка от экспорта в долларах'
        : ind.id === 'gdppc'
          ? 'ВВП на человека'
          : ind.label
  return (mode === 'levels' ? 'Значения за год' : 'Изменения за год') + ' · Brent и ' + label
}

/** The years the story looks at: both decades together. */
export const STORY_YEARS = { from: 2006, to: 2025 }

function storyYears(series: Series) {
  return Object.keys(series)
    .map(Number)
    .filter((y) => y >= STORY_YEARS.from && y <= STORY_YEARS.to && Number.isFinite(series[y]))
    .sort((a, b) => a - b)
}

export const brentYears = storyYears(brent)

/** Years with a value for Kazakhstan within the story's years. */
export function kazYears(id: string) {
  return storyYears(indicator(id).series.KAZ ?? {})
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

export const STRENGTH_WORD: Record<Strength, string> = {
  strong: 'сильная',
  moderate: 'умеренная',
  weak: 'слабая',
}

export const STRENGTH_LABEL: Record<Strength, string> = {
  strong: `${STRENGTH_WORD.strong} связь`,
  moderate: `${STRENGTH_WORD.moderate} связь`,
  weak: `${STRENGTH_WORD.weak} связь`,
}

/* ---------- link with oil: one rule for every indicator ---------- */

/** Years in each period. A change needs the year before, so changes start a year later. */
export const RANGES: Record<PeriodId, Record<Mode, [number, number]>> = {
  p1: { levels: [2006, 2016], changes: [2007, 2016] },
  p2: { levels: [2016, 2025], changes: [2017, 2025] },
}

// Compare an equal number of earlier and later splits around the original
// cutoff. Even a complete series needs minYears annual changes on each side.
// Individual indicators with shorter series are checked separately.
const cutoff = RANGES.p1.changes[1]
const sideYears = Math.min(cutoff - STORY_YEARS.from, STORY_YEARS.to - cutoff) - RULE.minYears
export const SPLIT_YEARS = Array.from(
  { length: 2 * sideYears + 1 },
  (_, i) => cutoff - sideYears + i,
)

export type LinkPoint = { year: number; x: number; y: number }

type Sample = {
  period: PeriodId
  mode: Mode
  from: number
  to: number
  label: string
  /** x is Brent (or its yearly change), y the indicator (or its yearly change). */
  points: LinkPoint[]
  sign: number | null
}

export type EstimatedLink = Sample & {
  r: number
  magnitude: number
  strength: Strength
  agreement: 'matches' | 'opposite' | 'zero' | null
  reason: null
  slope: number
  intercept: number
}

export type Link =
  | EstimatedLink
  | (Sample & {
      r: null
      magnitude: null
      strength: null
      agreement: null
      reason: 'missing' | 'few' | 'constant'
      slope: null
      intercept: null
    })

/** Actual end years of the pairs, preserving any gaps within the nominal window. */
export function pairYears(link: Link) {
  const spans: [number, number][] = []
  for (const { year } of link.points) {
    const last = spans.at(-1)
    if (last && last[1] + 1 === year) last[1] = year
    else spans.push([year, year])
  }
  return spans.map(([a, b]) => (a === b ? String(a) : `${a}–${b}`)).join(', ') || '—'
}

export function linkDirection(link: Link) {
  if (link.r === null) return 'нет оценки'
  if (link.r === 0) return 'нет линейной связи'
  return link.r > 0 ? 'в одну сторону' : 'в разные стороны'
}

export function formatAgreement(link: Link) {
  if (link.r === null) return 'нет оценки'
  if (link.agreement === 'matches') return 'направление совпало с ожиданиями'
  if (link.agreement === 'opposite') return 'ожидали противоположного направления'
  if (link.agreement === 'zero') return 'корреляция равна нулю'
  return 'нет гипотезы о знаке'
}

export function formatReason(link: Link) {
  if (link.reason === 'constant') return 'значения не меняются'
  if (link.reason === 'few') return `нужно ${RULE.minYears} лет`
  if (link.reason === 'missing') return 'нет данных по годам'
  return ''
}

function byYear(series: Series) {
  const out = new Map<number, number>()
  for (const [year, value] of Object.entries(series)) {
    if (Number.isFinite(value)) out.set(Number(year), value)
  }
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

function estimate(sample: Sample, hasSeries: boolean): Link {
  const { points, sign } = sample
  const n = points.length
  const unavailable = (reason: 'missing' | 'few' | 'constant'): Link => ({
    ...sample,
    reason,
    r: null,
    magnitude: null,
    strength: null,
    agreement: null,
    slope: null,
    intercept: null,
  })
  if (!hasSeries) return unavailable('missing')
  if (n < RULE.minYears) return unavailable('few')
  // Exact equality also catches identical decimals when their floating-point mean drifts.
  if (points.every((p) => p.x === points[0].x) || points.every((p) => p.y === points[0].y)) {
    return unavailable('constant')
  }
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
  if (sxx === 0 || syy === 0) return unavailable('constant')
  const slope = sxy / sxx
  const r = Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)))
  const magnitude = Math.abs(r)
  const strength =
    magnitude >= RULE.strong ? 'strong' : magnitude >= RULE.moderate ? 'moderate' : 'weak'
  const agreement =
    sign === null ? null : r === 0 ? 'zero' : Math.sign(r) === sign ? 'matches' : 'opposite'
  return {
    ...sample,
    r,
    magnitude,
    strength,
    agreement,
    reason: null,
    slope,
    intercept: my - slope * mx,
  }
}

const BRENT = byYear(brent)
const BRENT_CHANGES = yearOnYear(BRENT, 'dlog')

/**
 * The worked example uses all observed levels. For a comparison of methods we
 * keep levels only for years where both changes can also be calculated.
 */
function sampleFor(
  id: string,
  mode: Mode,
  period: PeriodId,
  options: {
    matched?: boolean
    skip?: number
    range?: [number, number]
  } = {},
) {
  const ind = indicator(id)
  const { matched, skip, range } = options
  const [from, to] = range ?? RANGES[period][matched ? 'changes' : mode]
  const own = byYear(ind.series.KAZ ?? {})
  const changes = ind.transform ? yearOnYear(own, ind.transform) : new Map<number, number>()
  const xs = mode === 'levels' ? BRENT : BRENT_CHANGES
  const ys = mode === 'levels' ? own : changes
  const points: LinkPoint[] = []
  for (let year = from; year <= to; year++) {
    if (year === skip || (matched && (!BRENT_CHANGES.has(year) || !changes.has(year)))) continue
    const x = xs.get(year)
    const y = ys.get(year)
    if (x !== undefined && y !== undefined) points.push({ year, x, y })
  }
  const sample = { period, mode, from, to, label: `${from}–${to}`, points, sign: ind.sign[period] }
  return estimate(sample, !!ind.transform && own.size > 0)
}

/** Growth rates already measure one year of change. Do not difference them a second time. */
export function rateLink(id: 'growth' | 'exportGrowth', period: PeriodId): Link {
  const [from, to] = RANGES[period].changes
  const rates = kazSeries(id)
  const points: LinkPoint[] = []
  for (let year = from; year <= to; year++) {
    const x = BRENT_CHANGES.get(year)
    if (x !== undefined && Number.isFinite(rates[year])) points.push({ year, x, y: rates[year] })
  }
  return estimate(
    { period, mode: 'changes', from, to, label: `${from}–${to}`, points, sign: null },
    Object.keys(rates).length > 0,
  )
}

/** Original windows in chapter 4. Skip drops a single pair, leaving adjacent changes intact. */
export function linkOf(id: string, mode: Mode, period: PeriodId, skip?: number): Link {
  return sampleFor(id, mode, period, { skip })
}

/** The boundary is the last end year on the left. No annual change is counted twice. */
export function splitLinks(id: string, boundary: number) {
  const first = STORY_YEARS.from + 1
  const last = STORY_YEARS.to
  if (!Number.isInteger(boundary) || boundary < first || boundary >= last) {
    throw new RangeError(`Invalid split year: ${boundary}`)
  }
  return {
    before: sampleFor(id, 'changes', 'p1', { range: [first, boundary] }),
    after: sampleFor(id, 'changes', 'p2', { range: [boundary + 1, last] }),
  }
}

/* ---------- four ways of counting, and the governance indicators ---------- */

export type MethodId = 'levels-p1' | 'changes-p1' | 'levels-p2' | 'changes-p2'

export type Method = { id: MethodId; mode: Mode; period: PeriodId; years: string; how: string }

/** Levels or yearly changes, first or second decade: the four ways chapter 5 compares. */
export const METHODS: Method[] = (['p1', 'p2'] as PeriodId[]).flatMap((period) =>
  (['levels', 'changes'] as Mode[]).map((mode) => {
    const [from, to] = RANGES[period].changes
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

/** Chapter 5. Within each indicator and period both methods use the same end years. */
export function methodLink(id: string, methodId: MethodId) {
  const key = `${id}:${methodId}`
  let found = links.get(key)
  if (!found) {
    const m = method(methodId)
    found = sampleFor(id, m.mode, m.period, { matched: true })
    links.set(key, found)
  }
  return found
}

/** Strength of a link under one way of counting, or 'nodata' when it can't be counted. */
export type Level = Strength | 'nodata'

export const levelOf = (id: string, m: MethodId): Level => methodLink(id, m).strength ?? 'nodata'

const PERIODS: PeriodId[] = ['p1', 'p2']

/** Compare levels and changes only within a given period. */
export function movesWithMethod(id: string, period?: PeriodId): boolean {
  if (!period) return PERIODS.some((p) => movesWithMethod(id, p))
  const a = levelOf(id, `levels-${period}`)
  const b = levelOf(id, `changes-${period}`)
  return a !== 'nodata' && b !== 'nodata' && a !== b
}

/** At least one period in which both estimates are available. */
export const countable = (id: string) =>
  PERIODS.some(
    (p) => levelOf(id, `levels-${p}`) !== 'nodata' && levelOf(id, `changes-${p}`) !== 'nodata',
  )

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
    link: sampleFor(id, m.mode, m.period, { matched: true, skip: p.year }),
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

export const OIL_POINTS: OilPoint[] = kazYears('kzt').flatMap((year) => {
  const oil = BRENT.get(year)
  const kzt = KZT.get(year)
  if (oil === undefined || kzt === undefined) return []
  return [
    {
      year,
      brent: oil,
      kzt,
      dBrent: year === STORY_YEARS.from ? undefined : BRENT_CHANGES.get(year),
      dKzt: year === STORY_YEARS.from ? undefined : KZT_CHANGES.get(year),
    },
  ]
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
