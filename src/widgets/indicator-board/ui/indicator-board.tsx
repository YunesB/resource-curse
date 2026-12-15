import type { CSSProperties } from 'react'
import {
  CARD_INDICATORS,
  CHANNEL_NAME,
  ChannelMark,
  INDICATOR_CHANNEL,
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
  source,
  type ChannelId,
  type Indicator,
  type Level,
  type MethodId,
} from '@/entities/resource-curse'
import { formatSigned } from '@/shared/lib/format'
import { NARROW_QUERY } from '@/shared/lib/use-active-step'
import { useSize } from '@/shared/lib/use-size'
import './indicator-board.css'

export type BoardState = 'pile' | 'channels' | 'signs' | 'method' | 'matrix'

type IndicatorBoardProps = {
  state: BoardState | null
  /** Cards to point at in the current step. */
  highlight?: string[]
  /** How links are counted in the 'method' state; set it to have the matrix ready too. */
  method?: MethodId
  /** An earlier way of counting: cards whose strength differs from it are outlined. */
  compare?: MethodId
}

const CHANNELS: ChannelId[] = ['economy', 'tax', 'institutions']
const LEVELS: Level[] = ['strong', 'moderate', 'weak', 'nodata']
const LEVEL_WORD: Record<Level, string> = {
  strong: 'сильная',
  moderate: 'умеренная',
  weak: 'слабая',
  nodata: 'нет оценки',
}

/** Cards in channel order: the order of the sorted board and of the matrix rows. */
const BY_CHANNEL = CHANNELS.flatMap((c) =>
  CARD_INDICATORS.filter((i) => INDICATOR_CHANNEL[i.id] === c),
)

const arrow = (sign: number | null) => (sign === null ? '—' : sign > 0 ? '↑' : '↓')
const direction = (sign: number | null) =>
  sign === null ? 'без гипотезы о знаке' : sign > 0 ? 'ожидается рост' : 'ожидается снижение'

function signText(ind: Indicator) {
  const { p1, p2 } = ind.sign
  if (p1 === p2) return arrow(p1)
  return `${arrow(p1)}${arrow(p2)}`
}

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

function describe(ind: Indicator, state: BoardState | null, m: MethodId | undefined) {
  const channel = INDICATOR_CHANNEL[ind.id]
  if (m && state === 'method') return `${ind.label}. ${describeLink(ind.id, m)}`
  if (m && state === 'matrix') {
    return [ind.label, ...METHODS.map((x) => describeLink(ind.id, x.id))].join('. ')
  }
  const { p1, p2 } = ind.sign
  const move =
    p1 === p2 ? direction(p1) : `в первом периоде ${direction(p1)}, во втором ${direction(p2)}`
  const works = ind.refs.map((id) => source(id).cite).join(', ')
  return [
    ind.label,
    CHANNEL_NAME[channel],
    ind.signSupport === 'planned'
      ? 'Ряд пока не собран'
      : p1 === null && p2 === null
        ? 'Без гипотезы о знаке'
        : `При росте цены нефти ${move}`,
    works,
  ]
    .filter(Boolean)
    .join('. ')
}

type Box = { x: number; y: number; w: number; h: number }

function layout(state: BoardState | null, W: number, H: number) {
  const phone = typeof window !== 'undefined' && window.matchMedia(NARROW_QUERY).matches
  const compact = W < 520 || phone || H < 585
  const tight = H < 395
  const gap = tight ? 3 : compact ? 5 : 8
  const groupGap = compact ? 3 : 8
  const head = tight ? 17 : compact ? 20 : 28
  const counting = state === 'method' || state === 'matrix'
  const top = counting ? (compact ? 54 : 68) : compact ? 38 : 44
  const cols = W < 300 && !phone ? 2 : 3
  const groups = CHANNELS.map((channel) => ({
    channel,
    members: CARD_INDICATORS.filter((i) => INDICATOR_CHANNEL[i.id] === channel),
  }))
  const rowCount = groups.reduce((n, { members }) => n + Math.ceil(members.length / cols), 0)
  const cardSpace = H - top - groups.length * (head + groupGap)
  const h = Math.max(26, Math.min(compact ? 38 : 64, Math.floor(cardSpace / rowCount) - gap))
  const heads: { channel: ChannelId; y: number; count: number }[] = []

  // the pile: all fifteen in the order of the data
  const pileCols = compact ? 3 : 4
  const pw = (W - gap * (pileCols - 1)) / pileCols
  const pile = new Map<string, Box>()
  CARD_INDICATORS.forEach((ind, i) => {
    pile.set(ind.id, {
      x: (i % pileCols) * (pw + gap),
      y: top + Math.floor(i / pileCols) * (h + gap),
      w: pw,
      h,
    })
  })

  // Fit all groups into the height available to the sticky graphic.
  const w = (W - gap * (cols - 1)) / cols
  const sorted = new Map<string, Box>()
  let y = top
  for (const { channel, members } of groups) {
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
  const rowSpace = H - mTop - (groups.length - 1) * groupGap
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

  const isSorted = state !== null && state !== 'pile'
  return {
    compact,
    boxes: state === 'matrix' ? rows : isSorted ? sorted : pile,
    heads,
    cells,
    matrixHeads,
    tight,
    sorted: isSorted,
  }
}

/**
 * The fifteen indicators as cards: first a pile, then sorted into the three
 * channels of the resource curse, then with optional sign hypotheses.
 * In chapter 5 the same cards take the colour of their link with oil under
 * one way of counting, then fold into a matrix of all four.
 */
export function IndicatorBoard({ state, highlight = [], method, compare }: IndicatorBoardProps) {
  const [ref, { width: W, height: H }] = useSize<HTMLDivElement>()
  const { compact, boxes, heads, cells, matrixHeads, tight, sorted } = layout(
    state,
    W || 600,
    H || 670,
  )
  const showSigns = state === 'signs'
  const counting = state === 'method' && method !== undefined
  const matrix = state === 'matrix' && method !== undefined

  const counts = counting
    ? (Object.fromEntries(LEVELS.map((l) => [l, 0])) as Record<Level, number>)
    : null
  if (counts && method) for (const ind of CARD_INDICATORS) counts[levelOf(ind.id, method)] += 1

  const changed = new Set<string>()
  let comparable = 0
  const baseline =
    method && compare && methodOf(method).period === methodOf(compare).period
      ? methodOf(compare)
      : null
  if (counting && method && baseline) {
    for (const ind of CARD_INDICATORS) {
      const a = levelOf(ind.id, method)
      const b = levelOf(ind.id, baseline.id)
      if (a === 'nodata' || b === 'nodata') continue
      comparable += 1
      if (a !== b) changed.add(ind.id)
    }
  }
  const moving = matrix
    ? new Set(CARD_INDICATORS.filter((i) => movesWithMethod(i.id)).map((i) => i.id))
    : null
  const withData = CARD_INDICATORS.filter((i) => countable(i.id)).length

  const outlined = (id: string) =>
    highlight.includes(id) || changed.has(id) || (moving?.has(id) ?? false)

  return (
    <div
      ref={ref}
      className={`ib${compact ? ' is-compact' : ''}${tight ? ' is-tight' : ''}`}
      data-state={state ?? 'none'}
      style={{ maxHeight: W < 520 ? 436 : undefined }}
    >
      <div className="ib-legend" key={`${state ?? 'none'}-${method ?? ''}`}>
        {counting && counts && method ? (
          <>
            <p className="ib-keys">
              <b>
                {methodOf(method).years} · {methodOf(method).how} · |r|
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
        ) : matrix && moving ? (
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
                  {moving.size} из {withData}
                </b>
              </span>
            </p>
          </>
        ) : showSigns ? (
          <p>
            <b>↑ ↓</b> гипотеза при росте цены нефти. <b>—</b> знак не задан.
          </p>
        ) : sorted ? (
          <p>По трём путям из главы 2</p>
        ) : (
          <p>{CARD_INDICATORS.length} показателей</p>
        )}
      </div>

      {heads.map((h) => (
        <p
          key={h.channel}
          className="ib-head"
          style={{
            transform: `translateY(${h.y}px)`,
            opacity: sorted && !matrix ? 1 : 0,
          }}
          aria-hidden={!sorted || matrix}
        >
          <ChannelMark channel={h.channel} size={compact ? 10 : 12} />
          {CHANNEL_NAME[h.channel]}
          <span>{h.count}</span>
        </p>
      ))}

      {method !== undefined && (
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
      )}

      <ul className="ib-cards" aria-label="Показатели связи с нефтью">
        {CARD_INDICATORS.map((ind) => {
          const box = boxes.get(ind.id)!
          const channel = INDICATOR_CHANNEL[ind.id]
          const level = counting && method ? levelOf(ind.id, method) : null
          const style: CSSProperties = {
            transform: `translate(${box.x}px, ${box.y}px)`,
            width: box.w,
            height: box.h,
            transitionDelay: `${BY_CHANNEL.indexOf(ind) * 28}ms`,
          }
          const mode = counting && method ? methodOf(method).mode : undefined
          const label =
            compact || matrix || counting || box.w < 200 || box.h < 62
              ? shortLabel(ind, mode)
              : ind.label
          const details = describe(ind, state, method)
          const bottom = showSigns
            ? ind.signSupport === 'planned'
              ? 'Ряд в планах'
              : ind.sign.p1 === null && ind.sign.p2 === null
                ? 'Без гипотезы'
                : ind.refs.length
                  ? source(ind.refs[0]).cite
                  : ''
            : counting && method
              ? linkText(ind, method, compact)
              : ''
          return (
            <li
              key={ind.id}
              className={['ib-card', outlined(ind.id) && 'is-highlight', level && `lv-${level}`]
                .filter(Boolean)
                .join(' ')}
              style={style}
              aria-label={details}
              title={details}
            >
              <span className="ib-label" aria-hidden>
                {sorted && <ChannelMark channel={channel} size={compact ? 8 : 10} />}
                <span className="ib-label-text">{label}</span>
              </span>
              <span className="ib-sign" aria-hidden style={{ opacity: showSigns ? 1 : 0 }}>
                {signText(ind)}
              </span>
              {((!compact && showSigns) || counting) && (
                <span className="ib-cite" aria-hidden style={{ opacity: bottom ? 1 : 0 }}>
                  {bottom}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
