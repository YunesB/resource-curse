import { Link } from 'react-router'
import type { Story } from '../model/stories'

export function StoryCard({ story }: { story: Story }) {
  const ready = story.status === 'ready'
  const body = (
    <>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="display text-2xl font-semibold">{story.title}</h3>
        <span
          className={`shrink-0 text-xs font-semibold ${ready ? 'text-series-1' : 'text-ink-2'}`}
        >
          {ready ? 'Читать →' : 'В работе'}
        </span>
      </div>
      <p className="mt-3 text-[0.9375rem] leading-relaxed text-pretty">{story.question}</p>
      <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs text-ink-2">
        <dt className="font-semibold">Рамка</dt>
        <dd>{story.frame}</dd>
        <dt className="font-semibold">Данные</dt>
        <dd>{story.data}</dd>
      </dl>
    </>
  )

  if (!ready) {
    return (
      <article className="h-full rounded-2xl border border-dashed border-rule p-6">{body}</article>
    )
  }
  return (
    <Link
      to={`/${story.slug}`}
      className="block h-full rounded-2xl bg-raised p-6 shadow-[var(--shadow)] transition-transform duration-200 hover:-translate-y-0.5"
    >
      {body}
    </Link>
  )
}
