import { scaleLinear } from 'd3-scale'
import type { CSSProperties } from 'react'
import { COUNTRIES, GOVERNANCE_PAIRS, type Indicator } from '@/entities/resource-curse'
import { formatSigned } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import './governance-slopes.css'

export type GovernanceState = 'kaz-2016' | 'kaz-latest' | 'compare'

const LATEST = Math.max(...Object.keys(GOVERNANCE_PAIRS[0].indicators[0].series.KAZ).map(Number))
const YEARS = [2006, 2016, LATEST]
const OTHERS = ['AZE', 'NOR'] as const
const TICKS = [-1, 0, 1, 2]

/** Domains: Kazakhstan alone, then with Norway far above. */
const DOMAIN = { kaz: [-1.5, 0.5], all: [-1.75, 2.5] }

const SHORT: Record<string, string> = {
  wgi_va: 'Право голоса',
  wgi_pv: 'Стабильность',
  wgi_ge: 'Эффективность',
  wgi_rq: 'Регулирование',
  wgi_rl: 'Верховенство закона',
  wgi_cc: 'Контроль коррупции',
}

const valueAt = (ind: Indicator, geo: string, year: number) => ind.series[geo][String(year)]

const pathStyle = (d: string, extra: CSSProperties = {}): CSSProperties => ({
  d: `path("${d}")`,
  ...extra,
})

/**
 * Chapter 5, question 3: the six World Bank governance indicators in their
 * three pairs, 2006 → 2016 → the latest year. Kazakhstan's lines grow by
 * decade; Azerbaijan and Norway join for comparison.
 */
export function GovernanceSlopes({ state }: { state: GovernanceState | null }) {
  const [ref, { width: W }] = useSize<HTMLDivElement>()
  const width = W || 600
  const compact = width < 520
  const compare = state === 'compare'
  const drawn = state === null ? 0 : state === 'kaz-2016' ? 1 : 2

  const gap = compact ? 10 : 18
  const panelW = (width - gap) / 2
  const left = 24
  const right = compact ? 36 : 44
  const titleH = compact ? 18 : 20
  const plotH = compact ? 70 : 108
  const pairH = compact ? 18 : 24
  const pairGap = compact ? 8 : 14
  const blockH = pairH + titleH + plotH + 6 + pairGap
  const height = blockH * GOVERNANCE_PAIRS.length + 14

  const x = scaleLinear()
    .domain([YEARS[0], LATEST])
    .range([left, panelW - right])
  const y = scaleLinear()
    .domain(compare ? DOMAIN.all : DOMAIN.kaz)
    .range([plotH, 0])
  const line = (ind: Indicator, geo: string, years: number[]) =>
    years.map((yr, i) => `${i ? 'L' : 'M'}${x(yr)} ${y(valueAt(ind, geo, yr))}`).join(' ')

  return (
    <div className="gs" data-state={state ?? 'none'}>
      <p className="gs-legend">
        <span className="gs-key">
          <i className="gs-sw is-kaz" aria-hidden /> {COUNTRIES.KAZ}
        </span>
        <span className={`gs-key${compare ? '' : ' is-dim'}`}>
          <i className="gs-sw is-aze" aria-hidden /> {COUNTRIES.AZE}
        </span>
        <span className={`gs-key${compare ? '' : ' is-dim'}`}>
          <i className="gs-sw is-nor" aria-hidden /> {COUNTRIES.NOR}
        </span>
        <span className="gs-note">0 — среднее по миру</span>
      </p>

      <div ref={ref} className="gs-plot" style={{ height }}>
        <svg className="gs-svg" width={width} height={height} aria-hidden>
          {GOVERNANCE_PAIRS.map((pair, p) => (
            <g key={pair.name} transform={`translate(0 ${p * blockH})`}>
              <text className="gs-pair" x={0} y={pairH - 8}>
                {pair.name}
              </text>
              {pair.indicators.map((ind, k) => {
                const ox = k * (panelW + gap)
                const oy = pairH + titleH
                const kaz = YEARS.map((yr) => ({ yr, v: valueAt(ind, 'KAZ', yr) }))
                const end = kaz[drawn]
                return (
                  <g key={ind.id} transform={`translate(${ox} 0)`}>
                    <text className="gs-title" x={left} y={pairH + titleH - 6}>
                      {compact ? SHORT[ind.id] : ind.label}
                    </text>
                    <g transform={`translate(0 ${oy})`}>
                      {TICKS.map((t) => {
                        const inside = t >= y.domain()[0] && t <= y.domain()[1]
                        return (
                          <g
                            key={t}
                            className="gs-tick"
                            style={{ transform: `translateY(${y(t)}px)`, opacity: inside ? 1 : 0 }}
                          >
                            <line
                              className={t === 0 ? 'gs-zero' : 'gs-grid'}
                              x1={left}
                              x2={panelW - right}
                            />
                            {k === 0 && (
                              <text x={left - 6} y={4}>
                                {t > 0 ? `+${t}` : t < 0 ? `−${-t}` : '0'}
                              </text>
                            )}
                          </g>
                        )
                      })}

                      {OTHERS.map((geo) => (
                        <path
                          key={geo}
                          className={`gs-line is-${geo.toLowerCase()}`}
                          style={pathStyle(line(ind, geo, YEARS), { opacity: compare ? 1 : 0 })}
                        />
                      ))}

                      {[0, 1].map((s) => (
                        <path
                          key={s}
                          className="gs-line is-kaz"
                          pathLength={1}
                          style={pathStyle(line(ind, 'KAZ', YEARS.slice(s, s + 2)), {
                            strokeDashoffset: drawn > s ? 0 : 1,
                            transitionDelay: drawn > s ? `${p * 120 + k * 60}ms` : '0ms',
                          })}
                        />
                      ))}
                      {kaz.map((pt, i) => (
                        <circle
                          key={pt.yr}
                          className="gs-dot"
                          r={compact ? 2.75 : 3.5}
                          style={{
                            transform: `translate(${x(pt.yr)}px, ${y(pt.v)}px)`,
                            opacity: i <= drawn ? 1 : 0,
                          }}
                        />
                      ))}
                      <text
                        className="gs-value"
                        style={{ transform: `translate(${x(end.yr) + 6}px, ${y(end.v) + 4}px)` }}
                      >
                        {formatSigned(end.v)}
                      </text>

                      {p === GOVERNANCE_PAIRS.length - 1 &&
                        YEARS.map((yr) => (
                          <text key={yr} className="gs-year" x={x(yr)} y={plotH + 18}>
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

        <ul className="sr-only">
          {GOVERNANCE_PAIRS.flatMap((pair) =>
            pair.indicators.map((ind) => (
              <li key={ind.id}>
                {pair.name}, {ind.label}: {COUNTRIES.KAZ}{' '}
                {YEARS.map((yr) => `${yr} — ${formatSigned(valueAt(ind, 'KAZ', yr))}`).join(', ')};{' '}
                {OTHERS.map(
                  (geo) =>
                    `${COUNTRIES[geo]} ${YEARS.map((yr) => formatSigned(valueAt(ind, geo, yr))).join(' → ')}`,
                ).join('; ')}
              </li>
            )),
          )}
        </ul>
      </div>
    </div>
  )
}
