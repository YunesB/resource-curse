import { STEPS, STORY, chapterIndex, chapterOf } from './content.js'
import { FIGURES, createChart, scrolly } from './engine.js'
import './b.css'

const $ = (sel) => document.querySelector(sel)
$('#title').textContent = STORY.title
$('#lede').textContent = STORY.lede

const LEAD_CLASS = {
  brent: 'is-brent',
  kzt: 'is-kzt',
  figures: '',
  scatter: '',
  p1: 'is-kzt',
  p2: 'is-kzt',
}

for (const step of STEPS) {
  const c = chapterOf(step.chapter)
  const frame = document.createElement('section')
  frame.className = 'b-frame'
  frame.dataset.state = step.state
  let html = `<div class="b-cap">
    <p class="b-chapter">Глава ${chapterIndex(step.chapter) + 1} · ${c.name} <span>— ${c.question.toLowerCase()}</span></p>
    <p class="b-lead ${LEAD_CLASS[step.state]}">${step.lead}</p>
    <h2>${step.title}</h2>
    <p class="b-text">${step.text}</p>
  </div>`
  if (step.figures) {
    html += `<div class="b-figs">${FIGURES.map(
      (f) =>
        `<div class="b-fig"><b>${f.value}</b><span>${f.text}</span><small>${f.sub} · ${f.src}</small></div>`,
    ).join('')}</div>`
  }
  frame.innerHTML = html
  $('#frames').append(frame)
}

const frames = [...document.querySelectorAll('.b-frame')]
const bars = frames.map(() => {
  const bar = document.createElement('i')
  $('#progress').append(bar)
  return bar
})

const narrow = matchMedia('(max-width: 760px)').matches
const chart = createChart($('#chart'), {
  callout: 'ring',
  margin: (W, H) => ({
    t: Math.round(H * (narrow ? 0.4 : 0.42)),
    r: narrow ? 20 : 56,
    b: 52,
    l: narrow ? 48 : 72,
  }),
})

scrolly(frames, (el) => {
  const i = frames.indexOf(el)
  bars.forEach((bar, j) => bar.classList.toggle('is-on', j <= i))
  for (const f of frames) f.classList.toggle('is-active', f === el)
  chart.setState(el.dataset.state)
})
