import { useState } from 'react'
import { methodLink, pairYears } from '@/entities/resource-curse'
import { formatNumber as fmt, formatSigned } from '@/shared/lib/format'
import { DataCoverage } from '@/widgets/data-coverage'
import type { BudgetStep } from '../model/chapters'
import { incomeParts, INCOME_YEARS } from '../model/finance'
import { FinanceBridge } from './finance-bridge'
import { FundRing } from './fund-ring'
import { FundTransfers } from './fund-transfers'
import { TaxComparison } from './tax-comparison'
import './fiscal-chart.css'

function FundIncome() {
  const [year, setYear] = useState<(typeof INCOME_YEARS)[number]>(2025)
  const { total, share, fromFund, other } = incomeParts(year)
  const percent = fmt(share, 1) + '%'
  return (
    <figure className="fi-panel fi-income">
      <figcaption>
        <strong>
          Доходы бюджета <span>· млрд ₸</span>
        </strong>
        <div className="fi-tabs" role="group" aria-label="Год бюджета">
          {INCOME_YEARS.map((y) => (
            <button key={y} type="button" aria-pressed={year === y} onClick={() => setYear(y)}>
              {y}
            </button>
          ))}
        </div>
      </figcaption>
      <div className="fi-composition" aria-live="polite">
        <FundRing fraction={share / 100} value={percent} caption="из Нацфонда" />
        <dl>
          <div>
            <dt>Нацфонд</dt>
            <dd className="display">
              {fmt(fromFund)}
              <span className="sr-only"> млрд ₸, {percent} доходов</span>
            </dd>
          </div>
          <div>
            <dt>Остальные доходы</dt>
            <dd className="display">{fmt(other, 1)}</dd>
          </div>
          <div>
            <dt>Всего, млрд ₸</dt>
            <dd className="display">{fmt(total, 1)}</dd>
          </div>
        </dl>
      </div>
    </figure>
  )
}

function comparison(id: string, label: string, anchor: string) {
  const a = methodLink(id, 'changes-p1')
  const b = methodLink(id, 'changes-p2')
  return {
    label,
    anchor,
    scale: 'Связь с Brent · r',
    fraction: b.magnitude,
    values: [a, b].map((l) => ({
      year: pairYears(l),
      value: l.r === null ? '—' : formatSigned(l.r),
    })),
  }
}
const outcomes = [
  comparison('kzt', 'Курс тенге', 'read-changes-p2'),
  comparison('exp', 'Экспорт в $', 'questions-q2-rates'),
  {
    label: 'Нацфонд',
    anchor: 'open-income',
    scale: 'Доля в доходах',
    fraction: incomeParts(2025).share / 100,
    values: INCOME_YEARS.map((y) => ({
      year: String(y),
      value: fmt(incomeParts(y).share, 1) + '%',
    })),
  },
]

type Select = (target: string) => void

function Results({ onSelect }: { onSelect: Select }) {
  return (
    <figure className="fi-panel fi-results">
      <figcaption>
        <strong>Три итога</strong>
        <span>Выберите итог ↗</span>
      </figcaption>
      <div>
        {outcomes.map(({ label, anchor, scale, fraction, values }) => (
          <button type="button" key={anchor} onClick={() => onSelect(anchor)}>
            <span className="fi-title">
              <strong className="display">{label}</strong>
              <span>{scale}</span>
            </span>
            {fraction !== null && <FundRing fraction={fraction} value={values[1].value} />}
            <span className="fi-pairs">
              {values.map(({ year, value }) => (
                <span key={year}>
                  {year}
                  <b>{value}</b>
                </span>
              ))}
            </span>
          </button>
        ))}
      </div>
      <p>
        Для курса и экспорта в центре указан коэффициент r по годовым изменениям за второй период.
        Длина дуги соответствует модулю r.
      </p>
    </figure>
  )
}

export function FiscalChart({ state, onSelect }: { state: BudgetStep['state']; onSelect: Select }) {
  if (state === 'periods' || state === 'fragile') return <DataCoverage state={state} />
  if (state === 'balance' || state === 'gap') return <FinanceBridge state={state} />
  if (state === 'taxes' || state === 'pit') return <TaxComparison state={state} />
  return (
    <div className="fi">
      {state === 'income' ? (
        <FundIncome />
      ) : state === 'flows' ? (
        <FundTransfers />
      ) : (
        <Results onSelect={onSelect} />
      )}
    </div>
  )
}
