import { useRef, useState } from 'react'
import { formatNumber as fmt } from '@/shared/lib/format'
import finance from '@/shared/data/finance.json'
import {
  ANNUAL_MAX,
  FUND_YEARS,
  MONTHLY_MAX,
  MONTHLY_TRANSFERS,
  MONTHS,
  transferAmount,
} from '../model/finance'
import './fund-transfers.css'

const ceiling = Math.ceil(MONTHLY_MAX / 200) * 200
const ticks = Array.from({ length: 5 }, (_, i) => (i * ceiling) / 4)

export function FundTransfers() {
  const [monthly, setMonthly] = useState(false)
  const monthlyTab = useRef<HTMLButtonElement>(null)
  const [year, setYear] = useState(2025)
  const [month, setMonth] = useState(0)
  const current = MONTHLY_TRANSFERS.find((row) => row.year === year)!
  const report = current.reportedTotal
  return (
    <figure className="fi-panel ft">
      <figcaption>
        <strong>
          Переводы <span>· млрд ₸</span>
        </strong>
        <div className="fi-tabs" role="group" aria-label="Периодичность переводов">
          <button type="button" aria-pressed={!monthly} onClick={() => setMonthly(false)}>
            За год
          </button>
          <button
            type="button"
            ref={monthlyTab}
            aria-pressed={monthly}
            onClick={() => setMonthly(true)}
          >
            По месяцам
          </button>
        </div>
      </figcaption>
      {monthly ? (
        <div className="ft-monthly">
          <div className="fi-tabs" role="group" aria-label="Год перевода">
            {MONTHLY_TRANSFERS.map(({ year: y }) => (
              <button key={y} type="button" aria-pressed={y === year} onClick={() => setYear(y)}>
                {y}
              </button>
            ))}
          </div>
          <div className="ft-reading" aria-live="polite" aria-atomic="true">
            <p>
              <span className="sr-only">{year} год, млрд ₸. </span>
              {MONTHS[month]} <b>{transferAmount(current.values[month])}</b>
            </p>
            <p>
              За 12 месяцев <b>{transferAmount(current.total)}</b>
            </p>
          </div>
          <div className="ft-chart">
            {ticks.map((tick) => (
              <i aria-hidden key={tick} style={{ bottom: (tick / ceiling) * 100 + '%' }}>
                {tick}
              </i>
            ))}
            {current.values.map((value, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={month === i}
                aria-label={`${MONTHS[i]} ${year} · ${transferAmount(value)} млрд ₸`}
                onClick={() => setMonth(i)}
              >
                <span className="ft-column" style={{ height: (value / ceiling) * 100 + '%' }} />
                <span className="ft-month">{MONTHS[i].slice(0, 3)}</span>
              </button>
            ))}
          </div>
          <p className="ft-note">
            {report !== undefined && current.total !== report
              ? `В годовом отчёте ${fmt(report)} млрд ₸. Месячные суммы даны в целых миллиардах.`
              : 'Нацбанк · выберите месяц на графике'}
          </p>
        </div>
      ) : (
        <div className="ft-annual">
          <div className="ft-legend">
            <span>Гарантированный</span>
            <span>Целевые</span>
          </div>
          {FUND_YEARS.map((y) => {
            const row = finance.fund[y]
            return (
              <button
                type="button"
                key={y}
                onClick={() => {
                  // This button disappears when switching to the monthly chart.
                  monthlyTab.current?.focus({ preventScroll: true })
                  setYear(y)
                  setMonthly(true)
                }}
              >
                <span className="ft-year">
                  {y} <span>По месяцам ↗</span>
                  <b>
                    {fmt(row.transfers)} <span>млрд ₸</span>
                  </b>
                </span>
                <span className="ft-parts">
                  <span style={{ width: (row.guaranteed / ANNUAL_MAX) * 100 + '%' }}>
                    <span className="sr-only">Гарантированный </span>
                    {fmt(row.guaranteed)}
                  </span>
                  <span style={{ width: (row.targeted / ANNUAL_MAX) * 100 + '%' }}>
                    <span className="sr-only">Целевые </span>
                    {fmt(row.targeted)}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      )}
    </figure>
  )
}
