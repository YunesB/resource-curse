import {
  CARD_INDICATORS,
  EVENTS,
  GOVERNANCE_YEARS,
  KZT_LINKS,
  RULE,
  SIGN_HYPOTHESES,
  STRENGTH_WORD,
  indicator,
  kazSeries,
  kazYears,
  methodLink,
  oilPoint,
  pairYears,
  source,
  type DataRef,
  type Link,
  type MethodId,
} from '@/entities/resource-curse'
import finance from '@/shared/data/finance.json'
import {
  formatShare,
  formatNumber as fmt,
  formatSigned,
  formatLogChange,
  plural,
} from '@/shared/lib/format'
import { META_ANALYSIS, type ChannelsState } from '@/widgets/channels-diagram'
import {
  COVERAGE_ROWS,
  DEFAULT_OMISSION,
  OMISSION_ROWS,
  type CoverageState,
} from '@/widgets/data-coverage'
import type { GovernanceState } from '@/widgets/governance-slopes'
import type { AtlasState } from '@/widgets/indicator-atlas'
import type { BoardState } from '@/widgets/indicator-board'
import { incomeSample } from '@/widgets/indicator-board/model/method-view'
import {
  ORIGINAL_BOUNDARY,
  LAST_BOUNDARY,
  type Boundary,
  COMMON_INDICATORS,
  WITH_DATA,
  METHOD_MOVERS,
  WEAKER_ROWS,
  SHIFT_ROWS,
  type ShiftState,
} from '@/widgets/link-shift'
import type { OilChartState } from '@/widgets/oil-chart'
import type { ReadingView } from '@/widgets/oil-chart/model/reading-view'
import type { BudgetView } from './budget-view'
import { MONTHLY_TRANSFERS, transferAmount } from './finance'

export type ChapterId = 'problem' | 'theory' | 'indicators' | 'read' | 'questions' | 'open'

export type Chapter = { id: ChapterId; name: string; question: string; ready: boolean }

export const CHAPTERS: Chapter[] = [
  {
    id: 'problem',
    name: 'Нефть и тенге',
    question: 'Что произошло в 2014–2016 годах?',
    ready: true,
  },
  { id: 'theory', name: 'Теория', question: 'Как нефть может влиять на развитие?', ready: true },
  { id: 'indicators', name: 'Показатели', question: 'Что можно измерить?', ready: true },
  {
    id: 'read',
    name: 'Как читать',
    question: 'Как измерить связь курса тенге с ценой нефти?',
    ready: true,
  },
  {
    id: 'questions',
    name: 'Нефть и экономика',
    question: 'Что изменилось после 2016 года?',
    ready: true,
  },
  {
    id: 'open',
    name: 'Бюджет и рост',
    question: 'Какую роль играет Нацфонд и что мы знаем о росте экономики?',
    ready: true,
  },
]
export const chapterIndex = (id: ChapterId) => CHAPTERS.findIndex((c) => c.id === id)
function growth(id: string, start: number, end: number, feminine = false) {
  const series = kazSeries(id)
  const delta = series[end] / series[start] - 1
  if (!Number.isFinite(delta)) throw new Error(`Missing comparison: ${id} ${start}–${end}`)
  if (delta === 0) return feminine ? 'не изменилась' : 'не изменился'
  const direction =
    delta > 0 ? (feminine ? 'выросла' : 'вырос') : feminine ? 'снизилась' : 'снизился'
  return `${direction} на ${formatShare(Math.abs(delta), 1)}`
}

export const STORY = {
  title: 'Нефть, тенге и\u00a0бюджет',
  lede: `ВВП — стоимость конечных товаров и услуг, произведённых в стране за год. Казахстан стал производить больше. Почему же ВВП в долларах ${growth('gdp', 2014, 2016)}?`,
}

type StepBase = {
  id: string
  title: string
  text: string
  works?: string[]
  data?: DataRef[]
}

export type OilStep = StepBase & {
  chapter: 'problem'
  state: 'brent' | 'kzt' | 'shock' | 'figures' | 'events'
  period: string
  label: string
}
export type TheoryStep = StepBase & {
  chapter: 'theory'
  state: ChannelsState
  kicker: string
  label: string
  observation?: string
}
export type BoardStep = StepBase & {
  chapter: 'indicators'
  state: AtlasState
  observation?: string
  kicker: string
  label: string
}
export type ReadStep = StepBase & {
  chapter: 'read'
  state: OilChartState
  kicker: string
  label: string
  observation?: string
}
/** Chapter 5 follows four comparisons, each with its own navigation group. */
type QuestionBase = StepBase & {
  chapter: 'questions'
  label: string
  kicker: string
  observation?: string
}
export type MethodStep = QuestionBase & {
  graphic: 'method'
  state: BoardState
  method: MethodId
  compare?: MethodId
  earlier?: Pick<QuestionBase, 'text' | 'observation'>
  without2015?: Pick<QuestionBase, 'observation'>
  table: Pick<QuestionBase, 'kicker' | 'title' | 'text' | 'observation'>
}
export type ShiftStep = QuestionBase &
  (
    | { graphic: 'shift'; state: 'before' | 'sample' | 'after' | 'rates' }
    | { graphic: 'check'; state: Exclude<ShiftState, 'before' | 'sample' | 'after' | 'rates'> }
  )
export type GovernanceStep = QuestionBase & {
  graphic: 'governance'
  state: GovernanceState | 'report'
}
export type QuestionStep = MethodStep | ShiftStep | GovernanceStep
export type BudgetStep = StepBase & {
  chapter: 'open'
  label: string
  kicker: string
  observation?: string
} & (
    | { graphic: 'fund'; state: 'income' | 'flows' | 'balance' | 'gap' }
    | { graphic: 'taxes'; state: 'taxes' | 'pit' }
    | { graphic: 'outcome'; state: CoverageState | 'growth' }
  )
export type Step = OilStep | TheoryStep | BoardStep | ReadStep | QuestionStep | BudgetStep

function wdi(id: string, label: string): DataRef {
  return {
    provider: 'Всемирный банк',
    label,
    url: `https://data.worldbank.org/indicator/${indicator(id).code}?locations=KZ`,
  }
}

const brent = {
  provider: 'FRED',
  label: 'Brent',
  url: 'https://fred.stlouisfed.org/series/DCOILBRENTEU',
}
const kzt = wdi('kzt', 'курс')
const current = wdi('gdp', 'ВВП в долларах')
const real = wdi('realgdp', 'реальный ВВП')
const trade = wdi('exp', 'экспорт')
const { fund, revenue, balance, consolidated, state } = finance
const last = fund[2025]
const budget = revenue[2025]
const deficit = balance[2025]
const { kzt: k13 } = oilPoint(2013)
const { kzt: k16, brent: b16 } = oilPoint(2016)
const fuel = kazSeries('fuel')
const manuf = kazSeries('manuf')
const perPerson = kazSeries('realpc')
export const PER_PERSON = kazYears('realpc').map((year) => ({
  x: year,
  y: (perPerson[year] / perPerson[2006] - 1) * 100,
  value: perPerson[year],
}))
const pct = (v: number, digits = 1) => `${fmt(v, digits)}%`
const trln = (v: number, digits = 2) => `${fmt(v / 1000, digits)} трлн ₸`

function incomeCopy(year: BudgetView['income']) {
  const { revenue_incl_transfers, fund_share_pct } = revenue[year]
  return {
    kicker: `Республиканский бюджет · ${year}`,
    title: year === 2025 ? 'Почти каждый четвёртый тенге' : 'Больше четверти доходов',
    text: `Прямые налоги нефтяных компаний идут в Национальный фонд. В ${year} году его переводы, или трансферты, дали ${trln(fund[year].transfers)} из ${trln(revenue_incl_transfers)} доходов республиканского бюджета. Это ${pct(fund_share_pct)}.`,
    observation:
      year === 2025
        ? `Годом раньше фонд давал ${pct(revenue[2024].fund_share_pct)} доходов. В 2025-м фонд перечислил меньше, а доходы бюджета выросли.`
        : `В 2025 году доля фонда снизилась до ${pct(budget.fund_share_pct)}. Фонд перечислил меньше, а доходы бюджета выросли.`,
  }
}

function balanceCopy(year: BudgetView['balance']) {
  const row = fund[year]
  const other = row.total_uses - row.transfers
  const investment =
    row.inflows > row.total_uses
      ? `Поступления превысили расходы. Инвестиции принесли ещё ${trln(row.investment_income)}.`
      : `Доход от инвестиций (${trln(row.investment_income)}) покрыл разницу между расходами и поступлениями.`
  return {
    kicker: `Нацфонд · ${year}`,
    text: `В фонд поступило ${trln(row.inflows)}, из них ${trln(row.direct_oil_taxes)} — прямые налоги нефтяных компаний. ${investment}`,
    observation: `Из ${trln(row.total_uses)} расходов фонда в бюджет ушло ${trln(row.transfers)}. На что пошли остальные ${trln(other)} (${fmt(other, 1)} млрд ₸), в наших данных не указано.`,
  }
}

function indicatorData(id: string) {
  return id === 'cpi'
    ? { provider: 'Transparency International', label: 'ИВК', url: source('ti2025').url! }
    : wdi(id, id === 'gdppc' ? 'ВВП на человека' : indicator(id).label)
}

function coverageCopy(step: BudgetStep, index: number): BudgetStep {
  const { id, label, group, missing } = COVERAGE_ROWS[index]
  if (id === 'tax') return step
  const selected = { ...step, kicker: 'Охват данных · 2006–2025', title: label, works: undefined }
  if (group === 'oil')
    return {
      ...selected,
      text: 'С изменениями средней цены Brent сравниваем годовые изменения остальных показателей. Для первого сравнения нужны цены за 2006 и 2007 годы.',
      data: [brent],
    }
  if (group === 'fund')
    return {
      ...selected,
      text: 'Годовые отчёты фонда у нас есть с 2023 года, переводы по месяцам — с 2020-го. Для сравнения двух периодов нужны данные и до 2016 года.',
      works: ['fund2023', 'fund2024', 'fund2025'],
      data: id === 'fund-monthly' ? STEPS.find((s) => s.state === 'flows')?.data : undefined,
    }
  if (missing)
    return {
      ...selected,
      text:
        id === 'pit'
          ? 'По годам ставки пока не собраны. Изменения 2026 года есть в хронологии первой главы. Сумма собранного налога и его ставка — разные показатели.'
          : 'Границы областей менялись. Чтобы сравнить зарплаты, сначала нужно выбрать одинаковые территории и способ измерить разрыв.',
      works: id === 'pit' ? ['tax_pit2026'] : undefined,
    }
  return {
    ...selected,
    text:
      id === 'gdppc'
        ? 'Как в главе 5, считаем ВВП на человека в ценах каждого года. Для перевода в международные доллары используем паритет покупательной способности (ППС). Он учитывает, сколько товаров и услуг можно купить в разных странах.'
        : 'Для первого годового изменения нужны значения за два соседних года. Для оценки связи с нефтью нужно хотя бы шесть таких изменений в периоде.',
    data: [brent, indicatorData(id)],
  }
}

function omissionCopy({ row, test }: BudgetView['omission']) {
  const { year, link, changed } = test
  const strength = { strong: 'сильной', moderate: 'умеренной', weak: 'слабой' }
  const result =
    link.r === null
      ? 'оценить связь нельзя'
      : `связь ${changed ? 'стала' : 'осталась'} ${strength[link.strength]} (${formatSigned(link.r, 3)})`
  const base = row.tests.some((t) => t.year === year + 1)
    ? `Изменение за ${year + 1}-й по-прежнему считаем от ${year}-го.`
    : 'Это последнее изменение в ряду.'
  return {
    observation: `В строке «${row.comparison}» без изменения за ${year} год ${result}. ${base}`,
    data: [brent, indicatorData(row.id)],
  }
}

export function budgetCopy(step: BudgetStep, view: BudgetView): BudgetStep {
  if (step.state === 'periods') return coverageCopy(step, view.coverage)
  if (step.state === 'fragile' && view.omission !== DEFAULT_OMISSION)
    return { ...step, ...omissionCopy(view.omission) }
  if (step.state === 'income' && view.income !== 2025)
    return { ...step, ...incomeCopy(view.income) }
  if (step.state === 'balance' && view.balance !== 2025)
    return { ...step, ...balanceCopy(view.balance) }
  if (step.state === 'flows' && view.monthly) {
    const row = MONTHLY_TRANSFERS.find((r) => r.year === view.transferYear)!
    return {
      ...step,
      kicker: `Из фонда в бюджет · ${row.year}`,
      title: 'Переводы по месяцам',
      text: `Нацбанк показывает гарантированный и целевые трансферты вместе. Сложим переводы за 12 месяцев ${row.year} года. Получим ${transferAmount(row.total)} млрд ₸.`,
      observation:
        row.reportedTotal === undefined
          ? 'Годовые отчёты фонда в нашей подборке начинаются с 2023 года.'
          : row.reportedTotal === row.total
            ? 'Сумма за все месяцы совпала с годовым отчётом фонда.'
            : `В годовом отчёте фонда — ${transferAmount(row.reportedTotal)} млрд ₸. Для сравнения по годам берём эту сумму.`,
    }
  }
  if (step.state === 'taxes' && view.relativeToGDP) {
    const from = consolidated[2023].nonoil_gdp_pct
    const to = consolidated[2025].nonoil_gdp_pct
    const labelGap = Number(from.toFixed(2)) - Number(to.toFixed(2))
    return {
      ...step,
      title: 'Какую долю ВВП дают ненефтяные налоги?',
      text: `Делим ненефтяные сборы на ВВП того же года. С 2023 по 2025 год ВВП вырос быстрее сборов. Их доля в ВВП снизилась с ${pct(from, 2)} до ${pct(to, 2)}.`,
      observation: `По округлённым подписям разница равна ${fmt(labelGap, 2)} п. п. По исходным суммам получаем ${fmt(from - to, 4)} п. п. После округления это ${fmt(from - to, 2)} п. п.`,
    }
  }
  if (step.state === 'pit' && view.pitAmount) {
    return {
      ...step,
      title: 'Сколько собрали с доходов граждан?',
      text: `В 2023 году граждане заплатили ${fmt(state[2023].pit, 1)} млрд ₸ индивидуального подоходного налога (ИПН). В 2025-м — ${fmt(state[2025].pit, 1)} млрд ₸. Данных за 2024 год в нашей подборке нет.`,
      observation:
        'По общей сумме сборов нельзя узнать, какую часть зарплаты люди отдали государству.',
    }
  }
  return step
}

// БНС, «Казахстан в 2025 году», таблица 7.57 (stat_oil2025).
export const OIL_EXPORT_SHARE = 50.5
export const FIGURES = [
  {
    value: pct(fuel[2025]),
    text: 'выручки от экспорта товаров в 2025 году пришлось на всё топливо',
    sub: `в 2024 году — ${pct(fuel[2024])}`,
    src: 'Всемирный банк',
    detail: `По данным Бюро национальной статистики, нефть и газовый конденсат дали ${pct(OIL_EXPORT_SHARE)} выручки от экспорта товаров в 2025 году. Они уже входят в долю всего топлива.`,
  },
  {
    value: `×${fmt(k16 / k13, 2)}`,
    text: 'во столько раз вырос средний курс доллара с 2013 по 2016 год',
    sub: `${fmt(k13)} → ${fmt(k16)} ₸`,
    src: 'Всемирный банк',
  },
  {
    value: pct(manuf[2025]),
    text: 'ВВП пришлось на обрабатывающую промышленность в 2025 году',
    sub: `в 2024 году — ${pct(manuf[2024])}`,
    src: 'Всемирный банк',
  },
  {
    value: pct(budget.fund_share_pct),
    text: 'доходов республиканского бюджета пришло из Нацфонда в 2025 году',
    sub: `в 2024 году — ${pct(revenue[2024].fund_share_pct)}`,
    src: 'расчёт по ВАП и Минфину',
  },
]

export const TIMELINE = EVENTS
const eventYears = [...new Set(TIMELINE.map((e) => e.year))].sort((a, b) => a - b)
export const OIL_TOPICS = ['Brent' as const, ...eventYears]
export const OIL_TOPIC_LABEL: Record<string, string> = {
  Brent: 'Цена',
  2016: 'Кашаган',
  2022: 'Протесты',
  2025: 'Бюджет',
  2026: 'Налоги',
}

export function oilEventCopy(step: OilStep, selected: number): OilStep {
  const year = OIL_TOPICS[selected]
  if (year === 'Brent') return step
  return {
    ...step,
    period: `Казахстан · ${OIL_TOPIC_LABEL[year]}`,
    title: `Что произошло в ${year} году?`,
    text:
      year === 2026
        ? 'Наши расчёты заканчиваются 2025 годом. Новые ставки налогов приводим для справки. Нажмите «Brent», чтобы узнать, почему мы выбрали 2016 год для сравнения.'
        : 'Под событиями указаны средняя цена нефти и курс доллара за весь год. По этим цифрам нельзя судить о последствиях отдельного события. Нажмите «Brent», чтобы вернуться к сравнению трёх лет.',
  }
}

const cards = CARD_INDICATORS
const rows = SHIFT_ROWS
const weakerCount = WEAKER_ROWS.length
const latest = GOVERNANCE_YEARS[2]
// A count of directions gives a concrete example. Correlations also use the size of each move.
function matchingYears(link: Link, inverse = false) {
  return link.points.filter(({ x, y }) => (inverse ? x * y < 0 : x * y > 0))
}
function yearsMovingTogether(link: Link, inverse = false) {
  const matches = matchingYears(link, inverse)
  return `${matches.length} ${plural(matches.length, 'раз', 'раза', 'раз')} из ${link.points.length}`
}
// The exchange rate is tenge per dollar. A stronger tenge means a smaller number.
const earlyTenge = yearsMovingTogether(KZT_LINKS.changes.p1, true)
const lateTenge = yearsMovingTogether(KZT_LINKS.changes.p2, true)

function readingText(year = 2016) {
  const effect =
    year === 2016
      ? 'Точка за 2016 год далеко от остальных и тянет левый конец прямой вверх. Нажмите «Без 2016».'
      : `Нажмите «Без ${year}», чтобы проверить влияние этого года.`
  return `Прямая идёт вниз, у корреляции знак минус. За 2006–2016 годы связь сильная. ${effect}`
}

export function readingCopy(step: ReadStep, view: ReadingView): ReadStep {
  const { state, year, omitted, link } = view
  if (step.state !== state) return step
  if (!omitted) return state === 'p1' ? { ...step, text: readingText(year) } : step
  const base = KZT_LINKS[link.mode][link.period]
  if (base.r === null || link.r === null) return step
  const changes = link.mode === 'changes'
  return {
    ...step,
    kicker: `Проверка · ${base.label}`,
    title: changes ? `Без изменения за ${omitted} год` : `Без точки за ${omitted} год`,
    text: `За все ${base.points.length} лет связь ${STRENGTH_WORD[base.strength]} (${formatSigned(base.r)}). Без ${omitted}-го — ${STRENGTH_WORD[link.strength]} (${formatSigned(link.r)}). Нажмите «Вернуть», чтобы снова учесть этот год.`,
    observation: changes
      ? `Считаем годы, когда нефть и тенге дорожали или дешевели вместе. В исходном расчёте это произошло ${yearsMovingTogether(base, true)}, без ${omitted}-го — ${yearsMovingTogether(link, true)}. Корреляция учитывает ещё и размер изменений.`
      : 'Пустой кружок на шкале показывает исходную корреляцию, цветной — новую. Чем дальше кружок от нуля, тем сильнее связь.',
  }
}

const exportsAfter = methodLink('exp', 'changes-p2')
const perPersonGap = Math.round((kazSeries('gdppc')[2014] - kazSeries('gdppc')[2008]) / 100) * 100
const exampleGrowth = methodLink('gdppc', 'changes-p1').points.find((p) => p.year === 2011)!
const earlyIncome = `За десять лет связь сильнее у изменений (${formatSigned(incomeSample('changes-p1').r!)}), чем у значений (${formatSigned(incomeSample('levels-p1').r!)}).`
const laterIncome = `В 2017–2025 годах сильнее связь у значений — ${formatSigned(incomeSample('levels-p2').r!)} против ${formatSigned(incomeSample('changes-p2').r!)}.`
const methodSummary = `При смене способа у ${METHOD_MOVERS.length} из ${WITH_DATA.length} показателей категория силы связи изменилась хотя бы в одном периоде.`
const expYears = pairYears(exportsAfter)
const exportMatches = yearsMovingTogether(exportsAfter)
const fragile = OMISSION_ROWS.filter((row) => row.changed.length)
const baseCount = ORIGINAL_BOUNDARY.weaker.length
const size = COMMON_INDICATORS.length

// Reuse the selected split in the chart, headline and comparison with 2016.
export function boundaryCopy(boundary: Boundary) {
  const { year, weaker, noLongerWeaker, newlyWeaker } = boundary
  let text: string
  if (year === ORIGINAL_BOUNDARY.year) {
    text =
      'При границе в 2016-м у пяти связь с нефтью ослабла, у трёх усилилась. Выберите 2019-й и посмотрите, какие две строки изменятся.'
  } else if (newlyWeaker.length) {
    text =
      'Восемь показателей те же. Снова пять ослаблений. Теперь в пятёрке прямые инвестиции вместо ВВП на человека.'
  } else if (!noLongerWeaker.length) {
    text = 'Связь ослабла у тех же пяти показателей, что и при границе в 2016-м. Попробуйте 2019-й.'
  } else {
    const changed = noLongerWeaker
      .map(({ id }) => (id === 'infl' ? 'изменением инфляции' : 'ВВП на человека'))
      .join(' и ')
    text = `Список прежний. Сдвинули границу с 2016-го на ${year}-й. Связь с ${changed} теперь сильнее. Осталось ${baseCount} − ${noLongerWeaker.length} = ${weaker.length} ослабления. Попробуйте 2013-й.`
  }
  return {
    kicker: 'Меняем только год разделения',
    title: `Связь ослабла у ${weaker.length} из ${size}`,
    text,
  }
}

export const STEPS: Step[] = [
  {
    id: 'brent',
    chapter: 'problem',
    state: 'brent',
    period: '2014 — 2016',
    label: 'Нефть',
    title: `От $${fmt(oilPoint(2014).brent)} до $${fmt(oilPoint(2016).brent)} за баррель`,
    text: `Сравним средние цены за год. С 2014-го по 2016-й баррель нефти сорта Brent подешевел больше чем вдвое. За те же два года выручка Казахстана от экспорта всех товаров и услуг в долларах ${growth('exp', 2014, 2016, true)}.`,
    data: [brent, trade],
  },
  {
    id: 'kzt',
    chapter: 'problem',
    state: 'kzt',
    period: '2013 — 2016',
    label: 'Тенге',
    title: `От ${fmt(k13)} до ${fmt(k16)} тенге за доллар`,
    text: `В 2014-м за доллар платили в среднем ${fmt(oilPoint(2014).kzt)} тенге против ${fmt(k13)} годом раньше. 20 августа 2015 года Нацбанк перешёл к плавающему курсу. Теперь цену доллара определяли спрос и предложение на рынке. К 2016-му доллар стоил более чем вдвое дороже, чем в 2013-м.`,
    works: ['nbk_float2015', 'nbk2015q4'],
    data: [brent, kzt],
  },
  {
    id: 'shock',
    chapter: 'problem',
    state: 'shock',
    period: '2014 — 2016',
    label: 'ВВП и экспорт',
    title: 'Почему упал ВВП в долларах?',
    text: `Когда доллар дорожает, та же сумма в тенге стоит меньше в долларах. Примем значения 2014 года за 100. К 2016-му от ВВП в долларах осталось ${fmt((100 * kazSeries('gdp')[2016]) / kazSeries('gdp')[2014])} из 100. Он ${growth('gdp', 2014, 2016)}. При этом реальный ВВП, то есть объём производства в постоянных ценах, ${growth('realgdp', 2014, 2016)}.`,
    data: [brent, trade, current, real],
  },
  {
    id: 'figures',
    chapter: 'problem',
    state: 'figures',
    period: 'Экспорт товаров · 2025',
    label: 'Структура',
    title: `Нефть и конденсат дали ${pct(OIL_EXPORT_SHARE)} выручки от экспорта товаров`,
    text: `Всё топливо вместе с нефтью и конденсатом дало ${pct(fuel[2025])} той же выручки. У каждой полосы свои 100%. Вторая показывает долю заводов в ВВП. В главе 2 обсудим, чем им грозит нефтяной бум. Третья — долю Нацфонда в доходах бюджета.`,
    works: ['wdi_fuel', 'stat_oil2025', 'vap2025', 'fund2024', 'fund2025'],
    data: [wdi('fuel', 'топливо'), wdi('manuf', 'обработка')],
  },
  {
    id: 'events',
    chapter: 'problem',
    state: 'events',
    period: 'Пример · Brent в 2015–2017 годах',
    label: 'События',
    title: 'Почему 2016 год?',
    text: 'В 2016-м нефть была дешевле, чем годом раньше и годом позже. Сравним курс и экспорт до и после 2016 года. Затем проверим другие границы. Выберите год, чтобы узнать, что ещё происходило в Казахстане.',
    data: [brent],
    works: ['tax_vat2026', 'tax_pit2026'],
  },
  {
    id: 'curse',
    chapter: 'theory',
    state: 'curse',
    label: 'Гипотеза',
    kicker: 'Сравнение стран',
    title: 'Ресурсное проклятие?',
    text: 'Может ли страна расти медленнее из-за того, что богата нефтью? Именно такую ситуацию экономисты называют ресурсным проклятием.',
    observation:
      'Сакс и Уорнер сравнили страны за 1970–1989 годы. Там, где в 1971 году сырьевой экспорт составлял бо́льшую долю ВВП, реальный ВВП на человека в среднем рос медленнее.',
    works: ['auty1993', 'sachs_warner1995'],
  },
  {
    id: 'counter',
    chapter: 'theory',
    state: 'counter',
    label: 'Проверка',
    kicker: 'Обзор исследований · 2016',
    title: 'Общее правило?',
    text: `В обзор вошли ${META_ANALYSIS.studies} работы о сырье и росте экономики. В одной работе связь могли измерить разными способами. Так набралось ${META_ANALYSIS.estimates} оценок.`,
    observation:
      'Нашлось мало подтверждений, что сырьевая зависимость тормозит рост. Авторы учли разные методы расчёта и то, какие результаты чаще публиковали.',
    works: [META_ANALYSIS.source],
  },
  {
    id: 'economy',
    chapter: 'theory',
    state: 'economy',
    label: 'Экономика',
    kicker: 'Голландская болезнь',
    title: 'Чем бум грозит заводам?',
    text: 'В годы бума заводы конкурируют с нефтяниками за работников. Если зарплаты растут быстрее производительности, товары труднее продать за рубеж.',
    observation:
      'В Казахстане за 1996–2005 годы нет убедительных признаков, что дорогая нефть вредила обрабатывающим отраслям вне нефтяного сектора.',
    works: ['corden_neary1982', 'egert_leonard2007', 'imf_kaz2013'],
  },
  {
    id: 'tax',
    chapter: 'theory',
    state: 'tax',
    label: 'Бюджет',
    kicker: 'Налоги и подотчётность',
    title: 'Кто требует отчёта?',
    text: 'По гипотезе Майкла Росса, доходы от сырья позволяют собирать меньше налогов с граждан. Тогда люди могут реже требовать отчёта о расходах. Как часто они это делают, мы не измеряли.',
    observation:
      'В главе 6 проверим первую часть гипотезы. Можно ли по данным бюджета узнать, заменяют ли нефтяные деньги налоги граждан?',
    works: ['ross2001', 'haber_menaldo2011', 'bornhorst2009'],
  },
  {
    id: 'institutions',
    chapter: 'theory',
    state: 'institutions',
    label: 'Институты',
    kicker: 'Распределение доходов',
    title: 'Что выгоднее бизнесу?',
    text: 'Допустим, чиновник без конкурса отдаёт заказ на дорогу за нефтяные деньги. Фирме может быть выгоднее угодить ему, чем строить новый цех.',
    observation:
      'Что могут проверить граждане? В главе 5 узнаем, вовремя ли вышел отчёт о доходах от добычи. По нему можно сверить суммы. Дата не скажет, кому и почему достался заказ.',
    works: ['mehlum2006', 'eiti_delay'],
  },
  {
    id: 'all',
    chapter: 'theory',
    state: 'all',
    label: 'Казахстан',
    kicker: 'Казахстан · 2006–2025',
    title: 'Два вопроса о Казахстане',
    text: 'Насколько экспорт и бюджет зависят от нефти? Есть ли основания считать, что из-за этой зависимости экономика растёт медленнее?',
    observation:
      'Сначала сравним цену нефти с курсом тенге и экспортной выручкой. Затем посмотрим, как власть отчитывается о доходах от добычи, куда идут деньги Нацфонда и как менялся ВВП на человека.',
  },
  {
    id: 'overview',
    chapter: 'indicators',
    state: 'overview',
    label: 'Обзор',
    kicker: 'Казахстан · 2006–2025',
    title: `${cards.length} показателей в трёх группах`,
    text: `На обложке слой означал год. Здесь это показатель. У ${WITH_DATA.length} из ${cards.length} можно проверить связь с нефтью хотя бы за один период.`,
    observation:
      'Пунктир — зарплаты по регионам и ставка индивидуального подоходного налога (ИПН). Данных по годам пока нет. Для зарплат учтём смену границ областей.',
  },
  {
    id: 'economy',
    chapter: 'indicators',
    state: 'economy',
    label: 'Экономика',
    kicker: 'Экономика',
    title: 'За какие годы есть данные?',
    text: 'Выручка от экспорта товаров и услуг известна по 2024 год. Доля топлива за 2025 год в первой главе относится только к товарам.',
    observation:
      'По импорту данные тоже заканчиваются в 2024-м. По курсу тенге есть данные за 2006–2025 годы.',
    data: [kzt, trade, wdi('imp', 'импорт')],
  },
  {
    id: 'tax',
    chapter: 'indicators',
    state: 'tax',
    label: 'Бюджет',
    kicker: 'Налоги и бюджет',
    title: 'Ставка и поступления',
    text: 'Ставка ИПН — доля облагаемого дохода, которую платит человек. Поступления — сумма, которую собрали со всех. В шестой главе узнаем долю ИПН во всех налогах.',
    observation:
      'Налоги и долг правительства сравним с ВВП за 2010–2023 годы. А менялись ли расходы на оборону вместе с ценой нефти?',
    works: ['tax_pit2026', 'state_budget2023', 'state_budget2025', 'wdi_tax'],
  },
  {
    id: 'institutions',
    chapter: 'indicators',
    state: 'institutions',
    label: 'Институты',
    kicker: 'Институты',
    title: `Что означают ${kazSeries('cpi')[2025]} баллов?`,
    text: 'Индекс восприятия коррупции (ИВК) основан на оценках экспертов и бизнеса. Чем выше балл, тем меньше коррупции они видят в госсекторе. Сравнивать баллы по годам можно с 2012-го.',
    observation: `В 2024 году Казахстан получил ${kazSeries('cpi')[2024]} баллов из 100, в 2025-м — ${kazSeries('cpi')[2025]}. По этим баллам нельзя определить, сколько взяток дали за год.`,
    works: ['ti2025'],
  },
  {
    id: 'signs',
    chapter: 'indicators',
    state: 'signs',
    label: 'Гипотезы',
    kicker: `Гипотезы для ${SIGN_HYPOTHESES.length} показателей`,
    title: 'Если нефть дорожает',
    text: 'Стрелки показывают, как могут измениться показатели. Экспортёры могут выручить больше долларов за тот же объём нефти и потратить часть денег на импорт. Тенге может укрепиться. Для инфляции, налогов и прямых инвестиций предсказать направление труднее.',
    works: ['chen_rogoff2003', 'poelhekke_vdp2013', 'wdi_tax'],
  },

  {
    id: 'pair',
    chapter: 'read',
    state: 'pair',
    label: 'Две линии',
    kicker: 'Казахстан · 2006–2025',
    title: 'Как увидеть, что тенге укрепился?',
    text: `В 2016 году за доллар платили в среднем ${fmt(k16)} тенге, а в 2017-м — ${fmt(oilPoint(2017).kzt)}. Доллар подешевел. На ту же сумму в тенге можно купить больше долларов.`,
    observation: `Баррель подорожал с $${fmt(b16)} до $${fmt(oilPoint(2017).brent)}. Нефть и тенге дорожали вместе. Линия нефти идёт вверх, доллара — вниз.`,
    data: [brent, kzt],
  },
  {
    id: 'scatter',
    chapter: 'read',
    state: 'scatter',
    label: 'Точки',
    kicker: 'Цена нефти и курс',
    title: 'Один год — одна точка',
    text: `Чем правее точка, тем дороже нефть. Чем выше точка, тем дороже доллар в тенге. Например, в 2016 году баррель стоил в среднем $${fmt(b16, 2)}, а доллар — ${fmt(k16, 2)} ₸.`,
    observation:
      'Чем ближе точки к прямой, тем сильнее связь. Её измеряют числом от −1 до +1 — корреляцией. На следующем графике возьмём 2006–2016 годы. В «Данных» можно проверить расчёт.',
  },
  {
    id: 'p1',
    chapter: 'read',
    state: 'p1',
    label: '2006–2016',
    kicker: 'Средние цены · 2006–2016',
    title: 'Дороже нефть, крепче тенге',
    text: readingText(),
    observation: `Чем дальше от нуля, тем сильнее связь. Пороги условны. Без учёта знака ниже ${fmt(RULE.moderate, 1)} связь слабая, от ${fmt(RULE.moderate, 1)} — умеренная, от ${fmt(RULE.strong, 1)} — сильная.`,
    works: ['cohen1988'],
  },
  {
    id: 'p2',
    chapter: 'read',
    state: 'p2',
    label: '2016–2025',
    kicker: 'Средние цены · 2016–2025',
    title: 'Дорогая нефть и дорогой доллар',
    text: 'В 2016–2025 годах дорогая нефть часто совпадала с дорогим долларом. При сравнении цен 2016 год входит в оба периода. Прямая идёт вверх. Плюс не доказывает причинной связи.',
    observation: `Дорогая нефть может дешеветь. С 2013-го по 2014-й баррель подешевел со $${fmt(oilPoint(2013).brent)} до $${fmt(oilPoint(2014).brent)}. Сравним изменения цен за год.`,
    works: ['granger_newbold1974'],
  },
  {
    id: 'changes-p1',
    chapter: 'read',
    state: 'changes-p1',
    label: 'Изменения',
    kicker: 'За год · 2007–2016',
    title: 'Что изменилось за год?',
    text: `Первое изменение — за 2007 год. Для него нужны и цены 2006-го. С 2015-го по 2016-й нефть подешевела на ${formatShare(1 - b16 / oilPoint(2015).brent, 1)}, доллар подорожал на ${formatShare(k16 / oilPoint(2015).kzt - 1, 1)}. Тенге ослаб вместе с нефтью.`,
    observation: `В 2007–2016 годах нефть и тенге двигались вместе ${earlyTenge}. В 2012 году нефть подорожала, а тенге ослаб. Среднее за год скрывает колебания курса по месяцам.`,
  },
  {
    id: 'changes-p2',
    chapter: 'read',
    state: 'changes-p2',
    label: 'Итог',
    kicker: 'Исходный расчёт · 2017–2025',
    title: 'Меньше совпадений',
    text: `Изменение за 2017-й считаем от 2016-го. Нефть и тенге двигались вместе ${earlyTenge} до конца 2016-го и ${lateTenge} позже. В 2022-м нефть подорожала на ${formatShare(oilPoint(2022).brent / oilPoint(2021).brent - 1, 1)}, доллар — на ${formatShare(oilPoint(2022).kzt / oilPoint(2021).kzt - 1, 1)}. Тенге ослаб.`,
    observation: `Галочки учитывают направление, корреляция — ещё и размер изменений. Связь была сильной (${formatSigned(KZT_LINKS.changes.p1.r!)}), стала слабой (${formatSigned(KZT_LINKS.changes.p2.r!)}). Прогноз курса не проверяли.`,
    works: ['nbk_oil2025'],
    data: [brent, kzt],
  },
  {
    id: 'q1-levels',
    chapter: 'questions',
    graphic: 'method',
    state: 'method',
    method: 'levels-p1',
    label: 'Цена и ВВП',
    kicker: 'Сравнение · 2007–2016 годы',
    title: 'Дороже нефть — выше ВВП на человека?',
    text: `В 2008-м и 2014-м нефть стоила почти одинаково. ВВП на человека в 2014-м был примерно на ${fmt(perPersonGap)} международных долларов выше.`,
    observation:
      'ВВП в ценах каждого года делим на число жителей. Доход семьи так узнать нельзя. На международный доллар здесь можно купить столько же, сколько на доллар в США.',
    table: {
      kicker: 'Сравнение · 2007–2016 годы',
      title: 'Что теснее связано с ценой нефти?',
      text: 'Для каждого года берём цену нефти и значение показателя. Чем длиннее полоса, тем сильнее связь. У ВВП в долларах она сильная, у ВВП на человека — слабая.',
      observation:
        'Для первого изменения за 2007 год нужны данные 2006-го. Выберите строку, чтобы сверить оба периода.',
    },
    data: [brent, wdi('gdppc', 'ВВП на человека')],
  },
  {
    id: 'q1-changes',
    chapter: 'questions',
    graphic: 'method',
    state: 'method',
    method: 'changes-p1',
    compare: 'levels-p1',
    label: 'Изменения',
    kicker: 'Сравнение · 2007–2016 годы',
    title: 'А когда нефть дорожала?',
    text: `В 2011-м нефть подорожала на ${formatLogChange(exampleGrowth.x).slice(1)}, ВВП на человека вырос на ${formatLogChange(exampleGrowth.y).slice(1)}. Рост с $50 до $100 и возврат к $50 на графике дают +100% и −50%. В расчёте у этих шагов равный вес.`,
    observation: `${earlyIncome} ${laterIncome}`,
    without2015: {
      observation: `${earlyIncome} Без 2015-го она всё ещё сильная (${formatSigned(incomeSample('changes-p1', true).r!)}). ${laterIncome}`,
    },
    table: {
      kicker: 'Сравнение · 2007–2016 годы',
      title: 'Что менялось вместе с нефтью?',
      text: 'Сравним каждый год с предыдущим. Полоса показывает силу связи годовых изменений, ромб — связь самих значений за те же годы.',
      observation:
        'У ВВП на человека полоса уходит за ромб. Жёлтые стрелки отмечают смену категории.',
    },
    data: [brent, wdi('gdppc', 'ВВП на человека')],
  },
  {
    id: 'q1-matrix',
    chapter: 'questions',
    graphic: 'method',
    state: 'matrix',
    method: 'changes-p2',
    label: 'Цена и курс',
    kicker: 'Сравнение · Курс доллара в тенге',
    title: 'Как меняется связь с курсом?',
    text: 'Сравните полосы 2 и 3. У цен связь умеренная, у годовых изменений — слабая. Для изменения за 2017-й берём за основу цены 2016-го.',
    observation: `${methodSummary} Учитываем оба направления. Откройте «Все 15».`,
    earlier: {
      text: 'Сравните полосы 2 и 3. Связь сильная и у цен, и у годовых изменений. Для изменения за 2007-й берём за основу цены 2006-го.',
    },
    table: {
      kicker: 'Связь с ценой нефти · Два способа',
      title: 'Что меняет способ расчёта?',
      text: `Сравните значения и годовые изменения за одни и те же годы. ${methodSummary}`,
      observation:
        'Считайте строки с жёлтой чертой. Даже если категория сменилась в обоих периодах, строку берём один раз. У зарплат и ставки ИПН нет данных по годам.',
    },
    data: [brent, kzt],
  },
  {
    id: 'q2-before',
    chapter: 'questions',
    graphic: 'shift',
    state: 'before',
    label: 'Курс и экспорт',
    kicker: 'Два периода · Годовые изменения',
    title: 'Где связь стала слабее?',
    text: 'Сначала меняли способ расчёта. Теперь берём только годовые изменения. Сравним силу связи до конца 2016-го и с 2017-го.',
    observation: `Связь с нефтью ослабла у ${weakerCount} из ${rows.length} показателей. У четырёх из них при смене способа расчёта менялась и категория связи. В их числе курс доллара.`,
    data: [brent, kzt, trade],
  },
  {
    id: 'q2-sample',
    chapter: 'questions',
    graphic: 'shift',
    state: 'sample',
    label: 'Две восьмёрки',
    kicker: 'Два вопроса о 15 показателях',
    title: 'Почему 13 и 12?',
    text: 'Нет годовых данных о зарплатах и ставке ИПН. Из 15 осталось 13. Для сравнения способов хватит одного периода.',
    observation:
      'Для сравнения периодов берём от шести лет в каждом. Так один год меньше влияет на итог. У индекса восприятия коррупции в первом лишь четыре. Остаётся 12.',
    works: ['ti2025'],
  },
  {
    id: 'q2-after',
    chapter: 'questions',
    graphic: 'shift',
    state: 'after',
    label: 'Выручка и объём',
    kicker: 'Два периода · Экспорт',
    title: 'Объём или выручка?',
    text: 'Если продать столько же нефти дороже, выручка вырастет. Экспорт считаем один раз. Берём выручку от всех товаров и услуг в долларах. Данные есть по 2024 год.',
    observation: `В ${matchingYears(exportsAfter).length} из ${exportsAfter.points.length} лет (${expYears}) цена нефти и выручка менялись в одну сторону. В 2024-м нефть подешевела, а выручка ${growth('exp', 2023, 2024, true)}.`,
    data: [brent, trade, wdi('exportGrowth', 'рост объёма экспорта')],
  },
  {
    id: 'q2-rates',
    chapter: 'questions',
    graphic: 'shift',
    state: 'rates',
    label: 'Рост ВВП',
    kicker: 'Два периода · Выпуск без учёта цен',
    title: 'Как меняется темп роста?',
    text: 'Ускорялся ли рост ВВП, когда нефть дорожала? Как и для курса, берём изменение за год. Из нового темпа вычитаем прошлогодний.',
    observation:
      'Выпуск вырос сначала на 4%, затем на 3%. Он продолжает расти, но медленнее. Разница равна −1 процентному пункту.',
    data: [brent, wdi('growth', 'рост реального ВВП')],
  },
  {
    id: 'q2-total',
    chapter: 'questions',
    graphic: 'check',
    state: 'total',
    label: `${weakerCount} из ${rows.length}`,
    kicker: 'Годовые изменения · Все 12 показателей',
    title: `Связь ослабла у ${weakerCount} из ${rows.length}`,
    text: `Сравним 2007–2016 и 2017–2025 годы. Если второй коэффициент ближе к нулю, связь слабее. У курса доллара было ${formatSigned(methodLink('kzt', 'changes-p1').r!, 3)}, стало ${formatSigned(methodLink('kzt', 'changes-p2').r!, 3)}.`,
    observation: `У пяти связь перешла в более слабую категорию. Ещё у трёх она ослабла, но осталась сильной. Например, у выручки от экспорта — с ${formatSigned(methodLink('exp', 'changes-p1').r!, 3)} до ${formatSigned(exportsAfter.r!, 3)}. Считаем все восемь ослаблений.`,
  },
  {
    id: 'q2-common',
    chapter: 'questions',
    graphic: 'check',
    state: 'common',
    label: 'Семь границ',
    kicker: 'Зависит ли вывод от выбора 2016-го?',
    title: 'Почему семь границ?',
    text: 'Берём поровну дат до и после 2016-го. Наш минимум — по шесть лет в каждом периоде. После 2019-го их шесть, после 2020-го всего пять. Значит, можно сдвинуть границу на три года в обе стороны.',
    observation:
      'Из 12 показателей у четырёх не хватает данных после 2019-го. Убираем их сразу, чтобы при смене года список оставался тем же.',
  },
  {
    id: 'q2-lists',
    chapter: 'questions',
    graphic: 'check',
    state: 'lists',
    label: 'Три списка',
    kicker: 'Казахстан · Связь с ценой нефти',
    title: 'Чем отличаются три восьмёрки?',
    text: 'В каждом списке четыре общих показателя сверху и ещё четыре со знаком «+». Сначала сравнили два способа расчёта, затем два периода.',
    observation:
      'В третий список берём всех, кого можно проверить при любой границе с 2013-го по 2019-й. Резервы вошли, хотя связь усилилась. У выручки связь ослабла, но лет мало.',
  },
  {
    id: 'q2-recount',
    chapter: 'questions',
    graphic: 'check',
    state: 'recount',
    label: `${baseCount} из ${size}`,
    kicker: 'Меняем только список',
    title: `Почему ${baseCount} из ${size}?`,
    text: 'После 2016-го связь с нефтью ослабла у 8 из 12. Из 12 убираем 4 показателя с нехваткой данных. Из 8 ослаблений вычитаем только 3 — выручку от экспорта, импорт и долг. У налогов связь усилилась.',
    observation:
      'У долга связь стала слабой, но лет мало. У ВВП в долларах лет хватает. Связь ослабла, но осталась сильной.',
  },
  {
    id: 'q2-boundary',
    chapter: 'questions',
    graphic: 'check',
    state: 'boundary',
    label: 'Другой год',
    ...boundaryCopy(LAST_BOUNDARY),
    observation:
      'При всех семи границах связь слабее у курса доллара, ВВП в долларах и военных расходов.',
  },
  {
    id: 'q3-2016',
    chapter: 'questions',
    graphic: 'governance',
    state: 'kaz-2016',
    label: 'Шкала',
    kicker: 'Отчётность · Работа власти',
    title: 'Как власть отчитывается?',
    text: 'Связь курса с нефтью ослабла, а у экспортной выручки осталась сильной. Судить о всей экономике пока рано. Что граждане знают о доходах государства от добычи?',
    observation:
      'Возьмём шесть оценок Всемирного банка. Его «Контроль коррупции» и индекс из главы 3 — разные показатели. Затем проверим, вовремя ли вышел отчёт.',
    works: ['wgi2026', 'wgi_faq'],
  },
  {
    id: 'q3-latest',
    chapter: 'questions',
    graphic: 'governance',
    state: 'kaz-latest',
    label: 'Два года',
    kicker: 'Казахстан · Шесть оценок',
    title: 'Где рост виден с учётом погрешности?',
    text: `Сравним ${latest} год с 2006-м и 2016-м. Рост засчитываем, только если вся новая полоса правее прежней.`,
    observation:
      'С 2006-го выросли оценки контроля коррупции и эффективности правительства. С 2016-го выше четыре оценки из шести, но полосы разошлись только у контроля коррупции.',
    works: ['wgi2026', 'wgi_faq'],
  },
  {
    id: 'q3-compare',
    chapter: 'questions',
    graphic: 'governance',
    state: 'compare',
    label: 'Три страны',
    kicker: `Экспортёры нефти · ${latest} год`,
    title: 'Похожи ли оценки стран?',
    text: 'Для трёх стран шкала шире. У Норвегии все шесть оценок выше, чем у Казахстана и Азербайджана, даже с учётом погрешности.',
    observation:
      'Все три страны экспортируют нефть, но различаются по доходам и устройству власти. Такое сравнение не показывает, как повлияла нефть.',
    works: ['wgi2026', 'wgi_faq'],
  },
  {
    id: 'q3-report',
    chapter: 'questions',
    graphic: 'governance',
    state: 'report',
    label: 'Отчёт EITI',
    kicker: 'Казахстан · Доходы от добычи',
    title: 'Отчитались ли в срок?',
    text: 'Казахстан опубликовал отчёт за 2022 год с опозданием почти на десять месяцев.',
    observation:
      'Отдельно EITI проверила весь стандарт прозрачности 2019 года. За его выполнение Казахстан получил 56 баллов из 100. В июне 2025-го EITI выдвинула 27 требований, в том числе раскрыть контракты.',
    works: ['eiti_delay', 'eiti2025'],
  },
  {
    id: 'income',
    chapter: 'open',
    graphic: 'fund',
    state: 'income',
    label: 'Доходы',
    ...incomeCopy(2025),
    works: ['vap2025', 'fund2024', 'fund2025'],
  },
  {
    id: 'flows',
    chapter: 'open',
    graphic: 'fund',
    state: 'flows',
    label: 'Переводы',
    kicker: 'Из фонда в бюджет · 2025',
    title: 'Два вида переводов',
    text: `Закон о бюджете на 2025 год установил гарантированный трансферт в ${trln(last.guaranteed, 0)}. Ещё ${trln(last.targeted)} — целевые трансферты на конкретные программы.`,
    observation:
      'Высшая аудиторская палата сообщила, что ведомства потратили почти всю целевую сумму. О пользе трат можно судить по результатам программ.',
    works: ['budget2025', 'fund2023', 'fund2024', 'fund2025', 'vap2025'],
    data: [
      {
        provider: 'Нацбанк',
        label: 'переводы за 2020–2022',
        url: 'https://nationalbank.kz/ru/news/national-fund-operations/rubrics/1992',
      },
      {
        provider: 'Нацбанк',
        label: '2023',
        url: 'https://nationalbank.kz/ru/news/national-fund-operations/rubrics/1993',
      },
      {
        provider: 'Нацбанк',
        label: '2024',
        url: 'https://nationalbank.kz/ru/news/operations-NF/rubrics/2197',
      },
      {
        provider: 'Нацбанк',
        label: '2025',
        url: 'https://nationalbank.kz/ru/news/operations-NF/rubrics/2304',
      },
    ],
  },
  {
    id: 'balance',
    chapter: 'open',
    graphic: 'fund',
    state: 'balance',
    label: 'Остаток',
    ...balanceCopy(2025),
    title: 'Почему вырос остаток?',
    works: ['fund2023', 'fund2024', 'fund2025'],
  },
  {
    id: 'gap',
    chapter: 'open',
    graphic: 'fund',
    state: 'gap',
    label: 'Дефицит',
    kicker: 'Республиканский бюджет · 2025',
    title: 'Что покрывают нефтяные деньги?',
    text: `Фактический дефицит — ${trln(-deficit.overall_balance, 3)}. В сценарии без переводов Нацфонда и пошлины на экспорт нефти при тех же расходах не хватило бы ${trln(-deficit.non_oil_balance, 3)}. Это ненефтяной дефицит.`,
    observation: `Отметьте каждый источник по очереди. Вместе они сокращают дефицит на ${trln(deficit.overall_balance - deficit.non_oil_balance, 3)}.`,
    works: ['vap2025', 'fund2025', 'state_budget2025'],
  },
  {
    id: 'taxes',
    chapter: 'open',
    graphic: 'taxes',
    state: 'taxes',
    label: 'Ненефтяные налоги',
    kicker: 'Консолидированный бюджет',
    title: 'Сколько дают ненефтяные налоги?',
    text: `Сложим налоги центра, регионов и Нацфонда. С 2023 по 2025 год доля ненефтяных сборов во всех налогах выросла с ${pct(consolidated[2023].nonoil_share_pct)} до ${pct(consolidated[2025].nonoil_share_pct)}. По отношению к ВВП она снизилась с ${pct(consolidated[2023].nonoil_gdp_pct, 2)} до ${pct(consolidated[2025].nonoil_gdp_pct, 2)}.`,
    observation: 'Выберите «К ВВП». ВВП вырос быстрее сборов. Разницу долей считаем до округления.',
    works: ['vap2025', 'fund2025', 'wdi_tax'],
  },
  {
    id: 'pit',
    chapter: 'open',
    graphic: 'taxes',
    state: 'pit',
    label: 'Подоходный налог',
    kicker: 'Государственный бюджет',
    title: 'Какова доля подоходного налога?',
    text: `Из ${fmt(consolidated[2025].total_tax, 1)} млрд ₸ налогов за 2025 год вычтем ${fmt(last.direct_oil_taxes, 1)} млрд ₸, которые поступили в Нацфонд. Останутся налоги центра и регионов — ${fmt(state[2025].tax_total, 1)} млрд ₸.`,
    observation: `Доля индивидуального подоходного налога (ИПН) в сборах выросла с ${pct(state[2023].pit_share_pct, 2)} до ${pct(state[2025].pit_share_pct, 2)}. Долю налога в зарплате по ней не узнать.`,
    works: ['state_budget2023', 'state_budget2025', 'vap2025', 'fund2025', 'tax_pit2026'],
  },
  {
    id: 'why',
    chapter: 'open',
    graphic: 'outcome',
    state: 'periods',
    label: 'Охват данных',
    kicker: 'Общий вопрос · 2006–2025',
    title: 'Заменяют ли доходы от нефти налоги граждан?',
    text: 'Пока не знаем. Всемирный банк даёт налоги граждан и нефтяных компаний вместе. Отдельные данные по ИПН есть лишь за 2023 и 2025 годы. Двух лет для сравнения мало.',
    observation: `Откуда ${COVERAGE_ROWS.length} строк? К ${cards.length} показателям из главы 3 добавили цену нефти и три ряда Нацфонда. Выберите строку, чтобы увидеть годы.`,
    works: ['wdi_tax', 'state_budget2023', 'state_budget2025', 'bornhorst2009'],
  },
  {
    id: 'limits',
    chapter: 'open',
    graphic: 'outcome',
    state: 'fragile',
    label: 'Один год',
    kicker: 'Проверка · 2017–2025',
    title: 'Как влияет один год?',
    text: `Теперь нужен только второй период. К ${rows.length} показателям из главы 5 возвращаем индекс восприятия коррупции. У ${fragile.length} из ${OMISSION_ROWS.length} показателей пропуск одного годового изменения хотя бы раз меняет категорию связи с нефтью.`,
    ...omissionCopy(DEFAULT_OMISSION),
  },
  {
    id: 'growth',
    chapter: 'open',
    graphic: 'outcome',
    state: 'growth',
    label: 'ВВП на человека',
    kicker: 'Казахстан · 2006–2025',
    title: 'Как рос ВВП на человека?',
    text: `В главе 5 цены текущие. Здесь они постоянные, чтобы видеть рост выпуска. С 2014 по 2016 год реальный ВВП ${growth('realgdp', 2014, 2016)}. Население росло быстрее, поэтому ВВП на жителя ${growth('realpc', 2014, 2016)}.`,
    observation: `За 2006–2025 годы выпуск на человека ${growth('realpc', 2006, 2025)}. Рос бы он быстрее при меньшей зависимости от нефти? Мы не знаем.`,
    data: [real, wdi('realpc', 'реальный ВВП на человека')],
  },
]

export const GOVERNANCE_OVERVIEW = 'questions-q3-2006'

export const CONCLUSION = {
  id: 'open-data',
  name: 'Выводы по темам',
  title: 'Есть ли в Казахстане ресурсное проклятие?',
  answer: 'Зависимость от нефти есть. Ресурсное проклятие не доказано.',
  explanation: `В 2025 году нефть и газовый конденсат дали ${pct(OIL_EXPORT_SHARE)} выручки от экспорта товаров, а Нацфонд — почти четверть доходов республиканского бюджета. После 2016 года связь нефти с курсом тенге ослабла. С выручкой от экспорта она осталась сильной.`,
  rows: [
    {
      topic: 'Экспорт',
      anchor: 'questions-q2-after',
      finding: `В ${expYears} годах цена нефти и выручка от экспорта товаров и услуг в долларах росли или падали вместе ${exportMatches}.`,
      meaning:
        'При падении цен на нефть Казахстан рискует получить меньше долларов даже при том же объёме поставок.',
    },
    {
      topic: 'Курс тенге',
      anchor: 'read-changes-p2',
      detail: { anchor: 'questions-q2-boundary', label: 'Проверить семь дат' },
      finding: `Тенге и нефть дорожали или дешевели вместе ${earlyTenge} в 2007–2016 годах и ${lateTenge} в 2017–2025 годах.`,
      meaning:
        'Связь курса с ценой нефти ослабла при всех семи вариантах разделения лет. Можно ли предсказать курс по цене нефти, мы не проверяли.',
    },
    {
      topic: 'Бюджет',
      anchor: 'open-income',
      finding: `В 2025 году Нацфонд перечислил ${trln(last.transfers)}, или ${pct(budget.fund_share_pct)} доходов республиканского бюджета.`,
      meaning: `За тот же год нефтяной сектор заплатил в фонд ${trln(last.direct_oil_taxes)} прямых налогов. Этих денег не хватило бы на весь перевод.`,
    },
    {
      topic: 'Налоги',
      anchor: 'open-2',
      finding: `В сборах республиканского и местных бюджетов без Нацфонда доля подоходного налога с граждан выросла с ${pct(state[2023].pit_share_pct, 2)} в 2023 году до ${pct(state[2025].pit_share_pct, 2)} в 2025-м.`,
      meaning:
        'По доле налога в бюджете нельзя узнать, стали ли люди отдавать государству больше своих доходов.',
    },
    {
      topic: 'Госуправление',
      anchor: GOVERNANCE_OVERVIEW,
      finding: `С 2006 по ${latest} год с учётом погрешности виден рост двух оценок — эффективности правительства и контроля коррупции. По подотчётности явного сдвига не видно. Отчёт о доходах от добычи за 2022 год опоздал почти на десять месяцев.`,
      meaning: 'Эти данные не показывают, какую роль в работе власти сыграли нефтяные доходы.',
    },
    {
      topic: 'Рост экономики',
      anchor: 'open-growth',
      finding: `С 2006 по 2025 год реальный ВВП на человека ${growth('realpc', 2006, 2025)}.`,
      meaning:
        'Страна стала производить больше товаров и услуг на одного жителя. Это ещё не говорит о том, помогла нефть росту или помешала.',
    },
  ],
  closing: `Чтобы подтвердить ресурсное проклятие, нужно показать, что при меньшей зависимости от нефти реальный ВВП на человека за те же годы вырос бы больше чем на ${pct(PER_PERSON.at(-1)!.y)}. Такого сравнения у нас нет. Мы видим, чем Казахстан рискует при падении нефтяных цен, но не можем утверждать, что нефть замедлила развитие страны.`,
}

const csvExample = KZT_LINKS.changes.p2
export const DOWNLOADS = [
  [
    'Данные',
    'series',
    'Данные по годам',
    'Значения показателей по странам, единицы измерения и даты получения данных',
  ],
  ['Данные', 'brent', 'Нефть Brent', 'Средняя цена за каждый год в долларах за баррель'],
  [
    'Справочники',
    'indicators',
    'Словарь показателей',
    'Что измеряет каждый показатель, как он меняется и чего по нему нельзя узнать',
  ],
  [
    'Справочники',
    'rule',
    'Правила расчёта',
    'Как определяем силу связи и сколько лет для этого нужно',
  ],
  [
    'Расчёты',
    'results',
    'Результаты',
    'Сила и направление связи с нефтью для каждого показателя, периода и способа расчёта',
  ],
  [
    'Расчёты',
    'pairs',
    'Пары для расчёта',
    `Для примера с курсом тенге оставьте строки, где scope = example, id = kzt, mode = changes и period = p2. Получите ${csvExample.points.length} годовых пар за ${csvExample.label} годы. Корреляция столбцов x и y ≈ ${formatSigned(csvExample.r!, 3)}.`,
  ],
  [
    'Расчёты',
    'omissions',
    'Проверка по годам',
    'Как меняется результат, если пропустить изменение за один год',
  ],
  [
    'Расчёты',
    'boundaries',
    'Границы периодов',
    'Что меняется, если закончить первый период в разные годы с 2013-го по 2019-й',
  ],
  [
    'Данные',
    'wgi',
    'Госуправление',
    'Оценки, стандартные ошибки, 90%-е интервалы и число источников',
  ],
  ['Данные', 'finance', 'Бюджет и Нацфонд', 'Миллиарды тенге, доли, формулы и ссылки на отчёты'],
  [
    'Данные',
    'monthly',
    'Трансферты по месяцам',
    'Нацбанк, 2020–2025 годы. Суммы в миллиардах тенге',
  ],
  ['Справочники', 'events', 'Хронология', 'События 2016–2026 годов и документы'],
  ['Справочники', 'sources', 'Библиография', 'Исследования, выводы и ссылки'],
].map(([group, file, name, text]) => ({
  group,
  href: `/data/resource-curse-${file}.csv`,
  name,
  text,
}))
