import { Link } from 'react-router'

export function SiteHeader() {
  return (
    <header className="mx-auto flex max-w-[1240px] items-center justify-between gap-6 px-5 pt-6 min-[901px]:px-10">
      <Link to="/" className="flex items-center gap-2.5" aria-label="Керн — на главную">
        <Wordmark />
      </Link>
      <nav className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm font-medium text-ink-2">
        <a href="/#downloads" className="hover:text-ink">
          Данные
        </a>
        <a href="/#works" className="hover:text-ink">
          Источники
        </a>
        <a href="/#stories" className="hover:text-ink">
          Истории
        </a>
      </nav>
    </header>
  )
}

/** A short drill core: five layers, darker where oil was dearer — the site's hero, as a mark. */
function Wordmark() {
  const layers = ['#efdcb6', '#c4873a', '#55300a', '#c4873a', '#e3c28c']
  return (
    <>
      <svg width="14" height="24" viewBox="0 0 14 24" aria-hidden>
        <defs>
          <clipPath id="core-mark">
            <rect width="14" height="24" rx="3" />
          </clipPath>
        </defs>
        <g clipPath="url(#core-mark)">
          {layers.map((fill, i) => (
            <rect key={i} y={i * 4.9} width={14} height={4.3} fill={fill} />
          ))}
        </g>
      </svg>
      <span className="display text-xl font-bold">Керн</span>
    </>
  )
}
