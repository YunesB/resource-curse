import type { CSSProperties } from 'react'
import {
  CHANNEL_NAME,
  ChannelMark,
  INDICATOR_CHANNEL,
  THESIS_INDICATORS,
  THESIS_WORDS,
  source,
  type ChannelId,
  type Indicator,
  type ThesisVerdict,
} from '@/entities/resource-curse'
import { useSize } from '@/shared/lib/use-size'
import './indicator-board.css'

export type BoardState = 'pile' | 'channels' | 'signs' | 'verdict'

type IndicatorBoardProps = {
  state: BoardState | null
  /** Cards to point at in the current step. */
  highlight?: string[]
}

const CHANNELS: ChannelId[] = ['economy', 'tax', 'institutions']
const VERDICTS: ThesisVerdict[] = ['shows', 'broad', 'none']

/** Labels short enough for a phone card. */
const SHORT: Record<string, string> = {
  gdppc: 'ВВП на душу',
  fdi: 'Прямые инвест.',
  wages: 'Зарплаты',
  tax: 'Налоги',
  pit: 'Ставка ИПН',
  cpi: 'Коррупция (ИВК)',
  mil: 'Военные расх.',
  hdi: 'ИЧР',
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
    channel ? `путь: ${CHANNEL_NAME[channel].toLowerCase()}` : 'вне каналов, контекст',
    channel ? `когда нефть дорожает, должен ${move}${works ? ` (${works})` : ''}` : '',
    ind.thesis ? `работа 2016 года: ${THESIS_WORDS[ind.thesis]}` : '',
  ]
    .filter(Boolean)
    .join('; ')
}

type Box = { x: number; y: number; w: number; h: number; hidden?: boolean }

function layout(state: BoardState | null, W: number) {
  const compact = W < 520
  const gap = compact ? 6 : 8
  const h = compact ? 38 : 64
  const top = compact ? 50 : 44
  const head = compact ? 22 : 28
  const boxes = new Map<string, Box>()
  const heads: { channel: ChannelId; y: number; count: number }[] = []

  // the pile: all sixteen in the thesis's order
  const pileCols = compact ? 3 : 4
  const pw = (W - gap * (pileCols - 1)) / pileCols
  const pile = new Map<string, Box>()
  THESIS_INDICATORS.forEach((ind, i) => {
    pile.set(ind.id, {
      x: (i % pileCols) * (pw + gap),
      y: top + Math.floor(i / pileCols) * (h + gap),
      w: pw,
      h,
    })
  })
  const pileHeight = top + Math.ceil(THESIS_INDICATORS.length / pileCols) * (h + gap)

  // by channel: three groups of three columns; HDI leaves for the context
  const cols = 3
  const w = (W - gap * (cols - 1)) / cols
  let y = top
  for (const channel of CHANNELS) {
    const members = THESIS_INDICATORS.filter((i) => INDICATOR_CHANNEL[i.id] === channel)
    heads.push({ channel, y, count: members.length })
    y += head
    members.forEach((ind, i) => {
      boxes.set(ind.id, {
        x: (i % cols) * (w + gap),
        y: y + Math.floor(i / cols) * (h + gap),
        w,
        h,
      })
    })
    y += Math.ceil(members.length / cols) * (h + gap) + (compact ? 4 : 8)
  }
  for (const ind of THESIS_INDICATORS) {
    if (!boxes.has(ind.id)) boxes.set(ind.id, { ...pile.get(ind.id)!, hidden: true })
  }
  const height = Math.max(pileHeight, y)
  const sorted = state !== null && state !== 'pile'
  return { compact, boxes: sorted ? boxes : pile, heads, height, sorted }
}

/**
 * The sixteen indicators of the 2016 thesis as cards: first a pile, then
 * sorted into the three channels of the resource curse, then with the
 * direction the works expect, then shaded by the thesis's own verdict.
 */
export function IndicatorBoard({ state, highlight = [] }: IndicatorBoardProps) {
  const [ref, { width: W }] = useSize<HTMLDivElement>()
  const { compact, boxes, heads, height, sorted } = layout(state, W || 600)
  const showSigns = state === 'signs' || state === 'verdict'
  const showVerdict = state === 'verdict'

  return (
    <div
      ref={ref}
      className={`ib${compact ? ' is-compact' : ''}`}
      data-state={state ?? 'none'}
      style={{ height }}
    >
      <Legend state={state} />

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

      <ul className="ib-cards" aria-label="Показатели работы 2016 года">
        {THESIS_INDICATORS.map((ind, i) => {
          const box = boxes.get(ind.id)!
          const channel = INDICATOR_CHANNEL[ind.id]
          const verdict = ind.thesis
          const cls = [
            'ib-card',
            showVerdict && verdict && `is-${verdict}`,
            box.hidden && 'is-hidden',
            highlight.includes(ind.id) && 'is-highlight',
          ]
            .filter(Boolean)
            .join(' ')
          const style: CSSProperties = {
            transform: `translate(${box.x}px, ${box.y}px)${box.hidden ? ' scale(0.9)' : ''}`,
            width: box.w,
            height: box.h,
            transitionDelay: `${i * 28}ms`,
          }
          return (
            <li key={ind.id} className={cls} style={style} aria-label={describe(ind)}>
              <span className="ib-label" aria-hidden>
                {channel && sorted && <ChannelMark channel={channel} size={compact ? 8 : 10} />}
                {compact ? (SHORT[ind.id] ?? ind.label) : ind.label}
              </span>
              <span
                className="ib-sign"
                aria-hidden
                style={{ opacity: showSigns && channel ? 1 : 0 }}
              >
                {signText(ind)}
              </span>
              {!compact && (
                <span className="ib-meta" aria-hidden>
                  <span className="ib-cite" style={{ opacity: showSigns && channel ? 1 : 0 }}>
                    {ind.refs.length ? source(ind.refs[0]).cite : ''}
                  </span>
                  <span className="ib-verdict" style={{ opacity: showVerdict ? 1 : 0 }}>
                    {verdict ? THESIS_WORDS[verdict] : ''}
                  </span>
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function Legend({ state }: { state: BoardState | null }) {
  const counts = Object.fromEntries(
    VERDICTS.map((v) => [
      v,
      THESIS_INDICATORS.filter((i) => i.thesis === v && INDICATOR_CHANNEL[i.id]).length,
    ]),
  )
  return (
    <div className="ib-legend" key={state ?? 'none'}>
      {(state === null || state === 'pile') && <p>16 показателей работы 2016 года</p>}
      {state === 'channels' && <p>15 показателей по трём путям из главы 2</p>}
      {state === 'signs' && (
        <p>
          <b>↑ ↓</b> куда должен двигаться показатель, когда нефть дорожает
        </p>
      )}
      {state === 'verdict' && (
        <ul className="ib-verdicts" aria-label="Вывод работы 2016 года">
          {VERDICTS.map((v) => (
            <li key={v}>
              <i className={`sw is-${v}`} aria-hidden />
              {THESIS_WORDS[v]} · {counts[v]}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
