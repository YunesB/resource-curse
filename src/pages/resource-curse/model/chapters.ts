import {
  CARD_INDICATORS,
  EVENTS,
  RANGES,
  SOURCES,
  GOVERNANCE_PAIRS,
  INDICATOR_CHANNEL,
  KZT_LINKS,
  STRENGTH_LABEL,
  countable,
  decidingYears,
  indicator,
  kazSeries,
  kazYears,
  levelOf,
  method,
  methodLink,
  movesWithMethod,
  oilPoint,
  withoutEachYear,
  type ChannelId,
  type DataRef,
  type Indicator,
  type Level,
  type MethodId,
} from '@/entities/resource-curse'
import { formatNumber, formatSigned, plural } from '@/shared/lib/format'
import type { ChannelsState } from '@/widgets/channels-diagram'
import type { CoverageState } from '@/widgets/data-coverage'
import type { GovernanceState } from '@/widgets/governance-slopes'
import type { BoardState } from '@/widgets/indicator-board'
import { SHIFT_ROWS, type ShiftState } from '@/widgets/link-shift'
import type { ChartMarker, OilChartState } from '@/widgets/oil-chart'

export type ChapterId = 'problem' | 'theory' | 'indicators' | 'read' | 'questions' | 'open'

export type Chapter = { id: ChapterId; name: string; question: string; ready: boolean }

/** The six chapters of the approved scenario (docs/redesign.md); `ready` ones are on the page. */
export const CHAPTERS: Chapter[] = [
  { id: 'problem', name: 'Проблема', question: 'Почему нефть касается каждого', ready: true },
  { id: 'theory', name: 'Теория', question: 'Что такое ресурсное проклятие', ready: true },
  { id: 'indicators', name: 'Что смотрим', question: '15 показателей и почему они', ready: true },
  { id: 'read', name: 'Как читать', question: 'Что значит «связь с нефтью»', ready: true },
  { id: 'questions', name: 'Три вопроса', question: 'Что мы пытаемся понять', ready: true },
  { id: 'open', name: 'Что открыто', question: 'Чего мы пока не знаем', ready: true },
]

export const STORY = {
  title: 'Ресурсное проклятие: диагноз через десять лет',
  lede: 'Страны, богатые нефтью, часто растут медленнее и управляются хуже, чем страны без неё. Смотрим, как это выглядит на открытых данных Казахстана, и под каждым шагом ставим работу, на которой он держится.',
}

type StepBase = {
  id: string
  title: string
  text: string
  works?: string[]
  data?: DataRef[]
  /** Extra block under the text. */
  extra?: 'figures' | 'events' | 'downloads'
}

export type OilStep = StepBase & { chapter: 'problem'; state: OilChartState }
export type TheoryStep = StepBase & { chapter: 'theory'; state: ChannelsState }
export type BoardStep = StepBase & {
  chapter: 'indicators'
  state: BoardState
  highlight?: string[]
}
export type ReadStep = StepBase & { chapter: 'read'; state: OilChartState }
/** Chapter 5 asks three questions, each with its own graphic. */
export type MethodStep = StepBase & {
  chapter: 'questions'
  graphic: 'method'
  state: BoardState
  method: MethodId
  compare?: MethodId
}
export type ShiftStep = StepBase & { chapter: 'questions'; graphic: 'shift'; state: ShiftState }
export type GovernanceStep = StepBase & {
  chapter: 'questions'
  graphic: 'governance'
  state: GovernanceState
}
export type QuestionStep = MethodStep | ShiftStep | GovernanceStep
export type OpenStep = StepBase & { chapter: 'open'; state: CoverageState }
export type Step = OilStep | TheoryStep | BoardStep | ReadStep | QuestionStep | OpenStep

const DATA = {
  brent: {
    provider: 'FRED',
    label: 'Brent',
    url: 'https://fred.stlouisfed.org/series/DCOILBRENTEU',
  },
  kzt: {
    provider: 'Всемирный банк',
    label: 'курс',
    url: 'https://data.worldbank.org/indicator/PA.NUS.FCRF?locations=KZ',
  },
  fuel: {
    provider: 'Всемирный банк',
    label: 'экспорт топлива',
    url: 'https://data.worldbank.org/indicator/TX.VAL.FUEL.ZS.UN?locations=KZ',
  },
  manuf: {
    provider: 'Всемирный банк',
    label: 'обработка',
    url: 'https://data.worldbank.org/indicator/NV.IND.MANF.ZS?locations=KZ',
  },
} satisfies Record<string, DataRef>

const b2014 = oilPoint(2014).brent
const b2016 = oilPoint(2016).brent
const k2013 = oilPoint(2013).kzt
const k2016 = oilPoint(2016).kzt
const fuel = kazSeries('fuel')
const manuf = kazSeries('manuf')

export const FIGURES = [
  {
    value: `${formatNumber(fuel[2025])}%`,
    text: 'товарного экспорта в 2025 году — топливо',
    sub: `в 2014-м было ${formatNumber(fuel[2014])}%`,
    src: 'Всемирный банк',
  },
  {
    value: `×${formatNumber(k2016 / k2013, 2)}`,
    text: 'подорожал доллар в тенге с 2013 по 2016 год',
    sub: `${formatNumber(k2013)} → ${formatNumber(k2016)} ₸`,
    src: 'Всемирный банк',
  },
  {
    value: `${formatNumber(manuf[2025], 1)}%`,
    text: 'ВВП дают обрабатывающие отрасли',
    sub: `в 2006-м было ${formatNumber(manuf[2006], 1)}%, почти не сдвинулось`,
    src: 'Всемирный банк',
  },
  {
    value: '> 8%',
    text: 'ВВП — дефицит бюджета без нефти',
    sub: 'его закрывают переводы из Нацфонда',
    src: 'МВФ, 2025',
  },
]

/** Events of 2016–2026, from the timeline in the data; the chart marks the years it covers. */
export const TIMELINE = EVENTS
export const MARKERS: ChartMarker[] = [
  { year: 2016, label: 'Кашаган' },
  { year: 2022, label: 'Протесты' },
  { year: 2025, label: 'Рекорд добычи', row: 1 },
]

/* ---------- helpers for chapter 5, used by STEPS below ---------- */

const DATA_WDI: DataRef = {
  provider: 'Всемирный банк',
  label: 'WDI',
  url: 'https://databank.worldbank.org/source/world-development-indicators',
}
const DATA_WGI: DataRef = {
  provider: 'Всемирный банк',
  label: 'индикаторы госуправления',
  url: 'https://www.worldbank.org/en/publication/worldwide-governance-indicators',
}

/** How an indicator is named inside a sentence. */
const IN_TEXT: Record<string, string> = { gdppc: 'ВВП на душу' }

function named(ind: Indicator) {
  const label = IN_TEXT[ind.id] ?? ind.label
  // «Рост ВВП» → «рост ВВП», but «ВВП» stays
  return label[1] === label[1].toLowerCase() ? label[0].toLowerCase() + label.slice(1) : label
}

/** «a», «a и b», «a, b и c» */
function list(items: string[]) {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} и ${items.at(-1)}`
}

/** «у 6 показателей», «у 1 показателя» */
const of = (k: number) => `${k} ${plural(k, 'показателя', 'показателей', 'показателей')}`

const LEVEL_WORD: Record<Level, string> = {
  strong: 'сильная',
  moderate: 'умеренная',
  weak: 'слабая',
  nodata: 'нет данных',
}

export const STEPS: Step[] = [
  {
    id: 'brent',
    chapter: 'problem',
    state: 'brent',
    title: 'Нефть дорожает и дешевеет в разы',
    text: `В 2014 году баррель Brent стоил в среднем $${formatNumber(b2014)}, в 2016-м — $${formatNumber(b2016)}. Для страны, где топливо — больше половины экспорта, это не биржевая новость.`,
    data: [DATA.brent],
  },
  {
    id: 'kzt',
    chapter: 'problem',
    state: 'kzt',
    title: 'Вслед за нефтью дешевеет тенге',
    text: `С 2013 по 2016 год доллар подорожал со ${formatNumber(k2013)} до ${formatNumber(k2016)} тенге. В августе 2015 года Нацбанк перестал удерживать курс, и цены в магазинах пошли вслед за долларом.`,
    works: ['chen_rogoff2003', 'nbk2015q4'],
    data: [DATA.brent, DATA.kzt],
  },
  {
    id: 'figures',
    chapter: 'problem',
    state: 'figures',
    title: 'Нефть доходит до каждого кошелька',
    text: 'Через курс, цены и бюджет. Четыре цифры о том, насколько экономика от неё зависит.',
    extra: 'figures',
    works: ['wdi_fuel', 'imf2025_art4'],
    data: [DATA.fuel, DATA.manuf, DATA.kzt],
  },
  {
    id: 'events',
    chapter: 'problem',
    state: 'events',
    title: 'Десять лет спустя',
    text: 'В 2014–2016 годах нефть подешевела больше чем вдвое, экспортная выручка упала почти вдвое, тенге отпустили в свободное плавание. Тогда и заговорили, что рост пятнадцати лет держался на дорогой нефти, а от сырья экономику так и не увели. С тех пор нефть успела подешеветь и подорожать ещё дважды, а бюджет всё сильнее опирается на Нацфонд. Эта история продолжает тот разговор на данных десяти лет: есть ли у Казахстана признаки ресурсного проклятия.',
    extra: 'events',
    works: ['wb_kz2015', 'stronski2016', 'nbk2015q4'],
  },
  {
    id: 'curse',
    chapter: 'theory',
    state: 'curse',
    title: 'Богатство, от которого беднеют',
    text: 'Термин «ресурсное проклятие» ввёл экономист Ричард Ауты в 1993 году: страны, богатые минералами, развивались хуже стран, бедных ресурсами. Сакс и Уорнер показали то же на цифрах: страны с большой долей сырья в экспорте 1971 года росли медленнее следующие двадцать лет, даже с поправкой на другие причины роста.',
    works: ['auty1993', 'sachs_warner1995'],
  },
  {
    id: 'counter',
    chapter: 'theory',
    state: 'counter',
    title: 'Но не везде',
    text: 'Норвегия, Ботсвана, Канада и Австралия богаты ресурсами и при этом растут быстро. Значит, нефть не приговор сама по себе: важно, через что она действует на страну.',
    works: ['mehlum2006'],
  },
  {
    id: 'economy',
    chapter: 'theory',
    state: 'economy',
    title: 'Первый путь — через экономику',
    text: 'Деньги бума поднимают спрос, цены на местные услуги и зарплаты. Заводам, которые продают на экспорт, становится дороже работать, и обрабатывающая промышленность сжимается. Это называют голландской болезнью. А курс сырьевой страны следует за ценой на её сырьё.',
    works: ['corden_neary1982', 'chen_rogoff2003'],
  },
  {
    id: 'tax',
    chapter: 'theory',
    state: 'tax',
    title: 'Второй — через налоги',
    text: 'Когда бюджет наполняют недра, государство меньше зависит от налогов граждан, а граждане меньше спрашивают с власти. Росс нашёл, что нефтяной экспорт мешает демократии, сильнее всего в бедных странах.',
    works: ['ross2001'],
  },
  {
    id: 'institutions',
    chapter: 'theory',
    state: 'institutions',
    title: 'Третий — через институты',
    text: 'Рента выгоднее производства, если её можно поделить. Рост нефтяной ренты усиливает коррупцию там, где велика доля государства в добыче. Проклятие наступает при институтах, выгодных захватчикам ренты; при институтах, выгодных производителям, ресурсы помогают.',
    works: ['arezki_bruckner2011', 'mehlum2006'],
  },
  {
    id: 'all',
    chapter: 'theory',
    state: 'all',
    title: 'Три пути — три группы показателей',
    text: 'Для каждого пути в работах есть показатели и ожидаемое направление: в какую сторону они должны двигаться, если проклятие работает. Следующая глава о том, какие это показатели.',
  },
  ...boardSteps(),
  ...readSteps(),
  ...methodSteps(),
  ...shiftSteps(),
  ...governanceSteps(),
  ...openSteps(),
]

export const chapterIndex = (id: ChapterId) => CHAPTERS.findIndex((c) => c.id === id)

/* ---------- chapter 3: the indicators by channel ---------- */

function boardSteps(): BoardStep[] {
  const cards = CARD_INDICATORS
  const inChannel = (c: ChannelId) => cards.filter((i) => INDICATOR_CHANNEL[i.id] === c).length
  const n = (k: number) => `${k} ${plural(k, 'показатель', 'показателя', 'показателей')}`
  return [
    {
      id: 'pile',
      chapter: 'indicators',
      state: 'pile',
      title: `${cards.length} показателей`,
      text: `Что проверять, подсказывает литература. У каждого из ${cards.length} показателей есть работа, которая объясняет, при чём тут нефть и куда показатель должен двигаться. Индекс человеческого развития остаётся в контексте: литература не ждёт, что он идёт за нефтью.`,
      works: ['caselli_michaels2013'],
    },
    {
      id: 'channels',
      chapter: 'indicators',
      state: 'channels',
      title: 'Разложим их по трём путям',
      text: `Каждый показатель стоит у того пути, механизм которого описывает работа под его знаком. Больше всего, ${n(inChannel('economy'))}, про экономику: курс, цены, инвестиции, торговля. ${inChannel('tax')} — про налоги и подотчётность: налоговые доходы, ставка налога, госдолг. ${inChannel('institutions')} — про институты: коррупция и военные расходы.`,
    },
    {
      id: 'signs',
      chapter: 'indicators',
      state: 'signs',
      highlight: ['fdi', 'tax', 'infl'],
      title: 'У каждого — ожидаемое направление',
      text: 'Стрелка показывает, куда должен двигаться показатель, когда нефть дорожает. Курс тенге — вниз: за доллар дают меньше тенге. Прочие налоги — тоже вниз: нефтяные доходы их замещают. Прямые инвестиции — вниз: бум тянет капитал в добычу и вытесняет его из остальной экономики. У инфляции направление сменилось в августе 2015 года вместе с режимом курса. Следующая глава — как мерить связь с нефтью числом.',
      works: ['chen_rogoff2003', 'bornhorst2009', 'poelhekke_vdp2013', 'nbk2015q4'],
    },
  ]
}

/* ---------- chapter 4: how to read «a link with oil», on the tenge ---------- */

function readSteps(): ReadStep[] {
  const L = KZT_LINKS
  const r = (k: keyof typeof L, p: 'p1' | 'p2') => formatSigned(L[k][p].r ?? 0)
  return [
    {
      id: 'pair',
      chapter: 'read',
      state: 'pair',
      title: 'Возьмём один показатель — курс тенге',
      text: 'Как понять, идёт ли показатель за нефтью? Две линии во времени подсказывают, но глаз видит то, что ищет: падение 2014–2016 годов заметно, а годы, где линии расходятся, — нет. Нужна мера.',
      data: [DATA.brent, DATA.kzt],
    },
    {
      id: 'scatter',
      chapter: 'read',
      state: 'scatter',
      title: 'Уберём время',
      text: 'Каждый год становится точкой: по горизонтали цена нефти, по вертикали курс. Если тенге идёт за нефтью, точки лягут на наклонную вниз: дороже нефть — меньше тенге за доллар.',
    },
    {
      id: 'p1',
      chapter: 'read',
      state: 'p1',
      title: `${L.levels.p1.label}: ${STRENGTH_LABEL[L.levels.p1.strength ?? 'weak']}`,
      text: `Точки этих лет тянутся вниз и вправо. Коэффициент корреляции r = ${r('levels', 'p1')}. Связь в ожидаемую сторону от 0,5 по модулю принято называть сильной, от 0,3 — умеренной. Сам Коэн называл эти пороги условностью, но правило одно для всех показателей.`,
      works: ['cohen1988'],
    },
    {
      id: 'p2',
      chapter: 'read',
      state: 'p2',
      title: `${L.levels.p2.label}: связь пошла в обратную сторону`,
      text: `В 2021–2022 годах нефть дорожала, а тенге всё равно дешевел. r = ${r('levels', 'p2')}: знак против ожидаемого, по правилу сайта это слабая связь.`,
    },
    {
      id: 'changes-p1',
      chapter: 'read',
      state: 'changes-p1',
      title: 'Уровни или изменения за год',
      text: `Тенге с 2014 года почти всё время слабеет, а нефть то дорожает, то дешевеет. Два ряда, у каждого из которых свой тренд, могут дать высокую «связь» и без всякой связи. Поэтому её проверяют ещё и на изменениях: насколько за год подорожала нефть и насколько подешевел тенге. В ${L.changes.p1.label} годах изменения дают r = ${r('changes', 'p1')}: связь сильная.`,
      works: ['granger_newbold1974'],
    },
    {
      id: 'changes-p2',
      chapter: 'read',
      state: 'changes-p2',
      title: 'После 2016-го — в ту же сторону, но слабо',
      text: `В ${L.changes.p2.label} годах r = ${r('changes', 'p2')}. Направление теперь ожидаемое: нефть дешевеет — тенге слабеет. Но связь слабая. Один показатель, два способа счёта, разные ответы. Сколько таких среди пятнадцати — первый вопрос главы 5.`,
    },
  ]
}

/* ---------- chapter 5: the three questions ---------- */

function methodSteps(): MethodStep[] {
  const cards = CARD_INDICATORS
  const count = (m: MethodId, l: Level) => cards.filter((i) => levelOf(i.id, m) === l)
  const first = 'levels-p1' satisfies MethodId
  const second = 'changes-p1' satisfies MethodId
  const missing = count(first, 'nodata')

  const changed = cards.filter((i) => {
    const a = levelOf(i.id, first)
    const b = levelOf(i.id, second)
    return a !== 'nodata' && b !== 'nodata' && a !== b
  })
  const comparable = cards.filter(
    (i) => levelOf(i.id, first) !== 'nodata' && levelOf(i.id, second) !== 'nodata',
  ).length
  const gdppc = (m: MethodId) => formatSigned(methodLink('gdppc', m).r ?? 0)

  const withData = cards.filter((i) => countable(i.id))
  const moving = withData.filter((i) => movesWithMethod(i.id))
  const stable = withData.filter((i) => !movesWithMethod(i.id))
  const stableBy = (['strong', 'moderate', 'weak'] as Level[])
    .map((l) => ({
      l,
      names: stable
        .filter((i) => levelOf(i.id, first) === l || levelOf(i.id, 'levels-p2') === l)
        .map(named),
    }))
    .filter((g) => g.names.length)
    .map((g) => `${list(g.names)} — всегда ${LEVEL_WORD[g.l]}`)

  return [
    {
      id: 'q1-levels',
      chapter: 'questions',
      graphic: 'method',
      state: 'method',
      method: first,
      title: 'Вопрос 1. Зависит ли ответ от способа счёта?',
      text: `Посчитаем все ${cards.length} показателей тем же правилом, что курс тенге в главе 4. Сначала на уровнях, ${method(first).years} годы: сильная связь с нефтью у ${of(count(first, 'strong').length)}, умеренная у ${count(first, 'moderate').length}, слабая у ${count(first, 'weak').length}. Данных не хватает у ${missing.length}: ${list(missing.map(named))}.`,
      data: [DATA_WDI],
    },
    {
      id: 'q1-changes',
      chapter: 'questions',
      graphic: 'method',
      state: 'method',
      method: second,
      compare: first,
      title: 'Те же годы — на изменениях',
      text: `Теперь годовые изменения, ${method(second).years} годы. Сила связи другая у ${changed.length} из ${comparable}: ${list(changed.map(named))}. Например, у ВВП на душу на уровнях r = ${gdppc(first)}, а на изменениях ${gdppc(second)}.`,
      works: ['granger_newbold1974'],
    },
    {
      id: 'q1-matrix',
      chapter: 'questions',
      graphic: 'method',
      state: 'matrix',
      method: second,
      title: 'Добавим второе десятилетие',
      text: `Четыре способа счёта рядом: уровни и изменения, до и после 2016 года. Сила связи меняется хотя бы раз у ${moving.length} из ${withData.length} показателей. Одинакова у ${stable.length}: ${stableBy.join('; ')}. Значит, на вопрос «связан ли показатель с нефтью» нет ответа без уточнения, как считали.`,
    },
  ]
}

function shiftSteps(): ShiftStep[] {
  const rows = SHIFT_ROWS
  const delta = (r: (typeof rows)[number]) => r.after.aligned! - r.before.aligned!
  const weaker = rows.filter((r) => delta(r) < 0)
  const stronger = rows.filter((r) => delta(r) > 0)
  const biggest = [...weaker].sort((a, b) => delta(a) - delta(b)).slice(0, 3)
  const kzt = rows.find((r) => r.ind.id === 'kzt')!
  const v = (x: number | null) => formatSigned(x ?? 0)
  return [
    {
      id: 'q2-before',
      chapter: 'questions',
      graphic: 'shift',
      state: 'before',
      title: 'Вопрос 2. Ослабла ли связь после 2016 года?',
      text: `Возьмём изменения за год: на них общий тренд меньше выдаёт себя за связь (глава 4). Кружок — сила связи в 2007–2016 годах. Чем правее, тем теснее показатель шёл за нефтью в ожидаемую сторону. На графике ${rows.length} показателей из ${CARD_INDICATORS.length}: у остальных в одном из десятилетий меньше шести лет данных.`,
      works: ['granger_newbold1974'],
    },
    {
      id: 'q2-after',
      chapter: 'questions',
      graphic: 'shift',
      state: 'after',
      title: `После 2016-го связь ослабла у ${weaker.length} из ${rows.length}`,
      text: `Точки сдвинулись к 2017–2025 годам. Сильнее всего упала связь: ${list(biggest.map((r) => named(r.ind)))}. Курс тенге, пример из главы 4, — с ${v(kzt.before.aligned)} до ${v(kzt.after.aligned)}. Усилилась у ${stronger.length}: ${list(stronger.map((r) => named(r.ind)))}. Почему, данные сами не говорят; это один из вопросов главы 6.`,
    },
  ]
}

function governanceSteps(): GovernanceStep[] {
  const wgi = (id: string, geo: string, year: number) =>
    formatSigned(indicator(id).series[geo][String(year)])
  const raw = (id: string, geo: string, year: number) => indicator(id).series[geo][String(year)]
  const latest = Math.max(...Object.keys(indicator('wgi_ge').series.KAZ).map(Number))
  const all = GOVERNANCE_PAIRS.flatMap((p) => p.indicators)
  const norHigh = all.filter((i) => raw(i.id, 'NOR', latest) > 1.5).length
  const norShift = Math.max(
    ...all.map((i) => Math.abs(raw(i.id, 'NOR', latest) - raw(i.id, 'NOR', 2006))),
  )
  const voiceLower = raw('wgi_va', 'KAZ', latest) < raw('wgi_va', 'KAZ', 2006)
  return [
    {
      id: 'q3-2016',
      chapter: 'questions',
      graphic: 'governance',
      state: 'kaz-2016',
      title: 'Вопрос 3. Что с институтами?',
      text: 'Нефть вредит там, где институты выгодны тем, кто делит ренту, а не тем, кто производит. Институты меряют шестью индикаторами госуправления Всемирного банка в трёх парах; 0 — среднее по миру. С 2006 по 2016 год у Казахстана выросли способность правительства и уважение к институтам, а выбор и контроль власти — нет.',
      works: ['mehlum2006', 'kkm2010'],
      data: [DATA_WGI],
    },
    {
      id: 'q3-latest',
      chapter: 'questions',
      graphic: 'governance',
      state: 'kaz-latest',
      title: 'Способность растёт, голос — нет',
      text: `К ${latest} году эффективность правительства и качество регулирования поднялись до среднего по миру: ${wgi('wgi_ge', 'KAZ', latest)} и ${wgi('wgi_rq', 'KAZ', latest)}. Контроль коррупции — с ${wgi('wgi_cc', 'KAZ', 2006)} до ${wgi('wgi_cc', 'KAZ', latest)}. Право голоса и подотчётность — ${wgi('wgi_va', 'KAZ', latest)}, ${voiceLower ? 'ниже' : 'не выше'}, чем в 2006 году (${wgi('wgi_va', 'KAZ', 2006)}).`,
    },
    {
      id: 'q3-compare',
      chapter: 'questions',
      graphic: 'governance',
      state: 'compare',
      title: 'Рядом Азербайджан и Норвегия',
      text: `Азербайджан прошёл похожий путь: эффективность правительства выросла с ${wgi('wgi_ge', 'AZE', 2006)} до ${wgi('wgi_ge', 'AZE', latest)}, право голоса упало с ${wgi('wgi_va', 'AZE', 2006)} до ${wgi('wgi_va', 'AZE', latest)}. У Норвегии ${norHigh} оценок из ${all.length} выше +1,5, и ни одна не сдвинулась больше чем на ${formatNumber(norShift, 2)}. Это мнения экспертов и опросы, и они могут идти за ростом, а не вести его. Что из этого следует для проклятия — вопрос главы 6.`,
      works: ['glaeser2004'],
    },
  ]
}

/* ---------- chapter 6: what stays open ---------- */

/** The files every number on the page is counted from (public/data). */
export const DOWNLOADS = [
  {
    href: '/data/resource-curse-series.csv',
    name: 'Ряды по годам',
    text: 'показатели и индикаторы госуправления: Казахстан, Азербайджан, Норвегия',
  },
  {
    href: '/data/resource-curse-brent.csv',
    name: 'Brent',
    text: 'средняя цена барреля за год, FRED',
  },
  {
    href: '/data/resource-curse-events.csv',
    name: 'События 2016–2026',
    text: 'лента из главы 1, у каждого события ссылка',
  },
  {
    href: '/data/resource-curse-sources.csv',
    name: 'Источники',
    text: `${Object.keys(SOURCES).length} работ и наборов данных и что из каждой взято`,
  },
]

function openSteps(): OpenStep[] {
  const weaker = SHIFT_ROWS.filter((r) => r.after.aligned! < r.before.aligned!).length
  const [b1, b2] = RANGES.p1.changes
  const [a1, a2] = RANGES.p2.changes
  const nBefore = b2 - b1 + 1
  const nAfter = a2 - a1 + 1
  const years = (n: number) => `${n} ${plural(n, 'год', 'года', 'лет')}`

  const tax = kazYears('tax')
  const taxCode = EVENTS.find((e) => e.year === 2026)

  // one year out: which links change strength, and the largest jump of r
  const counted = CARD_INDICATORS.filter((i) => methodLink(i.id, 'changes-p2').strength !== null)
  const moved = counted.filter((i) => decidingYears(i.id, 'changes-p2').length > 0)
  const maxPoints = Math.max(...counted.map((i) => methodLink(i.id, 'changes-p2').points.length))
  const example = counted
    .flatMap((ind) => {
      const base = methodLink(ind.id, 'changes-p2')
      return withoutEachYear(ind.id, 'changes-p2')
        .filter((d) => d.link.r !== null)
        .map((d) => ({
          ind,
          base,
          year: d.year,
          without: d.link,
          jump: Math.abs(d.link.r! - base.r!),
        }))
    })
    .sort((a, b) => b.jump - a.jump)[0]

  return [
    {
      id: 'open-why',
      chapter: 'open',
      state: 'periods',
      title: 'Почему связь ослабла?',
      text: `В главе 5 связь с нефтью после 2016 года ослабла у ${weaker} из ${SHIFT_ROWS.length} показателей. Данные не говорят почему, но работы подсказывают, где искать. Около трети развивающихся стран со временем перестали тратить в такт сырьевому буму, и объясняет это качество институтов. В Казахстане между нефтью и бюджетом стоит Нацфонд: дефицит бюджета без нефти закрывают его переводы. Это ли ослабило связь, на рядах в ${nBefore} и ${years(nAfter)} не проверить.`,
      works: ['frankel2013', 'imf2025_art4'],
    },
    {
      id: 'open-fund',
      chapter: 'open',
      state: 'fund',
      title: 'Нацфонд и налоги',
      text: `По Россу, государство, которое живёт на нефтяную ренту, меньше зависит от налогов граждан. В Казахстане рента идёт через Нацфонд, и с 2024 года из него забирают почти в полтора раза больше, чем в него поступает. С января 2026 года НДС — 16% вместо 12%. Начало ли государство опираться на налоги граждан, покажут поступления и изъятия Нацфонда по годам. Они есть в отчётах Минфина и Нацбанка, но в ряд мы их ещё не собрали. А налоговые доходы у Всемирного банка есть только за ${tax[0]}–${tax[tax.length - 1]} годы.`,
      works: ['ross2001', 'kursiv2026'],
      data: [
        DATA_WDI,
        ...(taxCode
          ? [{ provider: 'Tengrinews', label: 'Налоговый кодекс 2026', url: taxCode.url }]
          : []),
      ],
    },
    {
      id: 'open-limits',
      chapter: 'open',
      state: 'fragile',
      title: 'Связь — не причина',
      text: `r показывает, что ряды двигались вместе, но не что одно двигало другое. И лет мало: на изменениях ${a1}–${a2} годов у показателя не больше ${maxPoints} точек. Достаточно убрать один год, чтобы сила связи сменилась у ${moved.length} из ${counted.length} показателей. ${IN_TEXT[example.ind.id] ?? example.ind.label}: со всеми годами r = ${formatSigned(example.base.r!)}, без ${example.year} года ${formatSigned(example.without.r!)}. С институтами то же: индексы — это оценки, и по ним не сказать, что было раньше, институты или рост. Поэтому здесь нет вердикта «проклятие есть» или «нет», только сила связи и работы под каждым знаком.`,
      works: ['glaeser2004'],
    },
    {
      id: 'open-data',
      chapter: 'open',
      state: 'all',
      title: 'Всё можно проверить',
      text: 'Каждое число на этой странице посчитано из открытых рядов, и их можно скачать. Под каждым графиком есть таблица с его данными, а в конце страницы — работы, на которые опираются главы.',
      extra: 'downloads',
    },
  ]
}
