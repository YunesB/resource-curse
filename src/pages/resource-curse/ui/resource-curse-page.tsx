import { CARD_INDICATORS, SOURCES, source, sourceAnchor } from '@/entities/resource-curse'
import { useActiveStep } from '@/shared/lib/use-active-step'
import { CoreSample } from '@/widgets/core-sample'
import { SourcesTable } from '@/widgets/sources-table'
import { StoryList } from '@/widgets/story-list'
import { CHAPTERS, DOWNLOADS, STEPS, STORY, chapterIndex } from '../model/chapters'
import { OpeningChapter } from './opening-chapter'
import './resource-curse-page.css'

const PRINCIPLES = [
  {
    title: 'Что измеряем',
    text: 'Рост цены нефти, объём добычи и доля нефтяных доходов в бюджете отвечают на разные вопросы. Для каждого сравнения указываем единицы и период.',
  },
  {
    title: 'Где граница вывода',
    text: 'Совместное движение двух рядов может объясняться курсом, инфляцией или внешним шоком. Причины требуют отдельной проверки.',
  },
  {
    title: 'Как перепроверить',
    text: 'В верхней панели каждой главы откройте «Данные» или «Источники». Исходные ряды, пары для расчёта и проверки устойчивости можно скачать в CSV.',
  },
]

/** Works cited on the page, in order of first mention: the steps, and the cards of chapter 3. */
const CITED = [
  ...new Set(
    STEPS.flatMap((s) => [
      ...(s.works ?? []),
      ...(s.chapter === 'indicators' ? CARD_INDICATORS.flatMap((i) => i.refs) : []),
    ]),
  ),
]

const chapters = CHAPTERS.filter((c) => c.ready).map(({ id }) => {
  const steps = STEPS.filter((s) => s.chapter === id)
  return { id, steps, first: STEPS.indexOf(steps[0]) }
})

export function ResourceCursePage() {
  const [active, register] = useActiveStep(STEPS.length)
  return (
    <main>
      <CoreSample {...STORY} />
      {chapters.map(({ id, steps, first }) => (
        <OpeningChapter
          key={id}
          stops={steps}
          firstIndex={first}
          index={Math.max(0, Math.min(steps.length - 1, active - first))}
          register={register}
        />
      ))}

      {CHAPTERS.some((c) => !c.ready) && (
        <section id="next" className="rc-section">
          <h2 className="rc-h2 display">Что дальше в этой истории</h2>
          <ol className="rc-upcoming">
            {CHAPTERS.filter((c) => !c.ready).map((c) => (
              <li key={c.id}>
                <b>
                  {chapterIndex(c.id) + 1}. {c.name}
                </b>
                <span>{c.question}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section id="downloads" className="rc-section" tabIndex={-1}>
        <h2 className="rc-h2 display">Данные и расчёты</h2>
        <p className="rc-section-lede">
          В CSV с результатами выберите показатель (id), метод (mode), период (period) и раздел
          (scope). В файле с парами найдите ту же комбинацию и посчитайте корреляцию Пирсона по
          столбцам x и y. Пустой коэффициент означает, что оценка недоступна.
        </p>
        <Downloads />
      </section>

      <section id="works" className="rc-section">
        <h2 className="rc-h2 display">Исследования и документы</h2>
        <p className="rc-section-lede">
          Ссылки ведут к работам, законам и отчётам, на которые опирается история. Корреляции,
          сравнения периодов и долю Нацфонда в доходах бюджета рассчитал Керн.
        </p>
        <ol className="rc-works">
          {CITED.map((id) => {
            const s = source(id)
            return (
              <li key={id} id={sourceAnchor(id)}>
                <p className="rc-work-cite">
                  {s.url ? (
                    <a href={s.url} className="link" target="_blank" rel="noreferrer">
                      {s.cite}
                    </a>
                  ) : (
                    s.cite
                  )}
                </p>
                <p className="rc-work-title">
                  {s.title}
                  {s.venue && (
                    <>
                      . <span>{s.venue}</span>
                    </>
                  )}
                </p>
                <p className="rc-work-claim">{s.claim}</p>
              </li>
            )
          })}
        </ol>
        <p className="rc-section-note">
          В тексте использовано {CITED.length} из {Object.keys(SOURCES).length} записей. Полный
          список доступен в{' '}
          <a href="/data/resource-curse-sources.csv" className="link" download>
            CSV
          </a>
          .
        </p>
      </section>

      <section id="stories" className="rc-section">
        <h2 className="rc-h2 display">Дальше в Керне</h2>
        <p className="rc-section-lede">
          Вопросы для следующих историй и возможные источники данных.
        </p>
        <div className="mt-8">
          <StoryList />
        </div>
      </section>

      <section className="rc-section">
        <h2 className="rc-h2 display">Как устроены истории</h2>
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

      <section id="data" className="rc-section">
        <h2 className="rc-h2 display">Откуда данные</h2>
        <p className="rc-section-lede">
          Годовые ряды, отчёты и решения, использованные в этой истории. При обновлении сверяем даты
          выпусков и пересчитываем результаты.
        </p>
        <div className="mt-8">
          <SourcesTable />
        </div>
      </section>
    </main>
  )
}

function Downloads() {
  return (
    <ul className="rc-downloads">
      {DOWNLOADS.map((d) => (
        <li key={d.href}>
          <a href={d.href} className="link" download>
            {d.name}
          </a>
          <span>{d.text}</span>
        </li>
      ))}
    </ul>
  )
}
