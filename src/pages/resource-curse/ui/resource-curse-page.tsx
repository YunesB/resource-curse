import { useActiveStep } from '@/shared/lib/use-active-step'
import { CoreSample } from '@/widgets/core-sample'
import { CHAPTERS, STEPS, STORY, chapterIndex } from '../model/chapters'
import { OpeningChapter } from './opening-chapter'
import { Materials } from './materials'

const chapters = CHAPTERS.filter((c) => c.ready).map(({ id }) => {
  const steps = STEPS.filter((s) => s.chapter === id)
  return { id, steps, first: STEPS.indexOf(steps[0]) }
})

export function ResourceCursePage() {
  const [active, register] = useActiveStep(STEPS.length)
  return (
    <main>
      <CoreSample {...STORY} />
      {chapters.map(({ id, steps, first }) => (
        <OpeningChapter
          key={id}
          stops={steps}
          firstIndex={first}
          index={Math.max(0, Math.min(steps.length - 1, active - first))}
          register={register}
        />
      ))}

      {CHAPTERS.some((c) => !c.ready) && (
        <section id="next" className="rc-next">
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

      <Materials />
    </main>
  )
}
