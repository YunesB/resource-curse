import { useLayoutEffect, useRef, useState } from 'react'
import {
  ChannelMark,
  RULE,
  STRENGTH_LABEL,
  STRENGTH_WORD,
  formatAgreement,
  formatReason,
  linkDirection,
  method,
  methodLink,
  pairYears,
  rateLink,
  shortLabel,
  type Link,
} from '@/entities/resource-curse'
import { formatNumber, formatSigned, plural } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import { SHIFT_ROWS } from '../model/rows'
import { BoundaryPlot } from './boundary-plot'
import './link-shift.css'

export type ShiftState = 'before' | 'after' | 'rates' | 'boundary'

type Pair = { label: string; before: Link; after: Link }
const rates: { title: string; rows: Pair[] }[] = [
  {
    title: 'ВВП',
    rows: [
      {
        label: 'Рост реального ВВП',
        before: rateLink('growth', 'p1'),
        after: rateLink('growth', 'p2'),
      },
      {
        label: 'Ускорение роста',
        before: methodLink('growth', 'changes-p1'),
        after: methodLink('growth', 'changes-p2'),
      },
    ],
  },
  {
    title: 'Экспорт',
    rows: [
      {
        label: 'Рост объёма',
        before: rateLink('exportGrowth', 'p1'),
        after: rateLink('exportGrowth', 'p2'),
      },
      {
        label: 'Рост выручки в $',
        before: methodLink('exp', 'changes-p1'),
        after: methodLink('exp', 'changes-p2'),
      },
    ],
  },
]
const TICKS = [0, RULE.moderate, RULE.strong, 1]
const first = method('changes-p1').years
const second = method('changes-p2').years
const percent = (v: number) => `${v * 100}%`

function describe(link: Link) {
  if (link.r === null) return formatReason(link)
  return `${pairYears(link)}, ${STRENGTH_LABEL[link.strength]}, ${linkDirection(link)}`
}

function compare(a: number, b: number) {
  if (a === b) return 'та же'
  return b < a ? 'слабее' : 'сильнее'
}

function Details({ rows }: { rows: Pair[] }) {
  return rows.map(({ label, before, after }) => (
    <section key={label}>
      <h4>{label}</h4>
      {[before, after].map((link) => (
        <div key={link.period}>
          <p>
            {pairYears(link)} · {link.points.length}{' '}
            {plural(link.points.length, 'год', 'года', 'лет')}
          </p>
          {link.r === null ? (
            formatReason(link)
          ) : (
            <>
              <b>{STRENGTH_LABEL[link.strength]}</b> · {linkDirection(link)}
              <p>
                Коэффициент {formatSigned(link.r, 3)}
                {link.sign !== null && ` · ${formatAgreement(link)}`}
              </p>
            </>
          )}
        </div>
      ))}
    </section>
  ))
}

type Select = (title: string, rows: Pair[]) => void

function ShiftList({ after, select }: { after: boolean; select: Select }) {
  const [ref, { height }] = useSize<HTMLDivElement>()
  const [page, setPage] = useState(0)
  const compact = height > 0 && height < 353
  const half = Math.ceil(SHIFT_ROWS.length / 2)
  const rows = compact ? SHIFT_ROWS.slice(page * half, (page + 1) * half) : SHIFT_ROWS

  return (
    <div ref={ref} className="ls-list" data-after={after || undefined}>
      <div className="ls-key">
        <span>{first}</span>
        <span>{second}</span>
        <small>Выберите строку ↗</small>
        {compact && (
          <div className="ls-pages" role="group" aria-label="Показатели">
            {[0, 1].map((i) => (
              <button key={i} type="button" aria-pressed={page === i} onClick={() => setPage(i)}>
                {i * half + 1}–{Math.min((i + 1) * half, SHIFT_ROWS.length)}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="ls-axis" aria-hidden>
        <span>Показатель ↗</span>
        <div>
          <span>слабее</span>
          <span>сильнее</span>
        </div>
        <span className="ls-values">{after ? 'С 2017 г.' : 'Связь'}</span>
      </div>
      <div className="ls-lines">
        {rows.map(({ ind, channel, before, after: next }) => {
          const a = before.magnitude
          const b = after ? next.magnitude : a
          return (
            <button
              type="button"
              aria-haspopup="dialog"
              key={ind.id}
              aria-description={`${ind.label}. ${describe(before)}${after ? `. ${describe(next)}. Связь ${compare(a, b)}` : ''}. Открыть расчёт`}
              onClick={() =>
                select(ind.label, [
                  {
                    label:
                      ind.transform === 'dlog'
                        ? 'Годовые изменения · разность логарифмов'
                        : 'Разница между соседними годами',
                    before,
                    after: next,
                  },
                ])
              }
            >
              <span className="ls-name">
                <ChannelMark channel={channel} size={9} />
                {shortLabel(ind, 'changes')}
              </span>
              <span className="ls-rail" aria-hidden>
                {TICKS.map((t) => (
                  <i key={t} style={{ left: percent(t) }} />
                ))}
                <span
                  className="ls-trail"
                  style={{ transform: `translateX(${percent(a)}) scaleX(${b - a})` }}
                />
                <span className="ls-start" style={{ left: percent(a) }} />
                <span className="ls-stop" style={{ transform: `translateX(${percent(b)})` }} />
              </span>
              <span className="ls-values" aria-hidden>
                {after ? compare(a, b) : STRENGTH_WORD[before.strength]}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// Both axes show the strength only. Details also explain the direction.
function Rates({ select }: { select: Select }) {
  return (
    <div className="ls-rates">
      <p>Чем выше точка, тем сильнее связь с изменением цены Brent</p>
      <div>
        {rates.map(({ title, rows }) => (
          <button
            type="button"
            key={title}
            aria-haspopup="dialog"
            onClick={() => select(title, rows)}
          >
            <strong className="display">
              {title} <span aria-hidden>↗</span>
            </strong>
            <span className="ls-years">
              <span>{pairYears(rows[0].before)}</span>
              <span>{pairYears(rows[0].after)}</span>
            </span>
            <span className="ls-slope" aria-hidden>
              {[0, 0.5, 1].map((t) => (
                <i key={t} style={{ bottom: percent(t) }}>
                  <span>{formatNumber(t, t === 0.5 ? 1 : 0)}</span>
                </i>
              ))}
              {rows.map(
                ({ label, before, after }) =>
                  before.r !== null &&
                  after.r !== null && (
                    <span key={label} className="ls-series">
                      <svg
                        width="100%"
                        height="100%"
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                      >
                        <line
                          x1="0"
                          y1={100 - before.magnitude * 100}
                          x2="100"
                          y2={100 - after.magnitude * 100}
                          vectorEffect="non-scaling-stroke"
                        />
                      </svg>
                      <span style={{ bottom: percent(before.magnitude) }} />
                      <span style={{ bottom: percent(after.magnitude) }}>
                        {compare(before.magnitude, after.magnitude)}
                      </span>
                    </span>
                  ),
              )}
            </span>
            {rows.map(({ label, before, after }) => (
              <span className="ls-metric" key={label}>
                {label}
                <span className="sr-only">
                  {' '}
                  · {describe(before)}. {describe(after)}
                  {before.r !== null &&
                    after.r !== null &&
                    `. Связь ${compare(before.magnitude, after.magnitude)}`}
                </span>
              </span>
            ))}
          </button>
        ))}
      </div>
    </div>
  )
}

export function LinkShift({ state }: { state: ShiftState }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [detail, setDetail] = useState<{ title: string; rows: Pair[] }>()
  const select: Select = (title, rows) => setDetail({ title, rows })
  // The dialog needs its current accessible name and data before focus enters it.
  useLayoutEffect(() => {
    if (detail) dialog.current?.showModal()
  }, [detail])

  if (state === 'boundary') return <BoundaryPlot />
  return (
    <div className="ls">
      {state === 'rates' ? (
        <Rates select={select} />
      ) : (
        <ShiftList after={state === 'after'} select={select} />
      )}
      <dialog
        className="ocp-dialog ls-dialog"
        ref={dialog}
        aria-label={detail?.title}
        onClose={() => setDetail(undefined)}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close()
        }}
      >
        <div>
          <header className="display">
            {detail?.title}
            <button type="button" aria-label="Закрыть" onClick={() => dialog.current?.close()}>
              ×
            </button>
          </header>
          {detail && <Details rows={detail.rows} />}
        </div>
      </dialog>
    </div>
  )
}
