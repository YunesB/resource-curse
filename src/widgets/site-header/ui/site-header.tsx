import { Link, useLocation } from 'react-router'
import { ShareLink } from '@/shared/ui/share-link'

export function SiteHeader() {
  const { pathname } = useLocation()
  return (
    <header className="site-header mx-auto flex max-w-[1240px] items-center justify-between gap-6 px-5 pt-6 min-[901px]:px-10">
      <Link to="/" className="flex items-center gap-2.5" aria-label="Керн — на главную">
        <Wordmark />
      </Link>
      <nav
        aria-label="Меню сайта"
        className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm font-medium text-ink-2"
      >
        <a href="/#open-data" className="hover:text-ink">
          Выводы
        </a>
        <a href="/#downloads" className="hover:text-ink">
          Файлы
        </a>
        <a href="/#data" className="hover:text-ink" aria-label="Источники данных для графиков">
          Источники
        </a>
        <a href="/#stories" className="hover:text-ink">
          Планы
        </a>
        {pathname === '/' && <ShareLink />}
      </nav>
    </header>
  )
}

export function Wordmark() {
  return (
    <>
      <svg width="25" height="32" viewBox="0 0 25 32" aria-hidden>
        <g fill="var(--story-amber)" transform="rotate(18 12 16)">
          <ellipse cx="12" cy="5" rx="8.5" ry="3.5" />
          {[7.2, 14.4, 21.6].map((y, i) => (
            <path
              key={y}
              opacity={1 - i * 0.19}
              transform={`translate(12 ${y})`}
              d="M-8.5 0C-6 4.7 6 4.7 8.5 0V5.2C6 10 -6 10 -8.5 5.2Z"
            />
          ))}
        </g>
      </svg>
      <span className="display text-2xl font-bold">Керн</span>
    </>
  )
}
