import { useContext, useId } from 'react'
import { RANGES, shiftLabel, comparisonLabel, splitLinks } from '@/entities/resource-curse'
import {
  BOUNDARIES,
  ORIGINAL_BOUNDARY,
  COMMON_GROUPS,
  COMMON_INDICATORS,
} from '../model/boundaries'
import { BoundaryView } from '../model/boundary-view'
import type { Pair } from './link-shift'
import './boundary-plot.css'

const [start, original] = RANGES.p1.changes
const end = RANGES.p2.changes[1]
// Preserve the order of the previous screen, including on a change of year.
const rows = [...COMMON_GROUPS.lower, ...COMMON_GROUPS.same, ...COMMON_GROUPS.higher]

export function BoundaryPlot({
  select,
  showList,
}: {
  select: (pair: Pair) => void
  showList: (state: 'boundary') => void
}) {
  const [boundary, setBoundary] = useContext(BoundaryView)!
  const { year, weaker } = boundary
  const name = useId()
  const changes = [...boundary.noLongerWeaker, ...boundary.newlyWeaker]
  return (
    <div className="bs">
      <p>Выберите последний год первого периода</p>
      <div role="radiogroup" aria-label="Последний год первого периода" className="bs-years">
        {BOUNDARIES.map((b) => (
          <label key={b.year}>
            <input
              type="radio"
              className="sr-only"
              name={name}
              checked={year === b.year}
              onChange={() => setBoundary(b)}
              aria-label={`${b.year} год, связь ослабла у ${b.weaker.length} из ${COMMON_INDICATORS.length}`}
            />
            {b.year}
          </label>
        ))}
      </div>
      <div
        className="bs-periods"
        style={{ gridTemplateColumns: `${year - start + 1}fr ${end - year}fr` }}
      >
        <span>
          {start}–{year}
        </span>
        <span>
          {year + 1}–{end}
        </span>
      </div>
      <div className="bs-result" aria-live="polite" aria-atomic="true">
        <span className="sr-only">
          {start}–{year} и {year + 1}–{end}.
        </span>
        <p>
          <span>
            <span className="bs-subject">
              Связь<span className="bs-oil"> с нефтью</span>{' '}
            </span>
            после {year}-го
          </span>{' '}
          <span>↓ Слабее</span>{' '}
          <b className="display">
            {weaker.length} из {COMMON_INDICATORS.length}
          </b>
        </p>
        <span className="sr-only">{weaker.map(shiftLabel).join(', ')}</span>
        <span>↑ Сильнее</span>
      </div>
      <div className="bs-names">
        {rows.map(({ ind }) => {
          const down = weaker.includes(ind)
          const changed = changes.includes(ind)
          const label = shiftLabel(ind)
          const comparison = ORIGINAL_BOUNDARY.weaker.includes(ind) ? 'слабее' : 'сильнее'
          const note =
            year === original
              ? 'Это те же периоды, что и на предыдущем шаге.'
              : `При границе в ${original}-м связь во втором периоде была ${comparison}. При границе в ${year}-м она ${changed ? 'теперь' : 'тоже'} ${down ? 'слабее' : 'сильнее'}.`
          return (
            <button
              type="button"
              key={ind.id}
              data-weaker={down || undefined}
              data-changed={changed || undefined}
              aria-label={`${label}, связь ${down ? 'ослабла' : 'усилилась'}. ${note} Открыть расчёт`}
              aria-haspopup="dialog"
              onClick={() =>
                select({
                  label,
                  note,
                  description: comparisonLabel(ind, 'changes'),
                  ...splitLinks(ind.id, year),
                })
              }
            >
              <span aria-hidden>{down ? '↓' : '↑'}</span>
              <span>
                {label} <small aria-hidden>↗</small>
              </span>
            </button>
          )
        })}
      </div>
      <div className="bs-guide">
        <span data-highlighted={changes.length || undefined}>
          {changes.length
            ? 'Золотым — отличия от 2016-го'
            : year === original
              ? 'Исходная граница'
              : 'Состав тот же, что в 2016-м'}
        </span>
        <button
          className="ls-enlarge"
          type="button"
          aria-haspopup="dialog"
          onClick={() => showList('boundary')}
        >
          Почему эти {COMMON_INDICATORS.length}? ↗
        </button>
      </div>
    </div>
  )
}
