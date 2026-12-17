import { useRef, type MouseEvent } from 'react'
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
  type BoardStep,
  type OilStep,
  type ReadStep,
  type QuestionStep,
  type TheoryStep,
} from '../model/chapters'
import {
  ALTERNATIVES_TABLE,
  BOARD_TABLE,
  BOUNDARY_TABLE,
  GOVERNANCE_TABLE,
  METHOD_TABLE,
  OIL_TABLE,
  READ_TABLE,
  SHIFT_TABLE,
  SHOCK_TABLE,
} from '../model/tables'
import { OilEvents, OilStructure } from './oil-context'
import { ReportTimeline } from './report-timeline'
import './opening-chapter.css'

type OpeningStep = OilStep | TheoryStep | BoardStep | ReadStep | QuestionStep

const opening = STEPS.filter((s): s is OpeningStep => s.chapter !== 'open')
const questions = opening.filter((s): s is QuestionStep => s.chapter === 'questions')
const titles = { method: 'Метод', shift: 'Периоды', governance: 'Институты' }
const starts = questions.filter((s, i) => s.graphic !== questions[i - 1]?.graphic)
const theory = opening.filter((s): s is TheoryStep => s.chapter === 'theory')
const works = [...new Set(theory.flatMap((s) => s.works ?? []))]
const number = (n: number) => String(n).padStart(2, '0')
function destination(step: OpeningStep) {
  // Preserve the original links from the theory chapter and shared bookmarks.
  if (step.chapter === 'questions') {
    const part = starts.indexOf(step)
    if (part > 0) return `questions-${part + 1}`
  }
  return `${step.chapter === 'problem' ? 'oil' : step.chapter}-${step.id}`
}

function goTo(id: string) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth', block: 'start' })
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

function QuestionNav({ step }: { step: QuestionStep }) {
  return (
    <nav className="ocp-questions" aria-label="Вопросы пятой главы">
      {starts.map((first, i) => (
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
        aria-label="Перейти к вопросу"
        value={step.graphic}
        onChange={(event) => {
          const first = starts.find((s) => s.graphic === event.target.value)!
          goTo(destination(first))
        }}
      >
        {starts.map((first, i) => (
          <option key={first.id} value={first.graphic}>
            {i + 1} · {titles[first.graphic]}
          </option>
        ))}
      </select>
    </nav>
  )
}

function ChapterTools({ step }: { step: OpeningStep }) {
  const index = chapterIndex(step.chapter)
  const report = step.chapter === 'questions' && step.state === 'report'
  const hasTable = step.chapter !== 'theory' && !report
  const title = {
    problem: 'Данные первой главы',
    theory: step.chapter === 'theory' && step.works ? step.kicker : 'Источники второй главы',
    indicators: 'Данные третьей главы',
    read: 'Данные четвёртой главы',
    questions: report ? 'Документы EITI' : 'Данные пятой главы',
  }[step.chapter]
  const data = useRef<HTMLDialogElement>(null)
  const chapters = useRef<HTMLDialogElement>(null)
  return (
    <div className="ocp-top">
      <a className="ocp-home" href="#root" aria-label="Керн — к началу">
        <Wordmark />
      </a>
      <h2 id={step.chapter + '-name'}>
        <span>Глава {number(index + 1)}</span>
        {CHAPTERS[index].name}
      </h2>
      {step.chapter === 'questions' && <QuestionNav step={step} />}
      <button type="button" aria-haspopup="dialog" onClick={() => data.current?.showModal()}>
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
          </nav>
        </div>
      </dialog>
      <dialog ref={data} className="ocp-dialog ocp-data" onClick={closeOutside} aria-label={title}>
        <div key={step.id}>
          <header className="display">
            {title}
            <button type="button" aria-label="Закрыть" onClick={() => data.current?.close()}>
              ×
            </button>
          </header>
          {step.chapter === 'problem' && <OilTables step={step} />}
          {step.chapter === 'theory' && <StudyList step={step} />}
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
          <a
            href={hasTable ? '#downloads' : '#works'}
            className="link"
            onClick={() => data.current?.close()}
          >
            {hasTable ? 'Все исходные данные и расчёты' : 'Все исследования и документы'}
          </a>
        </div>
      </dialog>
    </div>
  )
}

function StepNav({ index, stops }: { index: number; stops: OpeningStep[] }) {
  const chapter = chapterIndex(stops[0].chapter)
  const previous = opening[opening.indexOf(stops[index]) - 1]
  const next = CHAPTERS[chapter + 1]
  const end = index === stops.length - 1
  const current = stops[index]
  const group =
    current.chapter === 'questions' ? questions.filter((s) => s.graphic === current.graphic) : stops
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

function Graphic({ step }: { step: OpeningStep }) {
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
  if (step.state === 'figures') return <OilStructure />
  if (step.state === 'events') return <OilEvents />
  return <OilLens scene={step.state} />
}

type Props = {
  id: OpeningStep['chapter']
  active: number
  register: (index: number, splitInLandscape: boolean) => (node: HTMLElement | null) => void
}

export function OpeningChapter({ id, active, register }: Props) {
  const stops = opening.filter((s) => s.chapter === id)
  const firstIndex = STEPS.indexOf(stops[0])
  const next = CHAPTERS[chapterIndex(id) + 1]
  const index = Math.max(0, Math.min(stops.length - 1, active - firstIndex))
  const step = stops[index]
  return (
    <section
      id={id}
      aria-labelledby={id + '-name'}
      className="ocp"
      data-scene={step.state}
      data-graphic={step.chapter === 'questions' ? step.graphic : undefined}
    >
      <div className="ocp-layout">
        <div className="ocp-stage">
          <ChapterTools step={step} />
          <div className="ocp-art">
            <div className="rc-graphic">
              <Graphic step={step} />
            </div>
          </div>
          <StepNav index={index} stops={stops} />
        </div>
        <div className="ocp-copy">
          {stops.map((item, i) => (
            <article
              id={destination(item)}
              key={item.id}
              ref={register(firstIndex + i, true)}
              data-current={i === index || undefined}
            >
              <div className="ocp-kicker">
                {item.chapter === 'problem' ? item.period : item.kicker}
              </div>
              <h3 className="display">{item.title}</h3>
              <p>{item.text}</p>
              {item.chapter !== 'problem' && item.observation && (
                <p className="ocp-observation">{item.observation}</p>
              )}
              <RefsLine works={item.works} data={item.data} />
              {i === stops.length - 1 && (
                <a className="ocp-end" href={`#${next.id}`}>
                  Дальше · {next.name} <Arrow />
                </a>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
