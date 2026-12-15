import { scaleLinear } from 'd3-scale'
import { area, line } from 'd3-shape'
import { useId } from 'react'
import {
  COUNTRIES,
  GOVERNANCE_PAIRS,
  GOVERNANCE_YEARS,
  type Indicator,
} from '@/entities/resource-curse'
import { formatSigned } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import './governance-slopes.css'

export type GovernanceState = 'kaz-2016' | 'kaz-latest' | 'compare'

const [FIRST, , LATEST] = GOVERNANCE_YEARS
const YEARS = Array.from({ length: LATEST - FIRST + 1 }, (_, i) => FIRST + i)
const OTHERS = ['AZE', 'NOR'] as const
const SHORT: Record<string, string> = {
  wgi_va: 'Право голоса',
  wgi_pv: 'Стабильность',
  wgi_ge: 'Эффективность',
  wgi_rq: 'Регулирование',
  wgi_rl: 'Верховенство закона',
  wgi_cc: 'Контроль коррупции',
}

// Keep one scale for all six panels and scroll steps. Include both ends of Kazakhstan's band.
const bounds = GOVERNANCE_PAIRS.flatMap(({ indicators }) =>
  indicators.flatMap((ind) =>
    YEARS.flatMap((yr) => {
      const interval = ind.intervals?.KAZ?.[yr]
      return [
        ...OTHERS.map((iso) => ind.series[iso][yr]),
        ind.series.KAZ[yr],
        interval?.lower,
        interval?.upper,
      ]
    }),
  ),
).filter((v): v is number => v != null && Number.isFinite(v))
const DOMAIN = [Math.floor(Math.min(...bounds) * 2) / 2, Math.ceil(Math.max(...bounds) * 2) / 2]

function describe(ind: Indicator, iso: string, through: number) {
  const points = GOVERNANCE_YEARS.filter((year) => year <= through).map((year) => {
    const interval = ind.intervals?.[iso]?.[year]
    const limits = interval
      ? `, 90%-й доверительный интервал от ${formatSigned(interval.lower)} до ${formatSigned(interval.upper)}`
      : ''
    return `${year} год, ${formatSigned(ind.series[iso][year])}${limits}.`
  })
  return `${COUNTRIES[iso]}. ${points.join(' ')}`
}

/** Annual WGI estimates. Only the three years discussed in the text get markers. */
export function GovernanceSlopes({ state }: { state: GovernanceState | null }) {
  const [ref, size] = useSize<HTMLDivElement>()
  const clip = useId()
  const width = size.width || 600
  const height = size.height || 480
  const compare = state === 'compare'
  const end = GOVERNANCE_YEARS[state === null ? 0 : state === 'kaz-2016' ? 1 : 2]

  // A landscape phone fits one pair per column, a tall screen one pair per row.
  const landscape = width >= 490 && height < 245
  const columns = landscape ? GOVERNANCE_PAIRS.length : 2
  const rows = landscape ? 2 : GOVERNANCE_PAIRS.length
  const gap = width < 520 ? 8 : 18
  const panelW = (width - gap * (columns - 1)) / columns
  const compact = panelW < 226
  const left = compact ? 17 : 24
  const right = panelW < 120 ? 0 : 40
  const blockH = (height - 16) / rows
  const pairH = blockH >= 98 && !landscape ? 20 : 0
  const titleH = blockH < 68 ? 15 : 20
  const plotH = Math.max(10, blockH - pairH - titleH - (blockH < 68 ? 4 : 10))
  const x = scaleLinear()
    .domain([FIRST, LATEST])
    .range([left, panelW - right])
  const y = scaleLinear().domain(DOMAIN).range([plotH, 0])
  const ticks = plotH >= 68 ? [-1, 0, 1, 2] : plotH >= 38 ? [-1, 0, 1] : [0]
  const trend = (ind: Indicator, iso: string) =>
    line<number>()
      .defined((yr) => Number.isFinite(ind.series[iso][yr]))
      .x(x)
      .y((yr) => y(ind.series[iso][yr]))(YEARS)
  const band = (ind: Indicator) =>
    area<number>()
      .defined((yr) => Boolean(ind.intervals?.KAZ?.[yr]) && Number.isFinite(ind.series.KAZ[yr]))
      .x(x)
      .y0((yr) => y(ind.intervals!.KAZ[yr].lower))
      .y1((yr) => y(ind.intervals!.KAZ[yr].upper))(YEARS)

  return (
    <div className="gs" data-state={state ?? 'none'}>
      <p className="gs-legend">
        <span className="gs-key">
          <i className="gs-sw is-kaz" aria-hidden /> {COUNTRIES.KAZ}
        </span>
        {compare &&
          OTHERS.map((iso) => (
            <span key={iso} className="gs-key">
              <i className={`gs-sw is-${iso.toLowerCase()}`} aria-hidden /> {COUNTRIES[iso]}
            </span>
          ))}
        <span className="gs-note">Полоса — 90%-й интервал для Казахстана</span>
      </p>

      <div ref={ref} className="gs-plot">
        <svg className="gs-svg" width={width} height={height} aria-hidden>
          <defs>
            <clipPath id={clip}>
              <rect
                className="gs-reveal"
                y={-5}
                width={panelW}
                height={plotH + 10}
                style={{ transform: `scaleX(${(x(end) + 4) / panelW})` }}
              />
            </clipPath>
          </defs>
          {GOVERNANCE_PAIRS.map((pair, p) => (
            <g key={pair.name}>
              {pairH > 0 && (
                <text className="gs-pair" y={p * blockH + 12}>
                  {pair.name}
                </text>
              )}
              {pair.indicators.map((ind, k) => {
                const row = landscape ? k : p
                const col = landscape ? p : k
                const ox = col * (panelW + gap)
                const oy = row * blockH + pairH
                return (
                  <g key={ind.id} transform={`translate(${ox} ${oy})`}>
                    <text className="gs-title" y={titleH - 4} fontSize={panelW < 145 ? 11 : 12}>
                      {compact ? SHORT[ind.id] : ind.label}
                    </text>
                    <g transform={`translate(0 ${titleH})`}>
                      {ticks.map((t) => (
                        <g key={t} transform={`translate(0 ${y(t)})`}>
                          <line
                            className={t === 0 ? 'gs-zero' : 'gs-grid'}
                            x1={left}
                            x2={x(LATEST)}
                          />
                          {col === 0 && (
                            <text className="gs-tick" x={left - 4} y={3}>
                              {formatSigned(t, 0)}
                            </text>
                          )}
                        </g>
                      ))}
                      {compare &&
                        OTHERS.map((geo) => (
                          <path
                            key={geo}
                            className={`gs-line is-${geo.toLowerCase()}`}
                            d={trend(ind, geo) ?? undefined}
                          />
                        ))}

                      <g clipPath={`url(#${clip})`}>
                        <path className="gs-band" d={band(ind) ?? undefined} />
                        <path className="gs-line is-kaz" d={trend(ind, 'KAZ') ?? undefined} />
                        {GOVERNANCE_YEARS.map((yr) => {
                          const interval = ind.intervals?.KAZ?.[yr]
                          return (
                            <g key={yr} transform={`translate(${x(yr)} 0)`}>
                              {interval && (
                                <line
                                  className="gs-interval"
                                  y1={y(interval.lower)}
                                  y2={y(interval.upper)}
                                />
                              )}
                              <circle
                                className="gs-dot"
                                r={compact ? 2.5 : 3}
                                cy={y(ind.series.KAZ[yr])}
                              />
                            </g>
                          )
                        })}
                      </g>
                      {right > 0 && (
                        <text
                          className="gs-value"
                          style={{
                            transform: `translate(${x(end) + 5}px, ${y(ind.series.KAZ[end]) + 4}px)`,
                          }}
                        >
                          {formatSigned(ind.series.KAZ[end])}
                        </text>
                      )}

                      {row === rows - 1 &&
                        GOVERNANCE_YEARS.map((yr) => (
                          <text key={yr} className="gs-year" x={x(yr)} y={plotH + 16}>
                            {yr}
                          </text>
                        ))}
                    </g>
                  </g>
                )
              })}
            </g>
          ))}
        </svg>

        <ul className="sr-only" aria-label="Всемирные индикаторы качества управления, шкала EST">
          {GOVERNANCE_PAIRS.flatMap((pair) =>
            pair.indicators.map((ind) => (
              <li key={ind.id}>
                {ind.label}. {describe(ind, 'KAZ', end)}{' '}
                {compare && OTHERS.map((geo) => describe(ind, geo, end)).join(' ')}
              </li>
            )),
          )}
        </ul>
      </div>
    </div>
  )
}
