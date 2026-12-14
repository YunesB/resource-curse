import { CHAPTERS, STEPS, STORY, chapterIndex, chapterOf } from './content.js'
import { FIGURES, createChart, scrolly } from './engine.js'
import './c.css'

const $ = (sel) => document.querySelector(sel)
$('#lede').textContent = STORY.lede

$('#toc').innerHTML = CHAPTERS.map(
  (c) =>
    `<li class="${c.shown ? 'is-shown' : ''}"><b>${c.name}</b> — ${c.question}${c.shown ? '' : ' <small>нет в прототипе</small>'}</li>`,
).join('')

/* margin notes are numbered in reading order and repeated at the end */
const refs = []
const refNo = (note) => {
  const key = `${note.cite}|${note.title}`
  let i = refs.findIndex((r) => r.key === key)
  if (i < 0) {
    refs.push({ key, ...note })
    i = refs.length - 1
  }
  return i + 1
}

let prev = null
for (const step of STEPS) {
  const art = document.createElement('article')
  art.className = 'c-step'
  art.dataset.state = step.state
  let body = ''
  if (step.chapter !== prev) {
    const c = chapterOf(step.chapter)
    body += `<p class="c-chapter">${chapterIndex(step.chapter) + 1}. ${c.name} <span>— ${c.question}</span></p>`
    prev = step.chapter
  }
  const nums = step.notes.map(refNo)
  body += `<h2>${step.title}</h2><p>${step.text}${nums.map((n) => `<sup>${n}</sup>`).join('')}</p>`
  if (step.figures) {
    body += `<dl class="c-figs">${FIGURES.map((f) => `<div><dt>${f.value}</dt><dd>${f.text}<small>${f.sub} · ${f.src}</small></dd></div>`).join('')}</dl>`
  }
  const notes = step.notes
    .map(
      (n, i) =>
        `<p class="c-note"><span class="n">${nums[i]}</span><b>${n.cite}</b> ${n.title}${n.claim ? `<em>${n.claim}</em>` : ''}</p>`,
    )
    .join('')
  art.innerHTML = `<div class="c-body">${body}</div><aside class="c-notes">${notes}</aside>`
  $('#steps').append(art)
}

$('#refs').innerHTML = refs
  .map(
    (r) =>
      `<li><b>${r.cite}</b>. ${r.title}${r.venue ? `. ${r.venue}` : ''}${r.url ? ` · <a href="${r.url}">ссылка</a>` : ''}</li>`,
  )
  .join('')

const narrow = matchMedia('(max-width: 900px)').matches
const chart = createChart($('#chart'), { callout: 'pencil' })
const steps = [...document.querySelectorAll('.c-step')]
scrolly(
  steps,
  (el) => {
    for (const s of steps) s.classList.toggle('is-active', s === el)
    chart.setState(el.dataset.state)
  },
  narrow ? 0.8 : 0.72,
)
