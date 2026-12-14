import { useId, useState, type ReactNode } from 'react'

export type TableView = {
  columns: { label: string; numeric?: boolean }[]
  rows: (string | number)[][]
}

type FigureProps = {
  title: string
  subtitle?: ReactNode
  source: ReactNode
  table: TableView
  children: ReactNode
}

/**
 * A chart with its title, source line and a table view twin — every value in
 * the chart stays reachable without hovering.
 */
export function Figure({ title, subtitle, source, table, children }: FigureProps) {
  const [showTable, setShowTable] = useState(false)
  const tableId = useId()

  return (
    <figure className="my-10">
      <figcaption className="mb-4">
        <h3 className="text-[1.0625rem] font-semibold leading-snug text-ink">{title}</h3>
        {subtitle && <p className="mt-1 text-sm text-ink-2">{subtitle}</p>}
      </figcaption>
      {children}
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-xs text-ink-2">
        <p>{source}</p>
        <button
          type="button"
          className="link cursor-pointer"
          aria-expanded={showTable}
          aria-controls={tableId}
          onClick={() => setShowTable((v) => !v)}
        >
          {showTable ? 'Скрыть таблицу' : 'Показать таблицей'}
        </button>
      </div>
      {showTable && (
        <div id={tableId} className="mt-3 max-h-96 overflow-auto rounded-lg bg-raised p-2">
          <table className="data-table">
            <thead>
              <tr>
                {table.columns.map((c) => (
                  <th key={c.label} className={c.numeric ? 'num' : undefined} scope="col">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j} className={table.columns[j]?.numeric ? 'num' : undefined}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </figure>
  )
}
