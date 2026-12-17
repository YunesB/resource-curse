import type { CSSProperties } from 'react'
import {
  BY_CHANNEL,
  CARD_INDICATORS,
  CHANNEL_NAME,
  ChannelMark,
  INDICATOR_CHANNEL,
  INDICATOR_GROUPS,
  METHODS,
  STRENGTH_LABEL,
  countable,
  formatAgreement,
  formatReason,
  pairYears,
  levelOf,
  method as methodOf,
  methodLink,
  movesWithMethod,
  shortLabel,
  type ChannelId,
  type Indicator,
  type Level,
  type MethodId,
} from '@/entities/resource-curse'
import { formatSigned } from '@/shared/lib/format'
import { NARROW_QUERY } from '@/shared/lib/use-active-step'
import { useSize } from '@/shared/lib/use-size'
import './indicator-board.css'

export type BoardState = 'method' | 'matrix'

type IndicatorBoardProps = {
  state: BoardState
  method: MethodId
  /** An earlier way of counting: cards whose strength differs from it are outlined. */
  compare?: MethodId
}

const LEVELS: Level[] = ['strong', 'moderate', 'weak', 'nodata']
const LEVEL_WORD: Record<Level, string> = {
  strong: 'сильная',
  moderate: 'умеренная',
  weak: 'слабая',
  nodata: 'нет оценки',
}

const MOVING = new Set(CARD_INDICATORS.filter((i) => movesWithMethod(i.id)).map((i) => i.id))
const WITH_DATA = CARD_INDICATORS.filter((i) => countable(i.id)).length

function linkText(ind: Indicator, m: MethodId, compact: boolean) {
  const link = methodLink(ind.id, m)
  if (link.r === null)
    return compact && link.reason === 'few'
      ? `мало пар · ${link.points.length}`
      : formatReason(link)
  return compact
    ? `r ${formatSigned(link.r)} · n ${link.points.length}`
    : `r = ${formatSigned(link.r)} · n = ${link.points.length}`
}

function describeLink(id: string, m: MethodId) {
  const link = methodLink(id, m)
  const details =
    link.r === null
      ? formatReason(link)
      : `r = ${formatSigned(link.r)}, n = ${link.points.length}, ${STRENGTH_LABEL[link.strength]}, ${formatAgreement(link)}`
  return [methodOf(m).how, link.points.length > 0 ? pairYears(link) : link.label, details].join(
    ', ',
  )
}

function describe(ind: Indicator, state: BoardState, m: MethodId) {
  if (state === 'method') return `${ind.label}. ${describeLink(ind.id, m)}`
  return [ind.label, ...METHODS.map((x) => describeLink(ind.id, x.id))].join('. ')
}

type Box = { x: number; y: number; w: number; h: number }

function layout(state: BoardState, W: number, H: number) {
  const phone = typeof window !== 'undefined' && window.matchMedia(NARROW_QUERY).matches
  const compact = W < 520 || phone || H < 585
  const tight = H < 395
  const gap = tight ? 3 : compact ? 5 : 8
  const groupGap = compact ? 3 : 8
  const head = tight ? 17 : compact ? 20 : 28
  const top = compact ? 54 : 68
  const cols = W < 300 && !phone ? 2 : 3
  const rowCount = INDICATOR_GROUPS.reduce(
    (n, { members }) => n + Math.ceil(members.length / cols),
    0,
  )
  const cardSpace = H - top - INDICATOR_GROUPS.length * (head + groupGap)
  const h = Math.max(26, Math.min(compact ? 38 : 64, Math.floor(cardSpace / rowCount) - gap))
  const heads: { channel: ChannelId; y: number; count: number }[] = []

  // Fit all groups into the height available to the sticky graphic.
  const w = (W - gap * (cols - 1)) / cols
  const sorted = new Map<string, Box>()
  let y = top
  for (const { channel, members } of INDICATOR_GROUPS) {
    heads.push({ channel, y, count: members.length })
    y += head
    members.forEach((ind, i) => {
      sorted.set(ind.id, {
        x: (i % cols) * (w + gap),
        y: y + Math.floor(i / cols) * (h + gap),
        w,
        h,
      })
    })
    y += Math.ceil(members.length / cols) * (h + gap) + groupGap
  }

  // the matrix: a label column and four cells per row, a gap between the decades
  const labelW = Math.round(compact ? W * 0.36 : Math.min(230, W * 0.36))
  const cellGap = compact ? 2 : 4
  const decadeGap = compact ? 6 : 14
  const cellW = (W - labelW - 8 - cellGap * 3 - decadeGap) / 4
  const rowGap = tight ? 1 : compact ? 2 : 4
  const mTop = top + (compact ? 30 : 40)
  const rowSpace = H - mTop - (INDICATOR_GROUPS.length - 1) * groupGap
  const rowH = Math.max(
    13,
    Math.min(compact ? 21 : 30, Math.floor(rowSpace / BY_CHANNEL.length) - rowGap),
  )
  const rows = new Map<string, Box>()
  const cells: { id: string; m: MethodId; col: number; box: Box }[] = []
  const colX = (c: number) => labelW + 8 + c * (cellW + cellGap) + (c >= 2 ? decadeGap : 0)
  let ry = mTop
  let channel: ChannelId | null = null
  for (const ind of BY_CHANNEL) {
    if (channel && INDICATOR_CHANNEL[ind.id] !== channel) ry += groupGap
    channel = INDICATOR_CHANNEL[ind.id]
    rows.set(ind.id, { x: 0, y: ry, w: labelW, h: rowH })
    METHODS.forEach((m, col) =>
      cells.push({ id: ind.id, m: m.id, col, box: { x: colX(col), y: ry, w: cellW, h: rowH } }),
    )
    ry += rowH + rowGap
  }
  const matrixHeads = {
    decades: [
      { text: methodOf('levels-p1').years, x: colX(0), w: cellW * 2 + cellGap },
      { text: methodOf('levels-p2').years, x: colX(2), w: cellW * 2 + cellGap },
    ],
    methods: METHODS.map((m, c) => ({
      text: compact ? (m.mode === 'levels' ? 'ур.' : 'изм.') : m.how,
      x: colX(c),
      w: cellW,
    })),
    y: top,
  }

  return {
    compact,
    boxes: state === 'matrix' ? rows : sorted,
    heads,
    cells,
    matrixHeads,
    tight,
  }
}

/** Compare one estimate per indicator, then unfold the matrix of all four estimates. */
export function IndicatorBoard({ state, method, compare }: IndicatorBoardProps) {
  const [ref, { width: W, height: H }] = useSize<HTMLDivElement>()
  const { compact, boxes, heads, cells, matrixHeads, tight } = layout(state, W || 600, H || 670)
  const matrix = state === 'matrix'
  const current = methodOf(method)
  const baseline = compare && current.period === methodOf(compare).period ? methodOf(compare) : null

  const counts: Record<Level, number> = { strong: 0, moderate: 0, weak: 0, nodata: 0 }
  const changed = new Set<string>()
  let comparable = 0
  if (!matrix) {
    for (const ind of CARD_INDICATORS) {
      const level = levelOf(ind.id, method)
      counts[level] += 1
      if (!baseline || level === 'nodata') continue
      const other = levelOf(ind.id, baseline.id)
      if (other === 'nodata') continue
      comparable += 1
      if (level !== other) changed.add(ind.id)
    }
  }
  const outlined = matrix ? MOVING : changed

  return (
    <div
      ref={ref}
      className={`ib${compact ? ' is-compact' : ''}${tight ? ' is-tight' : ''}`}
      data-state={state}
      style={{ maxHeight: W < 520 ? 436 : undefined }}
    >
      <div className="ib-legend" key={`${state}-${method}`}>
        {!matrix ? (
          <>
            <p className="ib-keys">
              <b>
                {current.years} · {current.how} · |r|
              </b>
              {LEVELS.map((l) => (
                <span key={l} className="ib-key">
                  <i className={`ib-sw lv-${l}`} aria-hidden />
                  {LEVEL_WORD[l]} <b>{counts[l]}</b>
                </span>
              ))}
            </p>
            {baseline && (
              <p className="ib-keys">
                <span className="ib-key">
                  <i className="ib-sw is-changed" aria-hidden />
                  другая категория, чем {baseline.mode === 'levels'
                    ? 'в уровнях'
                    : 'в изменениях'}{' '}
                  ·{' '}
                  <b>
                    {changed.size} из {comparable}
                  </b>
                </span>
              </p>
            )}
          </>
        ) : (
          <>
            <p className="ib-keys">
              <b>Числа r · цвет по |r|</b>
              {LEVELS.map((l) => (
                <span key={l} className="ib-key">
                  <i className={`ib-sw lv-${l}`} aria-hidden />
                  {LEVEL_WORD[l]}
                </span>
              ))}
            </p>
            <p className="ib-keys">
              <span className="ib-key">
                <i className="ib-sw is-changed" aria-hidden />
                метод меняет категорию хотя бы раз ·{' '}
                <b>
                  {MOVING.size} из {WITH_DATA}
                </b>
              </span>
            </p>
          </>
        )}
      </div>

      {heads.map((h) => (
        <p
          key={h.channel}
          className="ib-head"
          style={{
            transform: `translateY(${h.y}px)`,
            opacity: matrix ? 0 : 1,
          }}
          aria-hidden={matrix}
        >
          <ChannelMark channel={h.channel} size={compact ? 10 : 12} />
          {CHANNEL_NAME[h.channel]}
          <span>{h.count}</span>
        </p>
      ))}

      <div className="ib-matrix" aria-hidden>
        {matrixHeads.decades.map((d) => (
          <p
            key={d.text}
            className="ib-mhead is-decade"
            style={{ left: d.x, width: d.w, top: matrixHeads.y }}
          >
            {d.text}
          </p>
        ))}
        {matrixHeads.methods.map((m, i) => (
          <p
            key={i}
            className="ib-mhead"
            style={{ left: m.x, width: m.w, top: matrixHeads.y + (compact ? 14 : 18) }}
          >
            {m.text}
          </p>
        ))}
        {cells.map(({ id, m, col, box }) => {
          const link = methodLink(id, m)
          const level = link.strength ?? 'nodata'
          return (
            <span
              key={`${id}-${m}`}
              className={`ib-cell lv-${level}`}
              title={describeLink(id, m)}
              style={{
                transform: `translate(${box.x}px, ${box.y}px)`,
                width: box.w,
                height: box.h,
                transitionDelay: matrix ? `${300 + col * 120}ms` : '0ms',
              }}
            >
              {link.r === null ? '—' : formatSigned(link.r)}
            </span>
          )
        })}
      </div>

      <ul className="ib-cards" aria-label="Показатели связи с нефтью">
        {CARD_INDICATORS.map((ind) => {
          const box = boxes.get(ind.id)!
          const channel = INDICATOR_CHANNEL[ind.id]
          const level = matrix ? null : levelOf(ind.id, method)
          const style: CSSProperties = {
            transform: `translate(${box.x}px, ${box.y}px)`,
            width: box.w,
            height: box.h,
            transitionDelay: `${BY_CHANNEL.indexOf(ind) * 28}ms`,
          }
          const label = shortLabel(ind, matrix ? undefined : current.mode)
          const details = describe(ind, state, method)
          return (
            <li
              key={ind.id}
              className={['ib-card', outlined.has(ind.id) && 'is-highlight', level && `lv-${level}`]
                .filter(Boolean)
                .join(' ')}
              style={style}
              aria-label={details}
              title={details}
            >
              <span className="ib-label" aria-hidden>
                <ChannelMark channel={channel} size={compact ? 8 : 10} />
                <span className="ib-label-text">{label}</span>
              </span>
              {!matrix && (
                <span className="ib-cite" aria-hidden>
                  {linkText(ind, method, compact)}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
