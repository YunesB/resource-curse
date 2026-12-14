import { STATUS_LABEL, sources } from '@/entities/source'

export function SourcesTable() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] border-collapse text-sm">
        <thead>
          <tr className="text-left text-xs text-ink-2">
            <th scope="col" className="border-b border-rule py-2 pr-4 font-semibold">
              Источник
            </th>
            <th scope="col" className="border-b border-rule py-2 pr-4 font-semibold">
              Что даёт
            </th>
            <th scope="col" className="border-b border-rule py-2 pr-4 font-semibold">
              Как скачать
            </th>
            <th scope="col" className="border-b border-rule py-2 font-semibold">
              Доступ
            </th>
          </tr>
        </thead>
        <tbody>
          {sources.map((s) => {
            const status = STATUS_LABEL[s.status]
            return (
              <tr key={s.name} className="align-top">
                <td className="border-b border-rule py-3 pr-4 font-semibold">
                  <a href={s.url} className="link" target="_blank" rel="noreferrer">
                    {s.name}
                  </a>
                </td>
                <td className="border-b border-rule py-3 pr-4 text-pretty text-ink-2">{s.gives}</td>
                <td className="border-b border-rule py-3 pr-4 text-ink-2">{s.access}</td>
                <td className="border-b border-rule py-3 whitespace-nowrap">
                  <span className="font-semibold" style={{ color: status.color }} aria-hidden>
                    {status.icon}
                  </span>{' '}
                  {status.text}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
