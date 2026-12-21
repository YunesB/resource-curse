import { useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react'
import {
  OIL_POINTS,
  RULE,
  STRENGTH_LABEL,
  formatReason,
  type EstimatedLink,
  type Link,
} from '@/entities/resource-curse'
import { formatLogChange, formatNumber, formatSigned, plural } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import { coordinates, readingFrame } from '../model/geometry'
import { readingSample } from '../model/reading'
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
    <div className="oc-examples" role="group" aria-label="Примеры направления связи">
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

function direction(link: EstimatedLink) {
  if (link.r === 0) return 'Линия горизонтальна'
  if (link.strength === 'weak') return link.r < 0 ? 'Линия идёт вниз' : 'Линия идёт вверх'
  if (link.mode === 'changes')
    return link.r < 0 ? 'Нефть и доллар шли врозь' : 'Нефть и доллар шли вместе'
  return link.r < 0 ? 'Нефть дороже, доллар дешевле' : 'Нефть дороже, доллар дороже'
}

function Gauge({ link, base, omitted }: { link: Link; base: Link; omitted?: number }) {
  const bands = [-1, -RULE.strong, -RULE.moderate, RULE.moderate, RULE.strong, 1]
  if (link.r === null) return <p>{formatReason(link)}</p>
  const position = (value: number) => (value + 1) * 50 + '%'
  const years = link.points.length
  return (
    <div className="oc-meter" aria-live="polite" aria-atomic="true">
      <div className="oc-result">
        <strong className="display">{STRENGTH_LABEL[link.strength]}</strong>
        <span>{direction(link)}</span>
      </div>
      <div className="oc-scale">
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
          <span>{omitted ? `Без ${omitted}` : link.label}</span>
          <span className="sr-only">
            В расчёте {years} {plural(years, 'год', 'года', 'лет')}.
          </span>
          <span aria-hidden>·</span>
          <span title="Корреляция">
            <span className="oc-coefficient">корреляция </span>
            {formatSigned(link.r)}
          </span>
        </div>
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
  const initial = { state, year: Math.max(first, 2016) }
  const [selection, setSelection] = useState<Selection>(initial)
  // Keep the same dots mounted as they change coordinates. A new question restores the full sample.
  let current = selection
  if (current.state !== state) {
    const keep = state === 'scatter' && current.state === 'pair'
    current = keep ? { state, year: current.year } : initial
    setSelection(current)
  }
  const { year, preview, omitted } = current
  const focus = preview ?? year
  const point = OIL_POINTS.find((p) => p.year === focus)!
  const link = useMemo(() => readingSample(state, omitted), [state, omitted])
  const g = useMemo(() => readingFrame(width, height, mode), [width, height, mode])
  const choose = (v: number, stepped = false) =>
    setSelection({ state, year: Math.max(first, Math.min(last, v)), omitted, stepped })
  const brent = changes ? formatLogChange(point.dBrent) : '$' + formatNumber(point.brent, 2)
  const kzt = changes ? formatLogChange(point.dKzt) : formatNumber(point.kzt, 2) + ' ₸'
  const description = changes
    ? `С ${focus - 1} по ${focus} год, Brent ${brent}, курс доллара в тенге ${kzt}`
    : `${focus} год, Brent ${brent} за баррель, курс ${kzt} за доллар`
  const target = omitted ?? year
  const dropLabel = changes
    ? `изменение с ${target - 1} по ${target} год`
    : `точку за ${target} год`

  function pointer(e: PointerEvent<HTMLDivElement>, commit: boolean) {
    if (!commit && e.pointerType === 'touch') return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left,
      y = e.clientY - rect.top + g.header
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
    if (commit && hit !== undefined) choose(hit)
    else if (preview !== hit) setSelection({ state, year, omitted, preview: hit })
  }

  function keys(e: KeyboardEvent<HTMLDivElement>) {
    switch (e.key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        choose(focus - 1)
        break
      case 'ArrowRight':
      case 'ArrowUp':
        choose(focus + 1)
        break
      case 'Home':
        choose(first)
        break
      case 'End':
        choose(last)
        break
      case 'Escape':
        setSelection(initial)
        break
      default:
        return
    }
    e.preventDefault()
  }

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
            <div
              className="oc-surface"
              role="slider"
              tabIndex={0}
              aria-label={
                changes
                  ? 'Годовые изменения цены Brent и курса доллара'
                  : 'Год наблюдения. Brent и курс доллара в тенге'
              }
              aria-valuemin={first}
              aria-valuemax={last}
              aria-valuenow={focus}
              aria-valuetext={description}
              style={{ top: g.header }}
              onKeyDown={keys}
              onPointerMove={(e) => pointer(e, false)}
              onPointerUp={(e) => pointer(e, true)}
              onPointerLeave={() => {
                if (preview !== undefined) choose(year)
              }}
            />
          </>
        )}
      </div>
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
