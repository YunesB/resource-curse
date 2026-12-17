import { useState } from 'react'
import finance from '@/shared/data/finance.json'
import { formatNumber as fmt, formatSigned } from '@/shared/lib/format'
import { FUND_YEARS as years } from '../model/finance'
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
    { label: 'Из фонда', detail: 'Использование средств', amount: -fund.total_uses, tone: 'amber' },
    {
      label: 'Инвестдоход',
      detail: 'Инвестиционный доход с учётом курсовой разницы',
      amount: fund.investment_income,
      tone: 'lilac',
    },
    {
      label: 'Прочее',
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

function FundBalance() {
  const [year, setYear] = useState<Year>(2025)
  const { opening, closing, fx_in_investment } = finance.fund[year]
  const bars = waterfall(year)
  return (
    <figure className="fb-balance">
      <figcaption>
        <b>Нацфонд · млрд ₸</b>
        <div role="group" aria-label="Год отчёта Нацфонда">
          {years.map((y) => (
            <button key={y} type="button" aria-pressed={year === y} onClick={() => setYear(y)}>
              {y}
            </button>
          ))}
        </div>
      </figcaption>
      <div className="fb-stock" aria-live="polite">
        <span>
          На начало года<b className="display">{fmt(opening, 1)}</b>
        </span>
        <i aria-hidden />
        <span>
          На конец года<b className="display">{fmt(closing, 1)}</b>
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
              <b>{formatSigned(amount, 1)}</b>
              <span aria-hidden>{label}</span>
            </div>
          </div>
        ))}
      </div>
      <p>
        Инвестдоход включает курсовую разницу <b>{formatSigned(fx_in_investment, 1)} млрд ₸</b>.
        Суммы округлены.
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
  const [excludeFund, setFund] = useState(true)
  const [excludeDuty, setDuty] = useState(true)
  const nonOil = excludeFund && excludeDuty
  const general = !excludeFund && !excludeDuty
  // Keep the published amount and GDP share when both revenues are excluded.
  const amount = nonOil ? total : base + (excludeFund ? transfers : 0) + (excludeDuty ? duty : 0)
  const ratio = nonOil ? -budget.non_oil_balance_pct_gdp : (amount / budget.gdp) * 100
  return (
    <figure className="fb-gap">
      <figcaption aria-live="polite">
        <b>
          {nonOil ? 'Ненефтяной дефицит' : general ? 'Общий дефицит' : 'Условный дефицит'} · 2025
        </b>
        <div>
          <span>
            <strong className="display">{fmt(amount, 1)}</strong> млрд ₸
          </span>
          <span>{fmt(ratio, 1)}% ВВП</span>
        </div>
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
          <div role="group" aria-label="Исключить из доходов бюджета">
            <p>Исключить из доходов</p>
            <label data-tone="mint">
              <input
                type="checkbox"
                checked={excludeDuty}
                onChange={(e) => setDuty(e.target.checked)}
              />
              <span>
                Пошлину на экспорт сырой нефти<b>{fmt(duty, 1)} млрд ₸</b>
              </span>
            </label>
            <label data-tone="amber">
              <input
                type="checkbox"
                checked={excludeFund}
                onChange={(e) => setFund(e.target.checked)}
              />
              <span>
                Трансферты Нацфонда<b>{fmt(transfers, 1)} млрд ₸</b>
              </span>
            </label>
          </div>
          <div data-tone="blue">
            <i aria-hidden />
            <span>
              Общий дефицит<b>{fmt(base, 1)} млрд ₸</b>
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
