import { useEffect, useLayoutEffect, useState } from 'react'
import { CARD_INDICATORS, SOURCES, source, sourceAnchor } from '@/entities/resource-curse'
import { CHAPTERS, STEPS } from '../model/chapters'
import './bibliography.css'

function normalize(text: string) {
  return text.toLowerCase().replaceAll('ё', 'е')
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
  return {
    ...s,
    id,
    anchor: sourceAnchor(id),
    number: String(index + 1).padStart(2, '0'),
    search: normalize([s.cite, s.title, s.year, s.venue, s.claim].join(' ')),
  }
})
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

  const terms = normalize(query).trim().split(/\s+/)
  const group = byChapter.find((c) => c.id === chapter)
  const matches = works.filter(
    (w) => (!group || group.ids.has(w.id)) && terms.every((term) => w.search.includes(term)),
  )
  const visible = new Set(expanded ? matches : matches.slice(0, preview))
  return (
    <section id="works" tabIndex={-1} className="rc-section" aria-labelledby="works-title">
      <h2 id="works-title" className="rc-h2 display">
        Исследования и документы
      </h2>
      <p className="rc-lede">
        Здесь собраны работы и документы, на которые ссылаются главы. Откройте запись, чтобы увидеть
        ключевой вывод и ссылку на оригинал. Корреляции и долю Нацфонда в доходах бюджета рассчитал
        Керн.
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
          aria-label="Работы по главам"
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
          Попробуйте другое слово или главу.{' '}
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
        <a href="/data/resource-curse-sources.csv" className="link" download>
          Вся библиография · {Object.keys(SOURCES).length} записей · CSV ↓
        </a>
      </div>
    </section>
  )
}
