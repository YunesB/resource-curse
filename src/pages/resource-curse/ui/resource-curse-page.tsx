import type { ReactNode } from 'react'
import { CARD_INDICATORS, RefsLine, SOURCES, source, sourceAnchor } from '@/entities/resource-curse'
import { useActiveStep } from '@/shared/lib/use-active-step'
import { ChartTable, type ChartTableData } from '@/shared/ui/chart'
import { ChannelsDiagram, type ChannelsState } from '@/widgets/channels-diagram'
import { CoreSample } from '@/widgets/core-sample'
import { DataCoverage, type CoverageState } from '@/widgets/data-coverage'
import { GovernanceSlopes, type GovernanceState } from '@/widgets/governance-slopes'
import { IndicatorBoard, type BoardState } from '@/widgets/indicator-board'
import { LinkShift, type ShiftState } from '@/widgets/link-shift'
import { OilChart, type OilChartState } from '@/widgets/oil-chart'
import { SourcesTable } from '@/widgets/sources-table'
import { StoryList } from '@/widgets/story-list'
import { StoryProgress } from '@/widgets/story-progress'
import {
  CHAPTERS,
  DOWNLOADS,
  FIGURES,
  MARKERS,
  STEPS,
  STORY,
  TIMELINE,
  chapterIndex,
  type BoardStep,
  type ChapterId,
  type FiscalStep,
  type GovernanceStep,
  type MethodStep,
  type OpenStep,
  type ShiftStep,
  type Step,
} from '../model/chapters'
import {
  ALTERNATIVES_TABLE,
  BOARD_TABLE,
  COVERAGE_TABLE,
  FISCAL_TABLE,
  GOVERNANCE_TABLE,
  METHOD_TABLE,
  OIL_TABLE,
  READ_TABLE,
  SHIFT_TABLE,
} from '../model/tables'
import { FiscalChart } from './fiscal-chart'
import './resource-curse-page.css'

const PRINCIPLES = [
  {
    title: 'Что измеряем',
    text: 'Рост цены нефти, объём добычи и доля нефтяных доходов в бюджете отвечают на разные вопросы. Для каждого сравнения указываем единицы и период.',
  },
  {
    title: 'Где граница вывода',
    text: 'Совместное движение двух рядов может объясняться курсом, инфляцией или внешним шоком. Причины требуют отдельной проверки.',
  },
  {
    title: 'Как перепроверить',
    text: 'В таблицах под графиками видны годы и значения. Исходные ряды, пары для расчёта и проверки устойчивости можно скачать в CSV.',
  },
]

/** Works cited on the page, in order of first mention: the steps, and the cards of chapter 3. */
const CITED = [
  ...new Set(
    STEPS.flatMap((s) => [
      ...(s.works ?? []),
      ...(s.chapter === 'indicators' ? CARD_INDICATORS.flatMap((i) => i.refs) : []),
    ]),
  ),
]

/** The step a chapter's graphic shows: the active one, the last once read, none before. */
function stepOf<S extends Step>(steps: S[], active: number): S | null {
  const first = STEPS.indexOf(steps[0])
  const last = STEPS.indexOf(steps[steps.length - 1])
  if (active < first) return null
  return STEPS[Math.min(active, last)] as S
}

const stateOf = <S extends Step>(steps: S[], active: number): S['state'] | null =>
  stepOf(steps, active)?.state ?? null

export function ResourceCursePage() {
  const [active, register] = useActiveStep(STEPS.length)
  const current = active < 0 ? -1 : chapterIndex(STEPS[active].chapter)

  const oilSteps = STEPS.filter((s) => s.chapter === 'problem')
  const theorySteps = STEPS.filter((s) => s.chapter === 'theory')
  const oilState = (stateOf(oilSteps, active) ?? 'blank') as OilChartState
  const theoryState = stateOf(theorySteps, active) as ChannelsState | null
  const boardSteps = STEPS.filter((s): s is BoardStep => s.chapter === 'indicators')
  const boardState = stateOf(boardSteps, active) as BoardState | null
  const boardStep = boardSteps.find((s) => s.state === boardState)
  const readSteps = STEPS.filter((s) => s.chapter === 'read')
  const readState = (stateOf(readSteps, active) ?? 'blank') as OilChartState
  const methodSteps = STEPS.filter(
    (s): s is MethodStep => s.chapter === 'questions' && s.graphic === 'method',
  )
  const methodStep = stepOf(methodSteps, active)
  const methodState = methodStep?.state ?? null
  const shiftSteps = STEPS.filter(
    (s): s is ShiftStep => s.chapter === 'questions' && s.graphic === 'shift',
  )
  const shiftState = stateOf(shiftSteps, active) as ShiftState | null
  const governanceSteps = STEPS.filter(
    (s): s is GovernanceStep => s.chapter === 'questions' && s.graphic === 'governance',
  )
  const governanceState = stateOf(governanceSteps, active) as GovernanceState | null
  const fiscalSteps = STEPS.filter(
    (s): s is FiscalStep => s.chapter === 'open' && s.graphic === 'finance',
  )
  const openSteps = STEPS.filter(
    (s): s is OpenStep => s.chapter === 'open' && s.graphic === 'coverage',
  )
  const coverageState = stateOf(openSteps, active) as CoverageState | null

  const renderSteps = (steps: Step[]) =>
    steps.map((step) => {
      const index = STEPS.indexOf(step)
      return (
        <StepCard
          key={step.id}
          step={step}
          active={index === active}
          first={index === 0 || STEPS[index - 1].chapter !== step.chapter}
          nodeRef={register(index)}
        />
      )
    })

  return (
    <main>
      <section className="rc-hero">
        <div>
          <p className="eyebrow">Керн · экономика Казахстана в открытых данных</p>
          <h1 className="rc-title display">{STORY.title}</h1>
          <p className="rc-lede">{STORY.lede}</p>
          <p className="rc-cue">
            Листайте вниз по шести главам или{' '}
            <a className="link" href="#downloads">
              перейдите к данным
            </a>
            .
          </p>
        </div>
        <CoreSample />
      </section>

      <div className="rc-story">
        <aside className="rc-progress" style={{ gridRow: `1 / span ${SECTIONS}` }}>
          <StoryProgress chapters={CHAPTERS} current={current} />
        </aside>

        <Chapter
          id="problem"
          graphic={<OilChart state={oilState} markers={MARKERS} />}
          table={OIL_TABLE}
        >
          {renderSteps(oilSteps)}
        </Chapter>

        <Chapter id="theory" graphic={<ChannelsDiagram state={theoryState} />} kind="diagram">
          {renderSteps(theorySteps)}
        </Chapter>

        <Chapter
          id="indicators"
          graphic={<IndicatorBoard state={boardState} highlight={boardStep?.highlight} />}
          kind="board"
          table={BOARD_TABLE}
        >
          {renderSteps(boardSteps)}
        </Chapter>

        <Chapter id="read" graphic={<OilChart state={readState} />} table={READ_TABLE}>
          {renderSteps(readSteps)}
        </Chapter>

        <Chapter
          id="questions"
          graphic={
            <IndicatorBoard
              state={methodState ?? 'channels'}
              method={methodStep?.method ?? methodSteps[0].method}
              compare={methodStep?.compare}
            />
          }
          kind="board"
          table={METHOD_TABLE}
        >
          {renderSteps(methodSteps)}
        </Chapter>

        <Chapter
          id="questions"
          part={2}
          graphic={<LinkShift state={shiftState} />}
          kind="board"
          table={SHIFT_TABLE}
        >
          {renderSteps(shiftSteps)}
          <ChartTable table={ALTERNATIVES_TABLE} />
        </Chapter>

        <Chapter
          id="questions"
          part={3}
          graphic={<GovernanceSlopes state={governanceState} />}
          kind="board"
          table={GOVERNANCE_TABLE}
        >
          {renderSteps(governanceSteps)}
        </Chapter>

        <Chapter
          id="open"
          graphic={<FiscalChart state={stepOf(fiscalSteps, active)?.state ?? 'income'} />}
          kind="board"
          table={FISCAL_TABLE}
        >
          {renderSteps(fiscalSteps)}
        </Chapter>
        <Chapter
          id="open"
          part={2}
          graphic={<DataCoverage state={coverageState} />}
          kind="board"
          table={COVERAGE_TABLE}
        >
          {renderSteps(openSteps)}
        </Chapter>
      </div>

      {CHAPTERS.some((c) => !c.ready) && (
        <section id="next" className="rc-section">
          <h2 className="rc-h2 display">Что дальше в этой истории</h2>
          <ol className="rc-upcoming">
            {CHAPTERS.filter((c) => !c.ready).map((c) => (
              <li key={c.id}>
                <b>
                  {chapterIndex(c.id) + 1}. {c.name}
                </b>
                <span>{c.question}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section id="downloads" className="rc-section">
        <h2 className="rc-h2 display">Данные и расчёты</h2>
        <p className="rc-section-lede">
          В CSV с результатами выберите показатель (id), метод (mode), период (period) и раздел
          (scope). В файле с парами найдите ту же комбинацию и посчитайте корреляцию Пирсона по
          столбцам x и y. Пустой коэффициент означает, что оценка недоступна.
        </p>
        <Downloads />
      </section>

      <section id="works" className="rc-section">
        <h2 className="rc-h2 display">Исследования и документы</h2>
        <p className="rc-section-lede">
          Ссылки ведут к работам, законам и отчётам, на которые опирается история. Корреляции,
          сравнения периодов и долю Нацфонда в доходах бюджета рассчитал Керн.
        </p>
        <ol className="rc-works">
          {CITED.map((id) => {
            const s = source(id)
            return (
              <li key={id} id={sourceAnchor(id)}>
                <p className="rc-work-cite">
                  {s.url ? (
                    <a href={s.url} className="link" target="_blank" rel="noreferrer">
                      {s.cite}
                    </a>
                  ) : (
                    s.cite
                  )}
                </p>
                <p className="rc-work-title">
                  {s.title}
                  {s.venue && (
                    <>
                      . <span>{s.venue}</span>
                    </>
                  )}
                </p>
                <p className="rc-work-claim">{s.claim}</p>
              </li>
            )
          })}
        </ol>
        <p className="rc-section-note">
          В тексте использовано {CITED.length} из {Object.keys(SOURCES).length} записей. Полный
          список доступен в{' '}
          <a href="/data/resource-curse-sources.csv" className="link" download>
            CSV
          </a>
          .
        </p>
      </section>

      <section id="stories" className="rc-section">
        <h2 className="rc-h2 display">Дальше в Керне</h2>
        <p className="rc-section-lede">
          Вопросы для следующих историй и возможные источники данных.
        </p>
        <div className="mt-8">
          <StoryList />
        </div>
      </section>

      <section className="rc-section">
        <h2 className="rc-h2 display">Как устроены истории</h2>
        <div className="mt-8 grid gap-8 sm:grid-cols-3">
          {PRINCIPLES.map((p) => (
            <div key={p.title} className="border-t-2 border-gold pt-4">
              <h3 className="font-semibold">{p.title}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-pretty text-ink-2">
                {p.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section id="data" className="rc-section">
        <h2 className="rc-h2 display">Откуда данные</h2>
        <p className="rc-section-lede">
          Годовые ряды, отчёты и решения, использованные в этой истории. При обновлении сверяем даты
          выпусков и пересчитываем результаты.
        </p>
        <div className="mt-8">
          <SourcesTable />
        </div>
      </section>
    </main>
  )
}

/** Chapter 5 has three graphics and chapter 6 has two. */
const SECTIONS = 9

function Chapter({
  id,
  part,
  graphic,
  kind = 'chart',
  table,
  children,
}: {
  id: ChapterId
  /** A chapter with several graphics is split into parts; the first keeps the chapter's id. */
  part?: number
  graphic: ReactNode
  kind?: 'chart' | 'diagram' | 'board'
  /** The graphic's data, folded under the last step. */
  table?: ChartTableData
  children: ReactNode
}) {
  return (
    <section id={part ? `${id}-${part}` : id} className="rc-chapter" aria-labelledby={`${id}-name`}>
      <div className="rc-steps">
        {children}
        {table && <ChartTable table={table} />}
      </div>
      <div className="rc-graphic-wrap">
        <div className={`rc-graphic is-${kind}`}>{graphic}</div>
      </div>
    </section>
  )
}

function StepCard({
  step,
  active,
  first,
  nodeRef,
}: {
  step: Step
  active: boolean
  first: boolean
  nodeRef: (node: HTMLElement | null) => void
}) {
  const index = chapterIndex(step.chapter)
  const chapter = CHAPTERS[index]
  return (
    <article ref={nodeRef} className={`rc-step${active ? ' is-active' : ''}`}>
      {first && (
        <header className="rc-chapter-head">
          <p id={`${chapter.id}-name`} className="rc-chapter-name">
            Глава {index + 1} · {chapter.name}
          </p>
          <p className="rc-chapter-q display">{chapter.question}</p>
        </header>
      )}
      <h2 className="rc-step-title display">{step.title}</h2>
      <p className="rc-step-text">{step.text}</p>
      {step.extra === 'figures' && <Figures />}
      {step.extra === 'events' && <Timeline />}
      {step.extra === 'downloads' && (
        <a className="link mt-4" href="#downloads">
          Скачать данные и расчёты
        </a>
      )}
      <RefsLine works={step.works} data={step.data} />
    </article>
  )
}

function Figures() {
  return (
    <ul className="rc-figs">
      {FIGURES.map((f) => (
        <li key={f.text} className="rc-fig">
          <b>{f.value}</b>
          <span>{f.text}</span>
          <small>
            {f.sub} · {f.src}
          </small>
        </li>
      ))}
    </ul>
  )
}

function Timeline() {
  return (
    <ol className="rc-timeline">
      {TIMELINE.map((e) => (
        <li key={e.text}>
          <span className="when">{e.when}</span>
          <a href={e.url} className="link" target="_blank" rel="noreferrer">
            {e.text}
          </a>
        </li>
      ))}
    </ol>
  )
}

function Downloads() {
  return (
    <ul className="rc-downloads">
      {DOWNLOADS.map((d) => (
        <li key={d.href}>
          <a href={d.href} className="link" download>
            {d.name}
          </a>
          <span>{d.text}</span>
        </li>
      ))}
    </ul>
  )
}
