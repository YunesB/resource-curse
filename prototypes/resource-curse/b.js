import {
  METHODS,
  THESIS_WORDS,
  VERDICTS,
  VERDICT_ORDER,
  assess,
  caption,
  el,
  fmtR,
  hideTip,
  loadData,
  nYears,
  nav,
  showTip,
  sourcesList,
  swatch,
  tableTwin,
  thesisLevel,
} from './shared.js'

const data = await loadData()
const root = document.getElementById('root')

const color = (v) => (v === 'nodata' ? 'var(--nodata)' : `var(--v-${v})`)

function cell(ind, verdict, word, title, detail) {
  const node = el('div', {
    class: 'cell',
    tabindex: '0',
    role: 'img',
    'aria-label': `${ind.label}, ${title}: ${word}`,
    style: `--c: ${color(verdict)}`,
  })
  const show = (evt) => showTip(evt, `${ind.label} · ${title}`, [[word, detail]])
  node.addEventListener('pointermove', show)
  node.addEventListener('focus', show)
  node.addEventListener('pointerleave', hideTip)
  node.addEventListener('blur', hideTip)
  return node
}

const matrix = el('div', { class: 'matrix' })
const modeHead = (m) =>
  el(
    'div',
    { class: 'colhead' },
    el('span', { class: 'full', text: m.mode === 'levels' ? 'уровни' : 'изменения' }),
    el('span', { class: 'abbr', text: m.mode === 'levels' ? 'ур.' : 'изм.' }),
  )
matrix.append(
  el('div'),
  el('div', { class: 'colhead top', text: 'Работа' }),
  el('div'),
  el('div', { class: 'colhead top span2', text: '2006–2016' }),
  el('div', { class: 'colhead top span2', text: '2016–2025' }),
  el('div', { class: 'colhead stabhead' }),
  el('div', { class: 'colhead left', text: 'Показатель' }),
  el('div', { class: 'colhead', text: '2016' }),
  el('div'),
  ...METHODS.map(modeHead),
  el('div', { class: 'colhead left stabhead', text: 'Сила связи при смене метода' }),
)

let moving = 0
let withData = 0
let group = null
for (const ind of data.indicators) {
  if (ind.group !== group) {
    group = ind.group
    matrix.append(el('div', { class: 'grp', text: group }))
  }
  const results = METHODS.map((m) => ({ m, a: assess(data, ind, m.mode, m.period) }))
  const verdicts = new Set(results.map((x) => x.a.verdict).filter((v) => v !== 'nodata'))
  if (verdicts.size) withData += 1
  if (verdicts.size > 1) moving += 1

  matrix.append(
    el('div', { class: 'rowlabel', text: ind.label }),
    cell(
      ind,
      thesisLevel(ind),
      THESIS_WORDS[thesisLevel(ind)],
      'работа 2016',
      'вывод по графикам и теории',
    ),
    el('div'),
    ...results.map(({ m, a }) =>
      cell(
        ind,
        a.verdict,
        VERDICTS[a.verdict],
        `${m.short.toLowerCase()} ${m.years}`,
        a.verdict === 'nodata'
          ? ind.transform
            ? `${nYears(a.n)}, мало для вывода`
            : ind.note
          : `r ${fmtR(a.r)}, ${nYears(a.n)}`,
      ),
    ),
    el('div', {
      class: `stab${verdicts.size > 1 ? ' moves' : ''}`,
      text: !verdicts.size
        ? 'нет ряда'
        : verdicts.size > 1
          ? `меняется: ${verdicts.size} уровня`
          : 'стабильна',
    }),
  )
}

root.append(
  nav('b.html'),
  el('h1', {
    text: `Сила связи с нефтью у ${data.indicators.length} показателей при четырёх способах счёта`,
  }),
  el('p', {
    class: 'lede',
    text: 'Строки — показатели, столбцы — способ счёта: уровни или годовые изменения, первое или второе десятилетие. Первый столбец — вывод работы 2016 года.',
  }),
  el(
    'div',
    { class: 'hero' },
    el('span', { class: 'fig', text: `${moving} из ${withData}` }),
    el('span', {
      class: 'lbl',
      text: 'показателей меняют силу связи в зависимости от способа счёта',
    }),
  ),
  el(
    'div',
    { class: 'summary' },
    ...VERDICT_ORDER.map((v) => el('span', { class: 'key' }, swatch(v), VERDICTS[v])),
    el('span', {
      text: 'В столбце работы 2016 года те же цвета: показывает, размыто, не показывает',
    }),
  ),
  matrix,
  caption(),
  sourcesList(data),
  tableTwin(data),
)
