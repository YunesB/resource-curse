/*
 * Redesign prototypes: one chart that changes state as the reader scrolls.
 * Brent and the tenge over time (two panels, one shared year axis), then the
 * years collapse into a scatter «Brent × тенге» and the link is measured.
 * Layouts (a/b/c) only style it and decide where the text goes.
 */
import '@fontsource-variable/geologica/full.css'
import '@fontsource-variable/golos-text/index.css'
import { scaleLinear } from 'd3-scale'
import { curveCatmullRom, line } from 'd3-shape'
import raw from '../../src/shared/data/resource-curse.json'
import './engine.css'

const NS = 'http://www.w3.org/2000/svg'
const byId = (id) => raw.indicators.find((i) => i.id === id)
const kztInd = byId('kzt')

export const RULE = raw.rule
export const SOURCES = raw.sources

export const POINTS = Array.from({ length: 20 }, (_, i) => {
  const year = 2006 + i
  return {
    year,
    brent: raw.brent[year],
    kzt: kztInd.series.KAZ[year],
    p1: year <= 2016,
    p2: year >= 2016,
  }
})
const at = (year) => POINTS.find((p) => p.year === year)

const formatters = new Map()
export function fmt(v, digits = 0) {
  if (!formatters.has(digits)) {
    formatters.set(
      digits,
      new Intl.NumberFormat('ru-RU', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }),
    )
  }
  return formatters.get(digits).format(v).replace('-', '−')
}
export const fmtSigned = (v, digits = 2) => (v > 0 ? '+' : '') + fmt(v, digits)

function fit(pts) {
  const n = pts.length
  const mx = pts.reduce((s, p) => s + p.brent, 0) / n
  const my = pts.reduce((s, p) => s + p.kzt, 0) / n
  let sxy = 0
  let sxx = 0
  let syy = 0
  for (const p of pts) {
    const dx = p.brent - mx
    const dy = p.kzt - my
    sxy += dx * dy
    sxx += dx * dx
    syy += dy * dy
  }
  const slope = sxy / sxx
  return { r: sxy / Math.sqrt(sxx * syy), slope, intercept: my - slope * mx, n }
}

export const STRENGTH = {
  strong: 'сильная связь',
  moderate: 'умеренная связь',
  weak: 'слабая связь',
}

export const PERIODS = Object.fromEntries(
  ['p1', 'p2'].map((id) => {
    const pts = POINTS.filter((p) => p[id])
    const f = fit(pts)
    const sign = kztInd.sign[id]
    const aligned = f.r * sign
    const strength =
      aligned >= RULE.strong ? 'strong' : aligned >= RULE.moderate ? 'moderate' : 'weak'
    const label = `${pts[0].year}–${pts.at(-1).year}`
    return [id, { id, label, pts, sign, aligned, strength, ...f }]
  }),
)

const fuel = byId('fuel').series.KAZ
const manuf = byId('manuf').series.KAZ
export const FACTS = {
  b2014: at(2014).brent,
  b2016: at(2016).brent,
  k2013: at(2013).kzt,
  k2016: at(2016).kzt,
}

export const FIGURES = [
  {
    value: `${fmt(fuel[2025])}%`,
    text: 'товарного экспорта в 2025 году — топливо',
    sub: `в 2014-м было ${fmt(fuel[2014])}%`,
    src: 'Всемирный банк',
  },
  {
    value: `×${fmt(FACTS.k2016 / FACTS.k2013, 2)}`,
    text: 'подорожал доллар в тенге с 2013 по 2016 год',
    sub: `${fmt(FACTS.k2013)} → ${fmt(FACTS.k2016)} ₸`,
    src: 'Всемирный банк',
  },
  {
    value: `${fmt(manuf[2025], 1)}%`,
    text: 'ВВП дают обрабатывающие отрасли',
    sub: `в 2006-м было ${fmt(manuf[2006], 1)}% — почти не сдвинулось`,
    src: 'Всемирный банк',
  },
  {
    value: '> 8%',
    text: 'ВВП — дефицит бюджета без нефти',
    sub: 'его закрывают переводы из Нацфонда',
    src: 'МВФ, 2025',
  },
]

/* ---------- chart ---------- */

const STATES = {
  blank: { mode: 'time', panels: 'brent', brent: 0, kzt: 0 },
  hero: { mode: 'time', panels: 'brent', brent: 1, kzt: 0, axes: false },
  brent: {
    mode: 'time',
    panels: 'brent',
    brent: 1,
    kzt: 0,
    callouts: [
      ['brent', 2014],
      ['brent', 2016],
    ],
  },
  kzt: {
    mode: 'time',
    panels: 'both',
    brent: 1,
    kzt: 1,
    callouts: [
      ['kzt', 2013],
      ['kzt', 2016],
    ],
  },
  figures: { mode: 'time', panels: 'both', brent: 1, kzt: 1, dim: true },
  scatter: { mode: 'scatter' },
  p1: { mode: 'scatter', emph: 'p1' },
  p2: { mode: 'scatter', emph: 'p2' },
}

const READOUT_W = 260
const READOUT_ABOVE = 186
const LABELLED = new Set([2006, 2008, 2014, 2016, 2020, 2022, 2025])

const DESCRIBE = {
  blank: 'График цены нефти и курса тенге',
  hero: 'Цена нефти Brent по годам, 2006–2025',
  brent: 'Цена нефти Brent по годам, 2006–2025',
  kzt: 'Цена нефти и курс тенге по годам, две панели с общей шкалой лет',
  figures: 'Цена нефти и курс тенге по годам',
  scatter: 'Точечная диаграмма: каждый год — точка, по горизонтали цена нефти, по вертикали курс',
  p1: 'Точечная диаграмма, выделены 2006–2016 годы',
  p2: 'Точечная диаграмма, выделены 2016–2025 годы',
}

function s(tag, attrs = {}, parent) {
  const node = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v)
  if (parent) parent.append(node)
  return node
}
const move = (node, x, y) => {
  node.style.transform = `translate(${x}px, ${y}px)`
}
const setD = (node, d) => {
  node.style.d = `path("${d}")`
  node.setAttribute('d', d)
}

/** A hand-drawn loop around a point: one and a bit turns, slightly wobbly. */
function pencilLoop(cx, cy, rx, ry, seed) {
  let n = seed
  const rnd = () => {
    n = (n * 9301 + 49297) % 233280
    return n / 233280
  }
  const pts = []
  const steps = 26
  for (let i = 0; i <= steps; i++) {
    const a = -0.9 + (i / steps) * Math.PI * 2.2
    const k = 1 + (rnd() - 0.5) * 0.14 + i * 0.005
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k])
  }
  return line().curve(curveCatmullRom)(pts)
}

export function createChart(root, opts = {}) {
  const style = opts.callout ?? 'label'
  const marginOf = opts.margin ?? (() => ({ t: 40, r: 24, b: 48, l: 56 }))

  root.classList.add('sc')
  const svg = s('svg', { class: 'sc-svg', role: 'img' }, root)
  const gGrid = s('g', { class: 'sc-axes' }, svg)
  const yBrentAxis = s('g', {}, gGrid)
  const yKztAxis = s('g', {}, gGrid)
  const xTimeAxis = s('g', {}, gGrid)
  const xBrentAxis = s('g', {}, gGrid)
  const titles = {
    brent: s('text', { class: 'sc-title' }, svg),
    kzt: s('text', { class: 'sc-title' }, svg),
    x: s('text', { class: 'sc-title', 'text-anchor': 'end' }, svg),
  }
  titles.brent.textContent = 'Brent, $ за баррель'
  titles.kzt.textContent = 'Тенге за доллар'
  titles.x.textContent = 'Brent, $ за баррель →'

  const traj = s('path', { class: 'sc-traj' }, svg)
  const trend = s('path', { class: 'sc-trend' }, svg)
  const brentPath = s('path', { class: 'sc-line sc-brent' }, svg)
  const kztPath = s('path', { class: 'sc-line sc-kzt' }, svg)
  const gDots = s('g', {}, svg)
  const gCallouts = s('g', {}, svg)

  const dots = POINTS.map((p) => {
    const g = s('g', { class: 'sc-dot' }, gDots)
    const v = s('circle', { class: 'v', r: 3 }, g)
    const label = s('text', { class: 'sc-dotlabel', x: 9, y: -8 }, g)
    label.textContent = p.year
    const hit = s('circle', { class: 'sc-hit', r: 13 }, g)
    hit.addEventListener('pointerenter', () => showTip(p, g))
    hit.addEventListener('pointerleave', hideTip)
    return { p, g, v }
  })

  const tip = document.createElement('div')
  tip.className = 'sc-tip'
  tip.hidden = true
  root.append(tip)

  const readout = document.createElement('div')
  readout.className = 'sc-r'
  readout.hidden = true
  root.append(readout)

  let state = 'blank'
  let W = 0
  let H = 0
  let drawn = false
  let geo = null

  function showTip(p, g) {
    tip.hidden = false
    tip.innerHTML = `<b>${p.year}</b><span>Brent $${fmt(p.brent, 1)}</span><span>${fmt(p.kzt)} ₸ за $</span>`
    const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(g.style.transform)
    if (!m) return
    const x = Number(m[1])
    const y = Number(m[2])
    tip.style.left = `${Math.min(x + 14, W - 150)}px`
    tip.style.top = `${Math.max(y - 64, 0)}px`
  }
  function hideTip() {
    tip.hidden = true
  }

  function geometry(st) {
    const m = { ...marginOf(W, H) }
    // the scatter keeps room for the link-strength readout: beside it when wide, above when narrow
    const side = W >= 760
    if (st.mode === 'scatter') {
      if (side) m.r += READOUT_W + 28
      else m.t += READOUT_ABOVE
    }
    const x0 = m.l
    const x1 = W - m.r
    const y0 = m.t
    const y1 = H - m.b
    const gap = 64
    const split = y0 + (y1 - y0 - gap) * 0.42
    const both = st.panels === 'both'
    const time = st.mode === 'time'
    const brentRange = both ? [split, y0] : [y1, y0]
    const kztRange = time ? [y1, split + gap] : [y1, y0]
    return {
      m,
      side,
      x0,
      x1,
      y0,
      y1,
      split,
      gap,
      time,
      both,
      xTime: scaleLinear([2006, 2025], [x0, x1]),
      xBrent: scaleLinear([30, 120], [x0, x1]),
      yBrent: scaleLinear([0, 120], brentRange),
      yKzt: scaleLinear([100, 550], kztRange),
    }
  }

  function ticks(group, values, place, label, orient) {
    const keep = new Set()
    for (const v of values) {
      const key = String(v)
      keep.add(key)
      let t = group.querySelector(`[data-v="${key}"]`)
      if (!t) {
        t = s('g', { 'data-v': key, class: 'sc-tick' }, group)
        if (orient === 'y') {
          s('line', { class: 'sc-grid', x1: 0, y1: 0, y2: 0 }, t)
          s('text', { class: 'sc-ticklabel', x: -10, dy: '0.32em', 'text-anchor': 'end' }, t)
        } else {
          s('text', { class: 'sc-ticklabel', y: 20, 'text-anchor': 'middle' }, t)
        }
      }
      t.lastChild.textContent = label(v)
      if (orient === 'y') {
        move(t, geo.x0, place(v))
        t.firstChild.setAttribute('x2', geo.x1 - geo.x0)
      } else {
        move(t, place(v), geo.y1)
      }
    }
    for (const t of [...group.children]) if (!keep.has(t.dataset.v)) t.remove()
  }

  function callouts(st) {
    gCallouts.replaceChildren()
    if (!st.callouts) return
    st.callouts.forEach(([series, year], i) => {
      const p = at(year)
      const x = geo.xTime(year)
      const y = series === 'brent' ? geo.yBrent(p.brent) : geo.yKzt(p.kzt)
      const text = series === 'brent' ? `${year}: $${fmt(p.brent)}` : `${year}: ${fmt(p.kzt)} ₸`
      const g = s('g', { class: `sc-callout sc-callout--${style} is-${series}` }, gCallouts)
      move(g, x, y)
      const below =
        style === 'pencil'
          ? series === 'brent' && year === 2016
          : series === 'kzt'
            ? year === 2013
            : year === 2016
      const ty = below ? 30 : -18
      if (style === 'ring') {
        s('circle', { class: 'ring', r: 15 }, g)
        s('circle', { class: 'pin', r: 4 }, g)
        const t = s('text', { class: 'big', x: 0, y: below ? 46 : -26, 'text-anchor': 'middle' }, g)
        t.textContent = text
      } else if (style === 'pencil') {
        s('path', { class: 'sc-pencil', d: pencilLoop(0, 0, 17, 13, 7 + i * 13), pathLength: 1 }, g)
        const t = s('text', { class: 'note', x: 22, y: below ? 32 : -20 }, g)
        t.textContent = text
      } else {
        s('circle', { class: 'pin', r: 4.5 }, g)
        const t = s('text', { class: 'lbl', x: 0, y: ty, 'text-anchor': 'middle' }, g)
        t.textContent = text
      }
    })
  }

  function render() {
    if (!W || !H) return
    const st = STATES[state]
    geo = geometry(st)
    const { xTime, xBrent, yBrent, yKzt, time } = geo
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
    svg.setAttribute('aria-label', DESCRIBE[state])
    root.classList.toggle('is-dim', Boolean(st.dim))
    root.dataset.state = state

    const axes = st.axes !== false
    const showBrent = time && st.brent > 0
    const showKzt = !time || st.kzt > 0

    ticks(yBrentAxis, [0, 40, 80, 120], yBrent, (v) => `$${v}`, 'y')
    ticks(yKztAxis, [200, 300, 400, 500], yKzt, (v) => fmt(v), 'y')
    ticks(xTimeAxis, [2006, 2010, 2015, 2020, 2025], xTime, String, 'x')
    ticks(xBrentAxis, [40, 60, 80, 100, 120], xBrent, (v) => `$${v}`, 'x')
    yBrentAxis.style.opacity = axes && showBrent ? 1 : 0
    yKztAxis.style.opacity = axes && showKzt ? 1 : 0
    xTimeAxis.style.opacity = axes && time ? 1 : 0
    xBrentAxis.style.opacity = axes && !time ? 1 : 0

    move(titles.brent, 8, (geo.both ? geo.y0 : geo.y0) - 18)
    titles.brent.style.opacity = axes && showBrent ? 1 : 0
    move(titles.kzt, 8, (time ? geo.split + geo.gap : geo.y0) - 18)
    titles.kzt.style.opacity = axes && showKzt ? 1 : 0
    move(titles.x, geo.x1, geo.y1 + 40)
    titles.x.style.opacity = axes && !time ? 1 : 0

    const brentLine = line()
      .x((p) => xTime(p.year))
      .y((p) => yBrent(p.brent))(POINTS)
    setD(brentPath, brentLine)
    brentPath.style.opacity = showBrent ? 1 : 0
    if (showBrent && !drawn) {
      drawn = true
      const len = brentPath.getTotalLength()
      brentPath.style.transition = 'none'
      brentPath.style.strokeDasharray = `${len}`
      brentPath.style.strokeDashoffset = `${len}`
      brentPath.getBoundingClientRect()
      brentPath.style.transition = ''
      brentPath.classList.add('is-drawing')
      brentPath.style.strokeDashoffset = '0'
      brentPath.addEventListener(
        'transitionend',
        () => {
          brentPath.classList.remove('is-drawing')
          brentPath.style.strokeDasharray = ''
          brentPath.style.strokeDashoffset = ''
        },
        { once: true },
      )
    }

    setD(
      kztPath,
      line()
        .x((p) => xTime(p.year))
        .y((p) => yKzt(p.kzt))(POINTS),
    )
    kztPath.style.opacity = time && st.kzt > 0 ? 1 : 0

    for (const d of dots) {
      const x = time ? xTime(d.p.year) : xBrent(d.p.brent)
      move(d.g, x, yKzt(d.p.kzt))
      d.v.style.r = time ? '2.5px' : '6px'
      d.g.style.opacity = showKzt ? 1 : 0
      d.g.classList.toggle('is-off', !showKzt)
      d.g.classList.toggle('has-label', !time && LABELLED.has(d.p.year))
      d.g.classList.toggle('is-emph', Boolean(st.emph) && d.p[st.emph])
      d.g.classList.toggle('is-muted', Boolean(st.emph) && !d.p[st.emph])
    }

    setD(
      traj,
      line()
        .x((p) => xBrent(p.brent))
        .y((p) => yKzt(p.kzt))(POINTS),
    )
    traj.style.opacity = time ? 0 : st.emph ? 0.25 : 0.6

    if (st.emph) {
      const per = PERIODS[st.emph]
      const xs = per.pts.map((p) => p.brent)
      const a = Math.min(...xs)
      const b = Math.max(...xs)
      const y = (x) => per.intercept + per.slope * x
      setD(trend, `M${xBrent(a)},${yKzt(y(a))}L${xBrent(b)},${yKzt(y(b))}`)
      trend.style.opacity = 1
    } else {
      trend.style.opacity = 0
    }

    callouts(st)
    renderReadout(st)
  }

  function renderReadout(st) {
    if (st.mode !== 'scatter') {
      readout.hidden = true
      return
    }
    readout.style.left = `${geo.side ? geo.x1 + 28 : geo.x0}px`
    readout.style.top = `${geo.side ? geo.y0 : geo.y0 - READOUT_ABOVE}px`
    if (!st.emph) {
      readout.hidden = false
      readout.innerHTML = `
        <div class="sc-r-head"><span class="sc-r-val">r</span><span class="sc-r-per">коэффициент корреляции</span></div>
        <p class="sc-r-word">Насколько точки ложатся на одну прямую: 0 — никак, ±1 — точно. Знак говорит, в какую сторону наклон.</p>`
      return
    }
    const per = PERIODS[st.emph]
    const against = per.aligned < 0
    const word = against
      ? 'знак против ожидаемого'
      : `${STRENGTH[per.strength]} в ожидаемую сторону`
    const pos = Math.max(0, Math.min(1, per.aligned)) * 100
    readout.hidden = false
    readout.innerHTML = `
      <div class="sc-r-head"><span class="sc-r-val">r = ${fmtSigned(per.r)}</span><span class="sc-r-per">${per.label}, ${per.n} лет</span></div>
      <div class="sc-r-bar" aria-hidden="true">
        <span class="b weak" style="width:${RULE.moderate * 100}%"></span><span class="b moderate" style="width:${(RULE.strong - RULE.moderate) * 100}%"></span><span class="b strong" style="width:${(1 - RULE.strong) * 100}%"></span>
        <i class="mark${against ? ' is-against' : ''}" style="left:${pos}%"></i>
      </div>
      <div class="sc-r-scale" aria-hidden="true"><span style="left:0">0</span><span style="left:${RULE.moderate * 100}%">${fmt(RULE.moderate, 1)}</span><span style="left:${RULE.strong * 100}%">${fmt(RULE.strong, 1)}</span><span style="left:100%">1</span></div>
      <p class="sc-r-word">${word}</p>`
  }

  const ro = new ResizeObserver(() => {
    W = root.clientWidth
    H = root.clientHeight
    render()
  })
  ro.observe(root)

  return {
    setState(next) {
      if (!STATES[next] || next === state) return
      state = next
      hideTip()
      render()
    },
    get state() {
      return state
    },
  }
}

/** Calls onEnter(step) when a step crosses the line at `offset` of the viewport height. */
export function scrolly(steps, onEnter, offset = 0.55) {
  const top = Math.round(offset * 100)
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting) onEnter(e.target)
    },
    { rootMargin: `-${top}% 0px -${99 - top}% 0px` },
  )
  for (const step of steps) io.observe(step)
}
