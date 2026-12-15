import {
  CHANNEL_NAME,
  ChannelMark,
  RANGES,
  STORY_YEARS,
  decidingYears,
  methodLink,
  type MethodId,
} from '@/entities/resource-curse'
import { plural } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import { COVERAGE_ROWS, type CoverageGroup, type CoverageRow } from '../model/rows'
import './data-coverage.css'

/**
 * periods: the two decades of yearly changes chapter 5 compares;
 * fund: the tax channel and the fund series;
 * fragile: the years without which a link's strength would be different;
 * all: every series, nothing marked.
 */
export type CoverageState = 'periods' | 'fund' | 'fragile' | 'all'

/** The decade whose links one year can turn (chapter 6, step 3). */
const FRAGILE: MethodId = 'changes-p2'

const YEARS = Array.from(
  { length: STORY_YEARS.to - STORY_YEARS.from + 1 },
  (_, i) => STORY_YEARS.from + i,
)

const WINDOWS = (['p1', 'p2'] as const).map((period) => {
  const [from, to] = RANGES[period].changes
  return { period, from, to, n: to - from + 1 }
})

const GROUP_NAME: Partial<Record<CoverageGroup, string>> = { ...CHANNEL_NAME, fund: 'Нацфонд' }

const years = (n: number) => `${n} ${plural(n, 'год', 'года', 'лет')}`

/** Years whose removal changes the strength, for rows that have a link in that decade. */
const DECIDING = new Map(
  COVERAGE_ROWS.filter((r) => r.group !== 'oil' && r.group !== 'fund').map((r) => [
    r.id,
    methodLink(r.id, FRAGILE).strength ? decidingYears(r.id, FRAGILE) : [],
  ]),
)

function describe(row: CoverageRow, state: CoverageState | null) {
  if (row.missing) return `${row.label}: ${row.missing}`
  const first = row.years[0]
  const last = row.years[row.years.length - 1]
  let text = `${row.label}: ${years(row.years.length)}, ${first}–${last}`
  const deciding = DECIDING.get(row.id) ?? []
  if (state === 'fragile' && deciding.length) {
    text += `, категория меняется при исключении одной пары изменений за любой из годов ${deciding.join(', ')}`
  }
  return text
}

/**
 * Chapter 6: which years each series has. Few years per decade and the
 * missing series are the limits of everything the story counts.
 */
export function DataCoverage({ state }: { state: CoverageState | null }) {
  const [ref, { width: W, height: H }] = useSize<HTMLDivElement>()
  const width = W || 600
  const compact = width < 520 || H < 520
  const labelW = compact ? 96 : 206
  const countW = compact ? 22 : 40
  const tight = H < 385
  const rowGap = tight ? 1 : compact ? 2 : 3
  const headH = tight ? 14 : compact ? 17 : 24
  const groupGap = tight ? 2 : compact ? 4 : 6
  const top = tight ? 18 : compact ? 22 : 28
  const bottom = compact ? 16 : 22
  const spaceForRows = H - 2 - top - bottom - (headH + groupGap) * Object.keys(GROUP_NAME).length
  const rowH = Math.max(
    10,
    Math.min(compact ? 12 : 17, spaceForRows / COVERAGE_ROWS.length - rowGap),
  )
  const x0 = labelW + 6
  const colW = (width - x0 - countW) / YEARS.length
  const gap = compact ? 1.5 : 2
  const x = (year: number) => x0 + (year - STORY_YEARS.from) * colW

  type Placed = CoverageRow & { y: number; head?: string; headY?: number }
  const rows: Placed[] = []
  let y = top
  for (const [i, row] of COVERAGE_ROWS.entries()) {
    const prev = COVERAGE_ROWS[i - 1]
    let head: string | undefined
    let headY: number | undefined
    if (!prev || prev.group !== row.group) {
      if (prev) y += groupGap
      if (GROUP_NAME[row.group]) {
        head = GROUP_NAME[row.group]
        headY = y
        y += headH
      }
    }
    rows.push({ ...row, y, head, headY })
    y += rowH + rowGap
  }
  const plotBottom = y
  const height = plotBottom + bottom

  const lit = (row: CoverageRow) => {
    if (state === 'fund') return row.group === 'tax' || row.group === 'fund'
    if (state === 'fragile') return (DECIDING.get(row.id) ?? []).length > 0
    return true
  }
  const showWindow = (period: 'p1' | 'p2') =>
    state === 'periods' || (state === 'fragile' && period === 'p2')
  const ticks = compact ? [2006, 2016, 2025] : [2006, 2010, 2016, 2020, 2025]

  return (
    <div className={`dc${compact ? ' is-compact' : ''}`} data-state={state ?? 'none'}>
      <p className="dc-legend">
        <span className="dc-key">
          <i className="dc-sw" aria-hidden /> год с данными
        </span>
        <span className="dc-key">
          <i className="dc-sw is-missing" aria-hidden /> нет ряда для расчёта
        </span>
        <span className={`dc-key${state === 'fragile' ? '' : ' is-hidden'}`}>
          <i className="dc-sw is-deciding" aria-hidden /> без пары за год меняется категория
        </span>
      </p>
      <div ref={ref} className="dc-panel">
        <div className="dc-plot" style={{ height }}>
          <svg className="dc-svg" width={width} height={height} aria-hidden>
            {/* the two decades of yearly changes */}
            {WINDOWS.map((w) => (
              <g
                key={w.period}
                className="dc-window"
                style={{ opacity: showWindow(w.period) ? 1 : 0 }}
              >
                <rect
                  className="dc-window-band"
                  x={x(w.from) - gap / 2}
                  y={top - 6}
                  width={x(w.to) - x(w.from) + colW}
                  height={plotBottom - top + 6}
                  rx={3}
                />
                <path
                  className="dc-bracket"
                  d={`M${x(w.from)} ${top - 4}V${top - 9}H${x(w.to) + colW - gap}V${top - 4}`}
                />
                <text className="dc-window-label" x={(x(w.from) + x(w.to) + colW) / 2} y={top - 13}>
                  {compact ? years(w.n) : `${w.from}–${w.to} · ${years(w.n)}`}
                </text>
              </g>
            ))}

            {rows.map((row) => (
              <g key={row.id} className="dc-row" style={{ opacity: lit(row) ? 1 : 0.22 }}>
                {row.missing ? (
                  <g>
                    <rect
                      className="dc-missing"
                      x={x0}
                      y={row.y + 0.5}
                      width={colW * YEARS.length - gap}
                      height={rowH - 1}
                      rx={2}
                    />
                    <text className="dc-missing-text" x={x0 + 8} y={row.y + rowH / 2}>
                      {row.missing}
                    </text>
                  </g>
                ) : (
                  row.years.map((year) => {
                    const deciding =
                      state === 'fragile' && (DECIDING.get(row.id) ?? []).includes(year)
                    return (
                      <rect
                        key={year}
                        className={`dc-cell${row.group === 'oil' ? ' is-oil' : ''}${deciding ? ' is-deciding' : ''}`}
                        x={x(year)}
                        y={row.y}
                        width={colW - gap}
                        height={rowH}
                        rx={compact ? 1.5 : 2}
                      />
                    )
                  })
                )}
                <text className="dc-count" x={width} y={row.y + rowH / 2}>
                  {row.missing ? '—' : row.years.length}
                </text>
              </g>
            ))}

            <text className="dc-count is-head" x={width} y={top - 13}>
              лет
            </text>
            {ticks.map((t) => (
              <text key={t} className="dc-tick" x={x(t) + (colW - gap) / 2} y={plotBottom + 12}>
                {t}
              </text>
            ))}
          </svg>

          {rows
            .filter((row) => row.head)
            .map((row) => (
              <p
                key={`head-${row.group}`}
                className="dc-head"
                style={{ top: row.headY, height: headH, opacity: lit(row) ? 1 : 0.22 }}
                aria-hidden
              >
                {row.group !== 'fund' && row.group !== 'oil' && (
                  <ChannelMark channel={row.group} size={compact ? 8 : 10} />
                )}
                {row.head}
              </p>
            ))}

          <ul className="dc-labels" aria-label="Какие годы есть у каждого ряда">
            {rows.map((row) => (
              <li
                key={row.id}
                style={{
                  top: row.y,
                  height: rowH,
                  width: labelW,
                  opacity: lit(row) ? 1 : 0.22,
                }}
                aria-label={describe(row, state)}
              >
                <span aria-hidden>{compact ? row.short : row.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
