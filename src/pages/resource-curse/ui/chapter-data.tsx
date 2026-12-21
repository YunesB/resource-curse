import { source } from '@/entities/resource-curse'
import {
  STEPS,
  FIGURES,
  type Step,
  type BudgetStep,
  type OilStep,
  type QuestionStep,
  type TheoryStep,
} from '../model/chapters'
import { ChartTable } from '@/shared/ui/chart'
import {
  ALTERNATIVES_TABLE,
  BOARD_TABLE,
  BOUNDARY_TABLE,
  COVERAGE_TABLE,
  FISCAL_TABLE,
  MONTHLY_TABLE,
  OMISSIONS_TABLE,
  GOVERNANCE_TABLE,
  GROWTH_TABLE,
  METHOD_TABLE,
  OIL_TABLE,
  READ_TABLE,
  SHIFT_TABLE,
  SHOCK_TABLE,
} from '../model/tables'

const theory = STEPS.filter((s): s is TheoryStep => s.chapter === 'theory')
const works = [...new Set(theory.flatMap((s) => s.works ?? []))]

function OilTables({ step }: { step: OilStep }) {
  return (
    <>
      <ChartTable table={OIL_TABLE} expanded={step.state === 'brent' || step.state === 'kzt'} />
      <ChartTable table={SHOCK_TABLE} expanded={step.state === 'shock'} />
      <details className="chart-table" open={step.state === 'figures'}>
        <summary>Структура экономики и курс</summary>
        <ul>
          {FIGURES.map((f) => (
            <li key={f.text}>
              <b>{f.value}</b> {f.text}.{' '}
              <span>
                {f.sub} · {f.src}
              </span>
            </li>
          ))}
        </ul>
      </details>
      <p>
        За 100 принято значение каждого показателя в 2014 году. Индекс равен отношению к этому
        значению, умноженному на 100.
      </p>
    </>
  )
}

function StudyList({ step }: { step: TheoryStep | QuestionStep }) {
  const ids = step.works ?? works
  return (
    <ul className="ocp-studies">
      {ids.map((id) => {
        const study = source(id)
        return (
          <li key={id}>
            <b>{study.cite}</b>
            <p>{study.claim}</p>
            {study.url ? (
              <a className="link" href={study.url} target="_blank" rel="noreferrer">
                {study.title} ↗
              </a>
            ) : (
              <span>{study.title}</span>
            )}
          </li>
        )
      })}
      {step.data?.map((item) => (
        <li key={item.url}>
          <a className="link" href={item.url} target="_blank" rel="noreferrer">
            {item.provider} · {item.label} ↗
          </a>
        </li>
      ))}
    </ul>
  )
}

function QuestionData({ step }: { step: QuestionStep }) {
  if (step.graphic === 'method')
    return (
      <>
        <ChartTable table={METHOD_TABLE} expanded />
        <p>
          Для каждого показателя берём одни и те же годы в обоих расчётах. Для цены нефти, курса,
          ВВП в долларах, ВВП на человека, экспорта, импорта, резервов и военных расходов считаем
          логарифм отношения нового значения к прошлогоднему. Для остальных показателей вычитаем
          прошлогоднее значение, например для инфляции получаем разницу в процентных пунктах.
        </p>
      </>
    )
  if (step.graphic === 'shift')
    return (
      <>
        <ChartTable
          table={SHIFT_TABLE}
          expanded={step.state === 'before' || step.state === 'after'}
        />
        <ChartTable table={ALTERNATIVES_TABLE} expanded={step.state === 'rates'} />
        <ChartTable table={BOUNDARY_TABLE} expanded={step.state === 'boundary'} />
        <p>
          Чем дальше коэффициент от нуля, тем сильнее связь с нефтью. Знак указывает направление.
          Для проверки разных границ берём только те показатели, по которым каждый раз хватает
          данных для обоих периодов.
        </p>
      </>
    )
  if (step.state === 'report') return <StudyList step={step} />
  return <ChartTable table={GOVERNANCE_TABLE} expanded />
}

function BudgetData({ step }: { step: BudgetStep }) {
  if (step.state === 'growth')
    return (
      <>
        <ChartTable table={GROWTH_TABLE} expanded />
        <p>
          Всемирный банк пересчитывает ВВП на человека по паритету покупательной способности в ценах
          2021 года. Для каждого года сравниваем это значение с уровнем 2006 года.
        </p>
        <ChartTable table={SHOCK_TABLE} />
      </>
    )
  if (step.graphic === 'outcome')
    return (
      <>
        <ChartTable table={COVERAGE_TABLE} expanded={step.state === 'periods'} />
        <ChartTable table={OMISSIONS_TABLE} expanded={step.state === 'fragile'} />
        <p>
          Для расчёта изменения нужны два соседних года. Например, если пропустить изменение за 2020
          год, мы уберём сравнение 2020-го с 2019-м. Для 2021 года по-прежнему используем данные
          2020-го.
        </p>
      </>
    )
  return (
    <>
      <ChartTable table={FISCAL_TABLE} expanded={step.state !== 'flows'} />
      <ChartTable table={MONTHLY_TABLE} expanded={step.state === 'flows'} />
      <p>
        Чтобы узнать долю Нацфонда, делим его переводы на доходы республиканского бюджета со всеми
        трансфертами. Займы в доходы не входят.
      </p>
      <p>
        Нацбанк публикует месячные суммы в целых миллиардах тенге. За 2023 год в сумме получается
        3 999 млрд ₸. Для годовых итогов берём данные отчёта Нацфонда, где указано 4 000 млрд ₸.
      </p>
    </>
  )
}

export default function ChapterData({ step }: { step: Step }) {
  return (
    <>
      {step.chapter === 'problem' && <OilTables step={step} />}
      {step.chapter === 'theory' && <StudyList step={step} />}
      {step.chapter === 'open' && <BudgetData step={step} />}
      {step.chapter === 'questions' && <QuestionData step={step} />}
      {step.chapter === 'indicators' && <ChartTable table={BOARD_TABLE} expanded />}
      {step.chapter === 'read' && (
        <>
          <ChartTable table={READ_TABLE} expanded />
          <p>
            Каждая цветная точка соответствует году, который мы учитываем в расчёте. Серые точки
            относятся к другому периоду. Прямая показывает общее направление связи.
          </p>
          <p>
            Выберите точку и нажмите «Без…», чтобы пересчитать связь. Пропускаем только выбранную
            точку. Пустой кружок на шкале показывает результат до пересчёта.
          </p>
          <p>
            На графике изменения показаны в процентах. В двух последних столбцах — значения для
            расчёта корреляции. Это натуральный логарифм отношения нового значения к прошлогоднему.
            Так удвоение и падение вдвое получают одинаковый вес.
          </p>
        </>
      )}
    </>
  )
}
