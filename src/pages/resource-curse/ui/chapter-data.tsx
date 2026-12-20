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
          Внутри периода оба метода используют одни и те же годы для каждого показателя. Для Brent,
          курса, ВВП, экспорта, импорта, резервов и военных расходов годовое изменение равно ln(xₜ /
          xₜ₋₁). Для остальных рядов берём разность значений.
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
          Положение точек на шкале силы связи задаёт модуль r. Сдвиг равен разности модулей во
          втором и первом периодах. При сдвиге границы учитываем только ряды, где для каждого
          разбиения есть обе оценки.
        </p>
      </>
    )
  if (step.state === 'report') return <StudyList step={step} />
  return <ChartTable table={GOVERNANCE_TABLE} expanded />
}

function BudgetData({ step }: { step: BudgetStep }) {
  if (step.state === 'summary')
    return (
      <>
        <ChartTable table={SHIFT_TABLE} expanded />
        <ChartTable table={FISCAL_TABLE} />
      </>
    )
  if (step.graphic === 'outcome')
    return (
      <>
        <ChartTable table={COVERAGE_TABLE} expanded={step.state === 'periods'} />
        <ChartTable table={OMISSIONS_TABLE} expanded={step.state === 'fragile'} />
        <p>
          Для изменения нужны два соседних года. При проверке устойчивости исключаем только пару с
          выбранным конечным годом. Остальные пары остаются в расчёте.
        </p>
      </>
    )
  return (
    <>
      <ChartTable table={FISCAL_TABLE} expanded={step.state !== 'flows'} />
      <ChartTable table={MONTHLY_TABLE} expanded={step.state === 'flows'} />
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
            Цветные точки входят в расчёт, серые относятся к другому периоду. Прямая показывает
            линейную регрессию курса на цену Brent. Число пар обозначено буквой n.
          </p>
          <p>
            Выберите точку и нажмите «Без…», чтобы пересчитать связь. Для изменений исключается
            только пара с выбранным конечным годом. Соседние пары и исходные данные сохраняются.
            Пустой кружок на шкале отмечает исходное значение r.
          </p>
        </>
      )}
    </>
  )
}
