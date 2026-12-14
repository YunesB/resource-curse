import {
  MODES,
  SUPPORT,
  THESIS_WORDS,
  VERDICTS,
  VERDICT_ORDER,
  assess,
  caption,
  cite,
  el,
  fmtBrent,
  fmtR,
  fmtValue,
  hideTip,
  loadData,
  nYears,
  nav,
  segmented,
  showTip,
  sourcesList,
  svg,
  swatch,
  tableTwin,
  thesisLevel,
} from './shared.js'

const data = await loadData()
const root = document.getElementById('root')
const state = { period: 'p2', mode: 'levels' }

const W = 200
const H = 84
const PAD = 6

function fmtChange(ind, d) {
  const sign = d > 0 ? '+' : d < 0 ? '−' : ''
  const a = Math.abs(d)
  if (ind.transform === 'dlog')
    return `${sign}${Math.round((Math.exp(d) - 1) * 100 * (d < 0 ? -1 : 1))}%`
  if (ind.unit === '%' || ind.unit === '% ВВП')
    return `${sign}${a.toFixed(1).replace('.', ',')} п. п.`
  if (ind.unit === 'US$') return `${sign}${fmtValue(a, 'US$')}`
  return `${sign}${a.toFixed(0)}`
}

function scatter(ind, a) {
  const s = svg('svg', {
    viewBox: `0 0 ${W} ${H}`,
    role: 'img',
    'aria-label': `${ind.label}: ${a.n} точек`,
  })
  s.append(
    svg('line', {
      x1: 0,
      x2: W,
      y1: H - 0.5,
      y2: H - 0.5,
      stroke: 'var(--axis)',
      'stroke-width': 1,
    }),
  )
  if (a.points.length < 2) return s
  const xs = a.points.map((p) => p.x)
  const ys = a.points.map((p) => p.y)
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)]
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)]
  const sx = (v) => PAD + ((v - x0) / (x1 - x0 || 1)) * (W - 2 * PAD)
  const sy = (v) => H - PAD - ((v - y0) / (y1 - y0 || 1)) * (H - 2 * PAD)

  if (a.r != null) {
    const mx = xs.reduce((t, v) => t + v, 0) / xs.length
    const my = ys.reduce((t, v) => t + v, 0) / ys.length
    const slope =
      xs.reduce((t, v, i) => t + (v - mx) * (ys[i] - my), 0) /
      xs.reduce((t, v) => t + (v - mx) ** 2, 0)
    const fy = (x) => my + slope * (x - mx)
    s.append(
      svg('line', {
        x1: sx(x0),
        y1: sy(fy(x0)),
        x2: sx(x1),
        y2: sy(fy(x1)),
        stroke: 'var(--ink)',
        'stroke-opacity': 0.3,
        'stroke-width': 1.5,
        'stroke-linecap': 'round',
      }),
    )
  }

  const dots = a.points.map((p) => {
    const c = svg('circle', {
      cx: sx(p.x),
      cy: sy(p.y),
      r: 4,
      fill: 'var(--ink-2)',
      stroke: 'var(--raised)',
      'stroke-width': 2,
    })
    s.append(c)
    return c
  })

  const hit = svg('rect', { x: 0, y: 0, width: W, height: H, fill: 'transparent' })
  hit.addEventListener('pointermove', (evt) => {
    const box = s.getBoundingClientRect()
    const px = ((evt.clientX - box.left) / box.width) * W
    const py = ((evt.clientY - box.top) / box.height) * H
    let best = 0
    let bestD = Infinity
    a.points.forEach((p, i) => {
      const d = (sx(p.x) - px) ** 2 + (sy(p.y) - py) ** 2
      if (d < bestD) [best, bestD] = [i, d]
    })
    dots.forEach((d, i) => d.setAttribute('fill', i === best ? 'var(--ink)' : 'var(--ink-2)'))
    const p = a.points[best]
    const lines =
      state.mode === 'levels' && state.period !== 'thesis'
        ? [
            [fmtValue(p.value, ind.unit), ind.label.toLowerCase()],
            [fmtBrent(p.brent), 'Brent'],
          ]
        : state.mode === 'changes'
          ? [
              [fmtChange(ind, p.y), 'за год'],
              [fmtChange({ transform: 'dlog' }, p.x), 'Brent за год'],
            ]
          : [
              [fmtValue(p.value, ind.unit), ind.label.toLowerCase()],
              [fmtBrent(p.brent), 'Brent'],
            ]
    showTip(evt, `${ind.label}, ${p.year}`, lines)
  })
  hit.addEventListener('pointerleave', () => {
    dots.forEach((d) => d.setAttribute('fill', 'var(--ink-2)'))
    hideTip()
  })
  s.append(hit)
  return s
}

function tile(ind) {
  const thesis = state.period === 'thesis'
  const a = assess(data, ind, thesis ? 'levels' : state.mode, thesis ? 'p1' : state.period)
  const verdict = thesis ? thesisLevel(ind) : a.verdict
  const word = thesis ? THESIS_WORDS[verdict] : VERDICTS[verdict]
  const node = el('article', {
    class: 'tile',
    tabindex: '0',
    style: `--band: var(--${verdict === 'nodata' ? 'nodata' : `v-${verdict}`})`,
  })
  node.append(el('div', { class: 'band' }), el('div', { class: 'name', text: ind.label }))

  const meta = thesis
    ? 'вывод работы'
    : a.verdict === 'nodata'
      ? ind.transform
        ? `${nYears(a.n)} — мало`
        : 'нет ряда'
      : `r ${fmtR(a.r)} · ${nYears(a.n)}${a.aligned < 0 ? ' · знак против ожидаемого' : ''}`
  node.append(
    el('div', { class: 'verdict' }, swatch(verdict), word),
    el('div', { class: 'meta', text: meta }),
  )

  if (!ind.transform) {
    node.append(el('div', { class: 'nodata-note', text: ind.note }))
  } else {
    node.append(scatter(ind, a))
  }

  const differs = !thesis && verdict !== 'nodata' && verdict !== thesisLevel(ind)
  node.append(
    el('div', {
      class: 'changed',
      text: differs ? `В работе: ${THESIS_WORDS[thesisLevel(ind)].toLowerCase()}` : '',
    }),
  )
  // Curator line: the work behind the expected sign
  const refs = cite(data, ind)
  node.append(
    el('div', {
      class: 'meta',
      text: refs
        ? `Знак: ${refs}${ind.signSupport === 'disputes' ? ' — спорит' : ''}`
        : 'Знак без источника',
    }),
  )

  node.addEventListener('focus', (evt) => {
    showTip(evt, ind.label, [
      [word, thesis ? 'по работе 2016' : `r ${fmtR(a.r)}, ${nYears(a.n)}`],
      [refs || '—', SUPPORT[ind.signSupport]],
    ])
  })
  node.addEventListener('blur', hideTip)
  return { node, verdict, differs, comparable: !thesis && verdict !== 'nodata' }
}

const gridEl = el('div', { class: 'grid' })
const summaryEl = el('div', { class: 'summary', 'aria-live': 'polite' })

const periodSeg = segmented(
  [
    ['thesis', 'В работе 2016'],
    ['p1', '2006–2016'],
    ['p2', '2016–2025'],
  ],
  state.period,
  (v) => {
    state.period = v
    for (const b of modeSeg.buttons) b.disabled = v === 'thesis'
    render()
  },
)
const modeSeg = segmented(Object.entries(MODES), state.mode, (v) => {
  state.mode = v
  render()
})

function render() {
  const tiles = []
  gridEl.replaceChildren()
  let group = null
  for (const ind of data.indicators) {
    if (ind.group !== group) {
      group = ind.group
      gridEl.append(el('h2', { class: 'group', text: group }))
    }
    const t = tile(ind)
    tiles.push(t)
    gridEl.append(t.node)
  }
  const counts = Object.fromEntries(
    VERDICT_ORDER.map((v) => [v, tiles.filter((t) => t.verdict === v).length]),
  )
  summaryEl.replaceChildren(
    ...VERDICT_ORDER.filter((v) => counts[v]).map((v) =>
      el(
        'span',
        { class: 'key' },
        swatch(v),
        `${state.period === 'thesis' && v !== 'nodata' ? THESIS_WORDS[v] : VERDICTS[v]}: `,
        el('strong', { text: String(counts[v]) }),
      ),
    ),
  )
  if (state.period !== 'thesis') {
    const comparable = tiles.filter((t) => t.comparable).length
    const differs = tiles.filter((t) => t.differs).length
    summaryEl.append(
      el(
        'span',
        {},
        'Не совпадает с работой 2016: ',
        el('strong', { text: `${differs} из ${comparable}` }),
      ),
    )
  }
}

root.append(
  nav('a.html'),
  el('h1', {
    text: `${data.indicators.length} показателей экономики Казахстана против цены нефти`,
  }),
  el('p', {
    class: 'lede',
    text: 'Каждая карточка — показатель из работы 2016 года. Цвет — насколько тесно он следует за ценой Brent в ту сторону, которую ожидает литература; точки — годы. Переключите период и метод: сила связи меняется.',
  }),
  el('div', { class: 'controls' }, periodSeg, modeSeg),
  summaryEl,
  gridEl,
  caption(),
  sourcesList(data),
  tableTwin(data),
)
render()
