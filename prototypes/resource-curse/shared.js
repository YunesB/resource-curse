import '@fontsource-variable/geologica/full.css'
import '@fontsource-variable/golos-text/index.css'
import './shared.css'
import raw from '../../src/shared/data/resource-curse.json'

// Link strength in neutral words; whether it means a curse is for the cited works to say
export const VERDICTS = {
  strong: 'Сильная связь',
  moderate: 'Умеренная связь',
  weak: 'Слабая связь',
  nodata: 'Нет данных',
}

export const VERDICT_ORDER = ['strong', 'moderate', 'weak', 'nodata']

// The 2016 work's own verdicts, quoted in its words, placed on the same ramp
export const THESIS_LEVEL = { shows: 'strong', broad: 'moderate', none: 'weak' }
export const THESIS_WORDS = { strong: 'Показывает', moderate: 'Размыто', weak: 'Не показывает' }
export const thesisLevel = (ind) => THESIS_LEVEL[ind.thesis] ?? 'nodata'

export const SUPPORT = {
  supports: 'литература подтверждает знак',
  disputes: 'литература спорит со знаком',
  none: 'работы под знаком пока нет',
}

export const PERIODS = {
  p1: { label: '2006–2016', levels: [2006, 2016], changes: [2007, 2016] },
  p2: { label: '2016–2025', levels: [2016, 2025], changes: [2017, 2025] },
}

export const MODES = { levels: 'Уровни', changes: 'Изменения за год' }

// Thresholds on r taken in the direction the cited works expect (Cohen 1988),
// filled from the data file
export const RULE = { strong: 0, moderate: 0, minN: 0 }

export const METHODS = [
  { id: 'p1-levels', period: 'p1', mode: 'levels', short: 'Уровни', years: '2006–16' },
  { id: 'p1-changes', period: 'p1', mode: 'changes', short: 'Изменения', years: '2007–16' },
  { id: 'p2-levels', period: 'p2', mode: 'levels', short: 'Уровни', years: '2016–25' },
  { id: 'p2-changes', period: 'p2', mode: 'changes', short: 'Изменения', years: '2017–25' },
]

export async function loadData() {
  Object.assign(RULE, {
    strong: raw.rule.strong,
    moderate: raw.rule.moderate,
    minN: raw.rule.minYears,
  })
  const indicators = raw.indicators
    .filter((ind) => ind.role === 'card')
    .map((ind) => ({ ...ind, series: ind.series.KAZ ?? {} }))
  // Thesis indicators moved out of the cards: no expected sign, shown with the work that explains why
  const unsigned = raw.indicators.filter((ind) => ind.role === 'context' && ind.thesis)
  return { ...raw, indicators, unsigned }
}

export const cite = (data, ind) => ind.refs.map((id) => data.sources[id].cite).join('; ')

const byYear = (s) => {
  const out = {}
  for (const [y, v] of Object.entries(s)) out[Number(y)] = v
  return out
}

function yearOnYear(series, transform) {
  const out = {}
  for (const y of Object.keys(series).map(Number)) {
    const a = series[y - 1]
    const b = series[y]
    if (a == null || b == null) continue
    if (transform === 'dlog') {
      if (a > 0 && b > 0) out[y] = Math.log(b / a)
    } else {
      out[y] = b - a
    }
  }
  return out
}

function pearson(xs, ys) {
  const n = xs.length
  const mx = xs.reduce((s, v) => s + v, 0) / n
  const my = ys.reduce((s, v) => s + v, 0) / n
  let sxy = 0
  let sxx = 0
  let syy = 0
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my)
    sxx += (xs[i] - mx) ** 2
    syy += (ys[i] - my) ** 2
  }
  return sxy / Math.sqrt(sxx * syy)
}

export function assess(data, ind, mode, period) {
  const brent = byYear(data.brent)
  const series = byYear(ind.series)
  const [from, to] = PERIODS[period][mode]
  const xs = mode === 'levels' ? brent : yearOnYear(brent, 'dlog')
  const ys = mode === 'levels' ? series : yearOnYear(series, ind.transform)
  const points = []
  for (let y = from; y <= to; y++) {
    if (xs[y] == null || ys[y] == null) continue
    points.push({ year: y, x: xs[y], y: ys[y], brent: brent[y], value: series[y] })
  }
  const n = points.length
  if (!ind.transform || n < RULE.minN) {
    return { points, n, r: null, aligned: null, verdict: 'nodata', from, to }
  }
  const r = pearson(
    points.map((p) => p.x),
    points.map((p) => p.y),
  )
  const aligned = r * ind.sign[period]
  const verdict = aligned >= RULE.strong ? 'strong' : aligned >= RULE.moderate ? 'moderate' : 'weak'
  return { points, n, r, aligned, verdict, from, to }
}

const nf1 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })
const nf2 = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const fmtR = (r) => (r == null ? '—' : nf2.format(r).replace('-', '−'))

export function fmtValue(v, unit) {
  if (v == null) return '—'
  if (unit === 'US$') {
    const a = Math.abs(v)
    if (a >= 1e9) return `$${nf1.format(v / 1e9)} млрд`
    if (a >= 1e6) return `$${nf1.format(v / 1e6)} млн`
    return `$${nf1.format(v)}`
  }
  if (unit === '%') return `${nf1.format(v)}%`
  if (unit === '% ВВП') return `${nf1.format(v)}% ВВП`
  if (unit === 'тенге за $') return `${nf1.format(v)} ₸ за $`
  return nf1.format(v)
}

export const fmtBrent = (v) => `$${nf1.format(v)}`

export function nYears(n) {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return `${n} год`
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} года`
  return `${n} лет`
}

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v
    else if (k === 'text') node.textContent = v
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v)
    else node.setAttribute(k, v)
  }
  for (const c of children) if (c != null) node.append(c)
  return node
}

const SVG = 'http://www.w3.org/2000/svg'
export function svg(tag, attrs = {}) {
  const node = document.createElementNS(SVG, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v)
  return node
}

// One tooltip per page. Lines are [value, label] pairs; text only, never HTML.
const tip = el('div', { class: 'tip', role: 'status' })
document.body.append(tip)

export function showTip(evt, title, lines) {
  tip.replaceChildren(el('div', { class: 'l', text: title }))
  for (const [value, label] of lines) {
    tip.append(
      el(
        'div',
        {},
        el('span', { class: 'v', text: value }),
        ' ',
        el('span', { class: 'l', text: label }),
      ),
    )
  }
  const rect = evt.target.getBoundingClientRect?.()
  const x = evt.clientX ?? rect.left + rect.width / 2
  const y = evt.clientY ?? rect.top
  const w = tip.offsetWidth
  const left = Math.min(window.innerWidth - w - 8, Math.max(8, x + 14))
  tip.style.left = `${left}px`
  tip.style.top = `${Math.max(8, y - tip.offsetHeight - 12)}px`
  tip.classList.add('on')
}

export const hideTip = () => tip.classList.remove('on')

export function segmented(options, value, onChange) {
  const group = el('div', { class: 'seg', role: 'group' })
  const buttons = options.map(([id, label]) => {
    const b = el('button', { type: 'button', 'aria-pressed': String(id === value), text: label })
    b.addEventListener('click', () => {
      for (const o of buttons) o.setAttribute('aria-pressed', String(o === b))
      onChange(id)
    })
    return b
  })
  group.append(...buttons)
  group.buttons = buttons
  return group
}

export function swatch(verdict) {
  return el('span', { class: `sw ${verdict}`, 'aria-hidden': 'true' })
}

export function nav(current) {
  const links = [
    ['a.html', 'A · Карта'],
    ['b.html', 'B · Матрица методов'],
    ['c.html', 'C · Сдвиг связи'],
  ]
  return el(
    'nav',
    { class: 'eyebrow' },
    el('span', { text: 'Прототипы «Диагноз через десять лет»' }),
    ...links.map(([href, label]) =>
      el(
        'a',
        href === current ? { href, 'aria-current': 'page', text: label } : { href, text: label },
      ),
    ),
  )
}

export function caption() {
  const f = (v) => nf1.format(v)
  return el('p', {
    class: 'caption',
    text:
      `Сила связи с нефтью в сторону, которую ожидает литература: r ≥ ${f(RULE.strong)} — сильная, ${f(RULE.moderate)}–${f(RULE.strong)} — умеренная, меньше — слабая (условные пороги Коэна, 1988); меньше ${RULE.minN} лет — нет данных. ` +
      'Ожидаемый знак у каждого показателя взят из опубликованной работы — список ниже. ' +
      'На период приходится 6–11 точек: это иллюстрация, а не эконометрика. ' +
      'Данные: Всемирный банк (WDI), FRED (Brent, среднегодовая цена), Transparency International через Our World in Data. Выводы 2016 года — из магистерской работы.',
  })
}

const signWord = (s) => (s > 0 ? 'вместе с нефтью' : 'против нефти')

// Curator's list: which published work stands behind each expected sign
export function sourcesList(data) {
  const items = data.indicators.map((ind) => {
    const { p1, p2 } = ind.sign
    const sign = p1 === p2 ? signWord(p1) : `2006–2016: ${signWord(p1)}; 2016–2025: ${signWord(p2)}`
    const li = el(
      'li',
      {},
      el('strong', { text: ind.label }),
      ` — ожидается ${sign}; ${SUPPORT[ind.signSupport]}.`,
    )
    for (const id of ind.refs) {
      const s = data.sources[id]
      li.append(
        ' ',
        s.url ? el('a', { href: s.url, text: s.cite }) : el('span', { text: s.cite }),
        `: ${s.claim}.`,
      )
    }
    return li
  })
  for (const ind of data.unsigned) {
    const li = el(
      'li',
      {},
      el('strong', { text: ind.label }),
      ' — без ожидаемого знака, вынесен в контекст.',
    )
    for (const id of ind.refs) {
      const s = data.sources[id]
      li.append(' ', el('a', { href: s.url, text: s.cite }), `: ${s.claim}.`)
    }
    items.push(li)
  }
  return el(
    'details',
    { class: 'table-twin' },
    el('summary', { text: 'Откуда ожидаемые знаки: работы по каждому показателю' }),
    el('ul', { class: 'refs' }, ...items),
  )
}

export function tableTwin(data) {
  const head = [
    'Показатель',
    'Работа 2016',
    ...METHODS.map((m) => `${m.short} ${m.years}`),
    'Знак по работе',
  ]
  const rows = data.indicators.map((ind) => [
    ind.label,
    THESIS_WORDS[thesisLevel(ind)] ?? '—',
    ...METHODS.map((m) => {
      const a = assess(data, ind, m.mode, m.period)
      return a.verdict === 'nodata'
        ? `нет данных (${a.n})`
        : `${VERDICTS[a.verdict]}, r ${fmtR(a.r)}, n ${a.n}`
    }),
    cite(data, ind) || '—',
  ])
  const table = el(
    'table',
    { class: 'twin' },
    el('thead', {}, el('tr', {}, ...head.map((h) => el('th', { scope: 'col', text: h })))),
    el('tbody', {}, ...rows.map((r) => el('tr', {}, ...r.map((c) => el('td', { text: c }))))),
  )
  return el(
    'details',
    { class: 'table-twin' },
    el('summary', { text: 'Таблица: сила связи и коэффициенты' }),
    el('div', { class: 'table-scroll' }, table),
  )
}
