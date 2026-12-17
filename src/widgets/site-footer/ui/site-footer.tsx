import data from '@/shared/data/resource-curse.json'
import { Wordmark } from '@/widgets/site-header'
import './site-footer.css'

// Cross-section echoing the sample on the cover.
function Strata() {
  return (
    <svg className="footer-strata" aria-hidden viewBox="0 0 1440 180" preserveAspectRatio="none">
      <defs>
        <linearGradient id="footer-ore">
          <stop stopColor="#edb263" />
          <stop offset=".38" stopColor="#805f3b" />
          <stop offset=".76" stopColor="#ffce88" />
          <stop offset="1" stopColor="#c98743" />
        </linearGradient>
        <linearGradient id="footer-rock" x2="0" y2="1">
          <stop stopColor="#323637" />
          <stop offset="1" stopColor="#0c1012" />
        </linearGradient>
      </defs>
      {Array.from({ length: 24 }, (_, i) => {
        const d = `M-8 ${18 + i * 5} C195 ${12 + i * 7} 250 ${99 + i * 2} 491 ${70 + i * 3}
        S750 ${12 + i * 7} 932 ${45 + i * 4}
        S1180 ${77 + i * 4} 1448 ${-2 + i * 6}`
        return (
          <g key={i}>
            {i === 0 && <path d={d + 'V180H-8Z'} fill="url(#footer-rock)" />}
            <path
              d={d}
              fill="none"
              stroke={i === 6 || i === 7 ? 'url(#footer-ore)' : '#ffffff'}
              opacity={i === 6 ? 1 : i === 7 ? 0.45 : 0.19 - i * 0.007}
              strokeWidth={i === 6 ? 2 : 1}
            />
          </g>
        )
      })}
    </svg>
  )
}

export function SiteFooter() {
  const updated = new Date(data.updated).toLocaleDateString('ru-RU', { timeZone: 'UTC' })
  return (
    <footer className="site-footer">
      <Strata />
      <div className="footer-wrap">
        <div className="footer-main">
          <div>
            <a className="footer-logo" href="/#root" aria-label="Керн — к началу">
              <Wordmark />
            </a>
            <p>Экономика Казахстана в открытых данных</p>
          </div>
          <a href="/#downloads">Данные и расчёты в CSV</a>
          <a className="footer-top" href="/#root">
            К началу <span aria-hidden>↑</span>
          </a>
        </div>
        <div className="footer-info">
          <p>Последняя загрузка рядов — {updated}</p>
          <a href="https://brtx.dev" rel="author">
            AUTHOR ↗
          </a>
        </div>
      </div>
    </footer>
  )
}
