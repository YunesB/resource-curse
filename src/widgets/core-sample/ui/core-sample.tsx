import { scaleLinear } from 'd3-scale'
import { OIL_POINTS } from '@/entities/resource-curse'
import { formatNumber } from '@/shared/lib/format'
import './core-sample.css'

const tone = scaleLinear<string>([40, 75, 112], ['#efdcb6', '#c4873a', '#55300a'])
const LABELLED = new Set([2025, 2022, 2020, 2016, 2014, 2008])

/**
 * A drill core of twenty years: the youngest layer on top, each layer's tone
 * the year's average Brent price. The site's name, drawn from its data.
 */
export function CoreSample() {
  const layers = [...OIL_POINTS].reverse()
  return (
    <figure className="core">
      <div
        className="core-layers"
        role="img"
        aria-label="Керн двадцати лет: каждый слой — год с 2006 по 2025, чем темнее слой, тем дороже была нефть"
      >
        {layers.map((p, i) => (
          <div
            key={p.year}
            className="core-layer"
            style={{ background: tone(p.brent), animationDelay: `${120 + i * 45}ms` }}
          >
            {LABELLED.has(p.year) && (
              <span className="core-label">
                <b>{p.year}</b> ${formatNumber(p.brent)}
              </span>
            )}
          </div>
        ))}
      </div>
      <figcaption>
        Керн двадцати лет: сверху 2025-й, снизу 2006-й. Чем темнее слой, тем дороже была нефть
        Brent.
      </figcaption>
    </figure>
  )
}
