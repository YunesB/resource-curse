import { useLayoutEffect, useRef, useState } from 'react'
import './story-progress.css'

export type ProgressChapter = { id: string; name: string; ready: boolean }

type StoryProgressProps = {
  chapters: ProgressChapter[]
  /** Index of the chapter being read, −1 before the story starts. */
  current: number
}

/**
 * The story's chapters as strata of a core: the one being read is oil-amber,
 * read ones grey, unwritten ones hatched. On phones it folds into a strip
 * along the top edge.
 */
export function StoryProgress({ chapters, current }: StoryProgressProps) {
  const rows = useRef<(HTMLAnchorElement | null)[]>([])
  const [markerY, setMarkerY] = useState<number | null>(null)

  useLayoutEffect(() => {
    const row = rows.current[current]
    const update = () => setMarkerY(row ? row.offsetTop + row.offsetHeight / 2 : null)
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [current])

  return (
    <nav className="sp" aria-label="Главы истории">
      <ol className="sp-strata">
        {chapters.map((c, i) => {
          const state = i === current ? 'is-current' : i < current ? 'is-done' : ''
          const label = `${i + 1}. ${c.name}${c.ready ? '' : ' (в работе)'}`
          return (
            <li key={c.id} className={`sp-stratum ${c.ready ? 'is-ready' : ''} ${state}`}>
              {c.ready ? (
                <a
                  ref={(el) => {
                    rows.current[i] = el
                  }}
                  href={`#${c.id}`}
                  aria-current={i === current ? 'step' : undefined}
                  aria-label={label}
                >
                  <span className="band" />
                  <span className="name">
                    <b>{i + 1}</b> {c.name}
                  </span>
                </a>
              ) : (
                <span className="sp-row" title="Глава в работе" aria-label={label}>
                  <span className="band" />
                  <span className="name">
                    <b>{i + 1}</b> {c.name}
                  </span>
                </span>
              )}
            </li>
          )
        })}
      </ol>
      <i
        className="sp-marker"
        aria-hidden
        style={{
          opacity: markerY === null ? 0 : 1,
          transform: `translateY(${markerY ?? 0}px)`,
        }}
      />
    </nav>
  )
}
