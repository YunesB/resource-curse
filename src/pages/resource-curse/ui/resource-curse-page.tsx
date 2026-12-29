import { StoryProgress, useActiveStep } from '@/widgets/story-progress'
import { CoreSample } from '@/widgets/core-sample'
import { CHAPTERS, STEPS, STORY, chapterIndex } from '../model/chapters'
import { OpeningChapter } from './opening-chapter'
import { Conclusion } from './conclusion'
import { Materials } from './materials'

const chapters = CHAPTERS.filter((c) => c.ready).map(({ id }) => {
  const steps = STEPS.filter((s) => s.chapter === id)
  return { id, steps, first: STEPS.indexOf(steps[0]) }
})

function Chapters() {
  const { active, register, meter } = useActiveStep(STEPS.length, chapters)
  return (
    <div className="rc-chapters" data-reading={active >= 0 || undefined}>
      <StoryProgress ref={meter} active={active} chapters={chapters} />
      {chapters.map(({ id, steps, first }) => (
        <OpeningChapter
          key={id}
          stops={steps}
          firstIndex={first}
          nearby={active >= first - 1 && active <= first + steps.length}
          index={Math.max(0, Math.min(steps.length - 1, active - first))}
          register={register}
        />
      ))}
    </div>
  )
}

export function ResourceCursePage() {
  return (
    <main className="rc-story">
      <CoreSample {...STORY} />
      <Chapters />
      <Conclusion />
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
