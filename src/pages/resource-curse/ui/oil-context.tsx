import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { kazSeries, oilPoint, STORY_YEARS } from '@/entities/resource-curse'
import finance from '@/shared/data/finance.json'
import { formatNumber } from '@/shared/lib/format'
import { FIGURES, TIMELINE } from '../model/chapters'
import './oil-context.css'

const fuel = kazSeries('fuel')
const manufacturing = kazSeries('manuf')
const shares = [
  {
    metric: FIGURES[0],
    label: 'Топливо в товарном экспорте',
    current: fuel[2025],
    reference: fuel[2014],
    color: '#f2b967',
  },
  {
    metric: FIGURES[2],
    label: 'Обрабатывающая промышленность в ВВП',
    current: manufacturing[2025],
    reference: manufacturing[2006],
    color: '#82c1ff',
  },
  {
    metric: FIGURES[3],
    label: 'Трансферты Нацфонда в доходах республиканского бюджета',
    current: finance.revenue[2025].fund_share_pct,
    reference: finance.revenue[2024].fund_share_pct,
    color: '#77dbc0',
  },
]

export function OilStructure() {
  return (
    <div className="oilctx">
      <figure className="oilctx-shares">
        <figcaption>
          Доли в 2025 году <span>0 — 100%</span>
        </figcaption>
        {shares.map(({ label, metric, current, reference, color }) => (
          <div key={label} className="oilctx-share">
            <div>
              <span>{label}</span>
              <strong className="display" style={{ color }}>
                {metric.value}
              </strong>
            </div>
            <div className="oilctx-track" aria-hidden>
              <i style={{ width: `${current}%`, color }} />
              <b style={{ left: `${reference}%` }} />
            </div>
            <div className="oilctx-ref">
              <span>{metric.sub}</span>
              <span>{metric.src}</span>
            </div>
          </div>
        ))}
      </figure>
    </div>
  )
}

const years = [...new Set(TIMELINE.map((e) => e.year))].sort((a, b) => a - b)

export function OilEvents() {
  const id = useId()
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const [selected, setSelected] = useState(0)

  function onKey(event: KeyboardEvent<HTMLButtonElement>, at: number) {
    let next: number
    switch (event.key) {
      case 'ArrowLeft':
        next = (at + years.length - 1) % years.length
        break
      case 'ArrowRight':
        next = (at + 1) % years.length
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = years.length - 1
        break
      default:
        return
    }
    event.preventDefault()
    setSelected(next)
    tabs.current[next]?.focus({ preventScroll: true })
  }

  return (
    <section className="oilctx" aria-label="События и источники">
      <div className="oilctx-dates">
        <div role="tablist" aria-label="Год события">
          {years.map((year, i) => (
            <button
              key={year}
              className="display"
              ref={(el) => {
                tabs.current[i] = el
              }}
              type="button"
              role="tab"
              id={`${id}-year-${year}`}
              aria-selected={i === selected}
              aria-controls={`${id}-events-${year}`}
              tabIndex={i === selected ? 0 : -1}
              onClick={() => setSelected(i)}
              onKeyDown={(e) => onKey(e, i)}
            >
              {year}
            </button>
          ))}
        </div>
        {years.map((year, i) => {
          const point = year <= STORY_YEARS.to ? oilPoint(year) : null
          const events = TIMELINE.filter((e) => e.year === year)
          return (
            <div
              key={year}
              id={`${id}-events-${year}`}
              role="tabpanel"
              aria-labelledby={`${id}-year-${year}`}
              hidden={i !== selected}
            >
              <ul>
                {events.map((e) => (
                  <li key={e.url}>
                    <a href={e.url} target="_blank" rel="noreferrer">
                      <span>
                        <span className="oilctx-when">{e.when}</span> {e.text}
                      </span>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                        <path d="M2 14 13 3M3 3h10v10" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                      <span className="sr-only">Открыть источник в новой вкладке</span>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="oilctx-context">
                {point ? (
                  <>
                    <span>В среднем за год</span>
                    <span>
                      Brent <b>${formatNumber(point.brent, 2)}</b>
                      <span className="sr-only"> за баррель</span>
                    </span>
                    <span>
                      Курс <b>{formatNumber(point.kzt, 2)} ₸/$</b>
                    </span>
                  </>
                ) : (
                  <span>{year} год за пределами расчётного периода</span>
                )}
              </p>
            </div>
          )
        })}
      </div>
    </section>
  )
}
