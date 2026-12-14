/* The story text, shared by all three layouts. Numbers come from the data. */
import { FACTS, PERIODS, RULE, SOURCES, STRENGTH, fmt, fmtSigned } from './engine.js'

const P1 = PERIODS.p1
const P2 = PERIODS.p2

export const STORY = {
  title: 'Ресурсное проклятие: диагноз через десять лет',
  lede: 'Страны, богатые нефтью, часто растут медленнее и управляются хуже, чем страны без неё. Смотрим, как это выглядит на открытых данных Казахстана, — и за каждым шагом ставим работу, на которой он держится.',
}

/** All six chapters of the approved scenario; the prototype shows 1 and 4. */
export const CHAPTERS = [
  { id: 'problem', name: 'Проблема', question: 'Почему нефть касается каждого', shown: true },
  { id: 'theory', name: 'Теория', question: 'Что такое ресурсное проклятие', shown: false },
  { id: 'indicators', name: 'Что смотрим', question: '15 показателей и почему они', shown: false },
  { id: 'read', name: 'Как читать', question: 'Что значит «связь с нефтью»', shown: true },
  { id: 'questions', name: 'Три вопроса', question: 'Что мы пытаемся понять', shown: false },
  { id: 'open', name: 'Что открыто', question: 'Чего мы пока не знаем', shown: false },
]

const src = (id) => SOURCES[id]

export const STEPS = [
  {
    id: 'brent',
    chapter: 'problem',
    state: 'brent',
    title: 'Нефть дорожает и дешевеет в разы',
    lead: `$${fmt(FACTS.b2014)} → $${fmt(FACTS.b2016)}`,
    text: `В 2014 году баррель Brent стоил в среднем $${fmt(FACTS.b2014)}, в 2016-м — $${fmt(FACTS.b2016)}. Для страны, где топливо — больше половины экспорта, это не биржевая новость.`,
    notes: [{ kind: 'data', cite: 'FRED', title: 'Brent, среднегодовая цена (DCOILBRENTEU)' }],
  },
  {
    id: 'kzt',
    chapter: 'problem',
    state: 'kzt',
    title: 'Вслед за нефтью дешевеет тенге',
    lead: `${fmt(FACTS.k2013)} → ${fmt(FACTS.k2016)} ₸`,
    text: `С 2013 по 2016 год доллар подорожал со ${fmt(FACTS.k2013)} до ${fmt(FACTS.k2016)} тенге. В августе 2015 года Нацбанк перестал удерживать курс.`,
    notes: [
      {
        kind: 'data',
        cite: 'Всемирный банк',
        title: 'Официальный курс, тенге за доллар (PA.NUS.FCRF)',
      },
      { kind: 'work', ...src('chen_rogoff2003') },
    ],
  },
  {
    id: 'figures',
    chapter: 'problem',
    state: 'figures',
    title: 'Нефть доходит до каждого кошелька',
    lead: 'Четыре цифры',
    text: 'Через курс, цены и бюджет. Четыре цифры о том, насколько экономика от неё зависит.',
    figures: true,
    notes: [
      { kind: 'work', ...src('wdi_fuel') },
      { kind: 'data', cite: 'МВФ, 2025', title: 'Article IV, заключительное заявление миссии' },
    ],
  },
  {
    id: 'scatter',
    chapter: 'read',
    state: 'scatter',
    title: 'Уберём время',
    lead: 'Год — это точка',
    text: 'Каждый год становится точкой: по горизонтали цена нефти, по вертикали курс. Если тенге идёт за нефтью, точки лягут на наклонную вниз: дороже нефть — меньше тенге за доллар.',
    notes: [],
  },
  {
    id: 'p1',
    chapter: 'read',
    state: 'p1',
    title: `${P1.label}: ${STRENGTH[P1.strength]}`,
    lead: `r = ${fmtSigned(P1.r)}`,
    text: `Точки этих лет тянутся вниз и вправо. Коэффициент корреляции r = ${fmtSigned(P1.r)}: от ${fmt(RULE.strong, 1)} по модулю в ожидаемую сторону связь принято называть сильной.`,
    notes: [{ kind: 'work', ...src('cohen1988') }],
  },
  {
    id: 'p2',
    chapter: 'read',
    state: 'p2',
    title: `${P2.label}: связь пошла в обратную сторону`,
    lead: `r = ${fmtSigned(P2.r)}`,
    text: `В 2021–2022 годах нефть дорожала, а тенге всё равно дешевел. r = ${fmtSigned(P2.r)} — знак против ожидаемого, по правилу сайта это слабая связь. Почему так и у каких показателей ещё — в главе «Три вопроса».`,
    notes: [],
  },
]

export const chapterOf = (id) => CHAPTERS.find((c) => c.id === id)
export const chapterIndex = (id) => CHAPTERS.findIndex((c) => c.id === id)
