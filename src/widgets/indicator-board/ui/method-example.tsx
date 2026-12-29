import { scaleLinear } from 'd3-scale'
import { useContext, useState } from 'react'
import {
  KZT_LINKS,
  STRENGTH_LABEL,
  StrengthBar,
  formatReason,
  linkDirection,
  methodLink,
  pairYears,
  type Link,
  type LinkPoint,
  type MethodId,
  type PeriodId,
} from '@/entities/resource-curse'
import { formatNumber, formatLogChange, formatSigned } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import { BottomAxis, GridRows, useYearControl } from '@/shared/ui/chart'
import { incomeSample, incomeSampleLabel, MethodView } from '../model/method-view'
import './method-example.css'

const price = methodLink('gdppc', 'levels-p1')
const changes = methodLink('gdppc', 'changes-p1')
const laterPrice = methodLink('gdppc', 'levels-p2')
const laterChanges = methodLink('gdppc', 'changes-p2')
const percent = (v: number) => formatLogChange(v).replace(',0%', '%')

/** Both plots use the very same matched observations as the full table.
 * Percent labels undo the log transform for display, as in chapter four. */
function IncomePlot({ method }: { method: MethodId }) {
  const [view, setView] = useContext(MethodView)!
  const change = method === 'changes-p1'
  const omit = change && view.omit2015
  const sample = incomeSample(method, omit)
  const [ref, { width, height }] = useSize<HTMLDivElement>()
  const initial = change ? 2011 : 2014
  const [selected, select] = useState(initial)
  const [preview, show] = useState<number>()
  const years = sample.points.map((p) => p.year)
  const active = sample.points.find((p) => p.year === (preview ?? selected)) ?? sample.points[0]
  const left = change ? 39 : 32
  const right = width - 20
  const bottom = height - 22
  const xs = change ? [-0.5, -0.3, 0, 0.2, 0.5].map(Math.log1p) : [40, 60, 80, 100, 120]
  const ys = change
    ? (height < 95 ? [0, 0.1] : [-0.05, 0, 0.05, 0.1]).map(Math.log1p)
    : height < 95
      ? [16000, 20000, 24000]
      : [16000, 18000, 20000, 22000, 24000]
  const x = scaleLinear([xs[0], xs.at(-1)!], [left, right])
  const y = scaleLinear(change ? [-0.085, 0.13] : [15000, 25000], [bottom, 6])
  const distance = (p: LinkPoint, px: number, py: number) => Math.hypot(x(p.x) - px, y(p.y) - py)
  const oil = change ? formatLogChange(active.x) : '$' + formatNumber(active.x, 2)
  const gdp = change ? formatLogChange(active.y) : formatNumber(active.y / 1000, 2) + ' тыс.'
  const control = useYearControl({
    min: years[0],
    max: years.at(-1)!,
    years,
    label: change
      ? 'Изменения цены нефти и ВВП на человека за год'
      : 'Цена нефти и ВВП на человека по годам',
    valueText: `${active.year} год, Brent ${oil}, ВВП на человека ${gdp}`,
    year: active.year,
    onSelect: select,
    onClear: () => select(initial),
    onPreview: show,
    hitTest(px, py) {
      let best = 26
      let year: number | undefined
      for (const point of sample.points) {
        const d = distance(point, px, py)
        if (d < best) {
          best = d
          year = point.year
        }
      }
      return year
    },
  })
  if (sample.r === null) return <p>{formatReason(sample)}</p>
  const fit = (v: number) => `${x(v)},${y(sample.intercept + sample.slope * v)}`
  const values = sample.points.map((p) => p.x)
  return (
    <>
      <div className="mx-result">
        <b className="display" data-strength={sample.strength}>
          {STRENGTH_LABEL[sample.strength]}
        </b>
        <span role="status">
          {omit ? `${formatSigned(changes.r!)} → ` : `${pairYears(sample)} · `}
          {formatSigned(sample.r)}
        </span>
        {change && (
          <button
            type="button"
            className="mx-omit"
            onClick={() => {
              if (selected === 2015) select(2016)
              show(undefined)
              setView({ ...view, omit2015: !omit })
            }}
          >
            {omit ? 'Вернуть 2015' : 'Без 2015'}
          </button>
        )}
      </div>
      <div className="mx-axes">
        <span>{change ? 'ВВП на человека за год' : 'На человека, тыс. международных $'} ↑</span>
        <span>{change ? 'Brent за год' : 'Brent, $'} →</span>
      </div>
      <div ref={ref} className="mx-plot" {...control}>
        {width > 0 && height > 0 && (
          <svg width={width} height={height} className="chart-svg" aria-hidden>
            <GridRows
              ticks={ys}
              scale={y}
              x0={left}
              x1={right}
              baseline={0}
              format={change ? percent : (v) => String(v / 1000)}
            />
            <BottomAxis
              ticks={xs}
              scale={x}
              y={bottom + 17}
              grid={{ top: 6, bottom }}
              format={change ? percent : String}
            />
            <path
              d={`M${fit(Math.min(...values))}L${fit(Math.max(...values))}`}
              stroke="currentColor"
              strokeWidth="2.5"
            />
            {sample.points.map(({ x: v, y: w, year }) => {
              const marked = change
                ? year === 2011 || year === 2015
                : year === 2008 || year === 2014
              return (
                <g key={year} transform={`translate(${x(v)} ${y(w)})`}>
                  <circle
                    r={width < 450 ? 4.5 : 6}
                    fill={marked ? 'var(--amber)' : 'currentColor'}
                    stroke="var(--dark)"
                  />
                  {marked && (
                    <text
                      x={year === 2015 ? 12 : year === 2011 ? 0 : -13}
                      y={year === 2011 ? (height < 85 ? 14 : -Math.max(14, height * 0.1)) : 0}
                      dy=".35em"
                      className="label-strong"
                      textAnchor={year === 2015 ? 'start' : year === 2011 ? 'middle' : 'end'}
                    >
                      {year}
                    </text>
                  )}
                </g>
              )
            })}
            <circle
              cx={x(active.x)}
              cy={y(active.y)}
              r={width < 450 ? 8 : 10}
              fill="none"
              stroke="white"
            />
          </svg>
        )}
      </div>
      <div className="mx-reading">
        <button
          type="button"
          aria-label="Предыдущий год"
          disabled={selected === years[0]}
          onClick={() => select(years[years.indexOf(selected) - 1])}
        >
          ←
        </button>
        <strong>{active.year}</strong>
        <button
          type="button"
          aria-label="Следующий год"
          disabled={selected === years.at(-1)}
          onClick={() => select(years[years.indexOf(selected) + 1])}
        >
          →
        </button>
        <span>
          Brent <b>{oil}</b>
        </span>
        <span>
          ВВП на человека <b>{gdp}</b>
        </span>
      </div>
      {change && (
        <p className="mx-later">
          <strong>{pairYears(laterPrice)}</strong>
          <span>
            Значения <b>{formatSigned(laterPrice.r!)}</b>
          </span>
          <span>
            Изменения <b>{formatSigned(laterChanges.r!)}</b>
          </span>
        </p>
      )}
    </>
  )
}

export function IncomeChangeExample() {
  const before = price.points.find((p) => p.year === 2010)!
  const after = price.points.find((p) => p.year === 2011)!
  const change = changes.points.find((p) => p.year === 2011)!
  return (
    <>
      <p>
        <b>Зачем менять шкалу?</b> Если цена выросла с 50 до 100 долларов и вернулась к 50, на
        графике это +100% и −50%. Для расчёта хотим дать этим движениям одинаковый вес с разными
        знаками. Поэтому берём натуральный логарифм отношения новой цены к прежней.
      </p>
      <p>
        В 2011-м баррель подорожал с ${formatNumber(before.x, 2)} до ${formatNumber(after.x, 2)}. На
        графике это <b>{formatLogChange(change.x)}</b>, в расчёте — ln({formatNumber(after.x, 2)} /{' '}
        {formatNumber(before.x, 2)}) ≈ <b>{formatSigned(change.x, 4)}</b>. Так же считаем изменение
        ВВП на человека.
      </p>
    </>
  )
}

export function IncomeCheck({ sample }: { sample: Link }) {
  return (
    <p>
      В файле{' '}
      <a className="link" href="/data/resource-curse-pairs.csv" download>
        «пары»
      </a>{' '}
      оставьте строки, где в первых четырёх столбцах стоят{' '}
      <b>
        matrix, gdppc, {sample.mode}, {sample.period}
      </b>
      . {!sample.points.some((p) => p.year === 2015) && 'Уберите строку за 2015 год. '}
      Корреляция Пирсона между столбцами <b>x</b> и <b>y</b> даёт {formatSigned(sample.r!, 4)}.
    </p>
  )
}

export function IncomeDetails({ method }: { method: MethodId }) {
  const [{ omit2015 }] = useContext(MethodView)!
  const sample = incomeSample(method, omit2015)
  const change = sample.mode === 'changes'
  const omit = change && omit2015
  const matches = sample.points.filter(({ x, y }) => x * y > 0).length
  return (
    <>
      <h4>Как получили {formatSigned(sample.r!)}?</h4>
      <p>
        <b>{incomeSampleLabel(sample)}</b>
        <br />
        {sample.points.length} пар наблюдений. Коэффициент {formatSigned(sample.r!, 4)} округляем до{' '}
        {formatSigned(sample.r!)}.
      </p>
      {change ? (
        <>
          <IncomeChangeExample />
          <p>
            Цена нефти и ВВП на человека росли или падали вместе {matches} раз из{' '}
            {sample.points.length}. Коэффициент учитывает и размер изменений. В 2011-м оба изменения
            выше своих средних за выбранные годы. Такой год даёт плюс. Если одно выше среднего, а
            другое ниже, год даёт минус.
          </p>
          {omit && (
            <p>
              Исключили только точку за 2015 год. Для изменения за 2016-й по-прежнему нужны значения
              2015-го. По всем десяти годам коэффициент {formatSigned(changes.r!)}.
            </p>
          )}
        </>
      ) : (
        <p>
          Для каждого года сравниваем цену нефти и ВВП на человека с их средними за десять лет. В
          2008-м цена была выше средней, а ВВП на человека ниже. Этот год даёт минус. В 2014-м оба
          значения выше своих средних. Этот год даёт плюс.
        </p>
      )}
      <p>Чем дальше обе величины от своих средних, тем больше вклад года в результат.</p>
      <details className="ib-check">
        <summary>Как проверить по годам</summary>
        <IncomeCheck sample={sample} />
      </details>
    </>
  )
}

function courseSteps(period: PeriodId) {
  const full = KZT_LINKS.levels[period]
  return [
    { title: 'Цена нефти и курс доллара, как в главе 4', link: full },
    {
      title: `Цена и курс без точки за ${full.from} год`,
      link: methodLink('kzt', `levels-${period}`),
    },
    {
      title: 'Изменения цены и курса за те же годы',
      link: methodLink('kzt', `changes-${period}`),
    },
  ]
}

export function CourseDetails() {
  const [{ period }] = useContext(MethodView)!
  const steps = courseSteps(period)
  const first = steps[0].link.from
  return (
    <section>
      <h4>{pairYears(steps[0].link)} · три расчёта</h4>
      {steps.map(({ title, link }, index) => (
        <div key={title} className="ib-estimate" data-strength={link.strength}>
          <span>
            {index + 1}. {title}
          </span>
          {link.r !== null && (
            <p>
              {pairYears(link)} · <b>{formatSigned(link.r)}</b> · {STRENGTH_LABEL[link.strength]}
              {', '}
              {linkDirection(link)}
            </p>
          )}
        </div>
      ))}
      <p>
        Во второй полосе убрали точку за {first} год. В третьей сравниваем {first + 1} год с {first}
        -м, чтобы получить первое изменение. Курс показывает, сколько тенге стоит доллар.{' '}
        {period === 'p1'
          ? 'В 2016-м нефть подешевела, доллар подорожал. Тенге ослаб.'
          : 'В 2017-м нефть подорожала, доллар подешевел. Тенге укрепился.'}
      </p>
    </section>
  )
}

function RatePeriod() {
  const [view, setView] = useContext(MethodView)!
  return (
    <>
      <div className="mx-period" role="group" aria-label="Выбрать период">
        {(['p1', 'p2'] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={view.period === id}
            onClick={() => setView({ ...view, period: id })}
          >
            {pairYears(KZT_LINKS.levels[id])}
          </button>
        ))}
      </div>
      <ol className="mx-steps">
        {courseSteps(view.period).map(({ title, link }, index) => (
          <li key={title}>
            <strong>
              <span>{index + 1}</span> {title}
            </strong>
            <StrengthBar link={link} precision={2} />
          </li>
        ))}
      </ol>
      <p className="mx-key">
        Чем длиннее полоса, тем сильнее связь. Плюс — нефть и доллар движутся в одну сторону, минус
        — в разные.
      </p>
    </>
  )
}

export function MethodExample({ method, open }: { method: MethodId; open: () => void }) {
  const course = method === 'changes-p2'
  return (
    <div className="mx">
      <div className="mx-top">
        <h3>{course ? 'Нефть и курс доллара' : 'Нефть и ВВП на человека'}</h3>
        <button type="button" aria-haspopup="dialog" onClick={open}>
          {method === 'changes-p1' ? 'Зачем менять шкалу?' : 'Как считали'} ↗
        </button>
      </div>
      {course ? <RatePeriod /> : <IncomePlot method={method} />}
    </div>
  )
}
