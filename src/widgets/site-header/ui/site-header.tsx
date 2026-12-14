import { Link, NavLink } from 'react-router'

export function SiteHeader() {
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-5 pt-6 sm:px-8">
      <Link to="/" className="flex items-center gap-2.5" aria-label="Керн — на главную">
        <Wordmark />
      </Link>
      <nav className="flex items-center gap-5 text-sm font-medium text-ink-2">
        <NavLink to="/#stories" className="hover:text-ink">
          Истории
        </NavLink>
        <NavLink to="/#data" className="hover:text-ink">
          Данные
        </NavLink>
      </nav>
    </header>
  )
}

/** A five-column skyline with the gold horizon line through it — the site's chart, as a mark. */
function Wordmark() {
  return (
    <>
      <svg width="26" height="22" viewBox="0 0 26 22" aria-hidden>
        {[16, 13, 9, 7, 5.5].map((h, i) => (
          <rect
            key={i}
            x={1 + i * 5}
            y={21 - h}
            width={3.4}
            height={h}
            rx={1}
            fill="var(--seq-3)"
          />
        ))}
        <rect x={0} y={12} width={26} height={1.6} fill="var(--gold)" />
      </svg>
      <span className="display text-xl font-bold">Керн</span>
    </>
  )
}
