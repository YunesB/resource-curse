import { lazy, Suspense, memo, useRef, useState, type MouseEvent } from 'react'
import { RefsLine } from '@/entities/resource-curse'
import { ShareLink } from '@/shared/ui/share-link'
import { OilLens } from '@/widgets/oil-chart/ui/oil-lens'
import { Wordmark } from '@/widgets/site-header'
import {
  CHAPTERS,
  CONCLUSION,
  STEPS,
  chapterIndex,
  type BudgetStep,
  type Step,
  type QuestionStep,
} from '../model/chapters'
import { OilEvents, OilStructure } from './oil-context'
import './opening-chapter.css'

// The cover warms the first chart. Load subsequent charts one passage ahead,
// and build the long data tables only when a reader opens them.
function unavailable() {
  // A stale tab or an interrupted download should leave the rest of the story readable.
  return {
    default: () => (
      <p role="status">Не удалось загрузить этот блок. Проверьте соединение и обновите страницу.</p>
    ),
  }
}
const ChapterGraphic = lazy(() => import('./chapter-graphic').catch(unavailable))
const ChapterData = lazy(() => import('./chapter-data').catch(unavailable))

type GroupedStep = QuestionStep | BudgetStep
const titles = {
  method: 'Метод',
  shift: 'Периоды',
  governance: 'Институты',
  fund: 'Нацфонд',
  taxes: 'Налоги',
  outcome: 'Проверка',
}
function grouped(step: Step): step is GroupedStep {
  return step.chapter === 'questions' || step.chapter === 'open'
}
const groups = STEPS.filter(grouped)
const starts = groups.filter((s, i) => s.graphic !== groups[i - 1]?.graphic)
const number = (n: number) => String(n).padStart(2, '0')
const nextSection = (id: Step['chapter']) => CHAPTERS.at(chapterIndex(id) + 1) ?? CONCLUSION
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
  target.focus({ preventScroll: true })
  const nearby = Math.abs(target.getBoundingClientRect().top) <= 2.25 * window.innerHeight
  const animate =
    nearby && matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches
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
  // Keep the opened table and its scroll position even if the story reflows.
  const [dataStep, setDataStep] = useState<Step | null>(null)
  const selected = dataStep ?? step
  const index = chapterIndex(step.chapter)
  const report = selected.chapter === 'questions' && selected.state === 'report'
  const hasTable = selected.chapter !== 'theory' && !report
  const title = {
    problem: 'Данные первой главы',
    theory:
      selected.chapter === 'theory' && selected.works ? selected.kicker : 'Источники второй главы',
    indicators: 'Данные третьей главы',
    read: 'Данные четвёртой главы',
    open: 'Данные шестой главы',
    questions: report ? 'Документы EITI' : 'Данные пятой главы',
  }[selected.chapter]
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
        className="ocp-data-trigger"
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setDataStep(step)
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
      <ShareLink
        targets={[
          { label: 'График', title: step.title, anchor: destination(step) },
          {
            label: 'Глава',
            title: `Глава ${index + 1}. ${CHAPTERS[index].name}`,
            anchor: step.chapter,
          },
        ]}
      />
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
            <a href={`#${CONCLUSION.id}`} onClick={() => chapters.current?.close()}>
              <span aria-hidden>→</span>
              {CONCLUSION.name}
              <Arrow />
            </a>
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
        onClose={() => setDataStep(null)}
        className="ocp-dialog ocp-data"
        onClick={closeOutside}
        aria-label={title}
      >
        <div>
          <header className="display">
            {title}
            <button type="button" aria-label="Закрыть" onClick={() => data.current?.close()}>
              ×
            </button>
          </header>
          {dataStep && (
            <>
              <Suspense fallback={<p role="status">Загружаем данные…</p>}>
                <ChapterData step={dataStep} />
              </Suspense>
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
      <span className="sr-only">Стрелки влево и вправо переключают сюжеты.</span>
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
  if (step.chapter !== 'problem')
    return (
      <Suspense fallback={<span role="status">Загружаем график…</span>}>
        <ChapterGraphic step={step} goTo={goTo} />
      </Suspense>
    )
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
    <article
      id={destination(item)}
      tabIndex={-1}
      aria-labelledby={destination(item) + '-title'}
      ref={register}
      data-current={current || undefined}
    >
      <div className="ocp-kicker">{item.chapter === 'problem' ? item.period : item.kicker}</div>
      <h3 id={destination(item) + '-title'} className="display">
        {item.title}
      </h3>
      <p>{item.text}</p>
      {item.chapter !== 'problem' && item.observation && (
        <p className="ocp-observation">{item.observation}</p>
      )}
      <RefsLine works={item.works} data={item.data} />
      {last && (
        <a className="ocp-end" href={`#${next.id}`}>
          <span>
            {next.id === CONCLUSION.id ? 'Итог' : `Глава ${number(chapterIndex(item.chapter) + 2)}`}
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
      tabIndex={-1}
      aria-labelledby={id + '-name'}
      onKeyDown={(event) => {
        if (
          event.defaultPrevented ||
          event.altKey ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey
        )
          return
        const target = event.target
        if (
          !(target instanceof HTMLElement) ||
          !target.matches('.ocp, .ocp-copy article, .ocp-bottom button')
        )
          return
        const delta = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
        if (!delta) return
        event.preventDefault()
        const at = target.matches('article')
          ? stops.findIndex((item) => destination(item) === target.id)
          : index
        const next = STEPS[firstIndex + at + delta]
        goTo(next ? destination(next) : delta < 0 ? 'root' : CONCLUSION.id)
      }}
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
