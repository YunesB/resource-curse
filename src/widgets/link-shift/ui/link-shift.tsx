import { useLayoutEffect, useRef, useState } from 'react'
import {
  ChannelMark,
  RULE,
  STRENGTH_LABEL,
  formatAgreement,
  formatReason,
  method,
  methodLink,
  pairYears,
  rateLink,
  shortLabel,
  type Link,
} from '@/entities/resource-curse'
import { formatNumber, formatSigned } from '@/shared/lib/format'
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
        label: 'Реальный рост, %',
        before: rateLink('growth', 'p1'),
        after: rateLink('growth', 'p2'),
      },
      {
        label: 'Ускорение, п. п.',
        before: methodLink('growth', 'changes-p1'),
        after: methodLink('growth', 'changes-p2'),
      },
    ],
  },
  {
    title: 'Экспорт',
    rows: [
      {
        label: 'Реальный рост, %',
        before: rateLink('exportGrowth', 'p1'),
        after: rateLink('exportGrowth', 'p2'),
      },
      {
        label: 'Выручка в $, Δ ln',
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
const signed = (link: Link) => (link.r === null ? '—' : formatSigned(link.r))

function Details({ rows }: { rows: Pair[] }) {
  return rows.map(({ label, before, after }) => (
    <section key={label}>
      <h4>{label}</h4>
      {[before, after].map((link) => (
        <div key={link.period}>
          <p>
            {pairYears(link)} · n = {link.points.length}
          </p>
          {link.r === null ? (
            formatReason(link)
          ) : (
            <>
              <b>r = {formatSigned(link.r, 3)}</b> · |r| = {formatNumber(link.magnitude, 3)}
              <p>
                {STRENGTH_LABEL[link.strength]} · {formatAgreement(link)}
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
        <span>Сила связи |r|</span>
        <div>
          {TICKS.map((t) => (
            <span key={t} style={{ left: percent(t) }}>
              {formatNumber(t, t > 0 && t < 1 ? 1 : 0)}
            </span>
          ))}
        </div>
        <span className="ls-values">
          <span>r</span>
          {after && <span>r</span>}
        </span>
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
              aria-description={`${ind.label}. ${pairYears(before)}, r = ${signed(before)}${after ? `. ${pairYears(next)}, r = ${signed(next)}` : ''}. Открыть расчёт`}
              onClick={() =>
                select(ind.label, [
                  {
                    label:
                      ind.transform === 'dlog'
                        ? 'Годовые изменения · Δ ln'
                        : 'Разность значений за год',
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
                <span>{signed(before)}</span>
                {after && <span>{signed(next)}</span>}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// The shared scale starts at zero. Endpoint labels keep the sign of r.
function Rates({ select }: { select: Select }) {
  return (
    <div className="ls-rates">
      <p>Сила связи с изменениями Brent · |r|</p>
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
                      <span style={{ bottom: percent(before.magnitude) }}>{signed(before)}</span>
                      <span style={{ bottom: percent(after.magnitude) }}>{signed(after)}</span>
                    </span>
                  ),
              )}
            </span>
            {rows.map(({ label, before, after }) => (
              <span className="ls-metric" key={label}>
                {label}
                <span className="sr-only">
                  {' '}
                  · r = {signed(before)} и {signed(after)}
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
