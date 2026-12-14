import { SourcesTable } from '@/widgets/sources-table'
import { StoryList } from '@/widgets/story-list'

const PRINCIPLES = [
  {
    title: 'Рамка',
    text: 'Каждая история начинается с теории: голландская болезнь, рентное государство, конвергенция. Данные её подтверждают — или нет, и это тоже результат.',
  },
  {
    title: 'Район, а не область',
    text: 'Статистика есть по двумстам районам, а рисуют обычно двадцать регионов. Внутри одной области разница бывает больше, чем между областями.',
  },
  {
    title: 'Открытая кухня',
    text: 'Под каждым графиком — источник, таблица и CSV. Цифры пересчитываются скриптом из открытых данных, их можно проверить.',
  },
]

export function HomePage() {
  return (
    <main>
      <section className="mx-auto max-w-6xl px-5 pt-14 sm:px-8 sm:pt-24">
        <p className="eyebrow reveal">Керн</p>
        <h1 className="display reveal mt-5 max-w-5xl text-[clamp(2.25rem,1.1rem+4.4vw,4.75rem)] leading-[1.02] font-bold text-balance">
          Экономика Казахстана в&nbsp;открытых данных
        </h1>
        <p className="lede reveal mt-6 max-w-2xl" style={{ animationDelay: '120ms' }}>
          Каждая история берёт одну теорию из опубликованных работ и показывает, как она выглядит на
          открытых данных. Под каждым графиком — источник, таблица и CSV.
        </p>
      </section>

      <section id="stories" className="mx-auto mt-20 max-w-6xl scroll-mt-8 px-5 sm:px-8">
        <h2 className="display text-3xl font-semibold">Истории</h2>
        <p className="lede mt-3 max-w-2xl">
          Одна история — один вопрос и пять-восемь графиков. Все в работе: данные для них уже
          найдены.
        </p>
        <div className="mt-8">
          <StoryList />
        </div>
      </section>

      <section className="mx-auto mt-28 max-w-6xl px-5 sm:px-8">
        <h2 className="display text-3xl font-semibold">Как устроены истории</h2>
        <div className="mt-8 grid gap-8 sm:grid-cols-3">
          {PRINCIPLES.map((p) => (
            <div key={p.title} className="border-t-2 border-gold pt-4">
              <h3 className="font-semibold">{p.title}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-pretty text-ink-2">
                {p.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section id="data" className="mx-auto mt-28 max-w-6xl scroll-mt-8 px-5 sm:px-8">
        <h2 className="display text-3xl font-semibold">Откуда данные</h2>
        <p className="lede mt-3 max-w-2xl">
          Основу дают Талдау и World Bank: оба открыты, глубоки и обновляются сами. Остальное —
          точечно, под конкретные истории. Доступность проверена скриптом.
        </p>
        <div className="mt-8">
          <SourcesTable />
        </div>
      </section>
    </main>
  )
}
