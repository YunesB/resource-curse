import type { Ref } from 'react'
import './story-progress.css'

type Props = {
  ref: Ref<HTMLDivElement>
  chapters: readonly { id: string; steps: readonly unknown[] }[]
  active: number
}

export function StoryProgress({ ref, chapters, active }: Props) {
  const total = chapters.reduce((sum, c) => sum + c.steps.length, 0)
  return (
    <div
      className="story-meter"
      role="progressbar"
      aria-label="Прогресс чтения истории"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={active + 1}
      aria-valuetext={active < 0 ? 'Обложка' : `Сюжет ${active + 1} из ${total}`}
    >
      <div ref={ref} className="story-fill" />
      {chapters.map((c) => (
        <span key={c.id} />
      ))}
    </div>
  )
}
