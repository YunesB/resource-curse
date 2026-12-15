import { formatNumber } from '@/shared/lib/format'
import { FISCAL, type FiscalState } from '../model/finance'

const colors = ['var(--oil)', 'var(--tenge)', 'var(--ink-2)']

export function FiscalChart({ state }: { state: FiscalState }) {
  const { heading, unit, rows, labels, stacked } = FISCAL[state]
  const limit =
    state === 'taxes' ? 100 : Math.max(...rows.map((row) => row.values.reduce((a, b) => a + b, 0)))
  const digits = state === 'flows' ? 0 : 1
  return (
    <figure className="rc-finance" data-state={state}>
      <figcaption>
        <strong className="display">{heading}</strong>
        <span>{unit}</span>
      </figcaption>
      <div className="rc-finance-key">
        {labels.map((label, i) => (
          <span key={label}>
            <i style={{ background: colors[i] }} />
            {label}
          </span>
        ))}
      </div>
      {rows.map(({ name, values, note }) => (
        <div key={name} className="rc-finance-row">
          <div>
            <b>{name}</b>
            <span>{note}</span>
          </div>
          <div className={stacked ? 'is-stack' : 'is-pair'}>
            {values.map((value, i) => (
              <div
                key={labels[i]}
                className="rc-finance-part"
                style={{ width: `${(value / limit) * 100}%`, background: colors[i] }}
              >
                <span className="sr-only">{labels[i]} </span>
                <span>{formatNumber(value, state === 'taxes' && i === 1 ? 2 : digits)}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </figure>
  )
}
