import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { kazSeries, oilPoint, STORY_YEARS } from '@/entities/resource-curse'
import finance from '@/shared/data/finance.json'
import { formatNumber } from '@/shared/lib/format'
import {
  FIGURES,
  OIL_EXPORT_SHARE,
  TIMELINE,
  OIL_TOPICS as topics,
  OIL_TOPIC_LABEL as subject,
} from '../model/chapters'
import './oil-context.css'

const fuel = kazSeries('fuel')
const manufacturing = kazSeries('manuf')
const shares = [
  {
    metric: FIGURES[0],
    label: 'Всё топливо',
    basis: 'экспорт товаров в долларах',
    oil: OIL_EXPORT_SHARE,
    current: fuel[2025],
    reference: fuel[2024],
    color: '#f2b967',
  },
  {
    metric: FIGURES[2],
    label: 'Обрабатывающая промышленность',
    basis: 'весь ВВП',
    current: manufacturing[2025],
    reference: manufacturing[2024],
    color: '#82c1ff',
  },
  {
    metric: FIGURES[3],
    label: 'Переводы из Нацфонда',
    basis: 'доходы республиканского бюджета',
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
          Доли в 2025 году <span className="oilctx-diamond">Доли в 2024 году</span>
        </figcaption>
        {shares.map(({ label, basis, metric, current, reference, color, oil }) => (
          <div key={label} className="oilctx-share">
            <div>
              <span>{label}</span>
              <strong className="display" style={{ color }}>
                {metric.value}
              </strong>
            </div>
            <div className="oilctx-track" aria-hidden>
              <i style={{ width: `${current}%`, color }}>
                {oil && <span style={{ width: `${(oil / current) * 100}%` }} />}
              </i>
              <b style={{ left: `${reference}%` }} />
            </div>
            {oil && (
              <div className="oilctx-fuel">
                <span>Нефть и конденсат {formatNumber(oil, 1)}%</span>
                <span>Прочее топливо</span>
              </div>
            )}
            <div className="oilctx-ref">
              <span className="oilctx-basis" style={{ color }}>
                100% — {basis}
              </span>
              <span className="oilctx-diamond">
                <span className="sr-only">В 2024 году </span>
                {formatNumber(reference, 1)}%
              </span>
            </div>
            <p className="oilctx-source">
              {metric.src}
              {oil && ' · БНС'}
            </p>
          </div>
        ))}
      </figure>
    </div>
  )
}

// Topics follow the order of events within each year in the source timeline.
const eventTopics: Partial<Record<number, string[]>> = {
  2025: ['Прогноз МВФ', 'Добыча', 'Нацфонд'],
  2026: ['НДС', 'ИПН'],
}

function EventDate({ when, year }: { when: string; year: number }) {
  // On narrow screens the selected tab already identifies the year.
  const short = when === `за ${year} год` ? '' : when.replace(` ${year}`, '')
  return (
    <span className="oilctx-when" data-annual={!short || undefined}>
      {short}
      <span>{when.slice(short.length)}</span>
    </span>
  )
}

function BrentPrices() {
  return (
    <figure className="oilctx-prices">
      <figcaption>Средняя цена барреля Brent за год</figcaption>
      <dl>
        {[2015, 2016, 2017].map((year) => (
          <div key={year}>
            <dt>{year}</dt>
            <dd className="display" style={{ height: `${(oilPoint(year).brent / 60) * 100}%` }}>
              <span>${formatNumber(oilPoint(year).brent, 2)}</span>
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  )
}

export type OilEventSelection = [number, (index: number) => void]

export function OilEvents({ selection }: { selection: OilEventSelection }) {
  const id = useId()
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const [selected, setSelected] = selection
  const [eventIndex, setEventIndex] = useState(0)

  function chooseYear(index: number) {
    setSelected(index)
    setEventIndex(0)
  }

  function onKey(event: KeyboardEvent<HTMLButtonElement>, at: number) {
    let next: number
    switch (event.key) {
      case 'ArrowLeft':
        next = (at + topics.length - 1) % topics.length
        break
      case 'ArrowRight':
        next = (at + 1) % topics.length
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = topics.length - 1
        break
      default:
        return
    }
    event.preventDefault()
    chooseYear(next)
    tabs.current[next]?.focus({ preventScroll: true })
  }

  return (
    <section className="oilctx" aria-label="Цена Brent и события в Казахстане">
      <div className="oilctx-dates">
        <div role="tablist" aria-label="Цена Brent или год события">
          {topics.map((year, i) => (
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
              onClick={() => chooseYear(i)}
              onKeyDown={(e) => onKey(e, i)}
            >
              {year}
              <span>{subject[year]}</span>
            </button>
          ))}
        </div>
        {topics.map((year, i) => {
          const point = year !== 'Brent' && year <= STORY_YEARS.to ? oilPoint(year) : null
          const events = TIMELINE.filter((e) => e.year === year)
          const labels = year !== 'Brent' ? eventTopics[year] : undefined
          return (
            <div
              key={year}
              id={`${id}-events-${year}`}
              role="tabpanel"
              aria-labelledby={`${id}-year-${year}`}
              hidden={i !== selected}
            >
              {year === 'Brent' ? (
                <BrentPrices />
              ) : (
                <>
                  {labels && (
                    <div className="oilctx-topics" role="group" aria-label={`События ${year} года`}>
                      {labels.map((label, index) => (
                        <button
                          key={label}
                          type="button"
                          aria-pressed={index === eventIndex}
                          onClick={() => setEventIndex(index)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                  <ul aria-live="polite">
                    {events.map((e, index) => (
                      <li key={e.url} data-selected={labels && index === eventIndex}>
                        <a href={e.url} target="_blank" rel="noreferrer">
                          <span>
                            <EventDate when={e.when} year={e.year} />{' '}
                            {e.text
                              .replace('ненефтяной дефицит', 'дефицит без нефтяных доходов')
                              .replace(/(\d) (?=\d{3}\b)/g, '$1\u00a0')}
                          </span>
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                            <path
                              d="M2 14 13 3M3 3h10v10"
                              stroke="currentColor"
                              strokeWidth="1.5"
                            />
                          </svg>
                          <span className="sr-only">Открыть источник в новой вкладке</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                  {year === 2025 && (
                    <p className="oilctx-glossary" data-selected={eventIndex === 0}>
                      МВФ не уточнил состав бюджетов. С{' '}
                      {formatNumber(-finance.balance[2025].non_oil_balance_pct_gdp, 1)}% ВВП по
                      республиканскому бюджету в главе 6 напрямую не сравнить.
                    </p>
                  )}
                  {year === 2026 && (
                    <p className="oilctx-glossary">
                      <span data-selected={eventIndex === 0}>
                        НДС — налог на добавленную стоимость.
                      </span>{' '}
                      <span data-selected={eventIndex === 1}>
                        ИПН — индивидуальный подоходный налог. МРП — месячный расчётный показатель.
                      </span>
                    </p>
                  )}
                  <p className="oilctx-context">
                    {point ? (
                      <>
                        <span>
                          В среднем<span> за {year} год</span>
                        </span>
                        <span>
                          Brent <b>${formatNumber(point.brent, 2)}</b>
                          <span className="sr-only"> за баррель</span>
                        </span>
                        <span>
                          Курс <b>{formatNumber(point.kzt, 2)} ₸/$</b>
                        </span>
                      </>
                    ) : (
                      <span>События {year} года в расчёты не входят</span>
                    )}
                  </p>
                </>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
