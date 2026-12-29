import { useContext, useLayoutEffect, useMemo, useState } from 'react'
import {
  OIL_POINTS,
  RULE,
  STRENGTH_LABEL,
  STRENGTH_WORD,
  formatReason,
  type Link,
  type LinkPoint,
} from '@/entities/resource-curse'
import { formatLogChange, formatNumber, formatSigned, plural } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import { useYearControl } from '@/shared/ui/chart'
import { coordinates, readingFrame } from '../model/geometry'
import { readingSample } from '../model/reading'
import { ReadingView } from '../model/reading-view'
import type { OilChartState } from '../model/states'
import { ReadingPlot } from './reading-plot'
import './oil-chart.css'

/** Illustrations, separate from the observations below. */
function Examples() {
  const examples = [
    { label: 'Нефть дороже, доллар дешевле', values: [0, 1, 2, 3, 4, 5, 6] },
    { label: 'Явной связи не видно', values: [2, 5, 0, 4, 0, 5, 2] },
    { label: 'Нефть дороже, доллар дороже', values: [6, 5, 4, 3, 2, 1, 0] },
  ]
  return (
    <div className="oc-examples">
      <p>Три возможных рисунка точек</p>
      {examples.map(({ label, values }) => (
        <div key={label}>
          <svg viewBox="0 0 64 32" aria-hidden>
            {values.map((v, i) => (
              <circle key={i} cx={5 + 9 * i} cy={4 + 4 * v} r="2.8" fill="currentColor" />
            ))}
          </svg>
          <span>{label}</span>
        </div>
      ))}
    </div>
  )
}

function Gauge({ link, base, omitted }: { link: Link; base: Link; omitted?: number }) {
  const ticks = [-1, -RULE.strong, -RULE.moderate, 0, RULE.moderate, RULE.strong, 1]
  const bands = ticks.filter((v) => v !== 0)
  if (link.r === null) return <p>{formatReason(link)}</p>
  const position = (value: number) => (value + 1) * 50 + '%'
  const years = link.points.length
  return (
    <div className="oc-meter" aria-live="polite" aria-atomic="true">
      <div className="oc-result">
        {omitted && base.strength ? (
          <strong className="display oc-comparison">
            <span>
              <span className="sr-only">Связь за {base.label} годы — </span>
              {STRENGTH_WORD[base.strength]}
            </span>
            <span aria-hidden> → </span>
            <span className="sr-only">без {omitted} года — </span>
            {STRENGTH_WORD[link.strength]}
          </strong>
        ) : (
          <strong className="display">{STRENGTH_LABEL[link.strength]}</strong>
        )}
        <span className="oc-key">
          <span>{link.label}</span>
          <span>Другие годы</span>
        </span>
      </div>
      <div className="oc-scale">
        <div className="oc-ticks" aria-hidden>
          {ticks.map((v) => (
            <span key={v} style={{ left: position(v) }}>
              {formatSigned(v, Number.isInteger(v) ? 0 : 1)}
            </span>
          ))}
        </div>
        <div className="oc-bands" aria-hidden>
          {bands.slice(1).map((edge, i) => (
            <i key={edge} style={{ flex: edge - bands[i] }} />
          ))}
          {omitted && base.r !== null && (
            <i className="oc-base" style={{ left: position(base.r) }} />
          )}
          <i className="oc-pin" style={{ left: position(link.r) }} />
        </div>
        <div className="oc-limits">
          <span className={omitted ? 'oc-coefficient' : undefined}>Корреляция</span>
          {omitted && base.r !== null && (
            <>
              <span className="sr-only">за {base.label} годы</span>
              <span>{formatSigned(base.r)}</span>
              <span aria-hidden>→</span>
              <span>без {omitted}</span>
            </>
          )}
          <span>{formatSigned(link.r)}</span>
          <span className="sr-only">
            В расчёте {years} {plural(years, 'год', 'года', 'лет')}.
          </span>
        </div>
      </div>
    </div>
  )
}

// It takes fewer tenge to buy a dollar when the tenge strengthens.
const together = ({ x, y }: LinkPoint) => x * y < 0

function YearCount({
  base,
  link,
  focus,
  omitted,
  onSelect,
}: {
  base: Link
  link: Link
  focus: number
  omitted?: number
  onSelect: (year: number) => void
}) {
  const count = link.points.filter(together).length
  return (
    <div className="oc-years" data-omitted={omitted}>
      <p aria-live="polite" aria-atomic="true">
        {omitted ? (
          <>
            Нефть и тенге вместе
            <span className="oc-full-count">
              {' '}
              за {base.label} — {base.points.filter(together).length} из {base.points.length}
            </span>{' '}
            · без {omitted}-го{' '}
          </>
        ) : (
          '✓ Нефть и доллар в разные стороны · '
        )}
        <b>
          {count} из {link.points.length} лет
        </b>
      </p>
      <div>
        {base.points.map((p) => {
          const skipped = p.year === omitted
          const match = together(p)
          const status = match ? 'вместе' : 'в разные стороны'
          return (
            <button
              type="button"
              key={p.year}
              aria-pressed={p.year === focus}
              aria-label={
                skipped ? `${p.year} год исключён` : `${p.year} год, нефть и тенге ${status}`
              }
              data-match={skipped ? 'skipped' : match}
              onClick={() => onSelect(p.year)}
            >
              <b>{skipped ? '–' : match ? '✓' : '×'}</b>
              <span>20</span>
              {String(p.year).slice(2)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Chevron({ back = false }: { back?: boolean }) {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 16 16">
      <path
        d={back ? 'M10 3 5 8l5 5' : 'M6 3l5 5-5 5'}
        stroke="currentColor"
        strokeWidth="1.6"
        fill="none"
      />
    </svg>
  )
}

type Selection = {
  state: OilChartState
  year: number
  preview?: number
  omitted?: number
  stepped?: boolean
}

export function OilChart({ state }: { state: OilChartState }) {
  const [ref, { width, height }] = useSize<HTMLDivElement>()
  const base = readingSample(state)
  const mode = base?.mode ?? (state === 'pair' ? 'time' : 'levels')
  const changes = mode === 'changes'
  const years = base?.points ?? OIL_POINTS
  const first = years[0].year
  const last = years.at(-1)!.year
  const initial = { state, year: state === 'pair' ? 2017 : state === 'changes-p2' ? 2022 : 2016 }
  const [selection, setSelection] = useState<Selection>(initial)
  // Keep the same dots mounted as they change coordinates. A new question restores the full sample.
  let current = selection
  if (current.state !== state) {
    current = initial
    setSelection(current)
  }
  const { year, preview, omitted } = current
  const focus = preview ?? year
  const point = OIL_POINTS.find((p) => p.year === focus)!
  const link = useMemo(() => readingSample(state, omitted), [state, omitted])
  const showSelection = useContext(ReadingView)
  useLayoutEffect(() => {
    showSelection?.(link ? { state, year, omitted, link } : null)
  }, [showSelection, state, year, omitted, link])
  const g = useMemo(
    () => readingFrame(width, height, mode, state === 'scatter'),
    [width, height, mode, state],
  )
  const choose = (v: number, stepped = false) =>
    setSelection({ state, year: Math.max(first, Math.min(last, v)), omitted, stepped })
  const brent = changes ? formatLogChange(point.dBrent) : '$' + formatNumber(point.brent, 2)
  const kzt = changes ? formatLogChange(point.dKzt) : formatNumber(point.kzt, 2) + ' ₸'
  const tenge = !point.dKzt ? 'без перемен' : point.dKzt > 0 ? 'ослаб' : 'укрепился'
  const movement = point.dKzt === undefined ? '' : `, за год тенге ${tenge}`
  const description = changes
    ? `С ${focus - 1} по ${focus} год, Brent ${brent}, курс доллара в тенге ${kzt}, тенге ${tenge}`
    : `${focus} год, Brent ${brent} за баррель, курс ${kzt} за доллар${movement}`
  const target = omitted ?? year
  const dropLabel = changes
    ? `изменение с ${target - 1} по ${target} год`
    : `точку за ${target} год`

  function hitTest(x: number, localY: number) {
    const y = localY + g.header
    let distance = mode === 'time' ? Infinity : Math.max(24, g.w * 0.045)
    let hit: number | undefined
    for (const p of OIL_POINTS) {
      if (p.year < first || p.year > last) continue
      const at = coordinates(g, p)
      if (!at) continue
      const gap = mode === 'time' ? Math.abs(x - at.x) : Math.hypot(x - at.x, y - at.y)
      if (gap < distance) {
        distance = gap
        hit = p.year
      }
    }
    return hit
  }

  const control = useYearControl({
    min: first,
    max: last,
    year: focus,
    label: changes
      ? 'Годовые изменения цены Brent и курса доллара'
      : 'Год наблюдения. Brent и курс доллара в тенге',
    valueText: description,
    hitTest,
    onPreview: (hit) => {
      if (preview !== hit) setSelection({ state, year, omitted, preview: hit })
    },
    onSelect: choose,
    onClear: () => setSelection(initial),
  })

  return (
    <div className="oil-chart">
      <div ref={ref} className="oc-field">
        {width > 0 && height > 0 && (
          <>
            {mode !== 'time' && (
              <div className="oc-readout" style={{ height: g.header }}>
                {link && base ? <Gauge link={link} base={base} omitted={omitted} /> : <Examples />}
              </div>
            )}
            <ReadingPlot g={g} selected={point} link={link} omitted={omitted} />
            <div className="oc-surface chart-track" {...control} style={{ top: g.header }} />
          </>
        )}
      </div>
      {changes && base && link && (
        <YearCount
          base={base}
          link={link}
          focus={focus}
          omitted={omitted}
          onSelect={(v) => choose(v, true)}
        />
      )}
      <div className="oc-controls">
        <div className="oc-stepper">
          <button
            type="button"
            aria-label="Предыдущий год"
            aria-disabled={year === first}
            onClick={() => year > first && choose(year - 1, true)}
          >
            <Chevron back />
          </button>
          <b>{focus}</b>
          <button
            type="button"
            aria-label="Следующий год"
            aria-disabled={year === last}
            onClick={() => year < last && choose(year + 1, true)}
          >
            <Chevron />
          </button>
          <span className="sr-only" role="status">
            {current.stepped ? description : ''}
          </span>
        </div>
        <div className="oc-value">
          <span>Brent</span>
          <b>{brent}</b>
        </div>
        <div className="oc-value">
          <span>Доллар</span>
          <b>{kzt}</b>
        </div>
        <div className="oc-value oc-tenge">
          <span>Тенге за год</span>
          <b>{point.dKzt === undefined ? '—' : tenge}</b>
        </div>
        {base && (
          <button
            type="button"
            className="oc-omit"
            data-omitted={!!omitted || undefined}
            aria-label={omitted ? `Вернуть ${dropLabel}` : `Без ${year}. Исключить ${dropLabel}`}
            onClick={() =>
              setSelection({ state, year: target, omitted: omitted ? undefined : year })
            }
          >
            {omitted ? 'Вернуть' : `Без ${year}`}
          </button>
        )}
      </div>
    </div>
  )
}
