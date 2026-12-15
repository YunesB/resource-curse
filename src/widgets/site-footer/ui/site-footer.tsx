import data from '@/shared/data/resource-curse.json'

export function SiteFooter() {
  const updated = new Date(data.updated).toLocaleDateString('ru-RU', { timeZone: 'UTC' })
  return (
    <footer className="mx-auto mt-24 max-w-[1240px] border-t border-rule px-5 py-8 text-xs text-ink-2 min-[901px]:px-10">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <p>
          Керн — экономика Казахстана в открытых данных. Последняя загрузка рядов — {updated}.{' '}
          <a href="/#downloads" className="link">
            Данные и расчёты в CSV
          </a>
          .
        </p>
        <a
          href="https://brtx.dev"
          className="link font-semibold tracking-wide text-ink"
          rel="author"
        >
          AUTHOR
        </a>
      </div>
    </footer>
  )
}
