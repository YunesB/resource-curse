import type { TableView } from './figure'

export type ChartTableData = Omit<TableView, 'columns'> & {
  /** `wrap` lets a long text column break lines; the rest stay on one line and scroll. */
  columns: { label: string; numeric?: boolean; wrap?: boolean }[]
  caption: string
  /** CSV files the table comes from. */
  files: { href: string; label: string }[]
}

/**
 * The data behind a chart, folded under it: every value stays readable
 * without the picture, and the CSV is one click away.
 */
export function ChartTable({
  table,
  expanded,
  records,
}: {
  table: ChartTableData
  expanded?: boolean
  records?: boolean
}) {
  return (
    <details className="chart-table" open={expanded}>
      <summary>{table.caption}</summary>
      {records ? (
        <div className="chart-records">
          {table.rows.map(([name, ...cells], index) => (
            <section key={index}>
              <h4>{name}</h4>
              <dl>
                {cells.map((value, j) => (
                  <div key={j}>
                    <dt>{table.columns[j + 1].label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      ) : (
        <div className="chart-table-scroll" tabIndex={0} role="region" aria-label={table.caption}>
          <table className="data-table">
            <caption className="sr-only">{table.caption}</caption>
            <thead>
              <tr>
                {table.columns.map((c) => (
                  <th key={c.label} scope="col" className={c.numeric ? 'num' : undefined}>
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) =>
                    j === 0 ? (
                      <th key={j} scope="row">
                        {cell}
                      </th>
                    ) : (
                      <td
                        key={j}
                        className={
                          [table.columns[j]?.numeric && 'num', table.columns[j]?.wrap && 'wrap']
                            .filter(Boolean)
                            .join(' ') || undefined
                        }
                      >
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {table.files.length > 0 && (
        <p className="chart-table-files">
          CSV ·{' '}
          {table.files.map((f, i) => (
            <span key={f.href}>
              {i > 0 && ', '}
              <a href={f.href} className="link" download>
                {f.label}
              </a>
            </span>
          ))}
        </p>
      )}
    </details>
  )
}
