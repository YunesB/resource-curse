import { memo, useEffect, useState } from 'react'
import { Wordmark } from '@/widgets/site-header'
import { SourcesTable } from '@/widgets/sources-table'
import { StoryList } from '@/widgets/story-list'
import { DOWNLOADS, STORY } from '../model/chapters'
import { ArchiveArt } from './archive-art'
import { Bibliography } from './bibliography'
import { Method } from './method'
import './resource-curse-page.css'

const sections = [
  ['downloads', 'Файлы'],
  ['method', 'Метод'],
  ['works', 'Работы'],
  ['data', 'Источники'],
  ['stories', 'Истории'],
]

function MaterialsNav() {
  const [active, setActive] = useState(sections[0][0])
  useEffect(() => {
    // Watch a thin horizontal line below the navigation, even as lists change height.
    let observer: IntersectionObserver
    function observe() {
      observer?.disconnect()
      const y = Math.min(165, Math.round(innerHeight * 0.33))
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) setActive(entry.target.id)
          }
        },
        { rootMargin: `-${y}px 0px ${y + 1 - innerHeight}px` },
      )
      for (const [id] of sections) {
        const node = document.getElementById(id)
        if (node) observer.observe(node)
      }
    }
    observe()
    window.addEventListener('resize', observe)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', observe)
    }
  }, [])

  return (
    <nav className="rc-nav" aria-label="Материалы исследования">
      <div className="rc-wrap">
        <a className="rc-logo" href="#root" aria-label="Керн — к началу">
          <Wordmark />
        </a>
        <div className="rc-tabs">
          {sections.map(([id, name]) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? 'location' : undefined}>
              {name}
            </a>
          ))}
        </div>
        <a className="rc-return" href="#open-data">
          <svg
            aria-hidden
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M3 9 9 3l6 6M9 3v13" />
          </svg>
          К итогам
        </a>
      </div>
    </nav>
  )
}

function DownloadIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
    >
      <path d="M10 1.5v11M5 7.5l5 5 5-5M2.5 13v4h15v-4" />
    </svg>
  )
}

const groups = ['Все', ...new Set(DOWNLOADS.map((d) => d.group))].map((name) => ({
  name,
  files: name === 'Все' ? DOWNLOADS : DOWNLOADS.filter((d) => d.group === name),
}))

function Downloads() {
  const [group, setGroup] = useState(groups[0])
  return (
    <section id="downloads" aria-labelledby="downloads-title" tabIndex={-1} className="rc-section">
      <div className="rc-cover">
        <div className="rc-intro">
          <p className="rc-suptitle">{STORY.title}</p>
          <h2 id="downloads-title" className="display">
            Данные <br />
            и расчёты
          </h2>
          <p className="rc-lede">
            Скачайте все {DOWNLOADS.length} таблиц в одном архиве или выберите нужные файлы в
            формате CSV.
          </p>
          <div className="rc-actions">
            <a href="/data/kern-data.zip" download className="rc-zip">
              <DownloadIcon /> Скачать всё <span>ZIP</span>
            </a>
            <a href="#method" className="rc-example">
              Как повторить расчёт <span aria-hidden>↓</span>
            </a>
          </div>
        </div>
        <div className="rc-art">
          <ArchiveArt />
        </div>
      </div>

      <div role="group" aria-label="Тип файлов" className="rc-file-tabs">
        {groups.map((g) => (
          <button key={g.name} type="button" aria-pressed={group === g} onClick={() => setGroup(g)}>
            {g.name} <span>{g.files.length}</span>
          </button>
        ))}
      </div>
      <ul className="rc-files">
        {group.files.map((d) => (
          <li key={d.href}>
            <a href={d.href} download>
              <svg aria-hidden width="26" height="29" viewBox="0 0 26 29" fill="none">
                <path
                  d="M2 1h14l8 8v19H2Z"
                  fill="currentColor"
                  fillOpacity=".06"
                  stroke="currentColor"
                />
                <path d="M16 1v8h8M6 13h14v10H6zM6 18h14m-9-5v10" stroke="currentColor" />
              </svg>
              <strong>{d.name}</strong>
              <span className="rc-description">{d.text}</span>
              <span className="rc-save">
                CSV <DownloadIcon />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

// Reading a chapter should never render the bibliography or the story illustrations again.
export const Materials = memo(function Materials() {
  return (
    <div className="rc-after">
      <MaterialsNav />
      <div className="rc-wrap">
        <Downloads />
        <Method />
        <Bibliography />
        <section id="data" tabIndex={-1} className="rc-section" aria-labelledby="data-title">
          <h2 className="rc-h2 display" id="data-title">
            Откуда данные
          </h2>
          <p className="rc-lede">
            Часть рядов загружаем автоматически. Цифры из отчётов сверяем вручную. При обновлении
            проверяем даты выпусков и пересчитываем результаты.
          </p>
          <SourcesTable />
        </section>
        <section id="stories" tabIndex={-1} className="rc-section" aria-labelledby="stories-title">
          <h2 id="stories-title" className="rc-h2 display">
            Дальше в Керне
          </h2>
          <p className="rc-lede">
            Какие вопросы хотим проверить в следующих историях и где будем искать данные.
          </p>
          <StoryList />
        </section>
      </div>
    </div>
  )
})
