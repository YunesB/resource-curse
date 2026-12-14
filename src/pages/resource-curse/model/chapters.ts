import { EVENTS, kazSeries, oilPoint, type DataRef } from '@/entities/resource-curse'
import { formatNumber } from '@/shared/lib/format'
import type { ChannelsState } from '@/widgets/channels-diagram'
import type { ChartMarker, OilChartState } from '@/widgets/oil-chart'

export type ChapterId = 'problem' | 'theory' | 'indicators' | 'read' | 'questions' | 'open'

export type Chapter = { id: ChapterId; name: string; question: string; ready: boolean }

/** The six chapters of the approved scenario (docs/redesign.md); `ready` ones are on the page. */
export const CHAPTERS: Chapter[] = [
  { id: 'problem', name: 'Проблема', question: 'Почему нефть касается каждого', ready: true },
  { id: 'theory', name: 'Теория', question: 'Что такое ресурсное проклятие', ready: true },
  { id: 'indicators', name: 'Что смотрим', question: '15 показателей и почему они', ready: false },
  { id: 'read', name: 'Как читать', question: 'Что значит «связь с нефтью»', ready: false },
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
export type Step = OilStep | TheoryStep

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
    text: 'Для каждого пути в работах есть показатели и ожидаемое направление: в какую сторону они должны двигаться, если проклятие работает. Следующие главы о том, какие это показатели и что они показали в Казахстане. Эти главы в работе.',
  },
]

export const chapterIndex = (id: ChapterId) => CHAPTERS.findIndex((c) => c.id === id)
