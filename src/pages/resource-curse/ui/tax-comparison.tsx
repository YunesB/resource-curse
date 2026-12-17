import { useId, useState } from 'react'
import finance from '@/shared/data/finance.json'
import { formatNumber, formatSigned } from '@/shared/lib/format'
import './tax-comparison.css'

const years = [2023, 2024, 2025] as const
type Year = (typeof years)[number]
type Scene = 'taxes' | 'pit'
type StateBudget = (typeof finance.state)[keyof typeof finance.state]
const stateBudget: Partial<Record<Year, StateBudget>> = finance.state

const labels = {
  taxes: ['Во всех налогах', 'К ВВП'],
  pit: ['Доля в налогах', 'Сумма ИПН'],
}

function point(scene: Scene, year: Year, alternate: boolean) {
  if (scene === 'taxes') {
    const row = finance.consolidated[year]
    return {
      amount: row.nonoil_tax,
      base: alternate ? row.gdp : row.total_tax,
      value: alternate ? row.nonoil_gdp_pct : row.nonoil_share_pct,
    }
  }
  // The state budget releases in this comparison cover only the two endpoints.
  const row = stateBudget[year]
  if (!row) return null
  return {
    amount: row.pit,
    base: row.tax_total,
    value: alternate ? row.pit : row.pit_share_pct,
  }
}

function mode(scene: Scene, alternate: boolean) {
  const money = scene === 'pit' && alternate
  const digits = money || (scene === 'taxes' && !alternate) ? 1 : 2
  const rows = years.map((year) => point(scene, year, alternate))
  const change = rows.at(-1)!.value - rows[0]!.value
  return {
    rows,
    digits,
    money,
    label: labels[scene][alternate ? 1 : 0],
    change: formatSigned(change, digits) + (money ? ' млрд ₸' : ' п. п.'),
  }
}

// Moving the cap and the liquid together keeps the projected depth constant.
// The top of the front face is the exact reading on the scale.
function Column({ share }: { share: number }) {
  const id = useId()
  const silhouette = 'M4 0L28 -12H108V188L84 200H4Z'
  return (
    <svg viewBox="0 0 112 200" preserveAspectRatio="none" aria-hidden>
      <defs>
        <clipPath id={id + '-glass'}>
          <path d={silhouette} />
        </clipPath>
        <linearGradient id={id + '-edge'}>
          <stop stopColor="white" stopOpacity=".5" />
          <stop offset=".05" stopColor="white" stopOpacity=".08" />
          <stop offset=".2" stopColor="white" stopOpacity="0" />
          <stop offset=".7" stopColor="#05151c" stopOpacity=".21" />
          <stop offset=".77" stopColor="white" stopOpacity=".33" />
          <stop offset=".79" stopColor="#020a13" stopOpacity=".35" />
          <stop offset="1" stopColor="#031216" stopOpacity=".15" />
        </linearGradient>
        <linearGradient id={id + '-depth'} x2="0" y2="1">
          <stop stopColor="#00141a" stopOpacity=".05" />
          <stop offset=".4" stopColor="#00141a" stopOpacity=".55" />
          <stop offset="1" stopColor="#00141a" stopOpacity=".95" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id}-glass)`}>
        <path fill="#243035" d={silhouette} />
        <g className="tc-fill" style={{ transform: `translateY(-${share * 100}%)` }}>
          <path fill="currentColor" d="M4 200L28 188H108V400H4Z" />
          <rect x="4" y="200" width="104" height="200" fill={`url(#${id}-depth)`} />
          <path
            d="M4 200L28 188H108L84 200Z"
            stroke="white"
            strokeWidth="1"
            fill="white"
            fillOpacity=".27"
          />
        </g>
        <rect x="4" y="-12" width="104" height="212" fill={`url(#${id}-edge)`} />
        <path d="M4 0L28 -12H108L84 0Z" fill="white" opacity=".13" />
      </g>
      <path
        d={silhouette + 'M4 0H84V200M84 0L108 -12'}
        fill="none"
        stroke="#e1faff"
        strokeOpacity=".48"
        strokeWidth=".8"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function TaxPlot({ scene }: { scene: Scene }) {
  const [index, setIndex] = useState(0)
  const name = useId()
  const modes = [mode(scene, false), mode(scene, true)]
  const { rows, money, digits, label } = modes[index]
  const step = Math.ceil(Math.max(...rows.map((row) => row?.amount ?? 0)) / 300) * 100
  const axis = money ? [0, step, 2 * step, 3 * step] : [0, 25, 50, 75, 100]
  const limit = axis.at(-1)!
  const numerator = scene === 'pit' ? 'ИПН' : 'Без нефти'
  const basis = scene === 'taxes' && index === 1 ? 'ВВП' : 'Налоги'

  return (
    <figure className="tc" data-alt={index === 1 || undefined}>
      <figcaption>
        <b className="display">{scene === 'taxes' ? 'Ненефтяные налоги' : 'ИПН · госбюджет'}</b>
        <span>2023 → 2025</span>
      </figcaption>
      <div
        className="tc-modes"
        role="radiogroup"
        aria-label={scene === 'taxes' ? 'База сравнения' : 'Показатель'}
      >
        {modes.map((m, i) => (
          <label key={m.label}>
            <input
              type="radio"
              className="sr-only"
              name={name}
              checked={index === i}
              onChange={() => setIndex(i)}
            />
            <span>{m.label}</span>
            <b>{m.change}</b>
          </label>
        ))}
      </div>
      <div className="tc-plot" aria-hidden>
        {axis.map((n) => (
          <span className="tc-grid" key={n} style={{ bottom: (n / limit) * 100 + '%' }}>
            <span>
              {formatNumber(n)}
              {!money && '%'}
            </span>
          </span>
        ))}
        {rows.map((row, i) => (
          <div className="tc-bar" key={years[i]}>
            {row ? (
              <>
                <strong className="display">
                  {formatNumber(row.value, digits)}
                  {!money && '%'}
                </strong>
                <Column share={row.value / limit} />
              </>
            ) : (
              <>
                <strong>—</strong>
                <span className="tc-missing">Нет в выборке</span>
              </>
            )}
          </div>
        ))}
      </div>
      <table aria-live="polite">
        <caption className="sr-only">
          {label}, {money ? 'млрд ₸' : '%'}
        </caption>
        <thead>
          <tr>
            <th scope="col">млрд ₸</th>
            {years.map((year) => (
              <th key={year} scope="col">
                {year}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="sr-only">
            <th scope="row">{label}</th>
            {rows.map((row, i) => (
              <td key={years[i]}>
                {row
                  ? formatNumber(row.value, digits) + (money ? ' млрд ₸' : '%')
                  : 'Нет в выборке'}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">{numerator}</th>
            {rows.map((row, i) => (
              <td key={years[i]}>{row ? formatNumber(row.amount, 1) : '—'}</td>
            ))}
          </tr>
          <tr>
            <th scope="row">{basis}</th>
            {rows.map((row, i) => (
              <td key={years[i]}>{row ? formatNumber(row.base, 1) : '—'}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </figure>
  )
}

export function TaxComparison({ state }: { state: Scene }) {
  return <TaxPlot key={state} scene={state} />
}
