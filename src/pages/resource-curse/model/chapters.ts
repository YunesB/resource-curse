import {
  CARD_INDICATORS,
  EVENTS,
  GOVERNANCE_YEARS,
  KZT_LINKS,
  RULE,
  SIGN_HYPOTHESES,
  countable,
  decidingYears,
  indicator,
  kazSeries,
  linkOf,
  methodLink,
  movesWithMethod,
  oilPoint,
  pairYears,
  rateLink,
  withoutEachYear,
  type DataRef,
  type Link,
  type MethodId,
} from '@/entities/resource-curse'
import finance from '@/shared/data/finance.json'
import { formatShare, formatNumber as fmt, formatSigned as signed } from '@/shared/lib/format'
import { META_ANALYSIS, type ChannelsState } from '@/widgets/channels-diagram'
import type { CoverageState } from '@/widgets/data-coverage'
import type { GovernanceState } from '@/widgets/governance-slopes'
import type { AtlasState } from '@/widgets/indicator-atlas'
import type { BoardState } from '@/widgets/indicator-board'
import { BOUNDARIES, COMMON_INDICATORS, SHIFT_ROWS, type ShiftState } from '@/widgets/link-shift'
import type { OilChartState } from '@/widgets/oil-chart'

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
    name: 'Три вопроса',
    question: 'Что изменилось после 2016 года?',
    ready: true,
  },
  { id: 'open', name: 'Бюджет', question: 'Сколько денег поступает из Нацфонда?', ready: true },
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
  lede: 'За те же два года Казахстан произвёл больше товаров и услуг. Почему же его ВВП в долларах упал?',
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
/** Chapter 5 asks three questions, each with its own graphic. */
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
}
export type ShiftStep = QuestionBase & { graphic: 'shift'; state: ShiftState }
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
    | { graphic: 'outcome'; state: CoverageState | 'summary' }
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
const pct = (v: number, digits = 1) => `${fmt(v, digits)}%`
const trln = (v: number, digits = 3) => `${fmt(v / 1000, digits)} трлн ₸`

export const FIGURES = [
  {
    value: pct(fuel[2025]),
    text: 'товарного экспорта в 2025 году пришлось на топливо',
    sub: `в 2014 году — ${pct(fuel[2014])}`,
    src: 'Всемирный банк',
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
    sub: `в 2006 году — ${pct(manuf[2006])}`,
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
const cards = CARD_INDICATORS
const counted = cards.filter((i) => countable(i.id))
const rows = SHIFT_ROWS
const weaker = rows.filter((row) => row.after.magnitude < row.before.magnitude)
const latest = GOVERNANCE_YEARS[2]
const va = kazSeries('wgi_va')
const control = indicator('wgi_cc').series
const L = KZT_LINKS
const r = (link: Link, digits = 2) => (link.r === null ? 'нет оценки' : signed(link.r, digits))
const coeff = (id: string, m: MethodId = 'changes-p2', digits = 2) => r(methodLink(id, m), digits)
const before = (id: string) => coeff(id, 'changes-p1')
const after = (id: string) => coeff(id)
const expYears = pairYears(methodLink('exp', 'changes-p2'))
const secondPeriod = cards.filter((i) => methodLink(i.id, 'changes-p2').r !== null)
const fragile = secondPeriod.filter((i) => decidingYears(i.id, 'changes-p2').length)
const importChecks = withoutEachYear('imp', 'changes-p2')
const importWithout = (year: number) => {
  const check = importChecks.find((d) => d.year === year)
  return check ? r(check.link, 3) : 'нет оценки'
}
const reducedAt = (year: number) => BOUNDARIES.find((b) => b.year === year)!.weaker.length

export const STEPS: Step[] = [
  {
    id: 'brent',
    chapter: 'problem',
    state: 'brent',
    period: '2014 — 2016',
    label: 'Нефть',
    title: `От $${fmt(oilPoint(2014).brent)} до $${fmt(oilPoint(2016).brent)} за баррель`,
    text: `С 2014 по 2016 год средняя цена Brent упала больше чем вдвое. За это время стоимость экспорта товаров и услуг Казахстана в текущих долларах ${growth('exp', 2014, 2016, true)}.`,
    data: [brent, trade],
  },
  {
    id: 'kzt',
    chapter: 'problem',
    state: 'kzt',
    period: '2013 — 2016',
    label: 'Тенге',
    title: `Доллар подорожал в ${fmt(k16 / k13, 2)} раза`,
    text: `В 2013 году доллар стоил в среднем ${fmt(k13)} тенге, в 2016-м — ${fmt(k16)}. 20 августа 2015 года Нацбанк перешёл к плавающему курсу. За последний квартал 2015 года цены выросли на 10,4%. График не показывает, какую часть роста объясняет курс.`,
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
    text: `С 2014 по 2016 год ВВП Казахстана в текущих долларах ${growth('gdp', 2014, 2016)}. На эту сумму влияют цены и курс тенге. Если считать в постоянных ценах, объём производства ${growth('realgdp', 2014, 2016)}.`,
    data: [brent, trade, current, real],
  },
  {
    id: 'figures',
    chapter: 'problem',
    state: 'figures',
    period: '2025',
    label: 'Структура',
    title: 'Половина товарного экспорта',
    text: `По данным Бюро национальной статистики, в 2025 году нефть и газовый конденсат дали 50,5% товарного экспорта. На графике доля топлива выше (${pct(fuel[2025])}). Всемирный банк учитывает также газ, уголь и смазочные материалы.`,
    works: ['wdi_fuel', 'stat_oil2025', 'vap2025', 'fund2024', 'fund2025'],
    data: [wdi('fuel', 'топливо'), wdi('manuf', 'обработка')],
  },
  {
    id: 'events',
    chapter: 'problem',
    state: 'events',
    period: '2016 — 2026',
    label: 'События',
    title: 'Почему выбрали 2016 год?',
    text: 'Тогда средняя цена Brent была ниже, чем в 2015-м и 2017-м. Возьмём 2016 год за границу и проверим, что даст её сдвиг. В расчётах используем данные по 2025 год. Реформы 2026-го оставили в хронологии.',
    works: ['tax_vat2026', 'tax_pit2026'],
  },
  {
    id: 'curse',
    chapter: 'theory',
    state: 'curse',
    label: 'Гипотеза',
    kicker: 'Сравнение стран',
    title: 'Ресурсное проклятие?',
    text: 'Может ли сырьевое богатство замедлять рост? Сакс и Уорнер сравнили страны по доле сырьевого экспорта в ВВП в 1971 году. Чем выше была эта доля, тем медленнее в среднем рос реальный ВВП на душу населения с 1970 по 1989 год.',
    works: ['auty1993', 'sachs_warner1995'],
  },
  {
    id: 'counter',
    chapter: 'theory',
    state: 'counter',
    label: 'Проверка',
    kicker: 'Метаанализ',
    title: 'Что показали другие работы?',
    text: `Авторы метаанализа сопоставили ${META_ANALYSIS.estimates} оценок из ${META_ANALYSIS.studies} исследований. С учётом различий в методах и возможного отбора публикаций они нашли мало подтверждений тому, что сырьевая зависимость в среднем замедляет рост.`,
    works: [META_ANALYSIS.source],
  },
  {
    id: 'economy',
    chapter: 'theory',
    state: 'economy',
    label: 'Экономика',
    kicker: 'Голландская болезнь',
    title: 'Чем бум грозит заводам?',
    text: 'Во время нефтяного бума заводы конкурируют с добывающими компаниями за работников. Если зарплаты растут быстрее производительности, продавать товары за рубежом становится труднее.',
    observation:
      'В Казахстане за 1996–2005 годы исследователи не нашли убедительных признаков того, что дорогая нефть вредила обрабатывающим отраслям вне нефтяного сектора.',
    works: ['corden_neary1982', 'egert_leonard2007', 'imf_kaz2013'],
  },
  {
    id: 'tax',
    chapter: 'theory',
    state: 'tax',
    label: 'Бюджет',
    kicker: 'Налоги и подотчётность',
    title: 'Кто требует отчёта?',
    text: 'По гипотезе Майкла Росса, сырьевые доходы позволяют государству собирать меньше налогов с граждан. Тогда у них может быть меньше стимулов требовать отчёта о расходах.',
    observation:
      'Изучив историю политических режимов, Хабер и Менальдо не нашли устойчивой связи между усилением сырьевой зависимости и авторитаризмом.',
    works: ['ross2001', 'haber_menaldo2011', 'bornhorst2009'],
  },
  {
    id: 'institutions',
    chapter: 'theory',
    state: 'institutions',
    label: 'Институты',
    kicker: 'Распределение доходов',
    title: 'Что выгоднее бизнесу?',
    text: 'Предприниматель может расширять производство или добиваться доли в нефтяных доходах. В теории его выбор зависит от правил распределения этих денег.',
    observation:
      'Мотивы предпринимателей нам неизвестны. Зато можно проверить, вовремя ли государство отчитывается о доходах от добычи.',
    works: ['mehlum2006', 'eiti_delay'],
  },
  {
    id: 'all',
    chapter: 'theory',
    state: 'all',
    label: 'Казахстан',
    kicker: 'Три вопроса к данным',
    title: 'Что можно проверить?',
    text: 'Сопоставим курс и экспорт с ценой нефти, изучим оценки госуправления и проследим путь денег из Национального фонда в бюджет. Установить, как нефть повлияла на долгосрочный рост Казахстана, эти данные не позволяют.',
  },
  {
    id: 'overview',
    chapter: 'indicators',
    state: 'overview',
    label: 'Обзор',
    kicker: 'Казахстан · 2006–2025',
    title: `${cards.length} показателей, ${counted.length} рядов`,
    text: 'Один слой — один показатель. Сплошные слои можно сопоставить с Brent хотя бы в одном периоде. Для двух пунктирных слоёв годовых рядов в выборке нет. Выберите направление, чтобы увидеть данные.',
  },
  {
    id: 'economy',
    chapter: 'indicators',
    state: 'economy',
    label: 'Экономика',
    kicker: 'Экономика',
    title: 'За какие годы есть данные?',
    text: 'Курс тенге известен за все двадцать лет, с 2006 по 2025 год. Ряды экспорта и импорта товаров и услуг заканчиваются в 2024-м.',
    observation:
      'Для сравнения региональных зарплат ещё предстоит выбрать меру разброса и учесть изменения границ областей.',
    data: [kzt, trade, wdi('imp', 'импорт')],
  },
  {
    id: 'tax',
    chapter: 'indicators',
    state: 'tax',
    label: 'Бюджет',
    kicker: 'Налоги и бюджет',
    title: 'Ставка и поступления',
    text: 'Ставка индивидуального подоходного налога (ИПН) определяет размер платежа с дохода. В шестой главе посчитаем долю ИПН в налоговых поступлениях до реформы 2026 года.',
    observation:
      'Налоговые доходы и долг центрального правительства измеряем в процентах ВВП. В выборке оба ряда охватывают 2010–2023 годы.',
    works: ['tax_pit2026', 'state_budget2023', 'state_budget2025', 'wdi_tax'],
  },
  {
    id: 'institutions',
    chapter: 'indicators',
    state: 'institutions',
    label: 'Институты',
    kicker: 'Институты',
    title: `Что означают ${kazSeries('cpi')[2025]} баллов?`,
    text: 'Индекс восприятия коррупции основан на оценках экспертов и бизнеса. Чем выше балл, тем меньше коррупции они видят в госсекторе.',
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
    text: 'Выручка экспортёров может вырасти, а тенге — укрепиться. Для инфляции, налоговых доходов и прямых инвестиций направление связи заранее не задаём. Начнём с курса.',
    works: ['chen_rogoff2003', 'poelhekke_vdp2013', 'wdi_tax'],
  },

  {
    id: 'pair',
    chapter: 'read',
    state: 'pair',
    label: 'Два ряда',
    kicker: 'Казахстан · 2006–2025',
    title: 'Как читать линию курса?',
    text: 'Сравним среднюю за год цену Brent и средний курс доллара. Цену усредняем по дням с котировками. Чем выше линия курса, тем больше тенге нужно за доллар.',
    observation:
      'Когда нефть дорожает, а тенге укрепляется, линии идут в разные стороны. Выберите год на графике или стрелками под ним.',
    data: [brent, kzt],
  },
  {
    id: 'scatter',
    chapter: 'read',
    state: 'scatter',
    label: 'Точки',
    kicker: 'Корреляция Пирсона',
    title: 'Один год — одна точка',
    text: `По горизонтали — цена барреля Brent, по вертикали — курс доллара. В 2016 году баррель стоил в среднем $${fmt(b16, 2)}, а доллар — ${fmt(k16, 2)} ₸.`,
    observation:
      'Коэффициент r меняется от −1 до +1. Знак показывает направление связи. Чем ближе |r| к единице, тем ближе точки к прямой. При r = 0 линейной связи нет.',
  },
  {
    id: 'p1',
    chapter: 'read',
    state: 'p1',
    label: '2006–2016',
    kicker: 'Уровни · 2006–2016',
    title: 'Дороже нефть, крепче тенге',
    text: `В годы с более дорогой нефтью за доллар обычно давали меньше тенге. Для всех ${L.levels.p1.points.length} лет r = ${r(L.levels.p1)}. Если убрать точку 2016 года, связь окажется слабой (r = ${r(linkOf('kzt', 'levels', 'p1', 2016))}).`,
    observation: `При |r| меньше ${fmt(RULE.moderate, 1)} называем связь слабой, от ${fmt(RULE.strong, 1)} — сильной, между этими порогами — умеренной. По ним нельзя судить о статистической значимости.`,
    works: ['cohen1988'],
  },
  {
    id: 'p2',
    chapter: 'read',
    state: 'p2',
    label: '2016–2025',
    kicker: 'Уровни · 2016–2025',
    title: 'Знак меняется',
    text: `Теперь прямая идёт вверх. Более дорогой нефти соответствует более слабый тенге. Для ${L.levels.p2.points.length} лет r = ${r(L.levels.p2)}. Возможная причина — общий тренд.`,
    observation:
      'При сравнении уровней 2016 год входит в оба периода. А что покажут изменения от года к году?',
    works: ['granger_newbold1974'],
  },
  {
    id: 'changes-p1',
    chapter: 'read',
    state: 'changes-p1',
    label: 'Изменения',
    kicker: 'За год · 2007–2016',
    title: 'Что изменилось за год?',
    text: `Точка 2016 года теперь показывает изменения цены и курса по сравнению с 2015-м. Brent подешевела на ${formatShare(1 - b16 / oilPoint(2015).brent, 1)}, а доллар в тенге подорожал на ${formatShare(k16 / oilPoint(2015).kzt - 1, 1)}. Для всех ${L.changes.p1.points.length} пар r = ${r(L.changes.p1)}.`,
    observation:
      'На осях — проценты. В расчёте используем натуральный логарифм отношения нового значения к прежнему. Так удвоение и падение вдвое равны по модулю.',
  },
  {
    id: 'changes-p2',
    chapter: 'read',
    state: 'changes-p2',
    label: 'Итог',
    kicker: 'За год · 2017–2025',
    title: 'После 2016 года связь слабее',
    text: `За 2007–2016 годы r = ${r(L.changes.p1)}, за 2017–2025 годы r = ${r(L.changes.p2)}. Во втором периоде ${L.changes.p2.points.length} пар. Для 2017 года базой служит 2016-й.`,
    observation:
      'Годовые средние могут скрыть быструю реакцию. В модели исследователей Нацбанка скачку цены нефти на 1% соответствовало укрепление тенге на 0,12% в том же месяце.',
    works: ['nbk_oil2025'],
  },
  {
    id: 'q1-levels',
    chapter: 'questions',
    graphic: 'method',
    state: 'method',
    method: 'levels-p1',
    label: 'Уровни',
    kicker: 'Вопрос 1 · 2007–2016',
    title: 'Что меняет метод расчёта?',
    text: `Сопоставим с Brent сначала уровни, затем годовые изменения. Для каждого показателя возьмём одни и те же годы в обоих расчётах. Минимум — ${RULE.minYears} пар.`,
    observation: `Для 2006 года в выборке нет изменения к прошлому году. Без этой точки для уровней курса и Brent r = ${coeff('kzt', 'levels-p1')} вместо ${r(L.levels.p1)} в главе 4.`,
  },
  {
    id: 'q1-changes',
    chapter: 'questions',
    graphic: 'method',
    state: 'method',
    method: 'changes-p1',
    compare: 'levels-p1',
    label: 'Изменения',
    kicker: 'Вопрос 1 · 2007–2016',
    title: 'От слабой связи к сильной',
    text: `У ВВП на душу населения по паритету покупательной способности связь с Brent слабая для уровней (r = ${coeff('gdppc', 'levels-p1')}) и сильная для годовых изменений (r = ${before('gdppc')}).`,
    observation:
      'Для инфляции и роста ВВП берём разность годовых темпов в процентных пунктах. Для чистого притока прямых инвестиций — разницу в долларах.',
    data: [wdi('gdppc', 'ВВП на душу'), wdi('growth', 'рост'), wdi('fdi', 'инвестиции')],
  },
  {
    id: 'q1-matrix',
    chapter: 'questions',
    graphic: 'method',
    state: 'matrix',
    method: 'changes-p2',
    label: 'Оба периода',
    kicker: 'Вопрос 1 · 2007–2025',
    title: `У ${counted.filter((i) => movesWithMethod(i.id)).length} из ${counted.length} меняется категория`,
    text: `При переходе от уровней к изменениям сила связи попадает в другую категорию у ${counted.filter((i) => movesWithMethod(i.id, 'p1')).length} показателей в первом периоде и у ${counted.filter((i) => movesWithMethod(i.id, 'p2')).length} во втором. В общем итоге каждый показатель считаем один раз.`,
    observation: `Важен и выбор цен. За 2017–2025 годы для изменений ВВП в текущих долларах r = ${after('gdp')}, в постоянных ценах r = ${after('realgdp')}.`,
    data: [current, real],
  },
  {
    id: 'q2-before',
    chapter: 'questions',
    graphic: 'shift',
    state: 'before',
    label: 'До 2017 года',
    kicker: 'Вопрос 2 · 2007–2016',
    title: 'Ослабла ли связь с нефтью?',
    text: 'Теперь сравним периоды только по годовым изменениям. Чем правее точка, тем теснее связь с Brent при любом знаке корреляции.',
    observation: `Для обоих периодов есть оценки по ${rows.length} из ${counted.length} показателей. У индекса восприятия коррупции в первом периоде только ${methodLink('cpi', 'changes-p1').points.length} пары вместо необходимых ${RULE.minYears}.`,
    works: ['ti2025'],
  },
  {
    id: 'q2-after',
    chapter: 'questions',
    graphic: 'shift',
    state: 'after',
    label: 'С 2017 года',
    kicker: 'Вопрос 2 · 2017–2025',
    title: `У ${weaker.length} из ${rows.length} связь слабее`,
    text: `Для курса тенге r изменился с ${before('kzt')} до ${after('kzt')}. У экспорта товаров и услуг в текущих долларах связь осталась сильной (r = ${before('exp')} в первом периоде и ${after('exp')} за ${expYears} годы).`,
    observation: `Для резервов с золотом r сменил знак с ${before('res')} на ${after('res')}, а связь стала теснее. Если исключить золото, во втором периоде r = ${after('nonGold')}.`,
    data: [trade, wdi('res', 'резервы'), wdi('nonGold', 'без золота')],
  },
  {
    id: 'q2-rates',
    chapter: 'questions',
    graphic: 'shift',
    state: 'rates',
    label: 'Темпы роста',
    kicker: 'Вопрос 2 · Выбор показателя',
    title: 'Темп или ускорение?',
    text: `Сравним изменение цены Brent с темпом роста реального ВВП. От первого периода ко второму r снижается с ${r(rateLink('growth', 'p1'))} до ${r(rateLink('growth', 'p2'))}. Для ускорения роста, то есть разницы годовых темпов, r растёт с ${before('growth')} до ${after('growth')}.`,
    observation: `В ${expYears} годах связь с Brent теснее для изменений долларовой выручки от экспорта (r = ${after('exp')}), чем для роста его физического объёма (r = ${r(rateLink('exportGrowth', 'p2'))}).`,
    data: [wdi('growth', 'рост ВВП'), wdi('exportGrowth', 'рост экспорта')],
  },
  {
    id: 'q2-boundary',
    chapter: 'questions',
    graphic: 'shift',
    state: 'boundary',
    label: 'Граница',
    kicker: 'Вопрос 2 · Граница',
    title: 'Что меняет граница?',
    text: `Сдвиньте границу. При всех семи разбиениях можно сравнить ${COMMON_INDICATORS.length} из ${rows.length} показателей. Если первый период заканчивается в 2016 году, связь слабее у ${reducedAt(2016)} из ${COMMON_INDICATORS.length}. Если в 2019-м — у ${reducedAt(2019)} из ${COMMON_INDICATORS.length}.`,
    observation:
      'Показатели связаны между собой. По их числу нельзя оценить, насколько экономика зависит от нефти.',
  },
  {
    id: 'q3-2016',
    chapter: 'questions',
    graphic: 'governance',
    state: 'kaz-2016',
    label: 'Казахстан',
    kicker: 'Вопрос 3 · Казахстан',
    title: 'Как оценивали госуправление?',
    text: 'Как люди оценивают работу государства? Всемирный банк сводит опросы и экспертные оценки в шесть показателей (WGI). Чем выше значение, тем лучше оценка.',
    observation:
      'Полоса показывает 90%-й доверительный интервал. Ноль — ориентир шкалы. Среднее по странам может меняться.',
    works: ['wgi2026', 'wgi_faq'],
  },
  {
    id: 'q3-latest',
    chapter: 'questions',
    graphic: 'governance',
    state: 'kaz-latest',
    label: 'Интервалы',
    kicker: `Вопрос 3 · 2006–${latest}`,
    title: 'Где видны улучшения?',
    text: `У Казахстана в ${latest} году оценки эффективности правительства и контроля коррупции выше, чем в 2006-м. Их интервалы не пересекаются с прежними. При сравнении с 2016 годом так выделяется только контроль коррупции.`,
    observation: `Оценки права голоса и подотчётности близки (${signed(va[2006])} в 2006 году и ${signed(va[latest])} в ${latest}-м). Интервалы пересекаются, поэтому судить об изменениях трудно.`,
    works: ['wgi2026', 'wgi_faq'],
  },
  {
    id: 'q3-compare',
    chapter: 'questions',
    graphic: 'governance',
    state: 'compare',
    label: 'Три страны',
    kicker: 'Вопрос 3 · Сравнение стран',
    title: 'Как выглядят другие страны?',
    text: `В ${latest} году оценка контроля коррупции в Казахстане (${signed(control.KAZ[latest])}) была выше, чем в Азербайджане (${signed(control.AZE[latest])}), и ниже, чем в Норвегии (${signed(control.NOR[latest])}).`,
    observation:
      'Страны экспортируют нефть и различаются по уровню доходов. Выделить влияние нефти по трём странам нельзя.',
    works: ['wgi2026'],
  },
  {
    id: 'q3-report',
    chapter: 'questions',
    graphic: 'governance',
    state: 'report',
    label: 'Отчёт EITI',
    kicker: 'Вопрос 3 · Отчёт EITI',
    title: 'Отчёт вышел с опозданием',
    text: 'По стандарту Инициативы прозрачности добывающих отраслей (EITI) Казахстан должен был опубликовать отчёт за 2022 год до конца 2024-го. В марте 2025 года EITI приостановила участие страны. 30 октября отчёт вышел.',
    observation:
      'Отдельно в июне 2025 года EITI оценила выполнение стандарта 2019 года в 56 баллов из 100 и предписала 27 корректирующих мер.',
    works: ['eiti_delay', 'eiti2025'],
  },
  {
    id: 'income',
    chapter: 'open',
    graphic: 'fund',
    state: 'income',
    label: 'Доходы',
    kicker: 'Республиканский бюджет · 2025',
    title: 'Почти четверть доходов из Нацфонда',
    text: `Доходы республиканского бюджета в 2025 году составили ${fmt(budget.revenue_incl_transfers, 1)} млрд ₸. Из них ${fmt(last.transfers)} млрд ₸ перечислил Нацфонд. Его доля снизилась с ${pct(revenue[2024].fund_share_pct)} в 2024 году до ${pct(budget.fund_share_pct)} в 2025-м.`,
    observation: `В доходах учтены все трансферты на сумму ${fmt(budget.all_transfers, 1)} млрд ₸. Займы в доходы не входят.`,
    works: ['vap2025', 'fund2024', 'fund2025'],
  },
  {
    id: 'flows',
    chapter: 'open',
    graphic: 'fund',
    state: 'flows',
    label: 'Переводы',
    kicker: 'Из фонда в бюджет · 2025',
    title: 'Целевые расходы',
    text: `Гарантированный трансферт составил ${fmt(last.guaranteed)} млрд ₸. Ещё ${fmt(last.targeted)} млрд ₸ Нацфонд перечислил на конкретные цели. По данным Высшей аудиторской палаты, из них ведомства использовали 3 232,9 млрд ₸.`,
    observation:
      'План можно проверить в законе о бюджете, переводы — в отчёте Нацфонда, расходы по программам — в заключении аудиторов.',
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
    kicker: 'Нацфонд · 2025',
    title: 'Почему остаток вырос?',
    text: `В фонд поступило ${trln(last.inflows)} без учёта инвестиционного дохода. Фонд использовал ${trln(last.total_uses)}, включая переводы в бюджет. Разницу перекрыл инвестиционный доход в ${trln(last.investment_income)}.`,
    observation: `Курсовая разница уже входит в инвестиционный доход. С учётом всех корректировок остаток вырос на ${trln(last.balance_change)} без поправки на инфляцию.`,
    works: ['fund2023', 'fund2024', 'fund2025'],
  },
  {
    id: 'gap',
    chapter: 'open',
    graphic: 'fund',
    state: 'gap',
    label: 'Дефицит',
    kicker: 'Республиканский бюджет · 2025',
    title: 'Ненефтяной дефицит',
    text: `Общий дефицит составил ${fmt(-deficit.overall_balance, 1)} млрд ₸. Без трансфертов Нацфонда и пошлины на экспорт сырой нефти он достиг бы ${fmt(-deficit.non_oil_balance, 1)} млрд ₸, или ${pct(-deficit.non_oil_balance_pct_gdp)} ВВП по предварительной оценке.`,
    observation:
      'Оценка МВФ в 8,3% ВВП охватывает весь сектор госуправления, включая местные бюджеты и Нацфонд.',
    works: ['vap2025', 'fund2025', 'state_budget2025', 'imf2026_art4'],
  },
  {
    id: 'taxes',
    chapter: 'open',
    graphic: 'taxes',
    state: 'taxes',
    label: 'Ненефтяные налоги',
    kicker: 'Консолидированный бюджет',
    title: 'Доля в налогах выросла',
    text: `С 2023 по 2025 год доля ненефтяных налогов во всех налоговых сборах выросла с ${pct(consolidated[2023].nonoil_share_pct)} до ${pct(consolidated[2025].nonoil_share_pct)}. Относительно ВВП эти поступления сначала снизились с ${pct(consolidated[2023].nonoil_gdp_pct, 2)} до ${pct(consolidated[2024].nonoil_gdp_pct, 2)}, затем выросли до ${pct(consolidated[2025].nonoil_gdp_pct, 2)}.`,
    observation:
      'В сумму входят платежи компаний. О налоговой нагрузке на граждан можно судить, лишь сопоставив их налоги с доходами.',
    works: ['vap2025', 'wdi_tax'],
  },
  {
    id: 'pit',
    chapter: 'open',
    graphic: 'taxes',
    state: 'pit',
    label: 'Подоходный налог',
    kicker: 'Государственный бюджет',
    title: 'Сколько принёс ИПН?',
    text: `Теперь возьмём государственный бюджет. В 2023 году индивидуальный подоходный налог дал ${pct(state[2023].pit_share_pct, 2)} всех налоговых поступлений, в 2025 году — ${pct(state[2025].pit_share_pct, 2)}. Данных за 2024 год в выборке нет.`,
    observation:
      'Оба года предшествуют реформе 2026 года. На долю ИПН влияет и то, сколько собрали других налогов.',
    works: ['state_budget2023', 'state_budget2025', 'tax_pit2026'],
  },
  {
    id: 'why',
    chapter: 'open',
    graphic: 'outcome',
    state: 'periods',
    label: 'Охват данных',
    kicker: 'Данные · 2006–2025',
    title: 'На сколько лет хватает данных?',
    text: `Всемирный банк публикует долю налоговых доходов в ВВП. Корреляция её годовых изменений с изменениями цены Brent составила ${before('tax')} за ${pairYears(methodLink('tax', 'changes-p1'))} годы и ${after('tax')} за ${pairYears(methodLink('tax', 'changes-p2'))} годы.`,
    observation:
      'Нефтяные налоги в ряду не выделены. Проверить, вытесняют ли они другие поступления, нельзя. По Нацфонду в выборке три годовых отчёта и шесть лет данных о ежемесячных переводах.',
    works: ['wdi_tax', 'bornhorst2009'],
  },
  {
    id: 'limits',
    chapter: 'open',
    graphic: 'outcome',
    state: 'fragile',
    label: 'Один год',
    kicker: 'Устойчивость · 2017–2025',
    title: 'Насколько устойчив вывод?',
    text: `У ${fragile.length} из ${secondPeriod.length} показателей достаточно исключить одну пару, чтобы изменилась категория связи. Для импорта r = ${coeff('imp', 'changes-p2', 3)}. Без пары за 2024 год r = ${importWithout(2024)}, чуть ниже порога сильной связи. Без пары за 2020-й r = ${importWithout(2020)}.`,
    observation: 'Пропускаем только выбранную пару. Для 2021 года базой остаётся 2020-й.',
    data: [wdi('imp', 'импорт')],
  },
  {
    id: 'data',
    chapter: 'open',
    graphic: 'outcome',
    state: 'summary',
    label: 'Итоги',
    kicker: 'Казахстан · После 2016 года',
    title: 'Что изменилось?',
    text: `По годовым изменениям связь курса тенге с Brent ослабла. Для экспорта в долларах она осталась сильной и в ${expYears} годах. В 2025 году трансферты Нацфонда составили ${pct(budget.fund_share_pct)} доходов республиканского бюджета.`,
    observation:
      'По этим цифрам нельзя судить о зависимости всей экономики от нефти. Следующий вопрос — чего удалось добиться на деньги Нацфонда?',
    works: ['fund2025', 'vap2025'],
    data: [brent, kzt, trade],
  },
]

export const DOWNLOADS = [
  ['Ряды', 'series', 'Годовые ряды', 'Коды показателей, страны, единицы, выпуск и дата получения'],
  ['Ряды', 'brent', 'Brent', 'Средние дневных котировок по годам, доллары за баррель'],
  [
    'Справочники',
    'indicators',
    'Словарь показателей',
    'Идентификаторы, формулы изменений, гипотезы и ограничения',
  ],
  ['Справочники', 'rule', 'Правила расчёта', 'Пороги для |r| и минимум пар'],
  [
    'Расчёты',
    'results',
    'Результаты',
    'example — курс из главы 4, matrix — глава 5, context — дополнительные ряды, rate — темпы роста',
  ],
  [
    'Расчёты',
    'pairs',
    'Пары для расчёта',
    'Год, цена Brent (x) и показатель (y) после преобразований',
  ],
  ['Расчёты', 'omissions', 'Устойчивость к пропуску', 'Результат без одной пары годовых изменений'],
  [
    'Расчёты',
    'boundaries',
    'Границы периодов',
    'Сдвиг последнего года первой части от 2013-го до 2019-го',
  ],
  [
    'Ряды',
    'wgi',
    'Госуправление',
    'Оценки, стандартные ошибки, 90%-е интервалы и число источников',
  ],
  ['Ряды', 'finance', 'Бюджет и Нацфонд', 'Миллиарды тенге, доли, формулы и ссылки на отчёты'],
  [
    'Ряды',
    'monthly',
    'Трансферты по месяцам',
    'Нацбанк, 2020–2025 годы. Суммы в целых миллиардах тенге',
  ],
  ['Справочники', 'events', 'Хронология', 'События 2016–2026 годов и документы'],
  ['Справочники', 'sources', 'Библиография', 'Исследования, выводы и ссылки'],
].map(([group, file, name, text]) => ({
  group,
  href: `/data/resource-curse-${file}.csv`,
  name,
  text,
}))
