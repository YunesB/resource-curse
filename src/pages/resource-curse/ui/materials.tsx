import { memo, useEffect, useState } from 'react'
import { methodLink, STRENGTH_WORD } from '@/entities/resource-curse'
import { formatNumber } from '@/shared/lib/format'
import { Wordmark } from '@/widgets/site-header'
import { SourcesTable } from '@/widgets/sources-table'
import { StoryList } from '@/widgets/story-list'
import {
  BOUNDARIES,
  COMMON_INDICATORS,
  LAST_BOUNDARY,
  METHOD_MOVERS,
  ORIGINAL_BOUNDARY,
  SHIFT_ROWS,
  WEAKER_ROWS,
  WITH_DATA,
} from '@/widgets/link-shift'
import { DOWNLOADS, STORY } from '../model/chapters'
import { ArchiveArt } from './archive-art'
import { Bibliography } from './bibliography'
import { Method } from './method'
import './resource-curse-page.css'

const sections = [
  ['downloads', 'Файлы'],
  ['method', 'Метод'],
  ['works', 'Публикации'],
  ['data', 'Данные для графиков'],
  ['stories', 'Планы'],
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

function CheckCounts() {
  const { before, after } = SHIFT_ROWS.find(({ ind }) => ind.id === 'kzt')!
  const levels = methodLink('kzt', 'levels-p2')
  return (
    <details className="rc-check rc-counts">
      <summary>Как проверить три восьмёрки из главы 5 по файлам CSV</summary>
      <p>
        Один показатель — один код <b>id</b>. Названия есть в{' '}
        <a className="link" href="/data/resource-curse-indicators.csv" download>
          «Словаре показателей»
        </a>
        . Для первых двух списков откройте{' '}
        <a className="link" href="/data/resource-curse-results.csv" download>
          «Результаты»
        </a>{' '}
        и оставьте строки с <b>scope = matrix</b>. Пропустите пустые оценки. Каждый код в каждом
        списке считайте один раз. Для примера проследим за курсом доллара в тенге. Его код в
        таблицах — <b>kzt</b>.
      </p>
      <ol>
        <li>
          <h3>
            Два способа · {METHOD_MOVERS.length} из {WITH_DATA.length}
          </h3>
          Внутри каждого периода (<b>period</b>) сравните категорию связи (<b>strength</b>) для
          самих значений (<b>mode = levels</b>) и для годовых изменений (<b>mode = changes</b>).
          Запишите код, если категории различаются хотя бы в одном периоде.
          <p>
            <b>kzt</b> · Во втором периоде (<b>p2</b>) у самих значений связь{' '}
            {STRENGTH_WORD[levels.strength!]} ({levels.strength}), у изменений —{' '}
            {STRENGTH_WORD[after.strength]} ({after.strength}). Категория сменилась. Курс входит в
            первый список.
          </p>
        </li>
        <li>
          <h3>
            Два периода · {WEAKER_ROWS.length} из {SHIFT_ROWS.length}
          </h3>
          Оставьте годовые изменения (<b>mode = changes</b>) с оценками в обоих периодах. В столбце{' '}
          <b>abs_r</b> сила связи дана без знака. Запишите код, если во втором периоде (<b>p2</b>)
          это число меньше, чем в первом (<b>p1</b>).
          <p>
            <b>kzt</b> · Сила связи снизилась с {formatNumber(before.magnitude, 3)} до{' '}
            {formatNumber(after.magnitude, 3)}. Курс входит и во второй список. Связь перешла из
            сильной в слабую, поэтому курс попал в пятёрку со сменой категории.
          </p>
        </li>
        <li>
          <h3>Все даты · {COMMON_INDICATORS.length} показателей</h3>
          Откройте файл{' '}
          <a className="link" href="/data/resource-curse-boundaries.csv" download>
            «Границы периодов»
          </a>
          . Оставьте коды, у которых <b>delta_abs_r</b> заполнен для всех {BOUNDARIES.length} дат (
          <b>boundary</b>). Для каждой даты отдельно посчитайте, у скольких кодов <b>delta_abs_r</b>{' '}
          меньше нуля. При границе в {ORIGINAL_BOUNDARY.year}-м связь ослабла у{' '}
          {ORIGINAL_BOUNDARY.weaker.length} из {COMMON_INDICATORS.length}, в {LAST_BOUNDARY.year}-м
          — {LAST_BOUNDARY.weaker.length} из {COMMON_INDICATORS.length}.
          <p>
            <b>kzt</b> · Заполнены все {BOUNDARIES.length} строк. Курс входит в третий список. При
            границе в {ORIGINAL_BOUNDARY.year}-м разница равна{' '}
            {formatNumber(after.magnitude - before.magnitude, 3)}. Связь ослабла, и данных хватает
            для всех дат. Значит, курс есть и во второй пятёрке.
          </p>
        </li>
      </ol>
      <a className="link" href="#questions-q2-lists">
        Сверить списки в главе 5 ↗
      </a>
    </details>
  )
}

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
            Проверьте вывод о{' '}
            <a className="link" href="#questions-q2-after">
              выручке от экспорта
            </a>{' '}
            или{' '}
            <a className="link" href="#open-income">
              доходах бюджета
            </a>
            . Над графиком нажмите «Данные». В файле «Результаты» собраны коэффициенты связи, в
            «Парах для расчёта» — числа за каждый год. Скачайте все {DOWNLOADS.length} таблиц в
            архиве или по одной в формате CSV.
          </p>
          <div className="rc-actions">
            <a href="/data/kern-data.zip" download className="rc-zip">
              <DownloadIcon /> Скачать всё <span>ZIP</span>
            </a>
            <a href="#method" className="rc-example">
              Пример с курсом тенге <span aria-hidden>↓</span>
            </a>
          </div>
        </div>
        <div className="rc-art">
          <ArchiveArt />
        </div>
      </div>

      <CheckCounts />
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
            Данные для графиков
          </h2>
          <p className="rc-lede">
            Здесь собраны источники цифр для графиков. Часть данных загружаем автоматически, цифры
            из отчётов сверяем вручную. Связь с ценой нефти и долю Нацфонда в доходах бюджета
            рассчитываем сами. При обновлении проверяем даты выпусков и повторяем расчёты.
          </p>
          <SourcesTable />
        </section>
        <section id="stories" tabIndex={-1} className="rc-section" aria-labelledby="stories-title">
          <h2 id="stories-title" className="rc-h2 display">
            Дальше в Керне
          </h2>
          <p className="rc-lede">
            Эти материалы ещё в работе. Вот какие вопросы мы хотим проверить и где будем искать
            данные.
          </p>
          <StoryList />
        </section>
      </div>
    </div>
  )
})
