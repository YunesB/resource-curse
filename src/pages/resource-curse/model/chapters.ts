import {
  EVENTS,
  INDICATOR_CHANNEL,
  KZT_LINKS,
  STRENGTH_LABEL,
  THESIS_INDICATORS,
  kazSeries,
  oilPoint,
  type ChannelId,
  type DataRef,
  type ThesisVerdict,
} from '@/entities/resource-curse'
import { formatNumber, formatSigned, plural } from '@/shared/lib/format'
import type { ChannelsState } from '@/widgets/channels-diagram'
import type { BoardState } from '@/widgets/indicator-board'
import type { ChartMarker, OilChartState } from '@/widgets/oil-chart'

export type ChapterId = 'problem' | 'theory' | 'indicators' | 'read' | 'questions' | 'open'

export type Chapter = { id: ChapterId; name: string; question: string; ready: boolean }

/** The six chapters of the approved scenario (docs/redesign.md); `ready` ones are on the page. */
export const CHAPTERS: Chapter[] = [
  { id: 'problem', name: 'Проблема', question: 'Почему нефть касается каждого', ready: true },
  { id: 'theory', name: 'Теория', question: 'Что такое ресурсное проклятие', ready: true },
  { id: 'indicators', name: 'Что смотрим', question: '15 показателей и почему они', ready: true },
  { id: 'read', name: 'Как читать', question: 'Что значит «связь с нефтью»', ready: true },
  { id: 'questions', name: 'Три вопроса', question: 'Что мы пытаемся понять', ready: false },
  { id: 'open', name: 'Что открыто', question: 'Чего мы пока не знаем', ready: false },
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
  extra?: 'figures' | 'events'
}

export type OilStep = StepBase & { chapter: 'problem'; state: OilChartState }
export type TheoryStep = StepBase & { chapter: 'theory'; state: ChannelsState }
export type BoardStep = StepBase & {
  chapter: 'indicators'
  state: BoardState
  highlight?: string[]
}
export type ReadStep = StepBase & { chapter: 'read'; state: OilChartState }
export type Step = OilStep | TheoryStep | BoardStep | ReadStep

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
    text: 'В 2016 году магистерская работа проверяла, есть ли у Казахстана признаки ресурсного проклятия. С тех пор нефть успела подешеветь и подорожать ещё дважды, а бюджет всё сильнее опирается на Нацфонд.',
    extra: 'events',
    works: ['thesis2016'],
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
]

export const chapterIndex = (id: ChapterId) => CHAPTERS.findIndex((c) => c.id === id)

/* ---------- chapter 3: the thesis's indicators by channel ---------- */

function boardSteps(): BoardStep[] {
  const cards = THESIS_INDICATORS.filter((i) => INDICATOR_CHANNEL[i.id])
  const inChannel = (c: ChannelId) => cards.filter((i) => INDICATOR_CHANNEL[i.id] === c).length
  const verdict = (v: ThesisVerdict) => cards.filter((i) => i.thesis === v).length
  const n = (k: number) => `${k} ${plural(k, 'показатель', 'показателя', 'показателей')}`
  return [
    {
      id: 'pile',
      chapter: 'indicators',
      state: 'pile',
      title: `${THESIS_INDICATORS.length} показателей 2016 года`,
      text: `Работа 2016 года проверяла проклятие на ${THESIS_INDICATORS.length} показателях Казахстана, с Азербайджаном для сравнения. Здесь берём те же. Индекс человеческого развития уходит в контекст: литература не ждёт, что он идёт за нефтью. Остаётся ${cards.length}.`,
      works: ['thesis2016', 'caselli_michaels2013'],
    },
    {
      id: 'channels',
      chapter: 'indicators',
      state: 'channels',
      title: 'Разложим их по трём путям',
      text: `Каждый показатель стоит у того пути, механизм которого описывает работа под его знаком. Больше всего, ${n(inChannel('economy'))}, про экономику: курс, цены, инвестиции, торговля. ${inChannel('tax')} — про налоги и подотчётность: налоговые доходы, ставка налога, госдолг. ${inChannel('institutions')} — про институты: коррупция и военные расходы. В самой работе 2016 года группы были другие: ВВП, валюта, налоги, внешний сектор.`,
    },
    {
      id: 'signs',
      chapter: 'indicators',
      state: 'signs',
      highlight: ['fdi', 'tax', 'infl'],
      title: 'У каждого — ожидаемое направление',
      text: 'Стрелка показывает, куда должен двигаться показатель, когда нефть дорожает. Курс тенге — вниз: за доллар дают меньше тенге. Прочие налоги — тоже вниз: нефтяные доходы их замещают. У прямых инвестиций и налогов направление расходится с работой 2016 года: там стоял «+», литература говорит «−». У инфляции оно сменилось в августе 2015 года вместе с режимом курса.',
      works: ['chen_rogoff2003', 'bornhorst2009', 'poelhekke_vdp2013', 'nbk2015q4'],
    },
    {
      id: 'verdict',
      chapter: 'indicators',
      state: 'verdict',
      title: 'Что сказала работа 2016 года',
      text: `Работа смотрела на графики и теорию и выносила вердикт словами. У ${n(verdict('shows'))} он «показывает», у ${verdict('broad')} — «размыто», у ${verdict('none')} — «не показывает». Числового правила за этими словами не было. Следующая глава — как мерить связь с нефтью числом.`,
      works: ['thesis2016'],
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
      text: `В ${L.changes.p2.label} годах r = ${r('changes', 'p2')}. Направление теперь ожидаемое: нефть дешевеет — тенге слабеет. Но связь слабая. Один показатель, два способа счёта, разные ответы. Сколько таких среди пятнадцати — первый вопрос главы 5, она в работе.`,
    },
  ]
}
