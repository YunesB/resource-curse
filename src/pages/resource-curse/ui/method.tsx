import { useState } from 'react'
import { scaleLinear } from 'd3-scale'
import {
  KZT_LINKS,
  RULE,
  STRENGTH_LABEL,
  oilPoint,
  type Link,
  type PeriodId,
} from '@/entities/resource-curse'
import {
  formatChange,
  formatLogChange,
  formatNumber,
  formatShare,
  formatSigned,
  plural,
} from '@/shared/lib/format'
import { GridRows, BottomAxis } from '@/shared/ui/chart'
import './method.css'

const samples = Object.values(KZT_LINKS.changes)
const { p1, p2 } = KZT_LINKS.changes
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

function PairPlot({ sample, year }: { sample: Link; year: number }) {
  const label = (t: number) => formatChange(Math.expm1(t), 0)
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
      <BottomAxis
        ticks={[-0.4, -0.2, 0, 0.2, 0.5].map(Math.log1p)}
        scale={x}
        y={201}
        format={label}
        grid={{ top: 33, bottom: 180 }}
      />
      <GridRows
        ticks={[0, 0.2, 0.4, 0.6].map(Math.log1p)}
        scale={y}
        x0={45}
        x1={422}
        gap={6}
        baseline={0}
        format={label}
      />
      <text x="45" y="16" fill="var(--blue)">
        Изменение цены доллара в тенге ↑
      </text>
      <text x="422" y="226" fill="var(--amber)" textAnchor="end">
        Изменение цены Brent →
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
          {p.year === year && (
            <>
              <circle r={10} fill="none" stroke="var(--mint)" strokeWidth="1.5" />
              <text textAnchor="middle" y={p.y > 0.3 ? 31 : -18} fill="var(--mint)">
                {year}
              </text>
            </>
          )}
        </g>
      ))}
    </svg>
  )
}

export function Method() {
  const [period, setPeriod] = useState<PeriodId>('p2')
  const sample = KZT_LINKS.changes[period]
  const example = sample.points.find((p) => p.year === (period === 'p1' ? 2016 : 2021))!
  const current = oilPoint(example.year)
  const previous = oilPoint(example.year - 1)
  const n = sample.points.length
  return (
    <section id="method" tabIndex={-1} className="rc-section" aria-labelledby="method-title">
      <h2 className="rc-h2 display" id="method-title">
        Как устроен расчёт
      </h2>
      <div className="rc-method">
        <div className="rc-principles">
          <div>
            <h3 className="display">О чём говорит знак?</h3>
            <p>
              Если нефть дорожает, а за доллар дают меньше тенге, цены нефти и доллара движутся в
              разные стороны. Тенге при этом укрепляется.
            </p>
            <p>
              Пунктир идёт вниз. Чем сильнее за год дорожала нефть, тем меньше в среднем росла цена
              доллара. Поэтому у коэффициента связи минус. Если бы пунктир шёл вверх, у коэффициента
              был бы плюс.
            </p>
          </div>
          <div>
            <h3 className="display">Как сравнить силу связи?</h3>
            <p>
              Коэффициент меняется от −1 до +1. Чем дальше от нуля, тем сильнее связь. Для оценки
              силы берём число без знака. До {formatNumber(RULE.moderate, 1)} связь слабая, от{' '}
              {formatNumber(RULE.moderate, 1)} — умеренная, от {formatNumber(RULE.strong, 1)} —
              сильная. Границы условны и ничего не говорят о статистической значимости.
            </p>
            <p>
              За {p1.label} годы получили {formatSigned(p1.r!, 3)}. Связь сильная. За {p2.label} —
              уже {formatSigned(p2.r!, 3)}. Знак тот же, но число ближе к нулю. Связь стала слабой.
            </p>
          </div>
          <div>
            <h3 className="display">А если считать совпадения?</h3>
            <p>
              Когда считаем, сколько раз нефть и тенге дорожали или дешевели вместе, учитываем
              только направление изменений. Небольшой сдвиг и резкий скачок равны. Коэффициент
              учитывает и размер изменений. Ни один из способов не объясняет, почему изменился курс.
            </p>
          </div>
        </div>
        <div className="rc-sample">
          <h3 className="display">Brent и курс тенге</h3>
          <p>
            Каждая точка показывает, как за год изменились цена нефти и цена доллара в тенге. На
            осях подписаны проценты.
          </p>
          <p>
            Допустим, цена выросла с 50 до 100 долларов и вернулась к 50. В процентах это +100% и
            −50%. Чтобы дать обоим шагам одинаковый вес, для расчёта берём логарифм отношения новой
            цены к прежней.
          </p>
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
              {sample.r === null ? 'Нет оценки' : STRENGTH_LABEL[sample.strength]}
            </strong>
            <span>
              {sample.r !== null && `${formatSigned(sample.r, 3)} · `}
              {n} {plural(n, 'год', 'года', 'лет')}
            </span>
          </div>
          <PairPlot sample={sample} year={example.year} />
          <p>
            В {example.year} году нефть Brent {example.x > 0 ? 'подорожала' : 'подешевела'} на{' '}
            <b>{formatShare(Math.abs(Math.expm1(example.x)), 1)}</b>. Доллар в тенге{' '}
            {example.y > 0 ? 'подорожал' : 'подешевел'} на{' '}
            <b>{formatShare(Math.abs(Math.expm1(example.y)), 1)}</b>.{' '}
            {period === 'p1'
              ? 'Цены двигались в разные стороны, как и в целом за период.'
              : 'В этом году обе цены выросли, хотя за весь период пунктир идёт вниз.'}
          </p>
        </div>
      </div>
      <details className="rc-check">
        <summary>Формулы и проверка по CSV</summary>
        <div className="rc-method">
          <div className="rc-principles">
            <div>
              <h3 className="display">Как получили точку за {example.year} год</h3>
              <p>
                Делим среднюю цену на прошлогоднюю и берём натуральный логарифм (ln). Для нефти
                получаем <b>x</b>, для доллара — <b>y</b>. На этой шкале удвоение и падение вдвое
                дают одинаковые по величине изменения с разными знаками.
              </p>
              <p className="rc-math">
                x = ln({formatNumber(current.brent, 2)} / {formatNumber(previous.brent, 2)}) ≈{' '}
                {formatNumber(example.x, 5)}
                <br />y = ln({formatNumber(current.kzt, 3)} / {formatNumber(previous.kzt, 3)}) ≈{' '}
                {formatNumber(example.y, 5)}
              </p>
            </div>
            <div>
              <h3 className="display">Как проверить расчёт за {sample.label}</h3>
              <p>
                В файлах{' '}
                <a className="link" href="/data/resource-curse-results.csv" download>
                  «Результаты»
                </a>{' '}
                и{' '}
                <a className="link" href="/data/resource-curse-pairs.csv" download>
                  «Пары для расчёта»
                </a>{' '}
                оставьте строки с такими значениями в первых четырёх столбцах.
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
                По столбцам <b>x</b> и <b>y</b> из файла с парами посчитайте коэффициент корреляции
                Пирсона. Сверьте его со значением <b>r</b> в «Результатах». Если ячейка пуста,
                оценки нет.
              </p>
              <p>
                В столбце <b>scope</b> пример из главы 4 обозначен как <b>example</b>, расчёты главы
                5 — <b>matrix</b>, дополнительные показатели — <b>context</b>, темпы роста —{' '}
                <b>rate</b>.
              </p>
            </div>
            <div>
              <h3 className="display">Как проверить рост ВВП и инфляцию</h3>
              <p>
                Для годовых изменений выберите <b>changes</b>. В строках <b>matrix</b> для роста ВВП
                (<b>growth</b>) и инфляции (<b>infl</b>) берём разницу между темпами двух соседних
                лет в процентных пунктах. Так измеряем ускорение или замедление роста производства и
                цен.
              </p>
              <p>
                В 2014 году реальный ВВП вырос на 4,2%, в 2015-м — на 1,2%. В «Парах для расчёта»
                найдите <b>growth</b> за 2015 год. В строке <b>matrix</b> значение <b>y</b> равно
                −3. На столько процентных пунктов рост замедлился. В строке <b>rate</b> стоит сам
                темп роста, 1,2%.
              </p>
            </div>
          </div>
          <div className="rc-sample">
            <h3 className="display">Значения по годам · {sample.label}</h3>
            <p>
              Разделим среднюю цену Brent за {example.year} год на цену за {example.year - 1}-й. Для
              графы Brent вычитаем из результата единицу и переводим в проценты. Получаем{' '}
              <b>{formatLogChange(example.x)}</b>. Для графы x берём натуральный логарифм отношения
              цен. Получаем <b>{formatNumber(example.x, 5)}</b>.
            </p>
            <p>Так же читаются графы «Доллар» и y. Для расчёта связи берём x и y.</p>
            <table>
              <caption className="sr-only">Пары для расчёта за {sample.label}</caption>
              <thead>
                <tr>
                  <th scope="col">Год</th>
                  <th scope="col">Brent</th>
                  <th scope="col">x</th>
                  <th scope="col">Доллар</th>
                  <th scope="col">y</th>
                </tr>
              </thead>
              <tbody>
                {sample.points.map((p) => (
                  <tr
                    key={p.year}
                    className={p.year === example.year ? 'rc-example-year' : undefined}
                  >
                    <th scope="row">{p.year}</th>
                    <td>{formatLogChange(p.x)}</td>
                    <td>{formatNumber(p.x, 5)}</td>
                    <td>{formatLogChange(p.y)}</td>
                    <td>{formatNumber(p.y, 5)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              В столбцах x и y числа округлены до пяти знаков. Для расчёта используйте исходные
              числа из CSV.
            </p>
          </div>
        </div>
      </details>
    </section>
  )
}
