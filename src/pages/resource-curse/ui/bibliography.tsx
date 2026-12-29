import { useEffect, useLayoutEffect, useState } from 'react'
import {
  CARD_INDICATORS,
  GOVERNANCE_PAIRS,
  SOURCES,
  source,
  sourceAnchor,
} from '@/entities/resource-curse'
import { plural } from '@/shared/lib/format'
import { META_ANALYSIS } from '@/widgets/channels-diagram'
import { CHAPTERS, STEPS } from '../model/chapters'
import './bibliography.css'

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0301\u0308]/g, '')
    .normalize('NFC')
}

// Chapter two names some authors in Russian, including the genitive «Майкла Росса».
const authorNames: Record<string, string> = {
  Sachs: 'Сакс Сакса',
  Warner: 'Уорнер Уорнера',
  Ross: 'Майкл Росс Майкла Росса',
  Haber: 'Хабер Хабера',
  Menaldo: 'Менальдо',
}

// A reader may know the chapter's Russian term but only see an English title in the list.
const eiti = 'ИПДО Инициатива прозрачности добывающих отраслей отчётность'
const topics: Record<string, string> = {
  ti2025: 'ИВК Индекс восприятия коррупции',
  wgi2026: [
    'Госуправление работа власти',
    ...GOVERNANCE_PAIRS.flatMap((pair) => pair.indicators.map((i) => i.label)),
  ].join(' '),
  wgi_faq: 'Госуправление работа власти методика',
  eiti_delay: eiti,
  eiti2025: eiti,
  state_budget2023: 'ИПН',
  state_budget2025: 'ИПН',
  poelhekke_vdp2013: 'ПИИ',
  vap2025: 'Высшая аудиторская палата Нацфонд',
  stat_oil2025: 'Бюро национальной статистики',
  nbk_float2015: 'Национальный банк',
  nbk_oil2025: 'Нацбанк Национальный банк НБК',
  budget2025: 'Нацфонд',
  wdi_tax: 'Всемирный банк',
  wdi_fuel: 'Всемирный банк',
  havranek2016: 'Ресурсное проклятие метаанализ',
}

// Keep the order of first mention, including the indicator cards in chapter three.
const byChapter = CHAPTERS.map((chapter) => ({
  ...chapter,
  ids: new Set(
    STEPS.filter((step) => step.chapter === chapter.id).flatMap((step) => [
      ...(step.works ?? []),
      ...(step.chapter === 'indicators' ? CARD_INDICATORS.flatMap((i) => i.refs) : []),
    ]),
  ),
}))
const works = [...new Set(byChapter.flatMap((c) => [...c.ids]))].map((id, index) => {
  const s = source(id)
  const aliases = s.cite.split(/\W+/).map((word) => authorNames[word])
  // The paper on corruption cited alongside the CPI is not the source of the index.
  const indicators = CARD_INDICATORS.filter((i) => i.id !== 'cpi' && i.refs.includes(id)).map(
    (i) => i.label,
  )
  const theory = STEPS.flatMap((step) =>
    step.chapter === 'theory' && step.works?.includes(id) ? [step.kicker, step.title] : [],
  )
  return {
    ...s,
    id,
    anchor: sourceAnchor(id),
    number: String(index + 1).padStart(2, '0'),
    search: normalize(
      [
        s.cite,
        ...aliases,
        s.title,
        s.year,
        s.venue,
        s.claim,
        topics[id],
        ...indicators,
        ...theory,
      ].join(' '),
    ),
  }
})
// Compare «голландская болезнь» with «голландской болезни» and «коррупция» with «коррупцией».
// Keep abbreviations, short words and already abbreviated searches intact.
function searchTerm(word: string) {
  const stem = word.replace(
    /(?:ого|его|ому|ему|ыми|ими|ами|ями|ая|яя|ое|ее|ые|ие|ый|ий|ой|ей|ую|юю|ом|ем|ов|ев|ам|ям|ах|ях|ых|их|ью|[аеиоуыьюя])$/,
    '',
  )
  return stem.length >= 4 ? stem : word
}

// Match a surname as a word, so “Ross” doesn't also find “cross-country”.
const surnames = new Set(Object.keys(authorNames).map(normalize))
function matchesTerm(text: string, term: string) {
  return surnames.has(term) ? text.split(/[^a-z]+/).includes(term) : text.includes(term)
}

const total = Object.keys(SOURCES).length
const extra = total - works.length
const preview = 6
function selectedWork() {
  const anchor = location.hash.slice(1)
  return works.some((w) => w.anchor === anchor) ? { anchor } : null
}

export function Bibliography() {
  const [query, setQuery] = useState('')
  const [chapter, setChapter] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [target, setTarget] = useState<ReturnType<typeof selectedWork>>(null)

  function reset() {
    setQuery('')
    setChapter('')
  }

  // The link can arrive from any chapter, even while a search hides the citation.
  useEffect(() => {
    function reveal() {
      const work = selectedWork()
      if (work) {
        reset()
        setExpanded(true)
      }
      setTarget(work)
    }
    function repeat(event: MouseEvent) {
      if (
        !event.defaultPrevented &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.shiftKey &&
        event.target instanceof Element &&
        event.target.closest('a')?.hash === location.hash &&
        selectedWork()
      )
        reveal()
    }
    reveal()
    window.addEventListener('hashchange', reveal)
    document.addEventListener('click', repeat)
    return () => {
      window.removeEventListener('hashchange', reveal)
      document.removeEventListener('click', repeat)
    }
  }, [])

  useLayoutEffect(() => {
    if (!target) return
    const row = document.getElementById(target.anchor)
    const details = row?.querySelector('details')
    if (details) {
      details.open = true
      details.querySelector('summary')?.focus({ preventScroll: true })
    }
    row?.scrollIntoView({ block: 'start' })
  }, [target])

  const terms = (normalize(query).match(/[\p{L}\p{N}]+/gu) ?? []).map(searchTerm)
  const group = byChapter.find((c) => c.id === chapter)
  const matches = works.filter(
    (w) => (!group || group.ids.has(w.id)) && terms.every((term) => matchesTerm(w.search, term)),
  )
  const visible = new Set(expanded ? matches : matches.slice(0, preview))
  return (
    <section id="works" tabIndex={-1} className="rc-section" aria-labelledby="works-title">
      <h2 id="works-title" className="rc-h2 display">
        Публикации и документы
      </h2>
      <p className="rc-lede">
        В шести главах {works.length} {plural(works.length, 'источник', 'источника', 'источников')}.
        Один из них —{' '}
        <a className="link" href={`#${sourceAnchor(META_ANALYSIS.source)}`}>
          обзор из главы 2
        </a>
        . У его авторов свой список из {META_ANALYSIS.studies} работ. Откройте любую запись, чтобы
        прочитать краткий вывод и перейти к оригиналу.
      </p>
      <div className="rc-search">
        <label>
          <svg
            aria-hidden
            width="21"
            height="21"
            viewBox="0 0 21 21"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <circle cx="8.5" cy="8.5" r="6.5" />
            <path d="m13 13 6 6" />
          </svg>
          <input
            type="search"
            placeholder="Автор, название или тема"
            value={query}
            aria-label="Поиск по работам и документам"
            onChange={(e) => {
              setQuery(e.target.value)
              setExpanded(false)
            }}
          />
        </label>
        <select
          aria-label="Публикации по главам"
          value={chapter}
          onChange={(e) => {
            setChapter(e.target.value)
            setExpanded(false)
          }}
        >
          <option value="">Все главы</option>
          {byChapter.map((c, i) => (
            <option key={c.id} value={c.id}>
              {i + 1}. {c.name} · {c.ids.size}
            </option>
          ))}
        </select>
        <span role="status">
          Найдено {matches.length} из {works.length}
        </span>
      </div>
      {!matches.length && (
        <p className="rc-empty">
          Попробуйте другое слово или главу. Цены Brent и другие исходные данные ищите в разделе{' '}
          <a className="link" href="#data">
            «Данные для графиков»
          </a>
          .{' '}
          <button type="button" className="link" onClick={reset}>
            Сбросить фильтры
          </button>
        </p>
      )}
      <ol className="rc-works">
        {works.map((w) => (
          <li
            key={w.id}
            id={w.anchor}
            data-linked={w.anchor === target?.anchor || undefined}
            hidden={!visible.has(w)}
          >
            <details>
              <summary>
                <span aria-hidden className="rc-number">
                  {w.number}
                </span>
                <strong>{w.cite}</strong>
                <span className="rc-title">{w.title}</span>
                <svg
                  width="20"
                  height="20"
                  aria-hidden
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M2 10H18" />
                  <path d="M10 2V18" />
                </svg>
              </summary>
              <div className="rc-work">
                {w.venue && <p className="rc-venue">{w.venue}</p>}
                <p>{w.claim}</p>
                {w.url && (
                  <a className="link" href={w.url} target="_blank" rel="noreferrer">
                    Открыть оригинал ↗
                  </a>
                )}
              </div>
            </details>
          </li>
        ))}
      </ol>
      <div className="rc-references">
        {matches.length > preview && (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => {
              if (expanded) document.getElementById('works')?.scrollIntoView()
              setExpanded(!expanded)
            }}
          >
            {expanded ? 'Свернуть список ↑' : `Показать все (${matches.length}) ↓`}
          </button>
        )}
        <div>
          <a href="/data/resource-curse-sources.csv" className="link" download>
            Вся библиография · {total} записей · CSV ↓
          </a>
          <p>
            В файле {works.length} {plural(works.length, 'источник', 'источника', 'источников')} из
            глав и ещё {extra} {plural(extra, 'публикация', 'публикации', 'публикаций')} по теме.
          </p>
        </div>
      </div>
    </section>
  )
}
