import { useState } from 'react'
import { useSize } from '@/shared/lib/use-size'
import { LinePanel, TooltipTitle, TooltipRow } from '@/shared/ui/chart'
import { formatNumber as fmt } from '@/shared/lib/format'
import { DataCoverage } from '@/widgets/data-coverage'
import { PER_PERSON, type BudgetStep } from '../model/chapters'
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

function Growth() {
  const [plot, { height }] = useSize<HTMLDivElement>()
  const end = PER_PERSON.at(-1)!
  const growth = (value: number) => fmt(value, 1) + '%'
  const change = growth(end.y)
  return (
    <figure className="fi-panel fi-growth">
      <figcaption>
        <strong>Реальный ВВП на человека</strong>
        <span>Казахстан</span>
      </figcaption>
      <p>
        <b className="display">+{change}</b> с 2006 по {end.x} год
      </p>
      <div ref={plot}>
        <LinePanel
          data={PER_PERSON}
          height={height}
          yDomain={[0, 80]}
          yTicks={[0, 20, 40, 60, 80]}
          formatTick={(value) => value + '%'}
          color="var(--amber)"
          endLabel={change}
          formatValue={growth}
          tooltip={({ x, y }) => (
            <>
              <TooltipTitle>{x} год</TooltipTitle>
              <TooltipRow color="var(--amber)" value={growth(y)} label="к 2006 г." />
            </>
          )}
          ariaLabel={`Рост реального ВВП на человека относительно 2006 года. К ${end.x} году он составил ${change}.`}
        />
      </div>
      <p>Рост по сравнению с 2006 годом. Все значения пересчитаны в цены 2021 года.</p>
    </figure>
  )
}

export function FiscalChart({ state }: { state: BudgetStep['state'] }) {
  if (state === 'periods' || state === 'fragile') return <DataCoverage state={state} />
  if (state === 'balance' || state === 'gap') return <FinanceBridge state={state} />
  if (state === 'taxes' || state === 'pit') return <TaxComparison state={state} />
  return (
    <div className="fi">
      {state === 'income' ? <FundIncome /> : state === 'flows' ? <FundTransfers /> : <Growth />}
    </div>
  )
}
