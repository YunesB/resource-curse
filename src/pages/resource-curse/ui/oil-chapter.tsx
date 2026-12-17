import { useRef, type MouseEvent } from 'react'
import { RefsLine } from '@/entities/resource-curse'
import { ChartTable } from '@/shared/ui/chart'
import { OilLens } from '@/widgets/oil-chart'
import { Wordmark } from '@/widgets/site-header'
import { CHAPTERS, FIGURES, STEPS, type OilStep } from '../model/chapters'
import { OIL_TABLE, SHOCK_TABLE } from '../model/tables'
import { OilEvents, OilStructure } from './oil-context'
import './oil-chapter.css'

const stops = STEPS.filter((s): s is OilStep => s.chapter === 'problem')
const firstIndex = STEPS.indexOf(stops[0])
const number = (n: number) => String(n).padStart(2, '0')
const destination = (step: OilStep) => `oil-${step.id}`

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

function ChapterTools({ step }: { step: OilStep }) {
  const data = useRef<HTMLDialogElement>(null)
  const chapters = useRef<HTMLDialogElement>(null)
  return (
    <div className="ocp-top">
      <a className="ocp-home" href="#root" aria-label="Керн — к началу">
        <Wordmark />
      </a>
      <h2 id="problem-name">
        <span>Глава 01</span>Нефть и тенге
      </h2>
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
          <rect x="1.5" y="2.5" width="15" height="13" rx="1.8" />
          <path d="M2 7H16M2 11H16M7 7V15" />
        </svg>
        Данные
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
                aria-current={!i ? 'step' : undefined}
              >
                <span>{number(i + 1)}</span>
                {chapter.name}
                <Arrow />
              </a>
            ))}
          </nav>
        </div>
      </dialog>
      <dialog
        ref={data}
        className="ocp-dialog ocp-data"
        onClick={closeOutside}
        aria-label="Данные первой главы"
      >
        <div>
          <header className="display">
            Данные первой главы
            <button type="button" aria-label="Закрыть" onClick={() => data.current?.close()}>
              ×
            </button>
          </header>
          <ChartTable
            key={step.id + '-price'}
            table={OIL_TABLE}
            expanded={step.state === 'brent' || step.state === 'kzt'}
          />
          <ChartTable
            key={step.id + '-index'}
            table={SHOCK_TABLE}
            expanded={step.state === 'shock'}
          />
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
          <a href="#downloads" className="link" onClick={() => data.current?.close()}>
            Все исходные данные и расчёты
          </a>
        </div>
      </dialog>
    </div>
  )
}

function StepNav({ index }: { index: number }) {
  const end = index === stops.length - 1
  return (
    <nav className="ocp-bottom" aria-label="Сюжеты первой главы">
      <ol>
        {stops.map((step, i) => (
          <li key={step.id} data-past={i < index || undefined}>
            <button
              type="button"
              onClick={() => goTo(destination(step))}
              aria-current={i === index ? 'step' : undefined}
            >
              <span>{number(i + 1)}</span> {step.label}
            </button>
          </li>
        ))}
      </ol>
      <div className="ocp-arrows">
        <button
          type="button"
          onClick={() => goTo(index ? destination(stops[index - 1]) : 'root')}
          aria-label={index ? 'Назад · ' + stops[index - 1].label : 'К началу истории'}
        >
          <Arrow back />
        </button>
        <button
          type="button"
          onClick={() => goTo(end ? 'theory' : destination(stops[index + 1]))}
          aria-label={end ? 'К главе 2 · Теория' : 'Далее · ' + stops[index + 1].label}
        >
          <Arrow />
        </button>
      </div>
    </nav>
  )
}

type Props = {
  active: number
  register: (index: number, splitInLandscape: boolean) => (node: HTMLElement | null) => void
}

export function OilChapter({ active, register }: Props) {
  const index = Math.max(0, Math.min(stops.length - 1, active - firstIndex))
  const step = stops[index]
  return (
    <section id="problem" aria-labelledby="problem-name" className="ocp" data-scene={step.state}>
      <div className="ocp-layout">
        <ChapterTools step={step} />
        <div className="ocp-art">
          <div className="rc-graphic">
            {step.state === 'figures' ? (
              <OilStructure />
            ) : step.state === 'events' ? (
              <OilEvents />
            ) : (
              <OilLens scene={step.state} />
            )}
          </div>
        </div>
        <div className="ocp-copy">
          {stops.map((item, i) => (
            <article
              id={destination(item)}
              key={item.id}
              ref={register(firstIndex + i, true)}
              data-current={i === index || undefined}
            >
              <div className="ocp-kicker">{item.period}</div>
              <h3 className="display">{item.title}</h3>
              <p>{item.text}</p>
              <RefsLine works={item.works} data={item.data} />
              {item.state === 'events' && (
                <a className="ocp-end" href="#theory">
                  Дальше · Теория <Arrow />
                </a>
              )}
            </article>
          ))}
        </div>
        <StepNav index={index} />
      </div>
    </section>
  )
}
