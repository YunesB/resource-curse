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
  { id: 'read', name: 'Как читать', question: 'Что означает связь с нефтью?', ready: true },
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
  lede: `За те же два года ВВП Казахстана в текущих долларах ${growth('gdp', 2014, 2016)}, а в постоянных ценах ${growth('realgdp', 2014, 2016)}.`,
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
    text: 'так изменился курс доллара с 2013 по 2016 год',
    sub: `${fmt(k13)} → ${fmt(k16)} ₸`,
    src: 'Всемирный банк',
  },
  {
    value: pct(manuf[2025]),
    text: 'ВВП дала обработка в 2025 году',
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
const voice = indicator('wgi_va')
const va = voice.series.KAZ
const vaRange = voice.intervals!.KAZ[latest]
const L = KZT_LINKS
const r = (link: Link, digits = 2) => (link.r === null ? 'нет оценки' : signed(link.r, digits))
const coeff = (id: string, m: MethodId = 'changes-p2', digits = 2) => r(methodLink(id, m), digits)
const before = (id: string) => coeff(id, 'changes-p1')
const after = (id: string) => coeff(id)
const expYears = pairYears(methodLink('exp', 'changes-p2'))
const fragile = counted.filter((i) => decidingYears(i.id, 'changes-p2').length)
const omitted = withoutEachYear('imp', 'changes-p2').find((d) => d.year === 2020)
const reducedAt = (year: number) => BOUNDARIES.find((b) => b.year === year)!.weaker.length

export const STEPS: Step[] = [
  {
    id: 'brent',
    chapter: 'problem',
    state: 'brent',
    period: '2014 — 2016',
    label: 'Нефть',
    title: `От $${fmt(oilPoint(2014).brent)} до $${fmt(oilPoint(2016).brent)} за два года`,
    text: `Средняя цена барреля Brent упала больше чем вдвое. За те же два года стоимость казахстанского экспорта товаров и услуг в текущих долларах ${growth('exp', 2014, 2016, true)}.`,
    data: [brent, trade],
  },
  {
    id: 'kzt',
    chapter: 'problem',
    state: 'kzt',
    period: '2013 — 2016',
    label: 'Тенге',
    title: `Доллар подорожал в ${fmt(k16 / k13, 2)} раза`,
    text: `Средний курс вырос с ${fmt(k13)} до ${fmt(k16)} тенге за доллар. 20 августа 2015 года Казахстан перешёл к плавающему курсу. В четвёртом квартале цены выросли на 10,4%. По этому графику нельзя оценить вклад курса в рост цен.`,
    works: ['nbk_float2015', 'nbk2015q4'],
    data: [brent, kzt],
  },
  {
    id: 'shock',
    chapter: 'problem',
    state: 'shock',
    period: '2014 — 2016',
    label: 'ВВП и экспорт',
    title: 'ВВП упал или вырос?',
    text: `В текущих долларах ВВП ${growth('gdp', 2014, 2016)}, а в постоянных ценах ${growth('realgdp', 2014, 2016)}. На сумму в долларах влияют цены и курс тенге. Реальный ВВП показывает, как изменился объём производства.`,
    data: [brent, trade, current, real],
  },
  {
    id: 'figures',
    chapter: 'problem',
    state: 'figures',
    period: '2025',
    label: 'Структура',
    title: 'Половина товарного экспорта',
    text: 'Сырая нефть и сырые нефтепродукты из битуминозных минералов дали 50,5% товарного экспорта. У Всемирного банка доля топлива выше, потому что в неё входят также газ и другие виды топлива.',
    works: ['wdi_fuel', 'stat_oil2025', 'vap2025', 'fund2024', 'fund2025'],
    data: [wdi('fuel', 'топливо'), wdi('manuf', 'обработка')],
  },
  {
    id: 'events',
    chapter: 'problem',
    state: 'events',
    period: '2016 — 2026',
    label: 'События',
    title: 'Что было дальше?',
    text: 'В 2016 году средняя цена Brent достигла локального минимума. Дальше мы сравним связь нефти с экономикой до и после этой условной границы. В расчётах учтены данные по 2025 год включительно. Налоговые изменения 2026 года приведены для контекста.',
    works: ['tax_vat2026', 'tax_pit2026'],
  },
  {
    id: 'curse',
    chapter: 'theory',
    state: 'curse',
    label: 'Гипотеза',
    kicker: 'Сравнение стран',
    title: 'Ресурсное проклятие?',
    text: 'Почему богатые сырьём страны иногда растут медленнее? Сакс и Уорнер сравнили страны по отношению сырьевого экспорта к ВВП в 1971 году. Чем выше была эта доля, тем медленнее в среднем росла экономика в 1971–1989 годах.',
    works: ['auty1993', 'sachs_warner1995'],
  },
  {
    id: 'counter',
    chapter: 'theory',
    state: 'counter',
    label: 'Проверка',
    kicker: 'Метаанализ',
    title: 'Всегда ли рост замедляется?',
    text: `Авторы метаанализа сопоставили ${META_ANALYSIS.estimates} оценок из ${META_ANALYSIS.studies} исследований. Когда они учли различия в методах и возможный отбор результатов для публикации, оснований ожидать замедления роста во всех странах осталось мало.`,
    works: [META_ANALYSIS.source],
  },
  {
    id: 'economy',
    chapter: 'theory',
    state: 'economy',
    label: 'Экономика',
    kicker: 'Голландская болезнь',
    title: 'Что грозит заводам?',
    text: 'Во время сырьевого бума растёт спрос на местные услуги. Зарплаты и издержки могут вырасти и у других экспортёров. В Казахстане в 1996–2005 годах исследователи не нашли убедительных признаков ущерба для несырьевых производств.',
    observation: `За 2014–2016 годы реальная добавленная стоимость всей обрабатывающей промышленности Казахстана ${growth('realmanuf', 2014, 2016, true)}.`,
    works: ['corden_neary1982', 'egert_leonard2007', 'imf_kaz2013'],
    data: [wdi('realmanuf', 'обработка в постоянных ценах')],
  },
  {
    id: 'tax',
    chapter: 'theory',
    state: 'tax',
    label: 'Бюджет',
    kicker: 'Налоги и подотчётность',
    title: 'Кто требует отчёта?',
    text: 'По гипотезе Росса, доходы от добычи позволяют государству меньше зависеть от налогов граждан. У граждан может стать меньше стимулов требовать отчёта о расходах. Исторические данные ставят под сомнение универсальность этой связи.',
    observation: `В 2025 году трансферты Нацфонда составили ${pct(budget.fund_share_pct)} доходов республиканского бюджета Казахстана.`,
    works: ['ross2001', 'haber_menaldo2011', 'bornhorst2009', 'fund2025', 'vap2025'],
  },
  {
    id: 'institutions',
    chapter: 'theory',
    state: 'institutions',
    label: 'Институты',
    kicker: 'Распределение доходов',
    title: 'Что выгоднее бизнесу?',
    text: 'Правила доступа к нефтяным доходам влияют на выбор компаний. Одни вкладываются в производство, другие добиваются доли в доходах от добычи. Проверить, как действуют правила, можно по срокам публикации отчётов и исполнению бюджета.',
    observation:
      'Отчёт Казахстана о прозрачности добывающих отраслей за 2022 год ждали до конца 2024-го. Он вышел 30 октября 2025 года.',
    works: ['mehlum2006', 'eiti_delay', 'budget2025', 'vap2025'],
  },
  {
    id: 'all',
    chapter: 'theory',
    state: 'all',
    label: 'Казахстан',
    kicker: 'Три вопроса к данным',
    title: 'Что мы можем проверить?',
    text: 'Сравним годовые изменения цены Brent и курса тенге, проследим путь денег Нацфонда и изучим показатели управления. По этим наблюдениям нельзя установить, как нефть повлияла на долгосрочный рост Казахстана.',
  },
  {
    id: 'overview',
    chapter: 'indicators',
    state: 'overview',
    label: 'Обзор',
    kicker: 'Казахстан · 2006–2025',
    title: `${cards.length} показателей, ${counted.length} рядов`,
    text: 'Каждый слой — один показатель. Сплошной слой означает, что данные можно сравнить с ценой Brent. Пунктиром отмечены два недостающих ряда — разрыв в зарплатах между регионами и ставка подоходного налога. Выберите направление, чтобы увидеть данные.',
  },
  {
    id: 'economy',
    chapter: 'indicators',
    state: 'economy',
    label: 'Экономика',
    kicker: 'Экономика',
    title: 'За какие годы есть данные?',
    text: 'Курс тенге можно сопоставить с ценой нефти за все двадцать лет. Данные об экспорте и импорте заканчиваются в 2024 году, поэтому для них сравнение будет на год короче.',
    observation:
      'Чтобы сравнить зарплаты по регионам, ещё нужно выбрать меру разрыва и учесть изменения границ.',
    data: [kzt, trade, wdi('imp', 'импорт')],
  },
  {
    id: 'tax',
    chapter: 'indicators',
    state: 'tax',
    label: 'Бюджет',
    kicker: 'Налоги и бюджет',
    title: 'Ставка и поступления',
    text: 'В хронологии отмечена новая шкала индивидуального подоходного налога (ИПН) с 2026 года. В шестой главе сравним долю ИПН в налоговых поступлениях до реформы, в 2023 и 2025 годах.',
    observation:
      'Военные расходы считаем в долларах. Налоговые доходы и долг правительства — в процентах ВВП. В нашей выборке эти два ряда охватывают 2010–2023 годы.',
    works: ['tax_pit2026', 'state_budget2025', 'cotet_tsui2013'],
  },
  {
    id: 'institutions',
    chapter: 'indicators',
    state: 'institutions',
    label: 'Институты',
    kicker: 'Институты',
    title: `Что означают ${kazSeries('cpi')[2025]} баллов?`,
    text: 'Индекс восприятия коррупции показывает, насколько коррумпированным считают госсектор. Чем выше балл, тем меньше воспринимаемая коррупция. По индексу нельзя узнать, сколько взяток дали за год.',
    observation: `В 2024 году Казахстан получил ${kazSeries('cpi')[2024]} баллов из 100, в 2025-м — ${kazSeries('cpi')[2025]}.`,
    works: ['ti2025'],
  },
  {
    id: 'signs',
    chapter: 'indicators',
    state: 'signs',
    label: 'Гипотезы',
    kicker: `Гипотезы для ${SIGN_HYPOTHESES.length} показателей`,
    title: 'Если нефть дорожает',
    text: 'Выручка экспортёров может вырасти, а тенге — укрепиться. Тогда за доллар дают меньше тенге. Для налоговых доходов, инфляции и чистого притока прямых инвестиций однозначного прогноза нет.',
    works: ['chen_rogoff2003', 'poelhekke_vdp2013', 'wdi_tax'],
  },

  {
    id: 'pair',
    chapter: 'read',
    state: 'pair',
    label: 'Два ряда',
    kicker: 'Казахстан · 2006–2025',
    title: 'Как связаны нефть и тенге?',
    text: 'Сравним среднюю цену барреля Brent и средний курс доллара в тенге за каждый год. Цену нефти усредняем по дням с котировками. Чем выше линия курса, тем больше тенге нужно за доллар.',
    observation:
      'Если нефть дорожает, а тенге укрепляется, линии идут в разные стороны. Выберите год на графике или стрелками под ним.',
    data: [brent, kzt],
  },
  {
    id: 'scatter',
    chapter: 'read',
    state: 'scatter',
    label: 'Точки',
    kicker: 'Корреляция Пирсона',
    title: 'Один год — одна точка',
    text: `Теперь цена нефти задаёт положение точки по горизонтали, а курс — по вертикали. В 2016 году баррель стоил $${fmt(b16, 2)}, а доллар — ${fmt(k16, 2)} ₸.`,
    observation:
      'Знак коэффициента r показывает направление связи. Чем ближе |r| к единице, тем ближе точки к прямой. При r = 0 линейной связи нет.',
  },
  {
    id: 'p1',
    chapter: 'read',
    state: 'p1',
    label: '2006–2016',
    kicker: 'Уровни · 2006–2016',
    title: 'Дороже нефть, дешевле доллар',
    text: `Прямая идёт вниз. Более дорогой нефти обычно соответствовал более крепкий тенге. Для всех ${L.levels.p1.points.length} лет r = ${r(L.levels.p1)}. Исключите точку 2016 года и получите r = ${r(linkOf('kzt', 'levels', 'p1', 2016))}.`,
    observation: `Если |r| меньше ${fmt(RULE.moderate, 1)}, называем связь слабой, от ${fmt(RULE.strong, 1)} — сильной, между ними — умеренной. Эти условные границы ничего не говорят о статистической значимости.`,
    works: ['cohen1988'],
  },
  {
    id: 'p2',
    chapter: 'read',
    state: 'p2',
    label: '2016–2025',
    kicker: 'Уровни · 2016–2025',
    title: 'Знак меняется',
    text: `Теперь прямая идёт вверх. По ${L.levels.p2.points.length} наблюдениям r = ${r(L.levels.p2)}. По силе связь почти такая же, но направление противоположно нашей гипотезе. Часть связи может объясняться общим трендом.`,
    observation:
      '2016 год входит в оба периода. Посмотрим, что получится, если сравнить изменения от года к году.',
    works: ['granger_newbold1974'],
  },
  {
    id: 'changes-p1',
    chapter: 'read',
    state: 'changes-p1',
    label: 'Изменения',
    kicker: 'За год · 2007–2016',
    title: 'Что изменилось за год?',
    text: `Теперь точка показывает изменение за год. В 2016 году Brent подешевела на ${formatShare(1 - b16 / oilPoint(2015).brent, 1)}, а доллар в тенге подорожал на ${formatShare(k16 / oilPoint(2015).kzt - 1, 1)}. Для всех ${L.changes.p1.points.length} пар r = ${r(L.changes.p1)}.`,
    observation:
      'Для расчёта берём натуральный логарифм отношения нового значения к прежнему. Удвоение и падение вдвое равны по модулю. Для удобства деления на осях подписаны в процентах.',
  },
  {
    id: 'changes-p2',
    chapter: 'read',
    state: 'changes-p2',
    label: 'Итог',
    kicker: 'За год · 2017–2025',
    title: 'Связь стала слабее',
    text: `Для следующих ${L.changes.p2.points.length} пар r = ${r(L.changes.p2)}. В первом периоде было ${r(L.changes.p1)}. Изменение за 2017 год считаем от уровня 2016-го. Эти числа сами по себе не доказывают, что влияние нефти уменьшилось.`,
    observation:
      'Средние за год могут скрыть краткосрочную связь. На месячных данных с января 2017-го по ноябрь 2024-го исследователи Нацбанка выявили статистически значимую реакцию курса на нефтяной шок.',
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
    text: `Начнём с уровней. Для каждого показателя оставим только те годы, за которые известны и сам показатель, и его изменение за год. Получаем до десяти пар с ценой Brent. Для оценки нужно хотя бы ${RULE.minYears} пар.`,
    observation: `Для курса тенге теперь r = ${coeff('kzt', 'levels-p1')}. В прошлой главе мы включали и 2006 год, тогда было ${r(L.levels.p1)}.`,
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
    title: 'Те же годы, другой вопрос',
    text: `Теперь сравним годовые изменения. Для ВВП на душу населения по паритету покупательной способности корреляция с Brent меняется с ${coeff('gdppc', 'levels-p1')} до ${before('gdppc')}.`,
    observation:
      'Для инфляции и роста ВВП берём разность темпов в процентных пунктах. Для чистого притока прямых инвестиций считаем разницу в долларах.',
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
    title: `У ${counted.filter((i) => movesWithMethod(i.id)).length} из ${counted.length} меняется категория связи`,
    text: `Сравним уровни и изменения внутри каждого периода. В первом сила связи переходит в другую категорию у ${counted.filter((i) => movesWithMethod(i.id, 'p1')).length} показателей, во втором — у ${counted.filter((i) => movesWithMethod(i.id, 'p2')).length}. Часть показателей входит в обе группы.`,
    observation: `Важны и единицы измерения. В 2017–2025 годах для изменений долларового ВВП r = ${after('gdp')}, для реального ВВП — ${after('realgdp')}.`,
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
    text: `Оставим один метод — годовые изменения. Сравнить два периода можно для ${rows.length} показателей. Начнём с первого периода. Чем правее точка, тем теснее связь с Brent при любом знаке корреляции.`,
    observation: `У индекса восприятия коррупции всего ${methodLink('cpi', 'changes-p1').points.length} годовых изменения в первом периоде. Этого мало для сравнения.`,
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
    text: `У курса тенге r изменился с ${before('kzt')} до ${after('kzt')}. У долларовой стоимости экспорта связь осталась сильной — ${before('exp')} в первом периоде и ${after('exp')} за ${expYears} годы.`,
    observation: `У резервов с золотом r сменил знак с ${before('res')} на ${after('res')}, а модуль вырос. Без золота во втором периоде r = ${after('nonGold')}.`,
    data: [trade, wdi('res', 'резервы'), wdi('nonGold', 'без золота')],
  },
  {
    id: 'q2-rates',
    chapter: 'questions',
    graphic: 'shift',
    state: 'rates',
    label: 'Темпы роста',
    kicker: 'Вопрос 2 · Выбор показателя',
    title: 'Рост и ускорение',
    text: `Если сравнивать изменения Brent с темпом роста реального ВВП, r снижается с ${r(rateLink('growth', 'p1'))} до ${r(rateLink('growth', 'p2'))}. Для ускорения роста, то есть разности годовых темпов в процентных пунктах, r растёт с ${before('growth')} до ${after('growth')}.`,
    observation: `У экспорта за ${expYears} годы связь с нефтью теснее для изменения выручки в долларах (${after('exp')}), чем для реального роста (${r(rateLink('exportGrowth', 'p2'))}).`,
    data: [wdi('growth', 'рост ВВП'), wdi('exportGrowth', 'рост экспорта')],
  },
  {
    id: 'q2-boundary',
    chapter: 'questions',
    graphic: 'shift',
    state: 'boundary',
    label: 'Граница',
    kicker: 'Вопрос 2 · Граница',
    title: 'Где разделить периоды?',
    text: `Выберите, каким годом закончится первый период. Только ${COMMON_INDICATORS.length} из ${rows.length} показателей можно сравнить при всех семи разбиениях. Если разделить ряды после 2016 года, связь слабеет у ${reducedAt(2016)} показателей, после 2019-го — у ${reducedAt(2019)}.`,
    observation:
      'Показатели связаны между собой. По их количеству нельзя судить о зависимости всей экономики от нефти.',
  },
  {
    id: 'q3-2016',
    chapter: 'questions',
    graphic: 'governance',
    state: 'kaz-2016',
    label: 'Казахстан',
    kicker: 'Вопрос 3 · Казахстан',
    title: 'Как менялись оценки институтов?',
    text: 'Шесть индикаторов Всемирного банка (WGI) объединяют опросы и экспертные оценки. Чем выше значение, тем лучше участники оценивают эту сторону управления.',
    observation:
      'Ноль служит ориентиром шкалы. Среднее по странам может меняться. Полоса вокруг линии показывает 90%-й интервал неопределённости.',
    works: ['wgi2026', 'wgi_faq'],
  },
  {
    id: 'q3-latest',
    chapter: 'questions',
    graphic: 'governance',
    state: 'kaz-latest',
    label: 'Интервалы',
    kicker: `Вопрос 3 · 2006–${latest}`,
    title: 'Где интервалы разошлись?',
    text: `У Казахстана интервалы 2006 и ${latest} годов не пересекаются по двум оценкам — эффективности правительства и контролю коррупции. Если взять за точку отсчёта 2016 год, останется только контроль коррупции.`,
    observation: `Оценки права голоса и подотчётности близки — ${signed(va[2006])} и ${signed(va[latest])}. Последний интервал от ${signed(vaRange.lower)} до ${signed(vaRange.upper)}. Пересечение интервалов допускает изменения.`,
    works: ['wgi2026', 'wgi_faq'],
  },
  {
    id: 'q3-compare',
    chapter: 'questions',
    graphic: 'governance',
    state: 'compare',
    label: 'Три страны',
    kicker: 'Вопрос 3 · Сравнение стран',
    title: 'Две другие нефтяные экономики',
    text: 'У Азербайджана и Норвегии разная история и разный уровень доходов. Сравнение с ними даёт контекст, но выделить эффект нефти по трём странам нельзя.',
    observation: `Откройте график политической стабильности и выберите 2022 год. Оценка Казахстана тогда составила ${signed(kazSeries('wgi_pv')[2022])}.`,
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
    text: 'Казахстан должен был опубликовать отчёт за 2022 год по стандарту Инициативы прозрачности добывающих отраслей (EITI) до конца 2024-го. Отчёт вышел 30 октября 2025 года. В ноябре EITI сняла приостановку участия.',
    observation:
      'Отдельно в июне 2025 года EITI оценила выполнение стандарта 2019 года в 56 баллов и предписала Казахстану 27 исправлений.',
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
    text: `В 2025 году фонд перечислил в бюджет ${fmt(last.transfers)} млрд ₸. Всего бюджет получил ${fmt(budget.revenue_incl_transfers, 1)} млрд ₸ доходов с учётом трансфертов, без займов. Доля фонда снизилась с ${pct(revenue[2024].fund_share_pct)} до ${pct(budget.fund_share_pct)}.`,
    observation: `Все трансферты в бюджет составили ${fmt(budget.all_transfers, 1)} млрд ₸. Из них ${fmt(budget.all_transfers - last.transfers, 1)} млрд ₸ поступили из других источников.`,
    works: ['vap2025', 'fund2024', 'fund2025'],
  },
  {
    id: 'flows',
    chapter: 'open',
    graphic: 'fund',
    state: 'flows',
    label: 'Переводы',
    kicker: 'Из фонда в бюджет · 2025',
    title: 'Два вида трансфертов',
    text: `Из ${trln(last.transfers, 2)} на гарантированный трансферт пришлось ${trln(last.guaranteed, 0)}, на целевые — ${trln(last.targeted, 2)}. По данным Высшей аудиторской палаты, получатели освоили 3,233 трлн ₸ целевых средств.`,
    observation:
      'Закон задаёт план. Отчёт фонда показывает переводы, а проверка исполнения бюджета — расходы по программам.',
    works: ['budget2025', 'fund2023', 'fund2024', 'fund2025', 'vap2025'],
    data: [
      {
        provider: 'Нацбанк',
        label: 'переводы по месяцам',
        url: 'https://nationalbank.kz/ru/news/national-fund-operations/rubrics/1992',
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
    text: `Фонд использовал ${trln(last.total_uses)}, а поступления без инвестиционного дохода составили ${trln(last.inflows)}. Разницу перекрыл инвестиционный доход с учётом курсовой разницы — ${trln(last.investment_income)}.`,
    observation: `После прочих корректировок остаток вырос на ${trln(last.balance_change)}. Это рост в номинальных тенге. Чтобы оценить покупательную способность, нужно учесть инфляцию.`,
    works: ['fund2023', 'fund2024', 'fund2025'],
  },
  {
    id: 'gap',
    chapter: 'open',
    graphic: 'fund',
    state: 'gap',
    label: 'Дефицит',
    kicker: 'Республиканский бюджет · 2025',
    title: 'Дефицит без нефтяных доходов',
    text: `Общий дефицит составил ${fmt(-deficit.overall_balance, 1)} млрд ₸. Если исключить из доходов трансферты Нацфонда и пошлину на экспорт сырой нефти, получим ${fmt(-deficit.non_oil_balance, 1)} млрд ₸, или ${pct(-deficit.non_oil_balance_pct_gdp)} предварительного ВВП.`,
    observation:
      'Оценка МВФ в 8,3% ВВП охватывает более широкий сектор госуправления, включая местные бюджеты и Нацфонд.',
    works: ['vap2025', 'fund2025', 'state_budget2025', 'imf2026_art4'],
  },
  {
    id: 'taxes',
    chapter: 'open',
    graphic: 'taxes',
    state: 'taxes',
    label: 'Ненефтяные налоги',
    kicker: 'Консолидированный бюджет',
    title: 'Доля растёт. А нагрузка?',
    text: `С 2023 по 2025 год доля ненефтяных поступлений во всех налогах выросла с ${pct(consolidated[2023].nonoil_share_pct)} до ${pct(consolidated[2025].nonoil_share_pct)}. Разделим те же суммы на ВВП. По годам получается ${Object.values(
      consolidated,
    )
      .map((d) => pct(d.nonoil_gdp_pct, 2))
      .join(' → ')}.`,
    observation:
      'В эти суммы входят платежи компаний. По общим поступлениям нельзя судить о налоговой нагрузке на граждан.',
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
    text: `В 2023 году индивидуальный подоходный налог дал ${pct(state[2023].pit_share_pct, 2)} налоговых поступлений государственного бюджета. В 2025 году его доля составила ${pct(state[2025].pit_share_pct, 2)}. За 2024 год в этой выборке данных нет.`,
    observation:
      'Обе точки относятся к периоду до реформы 2026 года. Доля ИПН в поступлениях зависит и от того, сколько собрали других налогов.',
    works: ['state_budget2023', 'state_budget2025', 'tax_pit2026'],
  },
  {
    id: 'why',
    chapter: 'open',
    graphic: 'outcome',
    state: 'periods',
    label: 'Охват данных',
    kicker: 'Данные · 2006–2025',
    title: 'Каких лет не хватает?',
    text: `Для одного изменения нужны два соседних года. У налоговых доходов в данных Всемирного банка остаются ${pairYears(methodLink('tax', 'changes-p1'))} и ${pairYears(methodLink('tax', 'changes-p2'))} годы. Связь с Brent усилилась с ${before('tax')} до ${after('tax')}, но нефтяные налоги в ряду не выделены.`,
    observation:
      'Проверить, вытесняют ли нефтяные доходы другие налоги, по этому ряду нельзя. Для Нацфонда есть три годовых отчёта и шесть лет ежемесячных переводов. Для сравнения двух десятилетий этого мало.',
    works: ['wdi_tax', 'bornhorst2009'],
  },
  {
    id: 'limits',
    chapter: 'open',
    graphic: 'outcome',
    state: 'fragile',
    label: 'Один год',
    kicker: 'Устойчивость · 2017–2025',
    title: 'Что меняет одна пара?',
    text: `У ${fragile.length} из ${counted.length} показателей достаточно убрать одну из выделенных пар годовых изменений, чтобы связь с Brent перешла в другую категорию. У импорта r = ${coeff('imp', 'changes-p2', 3)}, а без пары за 2020 год — ${omitted ? r(omitted.link, 3) : 'нет оценки'}.`,
    observation:
      'Остальные пары сохраняются. Изменение за 2021 год по-прежнему считаем относительно 2020-го.',
    data: [wdi('imp', 'импорт')],
  },
  {
    id: 'data',
    chapter: 'open',
    graphic: 'outcome',
    state: 'summary',
    label: 'Итоги',
    kicker: 'Итоги исследования',
    title: 'Что изменилось за десять лет?',
    text: `Годовые изменения курса тенге стали слабее связаны с Brent. Стоимость экспорта в долларах по-прежнему движется вместе с ценой нефти. В 2025 году Нацфонд обеспечил ${pct(budget.fund_share_pct)} доходов республиканского бюджета.`,
    observation:
      'Чтобы понять, чего удалось добиться на эти деньги, нужно сопоставить цели конкретных бюджетных программ с их результатами.',
    works: ['fund2025', 'vap2025'],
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
    'Нацбанк, 2020–2025 годы, млрд ₸. Из-за округления годовая сумма может отличаться',
  ],
  ['Справочники', 'events', 'Хронология', 'События 2016–2026 годов и документы'],
  ['Справочники', 'sources', 'Библиография', 'Исследования, выводы и ссылки'],
].map(([group, file, name, text]) => ({
  group,
  href: `/data/resource-curse-${file}.csv`,
  name,
  text,
}))
