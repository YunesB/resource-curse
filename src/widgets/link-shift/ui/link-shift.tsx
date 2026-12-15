import { scaleLinear } from 'd3-scale'
import type { CSSProperties } from 'react'
import {
  ChannelMark,
  RULE,
  STRENGTH_LABEL,
  shortLabel,
  pairYears,
  formatAgreement,
  method,
  type EstimatedLink,
} from '@/entities/resource-curse'
import { formatNumber, formatSigned } from '@/shared/lib/format'
import { NARROW_QUERY } from '@/shared/lib/use-active-step'
import { useSize } from '@/shared/lib/use-size'
import { SHIFT_ROWS } from '../model/rows'
import './link-shift.css'

export type ShiftState = 'before' | 'after'

const TICKS = [0, RULE.moderate, RULE.strong, 1]

function description(link: EstimatedLink) {
  return `${pairYears(link)}, n = ${link.points.length}, r = ${formatSigned(link.r)}, ${STRENGTH_LABEL[link.strength]}, ${formatAgreement(link)}`
}

/** The horizontal position shows |r|. The numbers retain the direction of each link. */
export function LinkShift({ state }: { state: ShiftState | null }) {
  const [ref, { width: W, height: H }] = useSize<HTMLDivElement>()
  const width = W || 600
  const compact =
    width < 520 ||
    (typeof window !== 'undefined' &&
      window.matchMedia(`${NARROW_QUERY}, (max-height: 600px)`).matches)
  const groupGap = compact ? 4 : 10
  const top = compact ? 29 : 34
  const gaps = SHIFT_ROWS.filter(
    (row, i) => i > 0 && SHIFT_ROWS[i - 1].channel !== row.channel,
  ).length
  const space = (H || 520) - top - 26 - gaps * groupGap
  const rowH = Math.max(16, Math.floor(space / Math.max(SHIFT_ROWS.length, 1)))
  const inline = rowH < 25
  const labelW = inline ? Math.min(174, width - 110) : compact ? 109 : 180
  const after = state === 'after'

  const x = scaleLinear()
    .domain([0, 1])
    .range([labelW + 10, width - 10])

  const rows: ((typeof SHIFT_ROWS)[number] & { cy: number })[] = []
  let y = top
  for (const [i, row] of SHIFT_ROWS.entries()) {
    if (i > 0 && SHIFT_ROWS[i - 1].channel !== row.channel) y += groupGap
    rows.push({ ...row, cy: y + rowH / 2 })
    y += rowH
  }
  const plotBottom = y + 4
  const height = plotBottom + 22

  const bands = [
    { from: 0, to: RULE.moderate, cls: 'lv-weak' },
    { from: RULE.moderate, to: RULE.strong, cls: 'lv-moderate' },
    { from: RULE.strong, to: 1, cls: 'lv-strong' },
  ]

  return (
    <div
      className={`ls${compact ? ' is-compact' : ''}${inline ? ' is-inline' : ''}`}
      data-state={state ?? 'none'}
    >
      <p className="ls-legend">
        <span className="ls-key">
          <i className="ls-ring" aria-hidden /> {method('changes-p1').years}
        </span>
        <span className={`ls-key${after ? '' : ' is-dim'}`}>
          <i className="ls-dot" aria-hidden /> {method('changes-p2').years}
        </span>
        <span className="ls-note">годовые изменения</span>
      </p>
      <div ref={ref} className="ls-plot">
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
          <text className="ls-axis" x={0} y={top - 20}>
            {compact ? 'Значения r' : 'Значения r (число пар)'}
          </text>
          <text className="ls-zone" x={(x(0) + x(1)) / 2} y={top - 20}>
            Сила связи |r|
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

              <text className="ls-tick" x={x(t)} y={plotBottom + 16}>
                {formatNumber(t, t === 0 || Math.abs(t) === 1 ? 0 : 1)}
              </text>
            </g>
          ))}
          {rows.map((row, i) => {
            const x1 = x(row.before.magnitude)
            const x2 = x(row.after.magnitude)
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

        <ul
          className="ls-labels"
          aria-label="Корреляция годовых изменений показателей и цены Brent"
        >
          {rows.map(({ ind, channel, before, after: next, cy }) => {
            const text = [ind.label, description(before), after && description(next)]
              .filter(Boolean)
              .join('. ')
            const value = (link: EstimatedLink) =>
              compact ? formatSigned(link.r) : `${formatSigned(link.r)} (${link.points.length})`
            return (
              <li
                key={ind.id}
                style={{ top: cy - rowH / 2, height: rowH, width: labelW }}
                aria-label={text}
                title={text}
              >
                <ChannelMark channel={channel} size={compact ? 8 : 10} />
                <span aria-hidden>
                  <span>{shortLabel(ind, 'changes')}</span>
                  <small>
                    {value(before)}
                    {after && (
                      <>
                        {inline ? '→' : ' → '}
                        {value(next)}
                      </>
                    )}
                  </small>
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
