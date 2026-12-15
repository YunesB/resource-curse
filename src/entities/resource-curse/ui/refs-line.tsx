import { Fragment } from 'react'
import { source, sourceAnchor } from '../model/data'

/** A dataset: who publishes it, which series, where. */
export type DataRef = { provider: string; label: string; url: string }

/** «Работы: Cohen 1988 · Данные · FRED» under a story step; works link to the list at the end. */
export function RefsLine({ works = [], data = [] }: { works?: string[]; data?: DataRef[] }) {
  if (!works.length && !data.length) return null
  const providers = new Map<string, DataRef[]>()
  for (const d of data) providers.set(d.provider, [...(providers.get(d.provider) ?? []), d])
  return (
    <p className="mt-4 text-[0.8125rem] leading-relaxed text-ink-2">
      {works.length > 0 && (
        <>
          {works.length > 1 ? 'Источники · ' : 'Источник · '}
          {works.map((id, i) => (
            <Fragment key={id}>
              {i > 0 && ', '}
              <a href={`#${sourceAnchor(id)}`} className="link">
                {source(id).cite}
              </a>
            </Fragment>
          ))}
        </>
      )}
      {works.length > 0 && data.length > 0 && ' · '}
      {data.length > 0 && (
        <>
          Данные ·{' '}
          {[...providers].map(([provider, refs], i) => (
            <Fragment key={provider}>
              {i > 0 && ' · '}
              {provider} (
              {refs.map((d, j) => (
                <Fragment key={d.url}>
                  {j > 0 && ', '}
                  <a href={d.url} className="link" target="_blank" rel="noreferrer">
                    {d.label}
                  </a>
                </Fragment>
              ))}
              )
            </Fragment>
          ))}
        </>
      )}
    </p>
  )
}
