import { scaleLinear } from 'd3-scale'
import { CHAPTERS, STEPS, STORY, chapterIndex, chapterOf } from './content.js'
import { FIGURES, POINTS, createChart, fmt, scrolly } from './engine.js'
import './a.css'

const $ = (sel) => document.querySelector(sel)
$('#title').textContent = STORY.title
$('#lede').textContent = STORY.lede

/* hero: a drill core of twenty years, youngest on top, tone = Brent */
const tone = scaleLinear([40, 75, 112], ['#efdcb6', '#c4873a', '#55300a'])
const LABELS = new Set([2025, 2022, 2020, 2016, 2014, 2008])
;[...POINTS].reverse().forEach((p, i) => {
  const layer = document.createElement('div')
  layer.className = 'a-layer'
  layer.style.background = tone(p.brent)
  layer.style.animationDelay = `${120 + i * 45}ms`
  if (LABELS.has(p.year)) {
    const label = document.createElement('span')
    label.className = 'a-layer-label'
    label.innerHTML = `<b>${p.year}</b> $${fmt(p.brent)}`
    layer.append(label)
  }
  $('#core').append(layer)
})

/* the chapter strata on the left */
const strata = CHAPTERS.map((c, i) => {
  const row = document.createElement('div')
  row.className = `a-stratum${c.shown ? ' is-shown' : ''}`
  row.innerHTML = `<span class="band"></span><span class="name"><b>${i + 1}</b> ${c.name}</span>`
  if (!c.shown) row.title = 'В прототипе этой главы нет'
  $('#strata').append(row)
  return row
})

/* steps */
let prev = null
for (const step of STEPS) {
  const art = document.createElement('article')
  art.className = 'a-step'
  art.dataset.state = step.state
  art.dataset.chapter = step.chapter
  let html = ''
  if (step.chapter !== prev) {
    const c = chapterOf(step.chapter)
    html += `<p class="a-chapter">Глава ${chapterIndex(step.chapter) + 1} · ${c.name}</p><p class="a-chapter-q">${c.question}</p>`
    prev = step.chapter
  }
  html += `<h2>${step.title}</h2><p class="t">${step.text}</p>`
  if (step.figures) {
    html += `<div class="a-figs">${FIGURES.map(
      (f) =>
        `<div class="a-fig"><b>${f.value}</b><span>${f.text}</span><small>${f.sub} · ${f.src}</small></div>`,
    ).join('')}</div>`
  }
  if (step.notes.length) {
    html += `<p class="a-src">${step.notes.map((n) => (n.kind === 'data' ? `Данные: ${n.cite}` : `Работа: ${n.cite}`)).join(' · ')}</p>`
  }
  art.innerHTML = html
  $('#steps').append(art)
}

const chart = createChart($('#chart'), { callout: 'label' })
const steps = [...document.querySelectorAll('.a-step')]

scrolly(
  steps,
  (el) => {
    for (const s of steps) s.classList.toggle('is-active', s === el)
    chart.setState(el.dataset.state)
    const ci = chapterIndex(el.dataset.chapter)
    strata.forEach((row, i) => {
      row.classList.toggle('is-current', i === ci)
      row.classList.toggle('is-done', i < ci)
    })
    const row = strata[ci]
    $('#marker').style.transform = `translateY(${row.offsetTop + row.offsetHeight / 2}px)`
  },
  matchMedia('(max-width: 900px)').matches ? 0.8 : 0.55,
)
