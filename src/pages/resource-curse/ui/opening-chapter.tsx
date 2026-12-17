import { memo, useRef, useState, type MouseEvent } from 'react'
import { RefsLine, source } from '@/entities/resource-curse'
import { ChartTable } from '@/shared/ui/chart'
import { ChannelsDiagram } from '@/widgets/channels-diagram'
import { GovernanceSlopes } from '@/widgets/governance-slopes'
import { IndicatorBoard } from '@/widgets/indicator-board'
import { LinkShift } from '@/widgets/link-shift'
import { IndicatorAtlas } from '@/widgets/indicator-atlas'
import { OilChart, OilLens } from '@/widgets/oil-chart'
import { Wordmark } from '@/widgets/site-header'
import {
  CHAPTERS,
  FIGURES,
  STEPS,
  chapterIndex,
  type BudgetStep,
  type Step,
  type OilStep,
  type QuestionStep,
  type TheoryStep,
} from '../model/chapters'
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
import { FiscalChart } from './fiscal-chart'
import { OilEvents, OilStructure } from './oil-context'
import { ReportTimeline } from './report-timeline'
import './opening-chapter.css'

type GroupedStep = QuestionStep | BudgetStep
const titles = {
  method: 'Метод',
  shift: 'Периоды',
  governance: 'Институты',
  fund: 'Нацфонд',
  taxes: 'Налоги',
  outcome: 'Итоги',
}
function grouped(step: Step): step is GroupedStep {
  return step.chapter === 'questions' || step.chapter === 'open'
}
const groups = STEPS.filter(grouped)
const starts = groups.filter((s, i) => s.graphic !== groups[i - 1]?.graphic)
const theory = STEPS.filter((s): s is TheoryStep => s.chapter === 'theory')
const works = [...new Set(theory.flatMap((s) => s.works ?? []))]
const number = (n: number) => String(n).padStart(2, '0')
const nextSection = (id: Step['chapter']) =>
  CHAPTERS.at(chapterIndex(id) + 1) ?? { id: 'downloads', name: 'Данные и расчёты' }
function destination(step: Step) {
  // Keep original public anchors for the former multi-part chapters.
  if (step.chapter === 'questions') {
    if (step.id === 'q2-before') return 'questions-2'
    if (step.id === 'q3-2016') return 'questions-3'
  }
  if (step.chapter === 'open' && step.state === 'pit') return 'open-2'
  return `${step.chapter === 'problem' ? 'oil' : step.chapter}-${step.id}`
}

function goTo(id: string) {
  const target = document.getElementById(id)
  if (!target) return
  const nearby = Math.abs(target.getBoundingClientRect().top) <= 2.25 * window.innerHeight
  const animate = nearby && !matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: animate ? 'smooth' : 'instant', block: 'start' })
}

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path
        d="M2 10H17M11 4L17 10L11 16"
        strokeWidth="1.5"
        stroke="currentColor"
        transform={back ? 'rotate(180 10 10)' : undefined}
      />
    </svg>
  )
}

function closeOutside(event: MouseEvent<HTMLDialogElement>) {
  if (event.target === event.currentTarget) event.currentTarget.close()
}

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

function GroupNav({ step }: { step: GroupedStep }) {
  const parts = starts.filter((first) => first.chapter === step.chapter)
  const isQuestion = step.chapter === 'questions'
  return (
    <nav
      className="ocp-groups"
      aria-label={isQuestion ? 'Вопросы пятой главы' : 'Разделы шестой главы'}
    >
      {parts.map((first, i) => (
        <button
          type="button"
          key={first.id}
          aria-current={first.graphic === step.graphic ? 'true' : undefined}
          onClick={() => goTo(destination(first))}
        >
          <span>{number(i + 1)}</span> {titles[first.graphic]}
        </button>
      ))}
      <select
        aria-label={isQuestion ? 'Перейти к вопросу' : 'Перейти к разделу'}
        value={step.graphic}
        onChange={(event) => {
          const first = parts.find((s) => s.graphic === event.target.value)!
          goTo(destination(first))
        }}
      >
        {parts.map((first, i) => (
          <option key={first.id} value={first.graphic}>
            {i + 1} · {titles[first.graphic]}
          </option>
        ))}
      </select>
    </nav>
  )
}

function ChapterTools({ step }: { step: Step }) {
  const index = chapterIndex(step.chapter)
  const report = step.chapter === 'questions' && step.state === 'report'
  const hasTable = step.chapter !== 'theory' && !report
  const title = {
    problem: 'Данные первой главы',
    theory: step.chapter === 'theory' && step.works ? step.kicker : 'Источники второй главы',
    indicators: 'Данные третьей главы',
    read: 'Данные четвёртой главы',
    open: 'Данные шестой главы',
    questions: report ? 'Документы EITI' : 'Данные пятой главы',
  }[step.chapter]
  // Don't mount large tables while scrolling through the story.
  const [showData, setShowData] = useState(false)
  const data = useRef<HTMLDialogElement>(null)
  const chapters = useRef<HTMLDialogElement>(null)
  return (
    <div className="ocp-top">
      <a className="ocp-home" href="#root" aria-label="Керн — к началу">
        <Wordmark />
      </a>
      <div className="ocp-heading">
        <h2 id={step.chapter + '-name'}>
          <span>
            Глава {number(index + 1)} <i>/ {number(CHAPTERS.length)}</i>
          </span>
          <b>{CHAPTERS[index].name}</b>
        </h2>
        {grouped(step) && <GroupNav step={step} />}
      </div>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setShowData(true)
          data.current?.showModal()
        }}
      >
        <svg
          aria-hidden
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
        >
          {hasTable ? (
            <>
              <rect x="1.5" y="2.5" width="15" height="13" rx="1.8" />
              <path d="M2 7H16M2 11H16M7 7V15" />
            </>
          ) : (
            <path d="M9 5Q5 2 1.4 3.2V14Q5 13 9 16Q13 13 16.6 14V3.2Q13 2 9 5V16" />
          )}
        </svg>
        {hasTable ? 'Данные' : 'Источники'}
      </button>
      <button type="button" aria-haspopup="dialog" onClick={() => chapters.current?.showModal()}>
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          aria-hidden
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M1 4H17M1 9H17M1 14H17" />
        </svg>
        Главы
      </button>
      <dialog
        ref={chapters}
        className="ocp-dialog"
        onClick={closeOutside}
        aria-label="Главы истории"
      >
        <div>
          <header className="display">
            Главы
            <button type="button" aria-label="Закрыть" onClick={() => chapters.current?.close()}>
              ×
            </button>
          </header>
          <nav>
            {CHAPTERS.map((chapter, i) => (
              <a
                key={chapter.id}
                href={`#${chapter.id}`}
                onClick={() => chapters.current?.close()}
                aria-current={i === index ? 'step' : undefined}
              >
                <span>{number(i + 1)}</span>
                {chapter.name}
                <Arrow />
              </a>
            ))}
            <a
              href="#downloads"
              className="ocp-index-files"
              onClick={() => chapters.current?.close()}
            >
              <span aria-hidden>↓</span>
              Данные и расчёты <Arrow />
            </a>
          </nav>
        </div>
      </dialog>
      <dialog
        ref={data}
        onClose={() => setShowData(false)}
        className="ocp-dialog ocp-data"
        onClick={closeOutside}
        aria-label={title}
      >
        <div key={step.id}>
          <header className="display">
            {title}
            <button type="button" aria-label="Закрыть" onClick={() => data.current?.close()}>
              ×
            </button>
          </header>
          {showData && (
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
                    Цветные точки входят в расчёт, серые относятся к другому периоду. Прямая
                    показывает линейную регрессию курса на цену Brent. Число пар обозначено буквой
                    n.
                  </p>
                  <p>
                    Выберите точку и нажмите «Без…», чтобы пересчитать связь. Для изменений
                    исключается только пара с выбранным конечным годом. Соседние пары и исходные
                    данные сохраняются. Пустой кружок на шкале отмечает исходное значение r.
                  </p>
                </>
              )}
              <a
                href={hasTable ? '#downloads' : '#works'}
                className="link"
                onClick={() => data.current?.close()}
              >
                {hasTable ? 'Все исходные данные и расчёты' : 'Все исследования и документы'}
              </a>
            </>
          )}
        </div>
      </dialog>
    </div>
  )
}

function StepNav({ index, stops }: { index: number; stops: Step[] }) {
  const chapter = chapterIndex(stops[0].chapter)
  const previous = STEPS[STEPS.indexOf(stops[index]) - 1]
  const next = nextSection(stops[0].chapter)
  const end = index === stops.length - 1
  const current = stops[index]
  const group = grouped(current)
    ? stops.filter((s) => grouped(s) && s.graphic === current.graphic)
    : stops
  const position = group.indexOf(current)
  return (
    <nav className="ocp-bottom" aria-label={`Сюжеты главы «${CHAPTERS[chapter].name}»`}>
      <ol>
        {group.map((step, i) => (
          <li key={step.id} data-past={i < position || undefined}>
            <button
              type="button"
              onClick={() => goTo(destination(step))}
              aria-current={i === position ? 'step' : undefined}
            >
              <span>{number(i + 1)}</span> {step.label}
            </button>
          </li>
        ))}
      </ol>
      <div className="ocp-arrows">
        <button
          type="button"
          onClick={() => goTo(previous ? destination(previous) : 'root')}
          aria-label={previous ? 'Назад · ' + previous.label : 'К началу истории'}
        >
          <Arrow back />
        </button>
        <button
          type="button"
          onClick={() => goTo(end ? next.id : destination(stops[index + 1]))}
          aria-label={end ? 'Дальше · ' + next.name : 'Далее · ' + stops[index + 1].label}
        >
          <Arrow />
        </button>
      </div>
    </nav>
  )
}

function Graphic({ step }: { step: Step }) {
  if (step.chapter === 'theory')
    return <ChannelsDiagram state={step.state} onSelect={(id) => goTo('theory-' + id)} />
  if (step.chapter === 'indicators')
    return <IndicatorAtlas state={step.state} onSelect={(id) => goTo('indicators-' + id)} />
  if (step.chapter === 'read') return <OilChart state={step.state} />
  if (step.chapter === 'questions') {
    if (step.graphic === 'method')
      return <IndicatorBoard state={step.state} method={step.method} compare={step.compare} />
    if (step.graphic === 'shift') return <LinkShift state={step.state} />
    return step.state === 'report' ? <ReportTimeline /> : <GovernanceSlopes state={step.state} />
  }
  if (step.chapter === 'open') return <FiscalChart state={step.state} onSelect={goTo} />
  if (step.state === 'figures') return <OilStructure />
  if (step.state === 'events') return <OilEvents />
  return <OilLens scene={step.state} />
}

type Props = {
  stops: Step[]
  firstIndex: number
  nearby: boolean
  index: number
  register: ((node: HTMLElement | null) => void)[]
}

// Only the old and new passages change when a chart advances.
const Passage = memo(function Passage({
  item,
  register,
  current,
  last,
}: {
  item: Step
  register: Props['register'][number]
  current: boolean
  last: boolean
}) {
  const next = nextSection(item.chapter)
  return (
    <article id={destination(item)} ref={register} data-current={current || undefined}>
      <div className="ocp-kicker">{item.chapter === 'problem' ? item.period : item.kicker}</div>
      <h3 className="display">{item.title}</h3>
      <p>{item.text}</p>
      {item.chapter !== 'problem' && item.observation && (
        <p className="ocp-observation">{item.observation}</p>
      )}
      <RefsLine works={item.works} data={item.data} />
      {last && (
        <a className="ocp-end" href={`#${next.id}`}>
          <span>
            {next.id === 'downloads'
              ? 'Материалы'
              : `Глава ${number(chapterIndex(item.chapter) + 2)}`}
          </span>
          {next.name} <Arrow />
        </a>
      )}
    </article>
  )
})

// Off-screen chapters keep their plots and dialog trees unchanged on each scene transition.
export const OpeningChapter = memo(function OpeningChapter({
  stops,
  firstIndex,
  nearby,
  index,
  register,
}: Props) {
  // Warm up charts one passage before entry. Keep them mounted on return so the
  // reader's selection survives. The chart box and all anchors always occupy space.
  const [mounted, setMounted] = useState(nearby)
  if (nearby && !mounted) setMounted(true)
  const step = stops[index]
  const id = step.chapter
  return (
    <section
      id={id}
      aria-labelledby={id + '-name'}
      className="ocp"
      data-scene={step.state}
      data-graphic={grouped(step) ? step.graphic : undefined}
    >
      <div className="ocp-layout">
        <div className="ocp-stage">
          <ChapterTools step={step} />
          <div className="ocp-art">
            <div className="rc-graphic">{mounted && <Graphic step={step} />}</div>
          </div>
          <StepNav index={index} stops={stops} />
        </div>
        <div className="ocp-copy">
          {stops.map((item, i) => (
            <Passage
              key={item.id}
              item={item}
              register={register[firstIndex + i]}
              current={i === index}
              last={i === stops.length - 1}
            />
          ))}
        </div>
      </div>
    </section>
  )
})
