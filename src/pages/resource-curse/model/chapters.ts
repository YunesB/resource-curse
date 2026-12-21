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
  kazYears,
  methodLink,
  movesWithMethod,
  oilPoint,
  pairYears,
  type DataRef,
  type Link,
  type MethodId,
} from '@/entities/resource-curse'
import finance from '@/shared/data/finance.json'
import { formatShare, formatNumber as fmt, plural } from '@/shared/lib/format'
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
// A count of directions gives a concrete example. Correlations also use the size of each move.
function yearsMovingTogether(link: Link, inverse = false) {
  const matches = link.points.filter(({ x, y }) => (inverse ? x * y < 0 : x * y > 0))
  return `${matches.length} ${plural(matches.length, 'раз', 'раза', 'раз')} из ${link.points.length}`
}
// The exchange rate is tenge per dollar. A stronger tenge means a smaller number.
const earlyTenge = yearsMovingTogether(KZT_LINKS.changes.p1, true)
const lateTenge = yearsMovingTogether(KZT_LINKS.changes.p2, true)
const exportsAfter = methodLink('exp', 'changes-p2')
const expYears = pairYears(exportsAfter)
const exportMatches = yearsMovingTogether(exportsAfter)
const secondPeriod = cards.filter((i) => methodLink(i.id, 'changes-p2').r !== null)
const fragile = secondPeriod.filter((i) => decidingYears(i.id, 'changes-p2').length)
const reducedAt = (year: number) => BOUNDARIES.find((b) => b.year === year)!.weaker.length

export const STEPS: Step[] = [
  {
    id: 'brent',
    chapter: 'problem',
    state: 'brent',
    period: '2014 — 2016',
    label: 'Нефть',
    title: `От $${fmt(oilPoint(2014).brent)} до $${fmt(oilPoint(2016).brent)} за баррель`,
    text: `Brent — сорт нефти, по цене которого удобно следить за мировым рынком. С 2014 по 2016 год баррель подешевел больше чем вдвое. За те же два года выручка Казахстана от экспорта товаров и услуг в долларах ${growth('exp', 2014, 2016, true)}.`,
    data: [brent, trade],
  },
  {
    id: 'kzt',
    chapter: 'problem',
    state: 'kzt',
    period: '2013 — 2016',
    label: 'Тенге',
    title: `Доллар подорожал в ${fmt(k16 / k13, 2)} раза`,
    text: `В 2013 году доллар стоил в среднем ${fmt(k13)} тенге, в 2016-м — уже ${fmt(k16)}. За это время изменились и правила. 20 августа 2015 года Нацбанк перешёл к плавающему курсу. В последнем квартале того года цены в стране выросли на 10,4%. Какую часть роста объясняет курс, по графику определить нельзя.`,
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
    text: `Когда доллар дорожает, та же сумма в тенге стоит меньше в долларах. С 2014 по 2016 год ВВП Казахстана в долларах ${growth('gdp', 2014, 2016)}. А реальный ВВП, то есть объём производства в постоянных ценах, ${growth('realgdp', 2014, 2016)}.`,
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
    text: 'В 2016 году нефть стоила дешевле, чем годом раньше и годом позже. Сравним, как менялись курс и экспорт до и после спада. Затем проверим, что будет, если провести границу в другом году. Расчёты заканчиваются в 2025-м. Реформы 2026 года есть только на ленте событий.',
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
    kicker: 'Обзор исследований',
    title: 'Что показали другие работы?',
    text: `Авторы обзора собрали ${META_ANALYSIS.estimates} оценок из ${META_ANALYSIS.studies} работ. Они учли, как исследователи измеряли зависимость от сырья и какие результаты чаще публиковали. Убедительных подтверждений того, что сырьевая зависимость обычно тормозит рост, оказалось мало.`,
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
    kicker: 'Казахстан · 2006–2025',
    title: 'Что можно проверить?',
    text: 'Для Казахстана разделим вопрос надвое. Насколько экспорт и бюджет зависят от нефти? И есть ли основания считать, что из-за этой зависимости страна развивается медленнее?',
    observation:
      'Начнём с курса тенге и экспортной выручки. Затем посмотрим на работу государства, деньги Нацфонда и рост экономики в расчёте на человека.',
  },
  {
    id: 'overview',
    chapter: 'indicators',
    state: 'overview',
    label: 'Обзор',
    kicker: 'Казахстан · 2006–2025',
    title: 'Что удалось измерить?',
    text: `Каждый слой — один из ${cards.length} показателей. Для ${counted.length} из них можно проверить связь с ценой нефти хотя бы в одном из двух периодов. Пунктиром отмечены два показателя, для которых не хватает данных по годам.`,
  },
  {
    id: 'economy',
    chapter: 'indicators',
    state: 'economy',
    label: 'Экономика',
    kicker: 'Экономика',
    title: 'За какие годы есть данные?',
    text: 'Мы знаем средний курс тенге за каждый год с 2006-го по 2025-й. Для экспорта и импорта товаров и услуг последний год в наших данных — 2024-й.',
    observation:
      'Сравнить зарплаты по регионам сложнее. За это время границы областей менялись, и сначала нужно определить, какие территории можно сравнивать.',
    data: [kzt, trade, wdi('imp', 'импорт')],
  },
  {
    id: 'tax',
    chapter: 'indicators',
    state: 'tax',
    label: 'Бюджет',
    kicker: 'Налоги и бюджет',
    title: 'Ставка и поступления',
    text: 'Ставка показывает, какую часть облагаемого дохода человек платит государству. В шестой главе посмотрим, сколько денег принёс индивидуальный подоходный налог (ИПН) и какую часть всех налогов он составил.',
    observation:
      'Данные о налоговых доходах и долге центрального правительства есть за 2010–2023 годы. Обе суммы сравним с размером экономики страны.',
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
    text: 'Экспортёры могут получить больше долларов за тот же объём нефти, а тенге может укрепиться. Стрелки показывают, чего мы ожидаем до расчёта. Для инфляции, налогов и прямых инвестиций заранее предсказать направление труднее.',
    works: ['chen_rogoff2003', 'poelhekke_vdp2013', 'wdi_tax'],
  },

  {
    id: 'pair',
    chapter: 'read',
    state: 'pair',
    label: 'Две линии',
    kicker: 'Казахстан · 2006–2025',
    title: 'Почему линия курса идёт вниз?',
    text: `Линия курса показывает, сколько тенге стоит доллар. В 2016 году он стоил в среднем ${fmt(k16)} тенге, а в 2017-м — ${fmt(oilPoint(2017).kzt)}. Доллар стал дешевле, значит, тенге укрепился.`,
    observation:
      'За это время нефть подорожала. Поэтому между 2016 и 2017 годами линия цены нефти идёт вверх, а линия курса доллара — вниз.',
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
      'Посмотрите, как расположены точки. Если они выстраиваются вдоль прямой, связь сильная. Если разбросаны по всему графику, уловить закономерность труднее.',
  },
  {
    id: 'p1',
    chapter: 'read',
    state: 'p1',
    label: '2006–2016',
    kicker: 'Средние цены · 2006–2016',
    title: 'Дороже нефть, крепче тенге',
    text: 'В годы с дорогой нефтью за доллар обычно давали меньше тенге. Линия идёт вниз. Особенно выделяется точка 2016 года, когда нефть была дешёвой, а доллар — дорогим.',
    observation:
      'Выберите 2016 год и нажмите «Без 2016». Связь из сильной станет слабой. Один необычный год заметно меняет общую картину.',
    works: ['cohen1988'],
  },
  {
    id: 'p2',
    chapter: 'read',
    state: 'p2',
    label: '2016–2025',
    kicker: 'Средние цены · 2016–2025',
    title: 'Линия развернулась',
    text: 'Возьмём тот же 2016 год за начало следующего периода. Теперь в годы с дорогой нефтью доллар тоже обычно стоил дорого. Значит ли это, что при подорожании нефти тенге стал слабеть?',
    observation:
      'Цена может оставаться высокой, даже если за год она упала. Поэтому посмотрим, как менялись нефть и курс по сравнению с предыдущим годом.',
    works: ['granger_newbold1974'],
  },
  {
    id: 'changes-p1',
    chapter: 'read',
    state: 'changes-p1',
    label: 'Изменения',
    kicker: 'За год · 2007–2016',
    title: 'Что изменилось за год?',
    text: `Теперь точка 2016 года показывает, что изменилось с 2015-го. Нефть подешевела на ${formatShare(1 - b16 / oilPoint(2015).brent, 1)}, а доллар в тенге подорожал на ${formatShare(k16 / oilPoint(2015).kzt - 1, 1)}.`,
    observation: `В 2007–2016 годах тенге и нефть дорожали или дешевели вместе ${earlyTenge}. Только в 2012-м нефть подорожала, а тенге ослаб.`,
  },
  {
    id: 'changes-p2',
    chapter: 'read',
    state: 'changes-p2',
    label: 'Итог',
    kicker: 'За год · 2017–2025',
    title: 'Тенге реже следовал за нефтью',
    text: `В 2017–2025 годах тенге и нефть двигались в одну сторону лишь ${lateTenge}. Например, в 2022 году нефть подорожала на ${formatShare(oilPoint(2022).brent / oilPoint(2021).brent - 1)}, а тенге ослаб. За доллар пришлось платить на ${formatShare(oilPoint(2022).kzt / oilPoint(2021).kzt - 1)} больше.`,
    observation:
      'Если учесть и размер изменений, вывод тот же. Связь из сильной стала слабой. При этом средние цены за год могут скрывать реакцию курса в отдельные месяцы.',
    works: ['nbk_oil2025'],
    data: [brent, kzt],
  },
  {
    id: 'q1-levels',
    chapter: 'questions',
    graphic: 'method',
    state: 'method',
    method: 'levels-p1',
    label: 'Уровни',
    kicker: 'Вопрос 1 · 2007–2016',
    title: 'Что именно сравниваем?',
    text: `В 2014 году нефть стоила дорого, в среднем $${fmt(oilPoint(2014).brent)} за баррель. И всё же за год она подешевела, ведь в 2013-м баррель стоил $${fmt(oilPoint(2013).brent)}. В первом случае мы смотрим на уровень цены, во втором — на её изменение.`,
    observation: `Сравним оба способа за одни и те же годы. Для расчёта нужно хотя бы ${RULE.minYears} лет. Начнём с 2007-го, чтобы сравнить его с 2006-м.`,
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
    title: 'Когда разница важна',
    text: 'Возьмём ВВП на человека с поправкой на покупательную способность. В годы с дорогой нефтью он мог быть и высоким, и низким. Связь слабая.',
    observation:
      'Зато в годы, когда нефть быстро дорожала, ВВП на человека обычно тоже быстро рос. По годовым изменениям связь сильная. Этот показатель учитывает и рост цен.',
    data: [wdi('gdppc', 'ВВП на человека')],
  },
  {
    id: 'q1-matrix',
    chapter: 'questions',
    graphic: 'method',
    state: 'matrix',
    method: 'changes-p2',
    label: 'Оба периода',
    kicker: 'Вопрос 1 · 2007–2025',
    title: 'Что меняет способ подсчёта?',
    text: `Посмотрите на строки, отмеченные золотым. У ${counted.filter((i) => movesWithMethod(i.id)).length} из ${counted.length} показателей оценка силы связи меняется, если вместо самих значений сравнить их изменения за год.`,
    observation:
      'Имеет значение и выбор цен. В 2017–2025 годах связь с нефтью была сильной для изменений ВВП в долларах и умеренной для роста производства в постоянных ценах.',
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
    text: 'Дальше будем сравнивать только изменения за год. Чем правее точка, тем теснее показатель связан с ценой нефти. При этом они могут двигаться и в одну сторону, и в разные.',
    observation: `Сравнить оба периода удалось для ${rows.length} из ${counted.length} показателей. До 2017 года для индекса восприятия коррупции известны лишь четыре годовых изменения.`,
    works: ['ti2025'],
  },
  {
    id: 'q2-after',
    chapter: 'questions',
    graphic: 'shift',
    state: 'after',
    label: 'С 2017 года',
    kicker: 'Вопрос 2 · 2017–2025',
    title: `У ${weaker.length} из ${rows.length} показателей связь ослабла`,
    text: `У тенге связь с нефтью стала слабой. У экспортной выручки она ослабла лишь немного и осталась сильной. В ${expYears} годах цена нефти и выручка от экспорта товаров и услуг в долларах менялись в одну сторону ${exportMatches}.`,
    observation: `Исключением стал 2024 год. Нефть немного подешевела, а экспортная выручка ${growth('exp', 2023, 2024, true)}.`,
    data: [brent, trade, kzt],
  },
  {
    id: 'q2-rates',
    chapter: 'questions',
    graphic: 'shift',
    state: 'rates',
    label: 'Темпы роста',
    kicker: 'Вопрос 2 · Выбор показателя',
    title: 'Рост и ускорение',
    text: 'Если за первый год ВВП вырос на 4%, а за второй на 3%, экономика продолжила расти, хотя рост замедлился. После 2016 года связь цены нефти с темпом роста реального ВВП ослабла, а с ускорением и замедлением роста усилилась.',
    observation: `Для экспорта важно различать деньги и объём поставок. В ${expYears} годах изменения цены нефти были теснее связаны с ростом выручки в долларах, чем с ростом объёма экспорта.`,
    data: [wdi('growth', 'рост ВВП'), wdi('exportGrowth', 'рост экспорта')],
  },
  {
    id: 'q2-boundary',
    chapter: 'questions',
    graphic: 'shift',
    state: 'boundary',
    label: 'Граница',
    kicker: 'Вопрос 2 · Граница',
    title: 'А если разделить годы иначе?',
    text: `Чтобы проверить, насколько важен выбор 2016 года, сдвинем границу. Для всех семи вариантов хватает данных по ${COMMON_INDICATORS.length} показателям. При границе в 2016-м связь ослабла у ${reducedAt(2016)} из них, а в 2019-м — у ${reducedAt(2019)}.`,
    observation:
      'По одному такому подсчёту нельзя заключить, что вся экономика стала меньше зависеть от нефти.',
  },
  {
    id: 'q3-2016',
    chapter: 'questions',
    graphic: 'governance',
    state: 'kaz-2016',
    label: 'Казахстан',
    kicker: 'Вопрос 3 · Казахстан',
    title: 'Как оценить работу государства?',
    text: 'Всемирный банк собирает результаты опросов и мнения экспертов. На их основе он оценивает работу государства по шести направлениям. Чем выше точка на графике, тем лучше оценка.',
    observation:
      'Оценки приблизительные. Полоса вокруг точки показывает, насколько велика погрешность. Чем шире полоса, тем менее точна оценка.',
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
    text: `В ${latest} году эффективность правительства и контроль коррупции в Казахстане оценивали выше, чем в 2006-м. Даже с учётом погрешности полосы не пересекаются. Если сравнивать с 2016 годом, так выделяется только контроль коррупции.`,
    observation:
      'А вот по праву голоса и подотчётности власти полосы перекрываются. Уверенно говорить об изменениях трудно.',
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
    text: `В ${latest} году Казахстан получил более высокую оценку за контроль коррупции, чем Азербайджан, и более низкую, чем Норвегия.`,
    observation:
      'Все три страны экспортируют нефть. У них разный уровень доходов и разные правила работы государства. Такое сравнение не позволяет отделить влияние нефти от других причин.',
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
    title: 'Почти каждый четвёртый тенге',
    text: `В 2025 году республиканский бюджет получил ${trln(budget.revenue_incl_transfers)} доходов. Из них ${trln(last.transfers)} перечислил Национальный фонд. Такие переводы называют трансфертами.`,
    observation: `За год доля Нацфонда в доходах снизилась с ${pct(revenue[2024].fund_share_pct)} до ${pct(budget.fund_share_pct)}. Сам фонд перечислил меньше денег, а общие доходы бюджета выросли.`,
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
    text: `В 2025 году Нацфонд перечислил в бюджет ${trln(last.guaranteed, 0)} в виде гарантированного трансферта. Ещё ${trln(last.targeted)} фонд выделил на конкретные программы. Это целевые трансферты.`,
    observation:
      'По данным Высшей аудиторской палаты, ведомства потратили почти всю целевую сумму. Чтобы судить о пользе этих трат, нужно проверить, чего добилась каждая программа.',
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
    title: 'Почему денег в фонде стало больше?',
    text: `В 2025 году в Нацфонд поступило ${trln(last.inflows)} без учёта дохода от инвестиций. Почти всю сумму, ${trln(last.direct_oil_taxes)}, дали прямые налоги нефтяного сектора. Фонд потратил больше — ${trln(last.total_uses)}.`,
    observation: `Разницу с запасом покрыл доход от инвестиций в ${trln(last.investment_income)}. За год сумма в фонде выросла на ${trln(last.balance_change)} без поправки на инфляцию.`,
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
    text: `В 2025 году дефицит республиканского бюджета составил ${trln(-deficit.overall_balance, 1)}. Если оставить расходы прежними, а из доходов убрать переводы Нацфонда и пошлину на экспорт сырой нефти, дефицит составит ${trln(-deficit.non_oil_balance, 1)}.`,
    observation: `Так считают ненефтяной дефицит. Без этих двух источников пришлось бы сократить расходы или найти ещё около ${trln(deficit.overall_balance - deficit.non_oil_balance, 0)}.`,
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
    text: `В 2023 году на ненефтяные налоги пришлось ${pct(consolidated[2023].nonoil_share_pct)} всех налоговых сборов, в 2025-м — ${pct(consolidated[2025].nonoil_share_pct)}. Это почти три четверти.`,
    observation: `Теперь сравним эти же поступления с размером экономики. Их доля в ВВП за два года снизилась с ${pct(consolidated[2023].nonoil_gdp_pct)} до ${pct(consolidated[2025].nonoil_gdp_pct)}. Экономика в текущих ценах выросла быстрее, чем сборы.`,
    works: ['vap2025', 'wdi_tax'],
  },
  {
    id: 'pit',
    chapter: 'open',
    graphic: 'taxes',
    state: 'pit',
    label: 'Подоходный налог',
    kicker: 'Государственный бюджет',
    title: 'Какова доля подоходного налога?',
    text: `В государственном бюджете доля индивидуального подоходного налога во всех налоговых поступлениях выросла с ${pct(state[2023].pit_share_pct)} в 2023 году до ${pct(state[2025].pit_share_pct)} в 2025-м. За 2024 год у нас нет данных.`,
    observation:
      'Из этого ещё не следует, что люди стали отдавать больше своего заработка. Для такого вывода нужно сравнить уплаченный налог с доходами самих людей.',
    works: ['state_budget2023', 'state_budget2025', 'tax_pit2026'],
  },
  {
    id: 'why',
    chapter: 'open',
    graphic: 'outcome',
    state: 'periods',
    label: 'Охват данных',
    kicker: 'Данные · 2006–2025',
    title: 'Заменяют ли нефтяные доходы другие налоги?',
    text: 'Вспомним гипотезу о том, что нефтяные доходы позволяют собирать меньше налогов с граждан. В данных Всемирного банка за 2010–2023 годы доля налоговых доходов в ВВП часто росла и снижалась вместе с ценой нефти.',
    observation:
      'Всемирный банк не выделяет здесь нефтяные налоги. В наших бюджетных отчётах разбивка есть лишь за три года. Этого мало, чтобы проверить гипотезу.',
    works: ['wdi_tax', 'bornhorst2009'],
  },
  {
    id: 'limits',
    chapter: 'open',
    graphic: 'outcome',
    state: 'fragile',
    label: 'Один год',
    kicker: 'Проверка · 2017–2025',
    title: 'Что меняет один год?',
    text: `По очереди уберём из расчёта изменение за один год. У ${fragile.length} из ${secondPeriod.length} показателей оценка силы связи с нефтью меняется хотя бы раз. Например, у импорта связь выглядит сильной, но без спада 2020 года почти исчезает.`,
    observation: `С экспортной выручкой иначе. Какой бы год из периода ${expYears} мы ни пропустили, связь с ценой нефти остаётся сильной.`,
    data: [brent, wdi('imp', 'импорт'), trade],
  },
  {
    id: 'growth',
    chapter: 'open',
    graphic: 'outcome',
    state: 'growth',
    label: 'ВВП на человека',
    kicker: 'Казахстан · 2006–2025',
    title: 'Как рос ВВП на человека?',
    text: `Вернёмся к падению цен на нефть. С 2014 по 2016 год реальный ВВП Казахстана ${growth('realgdp', 2014, 2016)}. Но население росло быстрее. В расчёте на одного жителя реальный ВВП ${growth('realpc', 2014, 2016)}.`,
    observation: `С 2006 по 2025 год реальный ВВП на человека ${growth('realpc', 2006, 2025)}. Мы не знаем, рос бы он быстрее, если бы Казахстан меньше зависел от нефти.`,
    data: [real, wdi('realpc', 'реальный ВВП на человека')],
  },
]

export const CONCLUSION = {
  id: 'open-data',
  name: 'Выводы и сводная таблица',
  title: 'Есть ли в Казахстане ресурсное проклятие?',
  answer: 'Зависимость от нефти есть. Ресурсное проклятие не доказано.',
  explanation:
    'В 2025 году нефть и газовый конденсат дали половину товарного экспорта, а Нацфонд — почти четверть доходов республиканского бюджета. Связь нефти с курсом тенге ослабла, но страна по-прежнему рискует потерять часть доходов при падении нефтяных цен.',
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
      finding: `Тенге и нефть дорожали или дешевели вместе ${earlyTenge} в 2007–2016 годах и ${lateTenge} в 2017–2025 годах.`,
      meaning:
        'После 2016 года по цене нефти стало труднее судить о том, как за год изменится курс.',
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
      finding: `Доля подоходного налога с граждан в налоговых сборах госбюджета выросла с ${pct(state[2023].pit_share_pct)} в 2023 году до ${pct(state[2025].pit_share_pct)} в 2025-м.`,
      meaning:
        'По доле налога в бюджете нельзя узнать, стали ли люди отдавать государству больше своих доходов.',
    },
    {
      topic: 'Госуправление',
      anchor: 'questions-q3-latest',
      finding: `С 2006 по ${latest} год оценки эффективности правительства и контроля коррупции выросли. По подотчётности явного сдвига не видно.`,
      meaning: 'Мы не можем установить, какую роль в этих переменах сыграли нефтяные доходы.',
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

export const DOWNLOADS = [
  ['Ряды', 'series', 'Годовые ряды', 'Коды показателей, страны, единицы, выпуск и дата получения'],
  ['Ряды', 'brent', 'Brent', 'Средние дневных котировок по годам, доллары за баррель'],
  [
    'Справочники',
    'indicators',
    'Словарь показателей',
    'Идентификаторы, формулы изменений, гипотезы и ограничения',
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
    'example — курс из главы 4, matrix — глава 5, context — дополнительные ряды, rate — темпы роста',
  ],
  [
    'Расчёты',
    'pairs',
    'Пары для расчёта',
    'Год, цена Brent и значение показателя в том виде, в котором они входят в расчёт',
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
