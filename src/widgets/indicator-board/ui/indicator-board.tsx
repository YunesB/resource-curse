import type { CSSProperties } from 'react'
import {
  CARD_INDICATORS,
  CHANNEL_NAME,
  ChannelMark,
  INDICATOR_CHANNEL,
  source,
  type ChannelId,
  type Indicator,
} from '@/entities/resource-curse'
import { NARROW_QUERY } from '@/shared/lib/use-active-step'
import { useSize } from '@/shared/lib/use-size'
import './indicator-board.css'

export type BoardState = 'pile' | 'channels' | 'signs'

type IndicatorBoardProps = {
  state: BoardState | null
  /** Cards to point at in the current step. */
  highlight?: string[]
}

const CHANNELS: ChannelId[] = ['economy', 'tax', 'institutions']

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

function describe(ind: Indicator) {
  const channel = INDICATOR_CHANNEL[ind.id]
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
  const top = compact ? 50 : 44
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
    y += Math.ceil(members.length / cols) * (h + gap) + (compact ? 4 : 8)
  }
  const isSorted = state !== null && state !== 'pile'
  return {
    compact,
    boxes: isSorted ? sorted : pile,
    heads,
    height: Math.max(pileHeight, y),
    sorted: isSorted,
  }
}

/**
 * The fifteen indicators as cards: first a pile, then sorted into the three
 * channels of the resource curse, then with the direction the works expect.
 */
export function IndicatorBoard({ state, highlight = [] }: IndicatorBoardProps) {
  const [ref, { width: W }] = useSize<HTMLDivElement>()
  const { compact, boxes, heads, height, sorted } = layout(state, W || 600)
  const showSigns = state === 'signs'

  return (
    <div
      ref={ref}
      className={`ib${compact ? ' is-compact' : ''}`}
      data-state={state ?? 'none'}
      style={{ height }}
    >
      <p className="ib-legend" key={state ?? 'none'}>
        {showSigns ? (
          <>
            <b>↑ ↓</b> куда должен двигаться показатель, когда нефть дорожает
          </>
        ) : sorted ? (
          'По трём путям из главы 2'
        ) : (
          `${CARD_INDICATORS.length} показателей`
        )}
      </p>

      {heads.map((h) => (
        <p
          key={h.channel}
          className="ib-head"
          style={{ transform: `translateY(${h.y}px)`, opacity: sorted ? 1 : 0 }}
          aria-hidden={!sorted}
        >
          <ChannelMark channel={h.channel} size={compact ? 10 : 12} />
          {CHANNEL_NAME[h.channel]}
          <span>{h.count}</span>
        </p>
      ))}

      <ul className="ib-cards" aria-label="Показатели связи с нефтью">
        {CARD_INDICATORS.map((ind, i) => {
          const box = boxes.get(ind.id)!
          const channel = INDICATOR_CHANNEL[ind.id]
          const style: CSSProperties = {
            transform: `translate(${box.x}px, ${box.y}px)`,
            width: box.w,
            height: box.h,
            transitionDelay: `${i * 28}ms`,
          }
          return (
            <li
              key={ind.id}
              className={`ib-card${highlight.includes(ind.id) ? ' is-highlight' : ''}`}
              style={style}
              aria-label={describe(ind)}
            >
              <span className="ib-label" aria-hidden>
                {sorted && <ChannelMark channel={channel} size={compact ? 8 : 10} />}
                {compact ? (SHORT[ind.id] ?? ind.label) : ind.label}
              </span>
              <span className="ib-sign" aria-hidden style={{ opacity: showSigns ? 1 : 0 }}>
                {signText(ind)}
              </span>
              {!compact && (
                <span className="ib-cite" aria-hidden style={{ opacity: showSigns ? 1 : 0 }}>
                  {ind.refs.length ? source(ind.refs[0]).cite : ''}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
