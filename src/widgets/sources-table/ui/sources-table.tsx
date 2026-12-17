import { useState } from 'react'
import { STATUS_LABEL, sources, type SourceStatus } from '@/entities/source'
import './sources-table.css'

type Filter = 'all' | SourceStatus

const filters: Filter[] = ['all', 'series', 'report']

function byStatus(filter: Filter) {
  return filter === 'all' ? sources : sources.filter((source) => source.status === filter)
}

function MethodIcon({ status }: { status: SourceStatus }) {
  return (
    <svg
      aria-hidden
      width="22"
      height="22"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinejoin="round"
      strokeLinecap="round"
      fill="none"
    >
      {status === 'series' ? (
        <>
          <ellipse cx="12" cy="5.5" rx="8" ry="3" fill="currentColor" fillOpacity=".18" />
          <path d="M4 5.5v13c0 4 16 4 16 0v-13M4 12c0 4 16 4 16 0" />
          <path d="M7 10.6v.5m0 6v.5" strokeWidth="2" />
        </>
      ) : (
        <>
          <path d="M5 2.5h9L19 8v13.5H5z" />
          <path d="M14 2.5V8h5" fill="currentColor" fillOpacity=".28" />
          <path d="M8.5 12h7m-7 4h5" />
        </>
      )}
    </svg>
  )
}

export function SourcesTable() {
  const [filter, setFilter] = useState<Filter>('all')
  const visible = byStatus(filter)
  return (
    <div className="sources-table">
      <div className="sources-filter" role="group" aria-label="Способ сбора данных">
        {filters.map((value) => (
          <button
            key={value}
            type="button"
            data-status={value}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {value !== 'all' && <MethodIcon status={value} />}
            <span>{value === 'all' ? 'Все' : STATUS_LABEL[value].text}</span>
            <small>{byStatus(value).length}</small>
          </button>
        ))}
      </div>
      <p className="sr-only" role="status">
        Показано источников — {visible.length} из {sources.length}
      </p>
      <table aria-label="Источники и способы сбора данных">
        <thead>
          <tr>
            <th scope="col">Источник</th>
            <th scope="col">Что даёт</th>
            <th scope="col">Формат</th>
            <th scope="col">Как собрали</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((s) => (
            <tr key={s.name} data-status={s.status}>
              <th scope="row">
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.name}
                  <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M3 15 15 3M5 3h10v10" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                </a>
              </th>
              <td className="sources-detail">{s.gives}</td>
              <td className="sources-access">{s.access}</td>
              <td>
                <span className="sources-method">
                  <MethodIcon status={s.status} />
                  {STATUS_LABEL[s.status].text}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
