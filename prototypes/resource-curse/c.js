import {
  MODES,
  RULE,
  VERDICTS,
  assess,
  caption,
  el,
  fmtR,
  hideTip,
  loadData,
  nYears,
  nav,
  segmented,
  showTip,
  sourcesList,
  svg,
  tableTwin,
} from './shared.js'

const data = await loadData()
const root = document.getElementById('root')
const state = { mode: 'changes' }

const TOP = 30
const BOTTOM = 30

const panel = el('div', { class: 'panel' })
const summary = el('div', { class: 'summary', 'aria-live': 'polite' })
const missing = el('p', { class: 'missing' })

const short = { strong: 'сильная', moderate: 'умеренная', weak: 'слабая', nodata: '—' }

function render() {
  const width = panel.clientWidth - 40 || 900
  const narrow = width < 560
  // Narrow screens: the label sits above its dumbbell and the plot takes the full width
  const ROW = narrow ? 48 : 34
  const labelW = narrow ? 0 : 200
  const rightW = narrow ? 0 : 130
  const plotL = labelW
  const plotR = width - rightW - 8
  const sx = (v) => plotL + ((v + 1) / 2) * (plotR - plotL)

  const rows = data.indicators
    .map((ind) => ({
      ind,
      a1: assess(data, ind, state.mode, 'p1'),
      a2: assess(data, ind, state.mode, 'p2'),
    }))
    .filter((r) => r.a1.aligned != null || r.a2.aligned != null)
    .sort((x, y) => (y.a2.aligned ?? -2) - (x.a2.aligned ?? -2))

  const absent = data.indicators.filter((ind) => !rows.some((r) => r.ind === ind))
  const height = TOP + rows.length * ROW + BOTTOM
  const s = svg('svg', {
    viewBox: `0 0 ${width} ${height}`,
    role: 'img',
    'aria-label': 'Связь показателей с нефтью в двух периодах',
  })

  // Verdict zones, as faint washes of the verdict ramp
  const zones = [
    [-1, RULE.moderate, narrow ? 'слабая' : 'слабая связь', null],
    [RULE.moderate, RULE.strong, 'умеренная', 'var(--v-moderate)'],
    [RULE.strong, 1, narrow ? 'сильная' : 'сильная связь', 'var(--v-strong)'],
  ]
  for (const [a, b, label, fill] of zones) {
    if (fill) {
      s.append(
        svg('rect', {
          x: sx(a),
          y: TOP - 6,
          width: sx(b) - sx(a),
          height: rows.length * ROW + 6,
          fill,
          'fill-opacity': 0.09,
        }),
      )
    }
    // On a phone the moderate band is narrow: pin the last label to the right edge so they don't touch
    const atEnd = narrow && b === 1
    const t = svg('text', {
      x: atEnd ? sx(1) : (sx(a) + sx(b)) / 2,
      y: TOP - 12,
      'text-anchor': atEnd ? 'end' : 'middle',
      'font-size': narrow ? 10.5 : 12,
      fill: 'var(--ink-2)',
    })
    t.textContent = label
    s.append(t)
  }

  // Axis
  const axisY = TOP + rows.length * ROW
  const ticks = [
    [-1, '−1'],
    [-0.5, '−0,5'],
    [0, '0'],
    [0.5, '0,5'],
    [1, '1'],
  ]
  for (const [v, tick] of ticks) {
    s.append(
      svg('line', {
        x1: sx(v),
        x2: sx(v),
        y1: TOP - 6,
        y2: axisY,
        stroke: v === 0 ? 'var(--axis)' : 'var(--rule)',
        'stroke-width': 1,
      }),
    )
    const t = svg('text', {
      x: sx(v),
      y: axisY + 18,
      'text-anchor': 'middle',
      'font-size': 11,
      fill: 'var(--ink-2)',
      'font-variant-numeric': 'tabular-nums',
    })
    t.textContent = tick
    s.append(t)
  }

  rows.forEach((r, i) => {
    const y = TOP + i * ROW + ROW / 2 + (narrow ? 8 : 0)
    const g = svg('g', {
      tabindex: '0',
      role: 'img',
      'aria-label': `${r.ind.label}: ${fmtR(r.a1.aligned)} → ${fmtR(r.a2.aligned)}`,
    })
    const label = svg('text', {
      x: 0,
      y: narrow ? y - 13 : y + 4,
      'font-size': narrow ? 12.5 : 14,
      fill: 'var(--ink)',
    })
    label.textContent = r.ind.label
    g.append(label)

    if (r.a1.aligned != null && r.a2.aligned != null) {
      g.append(
        svg('line', {
          x1: sx(r.a1.aligned),
          x2: sx(r.a2.aligned),
          y1: y,
          y2: y,
          stroke: 'var(--ink-2)',
          'stroke-opacity': 0.55,
          'stroke-width': 2,
          'stroke-linecap': 'round',
        }),
      )
    }
    if (r.a1.aligned != null) {
      g.append(
        svg('circle', {
          cx: sx(r.a1.aligned),
          cy: y,
          r: 5,
          fill: 'var(--dot-before)',
          stroke: 'var(--raised)',
          'stroke-width': 2,
        }),
      )
    }
    if (r.a2.aligned != null) {
      g.append(
        svg('circle', {
          cx: sx(r.a2.aligned),
          cy: y,
          r: 6,
          fill: 'var(--dot-after)',
          stroke: 'var(--raised)',
          'stroke-width': 2,
        }),
      )
    }
    if (!narrow) {
      const t = svg('text', {
        x: width,
        y: y + 4,
        'text-anchor': 'end',
        'font-size': 12,
        fill: 'var(--ink-2)',
      })
      t.textContent = `${short[r.a1.verdict]} → ${short[r.a2.verdict]}`
      g.append(t)
    }

    const hit = svg('rect', { x: 0, y: TOP + i * ROW, width, height: ROW, fill: 'transparent' })
    g.prepend(hit)
    const line = (a) =>
      a.aligned == null
        ? r.ind.transform
          ? `${nYears(a.n)}, мало`
          : 'нет ряда'
        : `${VERDICTS[a.verdict]}, ${nYears(a.n)}`
    const show = (evt) =>
      showTip(evt, r.ind.label, [
        [fmtR(r.a1.aligned), `2006–2016 · ${line(r.a1)}`],
        [fmtR(r.a2.aligned), `2016–2025 · ${line(r.a2)}`],
      ])
    g.addEventListener('pointermove', show)
    g.addEventListener('focus', show)
    g.addEventListener('pointerleave', hideTip)
    g.addEventListener('blur', hideTip)
    s.append(g)
  })

  panel.replaceChildren(s)

  const both = rows.filter((r) => r.a1.aligned != null && r.a2.aligned != null)
  const weaker = both.filter((r) => r.a2.aligned < r.a1.aligned - 0.1).length
  const stronger = both.filter((r) => r.a2.aligned > r.a1.aligned + 0.1).length
  summary.replaceChildren(
    el(
      'span',
      { class: 'lg' },
      el('span', { class: 'dot before', 'aria-hidden': 'true' }),
      '2006–2016',
    ),
    el(
      'span',
      { class: 'lg' },
      el('span', { class: 'dot after', 'aria-hidden': 'true' }),
      '2016–2025',
    ),
    el(
      'span',
      {},
      'Связь ослабла у ',
      el('strong', { text: String(weaker) }),
      ', усилилась у ',
      el('strong', { text: String(stronger) }),
      ` из ${both.length}`,
    ),
  )
  missing.textContent = absent.length
    ? `Нет ряда или мало лет в обоих периодах: ${absent.map((i) => i.label).join(', ')}.`
    : ''
}

const modeSeg = segmented(Object.entries(MODES), state.mode, (v) => {
  state.mode = v
  render()
})

root.append(
  nav('c.html'),
  el('h1', { text: 'Связь показателей с нефтью: первое десятилетие и второе' }),
  el('p', {
    class: 'lede',
    text: 'Правее — теснее показатель следует за ценой Brent в ту сторону, которую ожидает литература. Левее нуля — движется наоборот. Светлая точка — 2006–2016, тёмная — 2016–2025.',
  }),
  el('div', { class: 'controls' }, modeSeg),
  summary,
  panel,
  missing,
  caption(),
  sourcesList(data),
  tableTwin(data),
)
render()
let lastWidth = panel.clientWidth
new ResizeObserver(() => {
  if (panel.clientWidth === lastWidth) return
  lastWidth = panel.clientWidth
  render()
}).observe(panel)
