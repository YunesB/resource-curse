import type { CSSProperties } from 'react'
import {
  CARD_INDICATORS,
  CHANNEL_NAME,
  ChannelMark,
  INDICATOR_CHANNEL,
  METHODS,
  STRENGTH_LABEL,
  countable,
  levelOf,
  method as methodOf,
  methodLink,
  movesWithMethod,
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
  nodata: 'нет данных',
}

/** Cards in channel order: the order of the sorted board and of the matrix rows. */
const BY_CHANNEL = CHANNELS.flatMap((c) =>
  CARD_INDICATORS.filter((i) => INDICATOR_CHANNEL[i.id] === c),
)

/** Labels short enough for a phone card. */
const SHORT: Record<string, string> = {
  gdppc: 'ВВП на душу',
  fdi: 'Прямые инвест.',
  wages: 'Зарплаты',
  tax: 'Налоги',
  pit: 'Ставка ИПН',
  cpi: 'Коррупция (ИВК)',
  mil: 'Военные расх.',
}

const ARROW = (sign: number | null) => (sign === null ? '' : sign > 0 ? '↑' : '↓')
const MOVE = (sign: number | null) =>
  sign === null ? 'без ожидаемого знака' : sign > 0 ? 'расти' : 'падать'

function signText(ind: Indicator) {
  const { p1, p2 } = ind.sign
  if (p1 === p2) return ARROW(p1)
  return `${ARROW(p1)}${ARROW(p2)}`
}

/** What a card says about its link under one way of counting. */
function linkText(ind: Indicator, m: MethodId) {
  const link = methodLink(ind.id, m)
  if (link.r === null || link.aligned === null) {
    return ind.transform ? `мало лет: ${link.points.length}` : 'нет ряда'
  }
  const word = link.aligned < 0 ? 'против ожидаемого' : LEVEL_WORD[link.strength!]
  return `r = ${formatSigned(link.r)} · ${word}`
}

function describe(ind: Indicator, state: BoardState | null, m: MethodId | undefined) {
  const channel = INDICATOR_CHANNEL[ind.id]
  if (m && state === 'method') {
    const { years, how } = methodOf(m)
    const link = methodLink(ind.id, m)
    return `${ind.label}; ${years}, ${how}: ${linkText(ind, m)}${link.strength ? `, ${STRENGTH_LABEL[link.strength]}` : ''}`
  }
  if (m && state === 'matrix') {
    return [ind.label, ...METHODS.map((x) => `${x.years}, ${x.how}: ${linkText(ind, x.id)}`)].join(
      '; ',
    )
  }
  const { p1, p2 } = ind.sign
  const move = p1 === p2 ? MOVE(p1) : `до 2016 года ${MOVE(p1)}, после — ${MOVE(p2)}`
  const works = ind.refs.map((id) => source(id).cite).join(', ')
  return [
    ind.label,
    `путь: ${CHANNEL_NAME[channel].toLowerCase()}`,
    `когда нефть дорожает, должен ${move}${works ? ` (${works})` : ''}`,
  ].join('; ')
}

type Box = { x: number; y: number; w: number; h: number }

function layout(state: BoardState | null, W: number) {
  const compact = W < 520
  const gap = compact ? 6 : 8
  const h = compact ? 38 : 64
  const counting = state === 'method' || state === 'matrix'
  // the counting states carry a two-line legend
  const top = counting ? (compact ? 66 : 58) : compact ? 50 : 44
  const head = compact ? 22 : 28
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
  const pileHeight = top + Math.ceil(CARD_INDICATORS.length / pileCols) * (h + gap)

  // by channel: three groups of three columns; two in a narrow desktop column,
  // where the board may grow taller (on a phone it must stay under 52vh)
  const phone = typeof window !== 'undefined' && window.matchMedia(NARROW_QUERY).matches
  const cols = W < 300 && !phone ? 2 : 3
  const w = (W - gap * (cols - 1)) / cols
  const sorted = new Map<string, Box>()
  const groupGap = compact ? 4 : 8
  let y = top
  for (const channel of CHANNELS) {
    const members = CARD_INDICATORS.filter((i) => INDICATOR_CHANNEL[i.id] === channel)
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
  // the tallest top any state uses, so the board keeps one height
  const sortedHeight = y - top + (compact ? 66 : 58)

  // the matrix: a label column and four cells per row, a gap between the decades
  const labelW = Math.round(compact ? W * 0.36 : Math.min(230, W * 0.36))
  const cellGap = compact ? 2 : 4
  const decadeGap = compact ? 6 : 14
  const cellW = (W - labelW - 8 - cellGap * 3 - decadeGap) / 4
  const rowH = compact ? 19 : 26
  const rowGap = compact ? 2 : 4
  const mTop = top + (compact ? 30 : 40)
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
      { text: '2006–2016', x: colX(0), w: cellW * 2 + cellGap },
      { text: '2016–2025', x: colX(2), w: cellW * 2 + cellGap },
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
    height: Math.max(pileHeight, sortedHeight, ry),
    sorted: isSorted,
  }
}

/**
 * The fifteen indicators as cards: first a pile, then sorted into the three
 * channels of the resource curse, then with the direction the works expect.
 * In chapter 5 the same cards take the colour of their link with oil under
 * one way of counting, then fold into a matrix of all four.
 */
export function IndicatorBoard({ state, highlight = [], method, compare }: IndicatorBoardProps) {
  const [ref, { width: W }] = useSize<HTMLDivElement>()
  const { compact, boxes, heads, cells, matrixHeads, height, sorted } = layout(state, W || 600)
  const showSigns = state === 'signs'
  const counting = state === 'method' && method !== undefined
  const matrix = state === 'matrix' && method !== undefined

  const counts = counting
    ? (Object.fromEntries(LEVELS.map((l) => [l, 0])) as Record<Level, number>)
    : null
  if (counts && method) for (const ind of CARD_INDICATORS) counts[levelOf(ind.id, method)] += 1

  const changed = new Set<string>()
  let comparable = 0
  if (counting && method && compare) {
    for (const ind of CARD_INDICATORS) {
      const a = levelOf(ind.id, method)
      const b = levelOf(ind.id, compare)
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
      className={`ib${compact ? ' is-compact' : ''}`}
      data-state={state ?? 'none'}
      style={{ height }}
    >
      <div className="ib-legend" key={`${state ?? 'none'}-${method ?? ''}`}>
        {counting && counts && method ? (
          <>
            <p className="ib-keys">
              <b>
                {methodOf(method).years}, {methodOf(method).how}
              </b>
              {LEVELS.map((l) => (
                <span key={l} className="ib-key">
                  <i className={`ib-sw lv-${l}`} aria-hidden />
                  {LEVEL_WORD[l]} <b>{counts[l]}</b>
                </span>
              ))}
            </p>
            {compare && (
              <p className="ib-keys">
                <span className="ib-key">
                  <i className="ib-sw is-changed" aria-hidden />
                  другая, чем {methodOf(compare).years} · {methodOf(compare).how}:{' '}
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
                сила связи меняется со способом счёта:{' '}
                <b>
                  {moving.size} из {withData}
                </b>
              </span>
            </p>
          </>
        ) : showSigns ? (
          <p>
            <b>↑ ↓</b> куда должен двигаться показатель, когда нефть дорожает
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
                style={{
                  transform: `translate(${box.x}px, ${box.y}px)`,
                  width: box.w,
                  height: box.h,
                  transitionDelay: matrix ? `${300 + col * 120}ms` : '0ms',
                }}
              >
                {!compact && (link.r === null ? '—' : formatSigned(link.r))}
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
          const bottom =
            state === 'signs'
              ? ind.refs.length
                ? source(ind.refs[0]).cite
                : ''
              : counting && method
                ? linkText(ind, method)
                : ''
          return (
            <li
              key={ind.id}
              className={['ib-card', outlined(ind.id) && 'is-highlight', level && `lv-${level}`]
                .filter(Boolean)
                .join(' ')}
              style={style}
              aria-label={describe(ind, state, method)}
            >
              <span className="ib-label" aria-hidden>
                {sorted && <ChannelMark channel={channel} size={compact ? 8 : 10} />}
                <span className="ib-label-text">
                  {compact ? (SHORT[ind.id] ?? ind.label) : ind.label}
                </span>
              </span>
              <span className="ib-sign" aria-hidden style={{ opacity: showSigns ? 1 : 0 }}>
                {signText(ind)}
              </span>
              {!compact && (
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
