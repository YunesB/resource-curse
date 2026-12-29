import { useContext, useState } from 'react'
import finance from '@/shared/data/finance.json'
import { formatNumber as fmt, formatSigned } from '@/shared/lib/format'
import { FUND_YEARS as years, trillions } from '../model/finance'
import { BudgetView } from '../model/budget-view'
import './finance-bridge.css'

type Year = (typeof years)[number]

function waterfall(year: Year) {
  const fund = finance.fund[year]
  const parts = [
    {
      label: 'В фонд',
      detail: 'Поступления без инвестиционного дохода',
      amount: fund.inflows,
      tone: 'mint',
    },
    { label: 'Расходы', detail: 'Все расходы фонда', amount: -fund.total_uses, tone: 'amber' },
    {
      label: 'Инвестдоход',
      detail: 'Инвестиционный доход с учётом курсовой разницы',
      amount: fund.investment_income,
      tone: 'lilac',
    },
    {
      label: 'Поправки',
      detail: 'Прочие корректировки',
      amount: fund.other_adjustments,
      tone: 'silver',
    },
  ]
  let sum = 0
  const bars = parts.map((part) => {
    const from = sum
    sum += part.amount
    return { ...part, from, to: sum }
  })
  bars.push({
    label: 'Итог',
    detail: 'Изменение остатка',
    amount: fund.balance_change,
    tone: 'blue',
    from: 0,
    to: fund.balance_change,
  })
  return bars
}

// Anchor the zero line and the scale across years, including negative subtotals.
const levels = [0, ...years.flatMap((year) => waterfall(year).map((bar) => bar.to))]
const low = Math.floor(Math.min(...levels) / 1000) * 1000
const high = Math.ceil(Math.max(...levels) / 1000) * 1000
const ordinate = (value: number) => `${((value - low) / (high - low)) * 100}%`
// A value below 5 billion tenge would round to zero at two decimal places in trillions.
const needsPrecision = (billions: number) => billions !== 0 && Math.abs(billions) < 5

function FundBalance() {
  const [{ balance: year }, setView] = useContext(BudgetView)!
  const { opening, closing, inflows, total_uses, balance_change } = finance.fund[year]
  const bars = waterfall(year)
  return (
    <figure className="fb-balance">
      <figcaption>
        <b>Нацфонд · трлн ₸</b>
        <div role="group" aria-label="Год отчёта Нацфонда">
          {years.map((y) => (
            <button
              key={y}
              type="button"
              aria-pressed={year === y}
              onClick={() => setView((view) => ({ ...view, balance: y }))}
            >
              {y}
            </button>
          ))}
        </div>
      </figcaption>
      <div className="fb-stock" aria-live="polite">
        <span>
          На начало года<b className="display">{trillions(opening)}</b>
        </span>
        <i aria-hidden />
        <span>
          На конец года<b className="display">{trillions(closing)}</b>
        </span>
      </div>
      <div className="fb-fall">
        <div className="fb-zero" aria-hidden style={{ bottom: ordinate(0) }}>
          <span>0</span>
        </div>
        {bars.map(({ label, detail, amount, tone, from, to }, i) => (
          <div key={label} data-tone={tone}>
            <div className="fb-plot" aria-hidden>
              {i < bars.length - 1 && <i style={{ bottom: ordinate(to) }} />}
              <div
                className="fb-glass"
                style={{
                  bottom: ordinate(Math.min(from, to)),
                  height: `${(Math.abs(amount) / (high - low)) * 100}%`,
                }}
              />
            </div>
            <div className="fb-label">
              <span className="sr-only">{detail}</span>
              <b>{formatSigned(amount / 1000, needsPrecision(amount) ? 4 : 2)}</b>
              <span aria-hidden>{label}</span>
            </div>
          </div>
        ))}
      </div>
      <p aria-live="polite" aria-atomic="true">
        Поступления минус расходы <b>{formatSigned((inflows - total_uses) / 1000)} трлн ₸</b>.
        <br />
        Точка — поправки. Инвестдоход включает курсовую разницу. Итог{' '}
        <b>{formatSigned(balance_change / 1000)} трлн ₸</b> считаем до округления.
      </p>
    </figure>
  )
}

const budget = finance.balance[2025]
const total = -budget.non_oil_balance
const base = -budget.overall_balance
const transfers = finance.fund[2025].transfers
const duty = finance.state[2025].crude_export_duty
const share = (value: number) => `${(value / total) * 100}%`

function Deficit() {
  const [excludeFund, setExcludeFund] = useState(true)
  const [excludeDuty, setExcludeDuty] = useState(true)
  const nonOil = excludeFund && excludeDuty
  const general = !excludeFund && !excludeDuty
  // Keep the published amount and GDP share when both revenues are excluded.
  const amount = nonOil ? total : base + (excludeFund ? transfers : 0) + (excludeDuty ? duty : 0)
  const ratio = nonOil ? -budget.non_oil_balance_pct_gdp : (amount / budget.gdp) * 100
  const scenario = nonOil
    ? 'Ненефтяной дефицит'
    : excludeDuty
      ? 'Без пошлины'
      : 'Без переводов Нацфонда'
  return (
    <figure className="fb-gap">
      <figcaption aria-live="polite">
        <b>{general ? 'Общий дефицит' : `Сценарий · ${scenario}`} · 2025</b>
        <div>
          <span>
            <strong className="display">{trillions(amount, 3)}</strong> трлн ₸
          </span>
          <span>{fmt(ratio, 1)}% ВВП</span>
        </div>
        <p>
          {general
            ? 'Оба источника учтены. Расходы те же.'
            : `На ${trillions(amount - base, 3)} трлн ₸ больше общего дефицита.`}
        </p>
      </figcaption>
      <div className="fb-scenario">
        <div className="fb-stack" aria-hidden>
          <div className="fb-glass" data-tone="blue" style={{ height: share(base) }} />
          <div
            className="fb-glass"
            data-tone="amber"
            style={{ bottom: share(base), height: share(transfers), opacity: excludeFund ? 1 : 0 }}
          />
          <div
            className="fb-glass"
            data-tone="mint"
            style={{
              bottom: share(base + (excludeFund ? transfers : 0)),
              height: share(duty),
              opacity: excludeDuty ? 1 : 0,
            }}
          />
        </div>
        <div className="fb-options">
          <div role="group" aria-label="Учесть в доходах бюджета">
            <p>Учесть в доходах</p>
            <label data-tone="mint">
              <input
                type="checkbox"
                checked={!excludeDuty}
                onChange={(e) => setExcludeDuty(!e.target.checked)}
              />
              <span>
                Пошлину на экспорт нефти
                <b>
                  {excludeDuty ? 'Без неё не хватает ещё ' : 'Учтено '}
                  {trillions(duty, 3)} трлн ₸
                </b>
              </span>
            </label>
            <label data-tone="amber">
              <input
                type="checkbox"
                checked={!excludeFund}
                onChange={(e) => setExcludeFund(!e.target.checked)}
              />
              <span>
                Переводы Нацфонда
                <b>
                  {excludeFund ? 'Без них не хватает ещё ' : 'Учтено '}
                  {trillions(transfers, 3)} трлн ₸
                </b>
              </span>
            </label>
          </div>
          <div data-tone="blue">
            <i aria-hidden />
            <span>
              Общий дефицит<b>{trillions(base, 3)} трлн ₸</b>
            </span>
          </div>
        </div>
      </div>
    </figure>
  )
}

export function FinanceBridge({ state }: { state: 'balance' | 'gap' }) {
  return <div className="fb">{state === 'balance' ? <FundBalance /> : <Deficit />}</div>
}
