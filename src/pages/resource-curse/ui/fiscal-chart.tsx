import { useContext } from 'react'
import { useSize } from '@/shared/lib/use-size'
import { LinePanel, TooltipTitle, TooltipRow } from '@/shared/ui/chart'
import { formatChange, formatNumber as fmt } from '@/shared/lib/format'
import { DataCoverage } from '@/widgets/data-coverage'
import { PER_PERSON, type BudgetStep } from '../model/chapters'
import { BudgetView } from '../model/budget-view'
import { incomeParts, INCOME_YEARS, trillions } from '../model/finance'
import { FinanceBridge } from './finance-bridge'
import { FundRing } from './fund-ring'
import { FundTransfers } from './fund-transfers'
import { TaxComparison } from './tax-comparison'
import './fiscal-chart.css'

function FundIncome() {
  const [{ income: year }, setView] = useContext(BudgetView)!
  const { total, share, fromFund, other } = incomeParts(year)
  const percent = fmt(share, 1) + '%'
  return (
    <figure className="fi-panel fi-income">
      <figcaption>
        <strong>
          Республиканский бюджет
          <small>Центральное правительство</small>
        </strong>
        <div className="fi-tabs" role="group" aria-label="Год бюджета">
          {INCOME_YEARS.map((y) => (
            <button
              key={y}
              type="button"
              aria-pressed={year === y}
              onClick={() => setView((view) => ({ ...view, income: y }))}
            >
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
              {trillions(fromFund)}
              <span className="sr-only"> трлн ₸, {percent} доходов</span>
            </dd>
          </div>
          <div>
            <dt>Остальные доходы</dt>
            <dd className="display">{trillions(other)}</dd>
          </div>
          <div>
            <dt>Доходы, трлн ₸</dt>
            <dd className="display">{trillions(total)}</dd>
          </div>
        </dl>
      </div>
    </figure>
  )
}

const perPerson = new Map(PER_PERSON.map(({ x, value }) => [x, value]))
const relativeGrowth = (from: number, to: number) =>
  formatChange(perPerson.get(to)! / perPerson.get(from)! - 1)
const downturn = relativeGrowth(2014, 2016)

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
      <dl>
        <div>
          <dt>2006–{end.x}</dt>
          <dd className="display">+{change}</dd>
        </div>
        <div>
          <dt>2014–2016</dt>
          <dd className="display">{downturn}</dd>
        </div>
      </dl>
      <div ref={plot}>
        <LinePanel
          data={PER_PERSON}
          height={height}
          yDomain={[0, 80]}
          yTicks={[0, 20, 40, 60, 80]}
          formatTick={(value) => value + '%'}
          color="var(--amber)"
          endLabel={change}
          highlight={{ from: 2014, to: 2016, color: 'var(--blue)' }}
          formatValue={growth}
          tooltip={({ x, y }) => (
            <>
              <TooltipTitle>{x} год</TooltipTitle>
              <TooltipRow color="var(--amber)" value={growth(y)} label="к 2006 г." />
              {perPerson.has(x - 1) && (
                <TooltipRow color="var(--ink-2)" value={relativeGrowth(x - 1, x)} label="за год" />
              )}
            </>
          )}
          ariaLabel={`Рост реального ВВП на человека с 2006 по ${end.x} год составил ${change}. Изменение с 2014 по 2016 год составило ${downturn}.`}
        />
      </div>
      <p>Линия показывает рост к 2006 году в ценах 2021 года. Голубым выделен спад за два года.</p>
    </figure>
  )
}

export function FiscalChart({ state }: { state: BudgetStep['state'] }) {
  const [{ coverage, omission }, setView] = useContext(BudgetView)!
  if (state === 'periods')
    return (
      <DataCoverage
        state={state}
        index={coverage}
        select={(index) => setView((view) => ({ ...view, coverage: index }))}
      />
    )
  if (state === 'fragile')
    return (
      <DataCoverage
        state={state}
        omission={omission}
        onSelect={(choice) => setView((view) => ({ ...view, omission: choice }))}
      />
    )
  if (state === 'balance' || state === 'gap') return <FinanceBridge state={state} />
  if (state === 'taxes' || state === 'pit') return <TaxComparison state={state} />
  return (
    <div className="fi">
      {state === 'income' ? <FundIncome /> : state === 'flows' ? <FundTransfers /> : <Growth />}
    </div>
  )
}
