import { useId, useLayoutEffect, useRef, useState } from 'react'
import {
  BY_CHANNEL,
  CHANNEL_NAME,
  ChannelMark,
  INDICATOR_CHANNEL,
  METHODS,
  RULE,
  STRENGTH_LABEL,
  STRENGTH_WORD,
  countable,
  formatAgreement,
  formatReason,
  levelOf,
  linkDirection,
  method as methodOf,
  methodLink,
  movesWithMethod,
  pairYears,
  shortLabel,
  type Indicator,
  type Level,
  type Link,
  type MethodId,
} from '@/entities/resource-curse'
import { formatNumber, formatSigned, plural } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import './indicator-board.css'

export type BoardState = 'method' | 'matrix'

type IndicatorBoardProps = {
  state: BoardState
  method: MethodId
  compare?: MethodId
}

const LEVELS: Level[] = ['strong', 'moderate', 'weak', 'nodata']
const PERIODS = METHODS.filter((m) => m.mode === 'levels')
const TICKS = [0, RULE.moderate, RULE.strong, 1]

function describeLink(id: string, m: MethodId) {
  const link = methodLink(id, m)
  const details =
    link.r === null
      ? formatReason(link)
      : `${STRENGTH_LABEL[link.strength]}, ${linkDirection(link)}`
  return [methodOf(m).how, link.points.length ? pairYears(link) : link.label, details].join(', ')
}

function Reading({ link }: { link: Link }) {
  if (link.r === null) return '—'
  return (
    <>
      <span>{STRENGTH_WORD[link.strength]}</span>
      {link.r === 0 ? '0' : link.r > 0 ? '↑↑' : '↑↓'}
    </>
  )
}

function ChangeMark() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className="ib-change"
    >
      <path d="M1 4H14L10.5.6M15 10H2L5.5 13.4" />
    </svg>
  )
}

function Bars({ link, baseline }: { link: Link; baseline?: Link }) {
  return (
    <>
      <span className="ib-track">
        {TICKS.map((tick) => (
          <i key={tick} style={{ left: tick * 100 + '%' }} />
        ))}
        {link.r !== null && (
          <>
            <span className="ib-glass" style={{ transform: `scaleX(${link.magnitude})` }} />
            <span
              className="ib-edge"
              style={{ transform: `translateX(${link.magnitude * 100}%)` }}
            />
          </>
        )}
        {baseline?.magnitude != null && (
          <span className="ib-mark" style={{ left: baseline.magnitude * 100 + '%' }} />
        )}
      </span>
      <span className="ib-value" aria-hidden>
        <Reading link={link} />
      </span>
    </>
  )
}

function Matrix({ id }: { id: string }) {
  return (
    <span className="ib-cells" aria-hidden>
      {METHODS.map((m) => {
        const link = methodLink(id, m.id)
        return (
          <span
            key={m.id}
            data-strength={link.strength ?? 'nodata'}
            data-change={movesWithMethod(id, m.period) || undefined}
          >
            <Reading link={link} />
          </span>
        )
      })}
    </span>
  )
}

function MethodDetails({ indicator, onClose }: { indicator: Indicator; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const title = useId()
  const channel = INDICATOR_CHANNEL[indicator.id]
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={title}
      className="ocp-dialog ib-details"
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
      onClose={(event) => {
        if (!event.currentTarget.open) onClose()
      }}
    >
      <div>
        <header>
          <ChannelMark channel={channel} />
          {CHANNEL_NAME[channel]} · Казахстан
          <button type="button" aria-label="Закрыть" onClick={() => ref.current?.close()}>
            ×
          </button>
        </header>
        <h3 className="display" id={title}>
          {indicator.label}
        </h3>
        {PERIODS.map(({ period, years, id }) => {
          // Both estimates in a period use the same matched set of years.
          const sample = methodLink(indicator.id, id)
          const actual = pairYears(sample)
          const n = sample.points.length
          return (
            <section key={period}>
              <h4>
                {years} · {n} {plural(n, 'год', 'года', 'лет')}
                {movesWithMethod(indicator.id, period) && (
                  <span>
                    <ChangeMark /> Смена категории
                  </span>
                )}
              </h4>
              {n > 0 && actual !== years && <p>В расчёте {actual}</p>}
              {METHODS.filter((m) => m.period === period).map((m) => {
                const link = methodLink(indicator.id, m.id)
                return (
                  <div key={m.id} className="ib-estimate" data-strength={link.strength ?? 'nodata'}>
                    <span>{m.how}</span>
                    {link.r === null ? (
                      <b>{formatReason(link)}</b>
                    ) : (
                      <>
                        <b>{STRENGTH_LABEL[link.strength]}</b>
                        <p>
                          {linkDirection(link)} · коэффициент {formatSigned(link.r, 4)}
                          {link.sign !== null && ` · ${formatAgreement(link)}`}
                        </p>
                      </>
                    )}
                  </div>
                )
              })}
            </section>
          )
        })}
        {indicator.transform ? (
          <p>
            Годовое изменение цены Brent считаем по разности логарифмов. Для показателя берём{' '}
            {indicator.transform === 'dlog'
              ? 'ту же формулу'
              : 'разность значений за соседние годы'}
            .
          </p>
        ) : (
          <p>Для этого показателя пока нет данных по годам.</p>
        )}
        <p>
          Нужно хотя бы {RULE.minYears} лет данных. Чтобы оценить силу связи, берём число без знака.
          От {formatNumber(RULE.strong, 1)} связь сильная, ниже {formatNumber(RULE.moderate, 1)} —
          слабая, между ними — умеренная.
        </p>
      </div>
    </dialog>
  )
}

/** Keep the same rows when the bars give way to the two pairs of estimates. */
export function IndicatorBoard({ state, method, compare }: IndicatorBoardProps) {
  const [ref, { width, height }] = useSize<HTMLDivElement>()
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<Indicator | null>(null)
  const matrix = state === 'matrix'
  const current = methodOf(method)
  const baseline =
    !matrix && compare && methodOf(compare).period === current.period ? methodOf(compare) : null
  const changed = BY_CHANNEL.filter((i) =>
    movesWithMethod(i.id, matrix ? undefined : current.period),
  )
  const visible = matrix ? METHODS : baseline ? [baseline, current] : [current]
  const total = BY_CHANNEL.filter((i) =>
    matrix ? countable(i.id) : visible.every((m) => levelOf(i.id, m.id) !== 'nodata'),
  )

  const paged = height > 0 && height < (width < 520 ? 420 : 352)
  const pageSize = 5
  const rows = paged ? BY_CHANNEL.slice(page * pageSize, (page + 1) * pageSize) : BY_CHANNEL

  return (
    <div className="ib" ref={ref}>
      <div className="ib-panel" data-state={state}>
        <div className="ib-caption">
          <b className="display">
            {matrix ? 'Связь с ценой Brent' : `${current.years} · ${current.how}`}
          </b>
          {baseline && (
            <span>
              <i className="ib-mark" />
              {baseline.how}
            </span>
          )}
          {matrix || baseline ? (
            <span className="ib-count">
              <ChangeMark /> <span>Смена категории</span> {changed.length} из {total.length}
            </span>
          ) : (
            <span className="ib-hint">Выберите строку ↗</span>
          )}
        </div>
        <div className="ib-key">
          <b>Связь</b>
          {LEVELS.map((level) => (
            <span key={level} data-strength={level}>
              <i />
              {level === 'nodata' ? 'нет оценки' : STRENGTH_WORD[level]}
              {!matrix && <b>{BY_CHANNEL.filter((i) => levelOf(i.id, method) === level).length}</b>}
            </span>
          ))}
        </div>
        <div className="ib-guide" aria-hidden>
          <span>↑↑ в одну сторону</span>
          <span>↑↓ в разные стороны</span>
        </div>
        <div className="ib-head" aria-hidden>
          <span>Показатель ↗</span>
          {matrix ? (
            <div className="ib-cells">
              {PERIODS.map((m) => (
                <b key={m.id}>{m.years}</b>
              ))}
              {METHODS.map((m) => (
                <span key={m.id}>
                  <span>{m.how}</span>
                  <abbr>{m.mode === 'levels' ? 'уровни' : 'за год'}</abbr>
                </span>
              ))}
            </div>
          ) : (
            <>
              <div className="ib-axis">
                <span>слабее</span>
                <span>сильнее</span>
              </div>
              <span className="ib-value">Связь с Brent</span>
            </>
          )}
        </div>
        <div className="ib-rows">
          {rows.map((ind, index) => {
            const channel = INDICATOR_CHANNEL[ind.id]
            const moved = (matrix || baseline) && changed.includes(ind)
            const link = methodLink(ind.id, method)
            return (
              <button
                key={ind.id}
                className="ib-row"
                type="button"
                aria-haspopup="dialog"
                aria-description={[
                  ind.label,
                  ...(moved ? ['Смена категории'] : []),
                  ...visible.map((m) => describeLink(ind.id, m.id)),
                ].join('. ')}
                data-strength={matrix ? undefined : (link.strength ?? 'nodata')}
                data-divider={
                  (index > 0 && channel !== INDICATOR_CHANNEL[rows[index - 1].id]) || undefined
                }
                onClick={() => setSelected(ind)}
              >
                <span className="ib-name">
                  {moved ? <ChangeMark /> : <ChannelMark channel={channel} />}
                  {shortLabel(ind, matrix ? undefined : current.mode)}
                </span>
                {matrix ? (
                  <Matrix id={ind.id} />
                ) : (
                  <Bars
                    link={link}
                    baseline={baseline ? methodLink(ind.id, baseline.id) : undefined}
                  />
                )}
                <span className="ib-more" aria-hidden>
                  ↗
                </span>
              </button>
            )
          })}
        </div>
        {paged && (
          <nav className="ib-pages" aria-label="Показатели">
            {Array.from({ length: Math.ceil(BY_CHANNEL.length / pageSize) }, (_, i) => (
              <button
                type="button"
                key={i}
                aria-current={page === i ? 'page' : undefined}
                onClick={() => setPage(i)}
              >
                {i * pageSize + 1}–{Math.min((i + 1) * pageSize, BY_CHANNEL.length)}
              </button>
            ))}
          </nav>
        )}
      </div>
      {selected && <MethodDetails indicator={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
