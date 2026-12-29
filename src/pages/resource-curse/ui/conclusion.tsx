import { ShareLink } from '@/shared/ui/share-link'
import { CONCLUSION } from '../model/chapters'
import './conclusion.css'

// Keep the verdict and all rows in the published HTML, outside the pinned charts.
export function Conclusion() {
  const { id, title, answer, explanation, rows, closing } = CONCLUSION
  return (
    <section
      className="rc-conclusion rc-wrap"
      id={id}
      tabIndex={-1}
      aria-labelledby={id + '-title'}
      onKeyDown={(event) => {
        if (
          event.target !== event.currentTarget ||
          event.altKey ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey
        )
          return
        const target =
          event.key === 'ArrowLeft'
            ? 'open-growth'
            : event.key === 'ArrowRight'
              ? 'downloads'
              : null
        if (target) {
          event.preventDefault()
          const node = document.getElementById(target)
          node?.focus({ preventScroll: true })
          node?.scrollIntoView({ block: 'start' })
        }
      }}
    >
      <header>
        <span>Выводы · Казахстан · 2006–2025</span>
        <ShareLink targets={[{ label: 'Выводы', title, anchor: id }]} />
      </header>
      <h2 id={id + '-title'} className="rc-h2 display">
        {title}
      </h2>
      <p className="rc-answer-text display">{answer}</p>
      <p>{explanation}</p>
      <table>
        <caption className="sr-only">
          Сводная таблица выводов по Казахстану за 2006–2025 годы
        </caption>
        <thead>
          <tr>
            <th scope="col">Тема</th>
            <th scope="col">Что показали данные</th>
            <th scope="col">Что это значит</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ topic, anchor, finding, meaning, detail }) => (
            <tr key={anchor}>
              <th scope="row">
                <a href={`#${anchor}`}>
                  {topic} <span aria-hidden>↗</span>
                </a>
              </th>
              <td>{finding}</td>
              <td>
                {meaning}
                {detail && (
                  <>
                    {' '}
                    <a href={`#${detail.anchor}`} className="link">
                      {detail.label} ↗
                    </a>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="rc-closing">{closing}</p>
      <nav aria-label="Переходы от выводов">
        <a href="#open-growth">← К последнему графику</a>
        <a href="#downloads">Данные и расчёты →</a>
      </nav>
    </section>
  )
}
