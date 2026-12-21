import { useState, type CSSProperties } from 'react'
import {
  RANGES,
  STORY_YEARS,
  STRENGTH_LABEL,
  formatReason,
  indicator,
  linkDirection,
  methodLink,
  pairYears,
  shortLabel,
  withoutEachYear,
  type Link,
} from '@/entities/resource-curse'
import { formatSigned, plural } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import { COVERAGE_ROWS } from '../model/rows'
import './data-coverage.css'

export type CoverageState = 'periods' | 'fragile'

const YEARS = Array.from(
  { length: STORY_YEARS.to - STORY_YEARS.from + 1 },
  (_, i) => STORY_YEARS.from + i,
)
const LATER = YEARS.filter((y) => y >= RANGES.p2.changes[0] && y <= RANGES.p2.changes[1])

// A year can have a source value but no pair of year-on-year changes.
const series = COVERAGE_ROWS.map((row) => {
  const compare = row.group !== 'oil' && row.group !== 'fund' && !row.missing
  const first = compare ? methodLink(row.id, 'changes-p1') : null
  const second = compare ? methodLink(row.id, 'changes-p2') : null
  const cells = YEARS.map((year) => {
    if (first?.points.some((p) => p.year === year)) return 'p1'
    if (second?.points.some((p) => p.year === year)) return 'p2'
    return row.years.includes(year) ? 'level' : 'empty'
  })
  return { ...row, first, second, cells }
})

// Only the selected end-year pair drops out. The next pair retains its original base.
const checks = series.flatMap(({ id, label, second }) => {
  if (!second || second.r === null) return []
  const tests = withoutEachYear(id, 'changes-p2').map(({ year, link }) => ({
    year,
    link,
    changed: link.strength !== null && second.strength !== link.strength,
  }))
  const changed = tests.filter((test) => test.changed).map((test) => test.year)
  return [{ id, label, short: shortLabel(indicator(id), 'changes'), full: second, tests, changed }]
})

function Pager({
  count,
  size,
  index,
  choose,
}: {
  count: number
  size: number
  index: number
  choose: (i: number) => void
}) {
  if (size >= count) return null
  return (
    <nav className="dc-pages" aria-label="Группы показателей">
      {Array.from({ length: Math.ceil(count / size) }, (_, i) => (
        <button
          type="button"
          key={i}
          aria-current={i === Math.floor(index / size) ? 'page' : undefined}
          onClick={() => choose(i * size)}
        >
          {i * size + 1}–{Math.min((i + 1) * size, count)}
        </button>
      ))}
    </nav>
  )
}

function reading(link: Link) {
  if (link.reason === 'few') return 'мало лет'
  return link.strength ? STRENGTH_LABEL[link.strength] : formatReason(link)
}

function details(link: Link) {
  if (link.r === null) return ''
  return `С ценой Brent — ${linkDirection(link)}. Корреляция ${formatSigned(link.r, 3)}`
}

function Score({ link, label }: { link: Link; label?: string }) {
  const years = link.points.length
  const note = details(link)
  return (
    <p data-kind={link.period} title={note}>
      <span>
        {label ?? pairYears(link)} · {years} {plural(years, 'год', 'года', 'лет')}
      </span>
      <strong>{reading(link)}</strong>
      <span className="sr-only">{note}</span>
    </p>
  )
}

function Periods({ size }: { size: number }) {
  const [index, select] = useState(() =>
    Math.max(
      0,
      series.findIndex((s) => s.id === 'tax'),
    ),
  )
  const start = Math.floor(index / size) * size
  const row = series[index]
  const n = row.years.length
  return (
    <>
      <div className="dc-summary" aria-live="polite" aria-atomic="true">
        <div className="dc-title">
          <b className="display" title={row.label}>
            {row.id === 'tax' ? 'Налоги, % ВВП' : row.label}
          </b>
          <span>
            {row.missing
              ? 'Нет данных по годам'
              : `${row.years[0]}–${row.years.at(-1)} · ${n} ${plural(n, 'год', 'года', 'лет')}`}
          </span>
        </div>
        {row.first && row.second ? (
          <div className="dc-pair">
            <Score link={row.first} />
            <Score link={row.second} />
          </div>
        ) : (
          <p className="dc-note">
            {row.missing
              ? row.id === 'pit'
                ? 'Изменения ставки приведены в хронологии.'
                : 'Пока не выбрали, как сравнивать регионы.'
              : row.group === 'oil'
                ? 'С изменениями цены Brent сравниваем остальные показатели.'
                : 'Данных фонда мало для сравнения двух периодов.'}
          </p>
        )}
      </div>
      <p className="dc-key">
        <span>
          <i data-kind="p1" />
          <i data-kind="p2" />
          Изменение за год
        </span>
        <span>
          <i data-kind="level" />
          Только значение
        </span>
        <span>
          <i data-kind="empty" />
          Нет данных
        </span>
      </p>
      <div className="dc-axis" aria-hidden>
        <span>Показатель</span>
        {YEARS.map((y) => (
          <span key={y}>
            {[STORY_YEARS.from, 2010, 2016, 2020, STORY_YEARS.to].includes(y) ? y : null}
          </span>
        ))}
      </div>
      <div className="dc-grid">
        {series.slice(start, start + size).map((s, i) => (
          <button
            type="button"
            key={s.id}
            aria-pressed={s === row}
            aria-description={s.label}
            onClick={() => select(start + i)}
          >
            <span>{s.short}</span>
            {s.missing ? (
              <small>{s.missing}</small>
            ) : (
              s.cells.map((kind, j) => (
                <i
                  key={YEARS[j]}
                  data-kind={kind}
                  title={`${YEARS[j]} · ${kind === 'empty' ? 'нет данных' : kind === 'level' ? 'только значение' : 'есть изменение к прошлому году'}`}
                />
              ))
            )}
          </button>
        ))}
      </div>
      <Pager index={index} size={size} count={series.length} choose={select} />
    </>
  )
}

function Fragile({ size }: { size: number }) {
  const [index, select] = useState(() =>
    Math.max(
      0,
      checks.findIndex((s) => s.id === 'imp'),
    ),
  )
  const [year, setYear] = useState(2020)
  const start = Math.floor(index / size) * size
  const row = checks[index]
  const test =
    row.tests.find((t) => t.year === year) ?? row.tests.find((t) => t.changed) ?? row.tests[0]
  return (
    <>
      <div className="dc-title">
        <b className="display" title={row.label}>
          {row.short}
        </b>
        <label>
          Без изменения за
          <select value={test.year} onChange={(e) => setYear(Number(e.target.value))}>
            {row.tests.map((t) => (
              <option key={t.year} value={t.year}>
                {t.year}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div
        className="dc-pair"
        aria-live="polite"
        aria-atomic="true"
        data-changed={test.changed || undefined}
      >
        <span className="sr-only">{row.label}.</span>
        <Score link={row.full} />
        <Score link={test.link} label={`Без ${test.year}-го`} />
      </div>
      <p className="dc-key">
        <span>
          <i data-kind="changed" />
          Другая категория
        </span>
        <span>
          <i data-kind="same" />
          Та же категория
        </span>
        <span>
          <i data-kind="empty" />
          Нет данных
        </span>
      </p>
      <div className="dc-axis" aria-hidden>
        <span>Без какого года</span>
        {LATER.map((y) => (
          <span key={y} data-picked={test.year === y || undefined}>
            <span>{String(y).slice(0, -2)}</span>
            {String(y).slice(-2)}
          </span>
        ))}
      </div>
      <div className="dc-grid">
        {checks.slice(start, start + size).map((s, i) => {
          const note = s.changed.length
            ? `Категория меняется, если пропустить год из списка — ${s.changed.join(', ')}`
            : 'Категория сохраняется'
          return (
            <button
              type="button"
              key={s.id}
              aria-pressed={row === s}
              aria-description={`${s.label}. ${note}`}
              aria-keyshortcuts="ArrowLeft ArrowRight"
              onClick={(event) => {
                const target = event.target
                if (target instanceof HTMLElement && target.dataset.kind === 'empty') return
                select(start + i)
                if (target instanceof HTMLElement && target.dataset.year)
                  setYear(Number(target.dataset.year))
              }}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
                event.preventDefault()
                select(start + i)
                const from = Math.max(
                  0,
                  s.tests.findIndex((t) => t.year === test.year),
                )
                const direction = event.key === 'ArrowLeft' ? -1 : 1
                setYear(s.tests[(from + direction + s.tests.length) % s.tests.length].year)
              }}
            >
              <span title={note}>{s.short}</span>
              {LATER.map((y) => {
                const t = s.tests.find((t) => t.year === y)
                return (
                  <i
                    key={y}
                    data-kind={!t || !t.link.strength ? 'empty' : t.changed ? 'changed' : 'same'}
                    data-year={t?.year}
                    data-picked={(s === row && test.year === y) || undefined}
                    title={
                      t?.link.r != null
                        ? `Без ${y}-го · ${reading(t.link)}. ${details(t.link)}`
                        : `${y} · нет оценки`
                    }
                  />
                )
              })}
            </button>
          )
        })}
      </div>
      <Pager index={index} size={size} count={checks.length} choose={select} />
    </>
  )
}

export function DataCoverage({ state }: { state: CoverageState }) {
  const [ref, { width, height }] = useSize<HTMLDivElement>()
  const periods = state === 'periods'
  const count = periods ? series.length : checks.length
  const capacity = Math.floor((height - 110) / (width < 520 ? 26 : 17))
  const size = capacity >= count ? count : height < 260 ? 4 : height < 370 ? 6 : 8
  const style = { '--dc-years': periods ? YEARS.length : LATER.length } as CSSProperties
  return (
    <div className="dc" ref={ref} data-state={state} style={style}>
      <div className="dc-panel">{periods ? <Periods size={size} /> : <Fragile size={size} />}</div>
    </div>
  )
}
