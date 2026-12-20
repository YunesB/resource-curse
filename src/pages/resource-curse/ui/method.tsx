import { useState } from 'react'
import { scaleLinear } from 'd3-scale'
import { KZT_LINKS, type Link, type PeriodId } from '@/entities/resource-curse'
import { formatNumber, plural } from '@/shared/lib/format'
import './method.css'

const samples = Object.values(KZT_LINKS.changes)
const pairs = samples.flatMap((s) => s.points)

// Use identical axes for both periods, including zero, with space around the outer dots.
function scale(key: 'x' | 'y', range: number[]) {
  const values = pairs.map((p) => p[key])
  return scaleLinear()
    .domain([Math.min(0, ...values) - 0.03, Math.max(0, ...values) + 0.03])
    .nice(6)
    .range(range)
}

const x = scale('x', [45, 422])
const y = scale('y', [180, 33])

function PairPlot({ sample }: { sample: Link }) {
  const values = sample.points.map((p) => p.x)
  const start = Math.min(...values)
  const end = Math.max(...values)
  return (
    <svg viewBox="0 0 440 232" className="rc-plot" aria-hidden>
      <defs>
        <radialGradient id="rc-point" cx="32%" cy="22%" r="83%">
          <stop stopColor="#f0fff7" />
          <stop offset=".52" stopColor="#86e3cb" />
          <stop offset="1" stopColor="#298b81" />
        </radialGradient>
      </defs>
      {x.ticks(6).map((t) => (
        <g key={t} transform={`translate(${x(t)} 0)`}>
          <path d="M0 33V180" stroke={t ? '#ffffff19' : '#ffffff50'} />
          <text y={201} textAnchor="middle">
            {formatNumber(t, t ? 1 : 0)}
          </text>
        </g>
      ))}
      {y.ticks(5).map((t) => (
        <g key={t} transform={`translate(0 ${y(t)})`}>
          <path d="M45 0H422" stroke={t ? '#ffffff19' : '#ffffff50'} />
          <text x={34} y={5} textAnchor="end">
            {formatNumber(t, t ? 1 : 0)}
          </text>
        </g>
      ))}
      <text x="45" y="16" fill="var(--blue)">
        y · курс ₸/$
      </text>
      <text x="422" y="226" fill="var(--amber)" textAnchor="end">
        x · Brent
      </text>
      {sample.slope !== null && (
        <line
          x1={x(start)}
          y1={y(sample.slope * start + sample.intercept)}
          x2={x(end)}
          y2={y(sample.slope * end + sample.intercept)}
          stroke="var(--mint)"
          strokeDasharray="5 4"
          strokeWidth="1.6"
        />
      )}
      {sample.points.map((p) => (
        <g key={p.year} transform={`translate(${x(p.x)} ${y(p.y)})`}>
          <circle r={10} fill="var(--mint)" opacity=".09" />
          <circle r={5.5} fill="url(#rc-point)" stroke="#0a302e" strokeWidth=".8" />
        </g>
      ))}
    </svg>
  )
}

export function Method() {
  const [period, setPeriod] = useState<PeriodId>('p2')
  const sample = KZT_LINKS.changes[period]
  const n = sample.points.length
  return (
    <section id="method" tabIndex={-1} className="rc-section" aria-labelledby="method-title">
      <h2 className="rc-h2 display" id="method-title">
        Как устроен расчёт
      </h2>
      <div className="rc-method">
        <div className="rc-principles">
          <div>
            <h3 className="display">Что измеряем</h3>
            <p>
              На примере курса тенге и цены Brent покажем, как проверить корреляцию годовых
              изменений. Для каждого сравнения указываем единицы и период. Ряды и ссылки можно найти
              в меню «Данные» или «Источники» вверху главы.
            </p>
          </div>
          <div>
            <h3 className="display">Где граница вывода</h3>
            <p>
              Два ряда могут двигаться вместе из-за общего внешнего шока. Корреляция показывает силу
              и направление линейной связи. Чтобы установить причину, нужна отдельная проверка.
            </p>
          </div>
          <div>
            <h3 className="display">Как повторить расчёт</h3>
            <p>
              В файлах{' '}
              <a className="link" href="/data/resource-curse-results.csv" download>
                «Результаты»
              </a>{' '}
              и{' '}
              <a className="link" href="/data/resource-curse-pairs.csv" download>
                «Пары для расчёта»
              </a>{' '}
              выберите одинаковые значения четырёх полей.
            </p>
            <dl className="rc-keys">
              <div>
                <dt>scope</dt>
                <dd>example</dd>
              </div>
              <div>
                <dt>id</dt>
                <dd>kzt</dd>
              </div>
              <div>
                <dt>mode</dt>
                <dd>changes</dd>
              </div>
              <div>
                <dt>period</dt>
                <dd>{period}</dd>
              </div>
            </dl>
            <p>
              Посчитайте корреляцию Пирсона по столбцам <b>x</b> и <b>y</b> в файле с парами и
              сравните со столбцом <b>r</b> в результатах. Пустая ячейка означает, что оценка
              недоступна.
            </p>
          </div>
        </div>
        <div className="rc-sample">
          <h3 className="display">Brent и курс тенге</h3>
          <p>Разности натуральных логарифмов за год</p>
          <div role="group" className="rc-periods" aria-label="Период для расчёта">
            {samples.map((s) => (
              <button
                type="button"
                key={s.period}
                aria-pressed={s.period === period}
                onClick={() => setPeriod(s.period)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="rc-answer" role="status">
            <strong className="display">
              {sample.r === null ? 'Нет оценки' : `r = ${formatNumber(sample.r, 3)}`}
            </strong>
            <span>
              {n} {plural(n, 'пара', 'пары', 'пар')}
            </span>
          </div>
          <PairPlot sample={sample} />
          <p>
            Каждая точка — один год. {sample.r !== null && 'Пунктир показывает линию регрессии.'}
          </p>
          <details>
            <summary>Значения по годам</summary>
            <table>
              <caption className="sr-only">Пары для расчёта за {sample.label}</caption>
              <thead>
                <tr>
                  <th scope="col">Год</th>
                  <th scope="col">x · Brent</th>
                  <th scope="col">y · ₸/$</th>
                </tr>
              </thead>
              <tbody>
                {sample.points.map((p) => (
                  <tr key={p.year}>
                    <th scope="row">{p.year}</th>
                    <td>{formatNumber(p.x, 5)}</td>
                    <td>{formatNumber(p.y, 5)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              Здесь значения округлены до пяти знаков. Для расчёта используйте исходные числа из
              CSV.
            </p>
          </details>
        </div>
      </div>
    </section>
  )
}
