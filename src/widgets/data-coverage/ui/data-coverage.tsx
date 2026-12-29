import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  RANGES,
  STORY_YEARS,
  STRENGTH_LABEL,
  formatReason,
  linkDirection,
  methodLink,
  pairYears,
  type Link,
} from '@/entities/resource-curse'
import { formatSigned, plural } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import { ScrollHint } from '@/shared/ui/scroll-hint'
import { COVERAGE_ROWS, OMISSION_ROWS as checks, pickOmission, type Omission } from '../model/rows'
import './data-coverage.css'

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
  const n = row.years.length
  const years = n
    ? `${row.years[0]}–${row.years.at(-1)} · ${n} ${plural(n, 'год', 'года', 'лет')}`
    : 'Нет данных по годам'
  return { ...row, first, second, cells, yearsLabel: years }
})

type PeriodsProps = {
  index: number
  select: (index: number) => void
}

type OmissionProps = {
  omission: Omission
  onSelect: (choice: Omission) => void
}

type Props = ({ state: 'periods' } & PeriodsProps) | ({ state: 'fragile' } & OmissionProps)
export type CoverageState = Props['state']

function Controls({
  title,
  subtitle,
  children,
  count,
  size,
  index,
  choose,
}: {
  title: string
  subtitle?: string
  children: ReactNode
  count: number
  size: number
  index: number
  choose: (i: number) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [show, setShow] = useState(false)
  const start = Math.floor(index / size) * size
  const last = Math.min(start + size, count)
  return (
    <div className="dc-controls">
      <button
        type="button"
        className="dc-enlarge"
        aria-haspopup="dialog"
        onClick={() => {
          setShow(true)
          dialog.current?.showModal()
        }}
      >
        {subtitle ? 'Все годы' : 'Все строки'} ↗
      </button>
      {size < count && (
        <nav className="dc-pages" aria-label="Строки таблицы">
          <button
            type="button"
            aria-label="Предыдущие строки"
            disabled={start === 0}
            onClick={() => choose(start - size)}
          >
            ←
          </button>
          <span aria-live="polite">
            {start + 1 === last ? `Строка ${last}` : `Строки ${start + 1}–${last}`} из {count}
          </span>
          <button
            type="button"
            aria-label="Следующие строки"
            disabled={start + size >= count}
            onClick={() => choose(start + size)}
          >
            →
          </button>
        </nav>
      )}
      <dialog
        className="ocp-dialog dc-dialog"
        ref={dialog}
        aria-label={title}
        onClose={() => setShow(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
      >
        <div>
          <header className="display">
            <span>
              {title}
              {subtitle && <small>{subtitle}</small>}
            </span>
            <button type="button" aria-label="Закрыть" onClick={() => dialog.current?.close()}>
              ×
            </button>
          </header>
          {show && children}
          {show && <ScrollHint />}
        </div>
      </dialog>
    </div>
  )
}

function reading(link: Link) {
  if (link.reason === 'few') return 'мало лет'
  return link.strength ? STRENGTH_LABEL[link.strength] : formatReason(link)
}

function details(link: Link) {
  if (link.r === null) return ''
  return `С изменением цены Brent — ${linkDirection(link)}. Корреляция ${formatSigned(link.r, 3)}`
}

function Score({ link, label }: { link: Link; label?: string }) {
  const years = link.points.length
  const note = details(link)
  return (
    <p data-kind={link.period} title={note}>
      <span>
        {label ?? pairYears(link)} · {years} {plural(years, 'год', 'года', 'лет')}
      </span>
      <strong>
        {reading(link)}
        {link.r !== null && <small aria-hidden> {formatSigned(link.r, 3)}</small>}
      </strong>
      <span className="sr-only">{note}</span>
    </p>
  )
}

const rateNotes: Record<string, string> = {
  growth: 'Ускорение или замедление роста ВВП, п. п.',
  infl: 'Ускорение или замедление роста цен, п. п.',
}

function coverageNote(row: (typeof series)[number]) {
  if (row.missing)
    return row.id === 'pit'
      ? 'Изменения ставки приведены в хронологии.'
      : 'Пока не выбрали, как сравнивать регионы.'
  return row.group === 'oil'
    ? 'С изменениями цены Brent сравниваем остальные показатели.'
    : 'Данных фонда мало для сравнения двух периодов.'
}

function PeriodList({ index, select }: PeriodsProps) {
  const selected = series[index]
  return (
    <>
      <p aria-live="polite">
        На графике <b>«{selected.label}»</b> · {selected.yearsLabel}
      </p>
      <p>
        Выберите строку. Под ней показана связь годовых изменений показателя и цены нефти Brent.
      </p>
      <div className="dc-list" role="group" aria-label="Показатели">
        {series.map((row, i) => (
          <button key={row.id} type="button" aria-pressed={index === i} onClick={() => select(i)}>
            <b>{row.label}</b>
            <span>{row.yearsLabel}</span>
            {row.id === 'gdppc' && (
              <span>
                Как в главе 5, в текущих международных долларах по паритету покупательной
                способности (ППС).
              </span>
            )}
            {rateNotes[row.id] && <span>{rateNotes[row.id]}</span>}
            {row.first && row.second ? (
              [row.first, row.second].map((link) => (
                <span key={link.period} data-kind={link.period} className="dc-result">
                  <span>{pairYears(link)}</span>
                  <span>
                    {link.r === null
                      ? formatReason(link)
                      : `${reading(link)} ${formatSigned(link.r, 3)}`}
                  </span>
                </span>
              ))
            ) : (
              <span>{coverageNote(row)}</span>
            )}
          </button>
        ))}
      </div>
    </>
  )
}

function OmissionList({ omission, onSelect }: OmissionProps) {
  const { row, test, index } = omission
  return (
    <>
      <label>
        Показатель
        <select
          value={index}
          onChange={(event) => onSelect(pickOmission(Number(event.target.value), test.year))}
        >
          {checks.map((s, i) => (
            <option key={s.id} value={i}>
              {s.comparison}
            </option>
          ))}
        </select>
      </label>
      <p aria-live="polite" aria-atomic="true">
        За {pairYears(row.full)} годы{' '}
        <b>
          {reading(row.full)} {formatSigned(row.full.r, 3)}
        </b>
        . Без {test.year}-го{' '}
        <b>
          {reading(test.link)} {test.link.r !== null && formatSigned(test.link.r, 3)}
        </b>
        .
      </p>
      {rateNotes[row.id] && <p>{rateNotes[row.id]}</p>}
      <p>Выберите год, за который пропустим изменения показателя и цены нефти Brent.</p>
      <div className="dc-list" role="group" aria-label="Пропустить годовое изменение">
        {LATER.map((year) => {
          const result = row.tests.find((t) => t.year === year)
          if (!result)
            return (
              <p className="dc-result" key={year}>
                {year} <span>Нет данных</span>
              </p>
            )
          const { link, changed } = result
          return (
            <button
              key={year}
              type="button"
              aria-pressed={test.year === year}
              onClick={() => onSelect(pickOmission(index, year))}
            >
              <b className="dc-result">
                <span>Без {year}</span>
                <span>
                  {reading(link)} {link.r !== null && formatSigned(link.r, 3)}
                </span>
              </b>
              <span data-kind={changed ? 'changed' : undefined}>
                {changed ? 'Категория изменилась' : 'Категория прежняя'}
              </span>
            </button>
          )
        })}
      </div>
    </>
  )
}

function Periods({ size, index, select }: PeriodsProps & { size: number }) {
  const start = Math.floor(index / size) * size
  const row = series[index]
  return (
    <>
      <div className="dc-summary" aria-live="polite" aria-atomic="true">
        <p className="dc-scope">
          {!row.missing && 'Исходные данные · '}
          {row.yearsLabel}
        </p>
        <div className="dc-explanation">
          <b className="display">{row.label}</b>
          {rateNotes[row.id] && <p>{rateNotes[row.id]}</p>}
        </div>
        {row.id === 'tax' ? (
          <p className="dc-note">Налоги граждан и компаний здесь не разделены.</p>
        ) : row.first && row.second ? (
          <div className="dc-pair">
            <Score link={row.first} />
            <Score link={row.second} />
          </div>
        ) : (
          <p className="dc-note">{coverageNote(row)}</p>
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
          Без сравнения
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
            aria-description={s.comparison ?? s.label}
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
                  title={`${YEARS[j]} · ${kind === 'empty' ? 'нет данных' : kind === 'level' ? 'есть значение, без сравнения изменений с нефтью' : 'сравниваем изменение за год с изменением цены нефти'}`}
                />
              ))
            )}
          </button>
        ))}
      </div>
      <Controls
        title="Наличие данных"
        index={index}
        size={size}
        count={series.length}
        choose={select}
      >
        <PeriodList index={index} select={select} />
      </Controls>
    </>
  )
}

function Fragile({ size, omission, onSelect }: OmissionProps & { size: number }) {
  const { index, row, test } = omission
  const start = Math.floor(index / size) * size
  const select = (i: number, year = test.year) => onSelect(pickOmission(i, year))
  return (
    <>
      <div className="dc-title">
        <div>
          <b className="display">{row.comparison}</b>
          {rateNotes[row.id] && <p>{rateNotes[row.id]}</p>}
        </div>
        <label>
          <span>Пропустить изменение за</span>
          <select value={test.year} onChange={(e) => select(index, Number(e.target.value))}>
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
        <span className="sr-only">{row.comparison}.</span>
        <Score link={row.full} />
        <Score link={test.link} label={`Без ${test.year}-го`} />
      </div>
      <p className="dc-key">
        <span>
          <i data-kind="changed" />
          Категория изменилась
        </span>
        <span>
          <i data-kind="same" />
          Категория прежняя
        </span>
        <span>
          <i data-kind="empty" />
          Нет данных
        </span>
      </p>
      <div className="dc-axis" aria-hidden>
        <span>Год изменения</span>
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
            ? `Категория силы связи меняется, если пропустить изменение за любой год из списка — ${s.changed.join(', ')}`
            : 'Категория силы связи сохраняется'
          return (
            <button
              type="button"
              key={s.id}
              aria-pressed={row === s}
              aria-description={`${s.comparison}. ${note}`}
              aria-keyshortcuts="ArrowLeft ArrowRight"
              onClick={(event) => {
                const target = event.target
                if (target instanceof HTMLElement && target.dataset.kind === 'empty') return
                const year = target instanceof HTMLElement && target.dataset.year
                select(start + i, year ? Number(year) : test.year)
              }}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
                event.preventDefault()
                const from = Math.max(
                  0,
                  s.tests.findIndex((t) => t.year === test.year),
                )
                const direction = event.key === 'ArrowLeft' ? -1 : 1
                select(
                  start + i,
                  s.tests[(from + direction + s.tests.length) % s.tests.length].year,
                )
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
                        ? `Без изменения за ${y} год · ${reading(t.link)}. ${details(t.link)}`
                        : `${y} · нет оценки`
                    }
                  />
                )
              })}
            </button>
          )
        })}
      </div>
      <Controls
        title="Без одного года"
        subtitle={row.comparison}
        index={index}
        size={size}
        count={checks.length}
        choose={select}
      >
        <OmissionList omission={omission} onSelect={onSelect} />
      </Controls>
    </>
  )
}

export function DataCoverage(props: Props) {
  const [ref, { width, height }] = useSize<HTMLDivElement>()
  const periods = props.state === 'periods'
  const count = periods ? series.length : checks.length
  // On a short phone plot, leave room for the selected row, legend and page buttons.
  const fitsAll = height >= 110 + count * 17
  const capacity =
    width < 520
      ? Math.floor((height - 135) / 32)
      : fitsAll
        ? count
        : Math.floor((height - 110) / 27)
  const size = Math.min(count, Math.max(2, capacity))
  const style = { '--dc-years': periods ? YEARS.length : LATER.length } as CSSProperties
  return (
    <div className="dc" ref={ref} data-state={props.state} style={style}>
      <div className="dc-panel">
        {periods ? <Periods size={size} {...props} /> : <Fragile size={size} {...props} />}
      </div>
    </div>
  )
}
