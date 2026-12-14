import { scaleLinear } from 'd3-scale'
import type { CSSProperties } from 'react'
import { ChannelMark, RULE, STRENGTH_LABEL, type Link } from '@/entities/resource-curse'
import { formatNumber } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import { SHIFT_ROWS } from '../model/rows'
import './link-shift.css'

export type ShiftState = 'before' | 'after'

/** Labels short enough for a phone. */
const SHORT: Record<string, string> = {
  gdppc: 'ВВП на душу',
  fdi: 'Прямые инвест.',
  tax: 'Налоги',
  cpi: 'Коррупция (ИВК)',
  mil: 'Военные расх.',
}

const TICKS = [-1, -0.5, 0, RULE.moderate, RULE.strong, 1]

const value = (link: Link) =>
  `${formatNumber(link.aligned!, 2)}, ${link.aligned! < 0 ? 'против ожидаемого' : STRENGTH_LABEL[link.strength!]}`

/**
 * Chapter 5, question 2: each indicator's link with oil on yearly changes,
 * read in the expected direction. A ring marks 2007–2016; the dot slides from
 * it to 2017–2025.
 */
export function LinkShift({ state }: { state: ShiftState | null }) {
  const [ref, { width: W }] = useSize<HTMLDivElement>()
  const compact = (W || 600) < 520
  const width = W || 600
  const labelW = compact ? 100 : 176
  const rowH = compact ? 24 : 32
  const groupGap = compact ? 6 : 10
  const top = 34
  const after = state === 'after'

  const x = scaleLinear()
    .domain([-1, 1])
    .range([labelW + 10, width - 10])

  const rows: ((typeof SHIFT_ROWS)[number] & { cy: number })[] = []
  let y = top
  for (const [i, row] of SHIFT_ROWS.entries()) {
    if (i > 0 && SHIFT_ROWS[i - 1].channel !== row.channel) y += groupGap
    rows.push({ ...row, cy: y + rowH / 2 })
    y += rowH
  }
  const plotBottom = y + 4
  const height = plotBottom + (compact ? 40 : 44)

  const bands = [
    { from: -1, to: RULE.moderate, cls: 'lv-weak' },
    { from: RULE.moderate, to: RULE.strong, cls: 'lv-moderate' },
    { from: RULE.strong, to: 1, cls: 'lv-strong' },
  ]

  return (
    <div className="ls" data-state={state ?? 'none'}>
      <p className="ls-legend">
        <span className="ls-key">
          <i className="ls-ring" aria-hidden /> 2007–2016
        </span>
        <span className={`ls-key${after ? '' : ' is-dim'}`}>
          <i className="ls-dot" aria-hidden /> 2017–2025
        </span>
        <span className="ls-note">изменения за год</span>
      </p>
      <div ref={ref} className="ls-plot" style={{ height }}>
        <svg className="ls-svg" width={width} height={height} aria-hidden>
          {/* strength bands, as on the readout of chapter 4 */}
          {bands.map((b) => (
            <rect
              key={b.cls}
              className={`ls-band ${b.cls}`}
              x={x(b.from)}
              y={top - 14}
              width={x(b.to) - x(b.from) - 1}
              height={6}
              rx={1}
            />
          ))}
          <text className="ls-zone" x={(x(-1) + x(RULE.moderate)) / 2} y={top - 20}>
            слабая
          </text>
          <text className="ls-zone" x={(x(RULE.strong) + x(1)) / 2} y={top - 20}>
            сильная
          </text>
          {TICKS.map((t) => (
            <g key={t}>
              <line
                className={t === 0 ? 'ls-zero' : 'ls-grid'}
                x1={x(t)}
                x2={x(t)}
                y1={top - 4}
                y2={plotBottom}
              />
              {(!compact || (t !== -0.5 && t !== RULE.moderate)) && (
                <text className="ls-tick" x={x(t)} y={plotBottom + 16}>
                  {formatNumber(t, t === 0 || Math.abs(t) === 1 ? 0 : 1)}
                </text>
              )}
            </g>
          ))}
          <text className="ls-axis" x={x(-1)} y={plotBottom + 34} textAnchor="start">
            {compact ? '← против' : '← против ожидаемого'}
          </text>
          <text className="ls-axis" x={x(1)} y={plotBottom + 34} textAnchor="end">
            в ожидаемую сторону →
          </text>

          {rows.map((row, i) => {
            const x1 = x(row.before.aligned!)
            const x2 = x(row.after.aligned!)
            const to = after ? x2 : x1
            const trail: CSSProperties = {
              x: Math.min(x1, to),
              width: Math.abs(to - x1),
              transitionDelay: `${i * 40}ms`,
            }
            return (
              <g key={row.ind.id}>
                <line className="ls-row" x1={labelW + 10} x2={width - 10} y1={row.cy} y2={row.cy} />
                <rect className="ls-trail" y={row.cy - 1.25} height={2.5} style={trail} />
                <circle className="ls-before" cx={x1} cy={row.cy} r={compact ? 4.5 : 5.5} />
                <g
                  className="ls-after"
                  style={{
                    transform: `translate(${to}px, ${row.cy}px)`,
                    opacity: after ? 1 : 0,
                    transitionDelay: `${i * 40}ms`,
                  }}
                >
                  <circle r={compact ? 5 : 6} />
                </g>
              </g>
            )
          })}
        </svg>

        <ul className="ls-labels" aria-label="Сила связи с нефтью до и после 2016 года">
          {rows.map((row) => (
            <li
              key={row.ind.id}
              style={{ top: row.cy - rowH / 2, height: rowH, width: labelW }}
              aria-label={`${row.ind.label}: 2007–2016 — ${value(row.before)}; 2017–2025 — ${value(row.after)}`}
            >
              <ChannelMark channel={row.channel} size={compact ? 8 : 10} />
              <span aria-hidden>
                {compact ? (SHORT[row.ind.id] ?? row.ind.label) : row.ind.label}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
