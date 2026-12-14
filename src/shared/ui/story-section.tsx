import type { ReactNode } from 'react'

type StorySectionProps = {
  id?: string
  title: string
  children: ReactNode
  /** Charts placed after the text, allowed to run wider than the text column. */
  figures?: ReactNode
  wide?: boolean
}

/** A heading and a short paragraph or two, then the charts that carry the point. */
export function StorySection({ id, title, children, figures, wide = false }: StorySectionProps) {
  return (
    <section id={id} className="mt-20 scroll-mt-8">
      <div className="max-w-2xl">
        <h2 className="display text-[clamp(1.5rem,1.1rem+1.4vw,2.125rem)] font-semibold leading-tight text-balance">
          {title}
        </h2>
        <div className="prose-block mt-4 space-y-3 text-[1.0625rem]">{children}</div>
      </div>
      {figures && <div className={wide ? '' : 'max-w-4xl'}>{figures}</div>}
    </section>
  )
}
