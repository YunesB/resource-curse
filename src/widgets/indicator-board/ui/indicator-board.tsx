import { useContext, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {
  BY_CHANNEL,
  CHANNEL_NAME,
  ChannelMark,
  INDICATOR_CHANNEL,
  METHODS,
  RULE,
  STRENGTH_LABEL,
  STRENGTH_WORD,
  comparisonLabel,
  countable,
  indicator as indicatorOf,
  formatAgreement,
  formatReason,
  levelOf,
  linkDirection,
  method as methodOf,
  methodLink,
  movesWithMethod,
  pairYears,
  rateLink,
  type Indicator,
  type Level,
  type Link,
  type MethodId,
} from '@/entities/resource-curse'
import { formatNumber, formatSigned, plural } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import { ScrollHint } from '@/shared/ui/scroll-hint'
import { MethodView, methodLabel } from '../model/method-view'
import { CourseDetails, IncomeDetails, MethodExample } from './method-example'
import './indicator-board.css'

export type BoardState = 'method' | 'matrix'

type IndicatorBoardProps = {
  state: BoardState
  method: MethodId
  compare?: MethodId
}

const LEVELS: Level[] = ['strong', 'moderate', 'weak', 'nodata']
const PERIODS = METHODS.filter((m) => m.mode === 'levels')
const COUNTABLE = BY_CHANNEL.filter((i) => countable(i.id))
const CHANGED = BY_CHANNEL.filter((i) => movesWithMethod(i.id))
const TICKS = [0, RULE.moderate, RULE.strong, 1]
const DETAIL_TITLES: Record<string, string> = {
  gdppc: 'ВВП на человека',
  kzt: 'Курс доллара в тенге',
  exp: 'Выручка от экспорта товаров и услуг в долларах',
  tax: 'Налоговые сборы центрального правительства',
  growth: 'Темп роста реального ВВП и его изменение за год',
  infl: 'Инфляция и её изменение за год',
  pit: 'Ставка индивидуального подоходного налога (ИПН)',
  cpi: 'Индекс восприятия коррупции (ИВК)',
}

function describeLink(id: string, m: MethodId) {
  const link = methodLink(id, m)
  const details =
    link.r === null
      ? formatReason(link)
      : `${STRENGTH_LABEL[link.strength]}, ${linkDirection(link)}`
  return [
    comparisonLabel(indicatorOf(id), methodOf(m).mode),
    link.points.length ? pairYears(link) : link.label,
    details,
  ].join(', ')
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

function GrowthDetails() {
  const rows = [
    { label: 'Цена нефти и темп роста ВВП', mode: 'levels' },
    { label: 'Изменение цены и разница темпов роста', mode: 'changes' },
    { label: 'Изменение цены нефти и темп роста ВВП', mode: 'annual' },
  ] as const
  return (
    <>
      <p>
        Пусть ВВП вырос на 4%, затем на 3%. За второй год темп роста равен 3%, а разница темпов —
        минус 1 процентный пункт.
      </p>
      <table className="ib-growth">
        <thead>
          <tr>
            <th scope="col">Что сравнили</th>
            {PERIODS.map(({ period, years, id }) => (
              <th key={period} scope="col">
                {years}
                <span>{methodLink('growth', id).points.length} лет</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ mode, label }) => (
            <tr key={mode}>
              <th scope="row">
                {mode === 'annual' && <span>Шаг «Рост ВВП»</span>}
                {label}
              </th>
              {PERIODS.map(({ period }) => {
                const link =
                  mode === 'annual'
                    ? rateLink('growth', period)
                    : methodLink('growth', `${mode}-${period}`)
                return (
                  <td key={period} data-strength={link.strength}>
                    {link.r === null ? (
                      formatReason(link)
                    ) : (
                      <>
                        <b>{formatSigned(link.r, 3)}</b>
                        {STRENGTH_WORD[link.strength]}
                      </>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        <ChangeMark /> Во вкладке «Все 15» сравниваем первые две строки. Смена категории есть только
        в первом периоде. В третьей строке оставили темп роста ВВП как в первой, но взяли годовое
        изменение цены нефти.
      </p>
    </>
  )
}

function PeriodDetails({ indicator }: { indicator: Indicator }) {
  if (indicator.id === 'growth') return <GrowthDetails />
  if (!indicator.transform)
    return (
      <p>
        {indicator.id === 'wages'
          ? 'Границы областей менялись. Прежде чем измерять разрыв в зарплатах по годам, нужно выбрать сопоставимые территории.'
          : indicator.note}
      </p>
    )
  return PERIODS.map(({ period, years, id }) => {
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
              <span>{comparisonLabel(indicator, m.mode)}</span>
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
  })
}

function BoardDialog({
  heading,
  title,
  children,
  onClose,
}: {
  heading: ReactNode
  title: string
  children: ReactNode
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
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
          {heading}
          <button type="button" aria-label="Закрыть" onClick={() => ref.current?.close()}>
            ×
          </button>
        </header>
        <h3 className="display" id={titleId}>
          {title}
        </h3>
        {children}
        <ScrollHint />
      </div>
    </dialog>
  )
}

function StrengthRule() {
  return (
    <p>
      Для оценки нужно хотя бы {RULE.minYears} лет данных. Силу связи определяем по коэффициенту без
      знака. От {formatNumber(RULE.strong, 1)} связь сильная, ниже {formatNumber(RULE.moderate, 1)}{' '}
      — слабая, между ними — умеренная.
    </p>
  )
}

function ChangeRule({ indicator }: { indicator: Indicator }) {
  if (!indicator.transform) return <p>Для этого показателя пока нет данных по годам.</p>
  if (indicator.id === 'growth')
    return (
      <p>
        В двух нижних строках берём разность логарифмов цен Brent за соседние годы. Во второй строке
        из темпа роста ВВП за каждый год вычитаем прошлогодний темп.
      </p>
    )
  return (
    <p>
      Годовое изменение цены Brent считаем по разности логарифмов. Для показателя берём{' '}
      {indicator.transform === 'dlog' ? 'ту же формулу' : 'разность значений за соседние годы'}.
    </p>
  )
}

function MethodDetails({
  indicator,
  example,
  onClose,
}: {
  indicator: Indicator
  example?: MethodId
  onClose: () => void
}) {
  const channel = INDICATOR_CHANNEL[indicator.id]
  return (
    <BoardDialog
      heading={
        <>
          <ChannelMark channel={channel} />
          {CHANNEL_NAME[channel]} · Казахстан
        </>
      }
      title={DETAIL_TITLES[indicator.id] ?? indicator.label}
      onClose={onClose}
    >
      {example && indicator.id === 'gdppc' ? (
        <>
          <IncomeDetails method={example} />
          <details className="ib-check">
            <summary>Оба способа по всем годам</summary>
            <PeriodDetails indicator={indicator} />
          </details>
        </>
      ) : example ? (
        <CourseDetails />
      ) : (
        <PeriodDetails indicator={indicator} />
      )}
      {indicator.id === 'gdppc' && (
        <p>
          ВВП в ценах каждого года делим на число жителей. На один международный доллар в Казахстане
          можно купить столько же, сколько на доллар в США в том же году.
        </p>
      )}
      {(!example || indicator.id !== 'gdppc') && <ChangeRule indicator={indicator} />}
      {indicator.transform && <StrengthRule />}
    </BoardDialog>
  )
}

/** A pair always compares the two methods over the same observed years. */
function LargeMatrixRow({ indicator, open }: { indicator: Indicator; open: () => void }) {
  const { id } = indicator
  const labels =
    id === 'growth' || id === 'infl'
      ? { levels: methodLabel(indicator, 'levels'), changes: methodLabel(indicator, 'changes') }
      : { levels: 'Значения', changes: 'Изменения' }
  return (
    <button className="ib-large-row" type="button" onClick={open} aria-haspopup="dialog">
      <strong>
        {movesWithMethod(id) && <ChangeMark />}
        {methodLabel(indicator)}
        <span aria-hidden>↗</span>
      </strong>
      {!countable(id) ? (
        <span>Нет данных по годам</span>
      ) : (
        PERIODS.map(({ period, id: method }) => {
          const levels = methodLink(id, method)
          const changes = methodLink(id, `changes-${period}`)
          const moved = movesWithMethod(id, period)
          return (
            <span key={period} className="ib-large-period">
              <span>
                {pairYears(levels)}
                {moved && <b>{changes.magnitude! > levels.magnitude! ? 'Сильнее' : 'Слабее'}</b>}
              </span>
              {levels.r === null || changes.r === null ? (
                <span>
                  Есть {levels.points.length} года, {formatReason(levels)}
                </span>
              ) : (
                [levels, changes].map((link) => (
                  <span key={link.mode} data-strength={link.strength}>
                    <span>{labels[link.mode]}</span>
                    <b>{formatSigned(link.r!, 3)}</b>
                    {STRENGTH_WORD[link.strength!]}
                  </span>
                ))
              )}
            </span>
          )
        })
      )}
    </button>
  )
}

/** Keep the same rows when the bars give way to the two pairs of estimates. */
export function IndicatorBoard({ state, method, compare }: IndicatorBoardProps) {
  const [ref, { width, height }] = useSize<HTMLDivElement>()
  const [selected, setSelected] = useState<Indicator | null>(null)
  const [view, setView] = useContext(MethodView)!
  const all = !!view.tables[method]
  const setAll = (show: boolean) => setView({ ...view, tables: { ...view.tables, [method]: show } })
  const [onlyChanged, setOnlyChanged] = useState(false)
  const [large, setLarge] = useState(false)
  const matrix = state === 'matrix'
  const example = indicatorOf(matrix ? 'kzt' : 'gdppc')
  const [first, setFirst] = useState(BY_CHANNEL.indexOf(example))
  const current = methodOf(method)
  const tab = matrix ? 'сравнить два способа' : compare ? 'изменения за год' : 'значения'
  const baseline =
    !matrix && compare && methodOf(compare).period === current.period ? methodOf(compare) : null
  const changed = matrix ? CHANGED : BY_CHANNEL.filter((i) => movesWithMethod(i.id, current.period))
  const visible = matrix ? METHODS : baseline ? [baseline, current] : [current]

  const paged = height > 0 && height < (width < 520 ? 455 : 399)
  // Leave room for two-line labels next to the matrix's double header.
  const pageSize = height < (matrix ? 300 : 270) ? 3 : 5
  const compact = paged && matrix
  const directions = (
    <div className="ib-guide" aria-hidden>
      <span>↑↑ в одну сторону</span>
      <span>↑↓ в разные стороны</span>
    </div>
  )
  const page = Math.floor(first / pageSize)
  const indicators = matrix && onlyChanged ? changed : BY_CHANNEL
  const rows = paged ? indicators.slice(page * pageSize, (page + 1) * pageSize) : indicators
  const renderFilter = (short = false) => (
    <button
      className="ib-count"
      type="button"
      aria-pressed={onlyChanged}
      aria-description="Показатели, у которых смена способа расчёта меняет категорию силы связи хотя бы в одном периоде"
      onClick={(event) => {
        event.currentTarget.closest('dialog')?.scrollTo(0, 0)
        setOnlyChanged(!onlyChanged)
        setFirst(0)
      }}
    >
      <ChangeMark />
      {onlyChanged
        ? `Показать все ${BY_CHANNEL.length}`
        : `${short ? 'Показать' : 'Смена категории у'} ${CHANGED.length} из ${COUNTABLE.length}`}
    </button>
  )

  return (
    <div className="ib" ref={ref}>
      <div className="ib-tabs" role="group" aria-label="Что показать">
        <button type="button" aria-pressed={!all} onClick={() => setAll(false)}>
          Пример
        </button>
        <button
          type="button"
          aria-pressed={all}
          onClick={() => {
            setOnlyChanged(false)
            setFirst(BY_CHANNEL.indexOf(example))
            setAll(true)
          }}
        >
          Все {BY_CHANNEL.length} · {tab}
        </button>
      </div>
      {!all ? (
        <MethodExample method={method} open={() => setSelected(example)} />
      ) : (
        <div className="ib-panel" data-state={state}>
          <div className="ib-caption">
            {matrix ? (
              <>
                <b className="display">Смена способа</b>
                {renderFilter()}
                <button
                  className="ib-enlarge"
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setLarge(true)}
                >
                  Показать числа ↗
                </button>
              </>
            ) : (
              <>
                <b className="display">
                  {current.years} · {tab}
                </b>
                {baseline ? (
                  <span>
                    <i className="ib-mark" />
                    значения
                  </span>
                ) : (
                  <span className="ib-hint">Выберите строку ↗</span>
                )}
              </>
            )}
          </div>
          <div className="ib-key">
            <b>Связь</b>
            {LEVELS.map((level) => (
              <span key={level} data-strength={level}>
                <i />
                {level === 'nodata' ? 'нет оценки' : STRENGTH_WORD[level]}
                {!matrix && (
                  <b>{BY_CHANNEL.filter((i) => levelOf(i.id, method) === level).length}</b>
                )}
              </span>
            ))}
          </div>
          {!compact && directions}
          <div className="ib-head" aria-hidden>
            {compact ? directions : <span>Показатель ↗</span>}
            {matrix ? (
              <div className="ib-cells">
                {PERIODS.map((m) => (
                  <b key={m.id}>{m.years}</b>
                ))}
                {METHODS.map((m) => (
                  <span key={m.id}>
                    <span>{m.mode === 'levels' ? 'значения' : 'изменения'}</span>
                    <abbr>{m.mode === 'levels' ? 'знач.' : 'изм.'}</abbr>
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
              const label = methodLabel(ind, matrix ? undefined : current.mode)
              return (
                <button
                  key={ind.id}
                  className="ib-row"
                  data-example={ind.id === example.id || undefined}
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
                    {ind.id === 'cpi'
                      ? 'ИВК'
                      : ind.id === 'growth' && !matrix && current.mode === 'changes'
                        ? 'Изм. темпа роста ВВП'
                        : label}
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
              Строки
              {Array.from({ length: Math.ceil(indicators.length / pageSize) }, (_, i) => (
                <button
                  type="button"
                  key={i}
                  aria-current={page === i ? 'page' : undefined}
                  onClick={() => setFirst(i * pageSize)}
                >
                  {i * pageSize + 1}
                  {i * pageSize + 1 < indicators.length &&
                    `–${Math.min((i + 1) * pageSize, indicators.length)}`}
                </button>
              ))}
              из {indicators.length}
            </nav>
          )}
        </div>
      )}
      {large && (
        <BoardDialog
          heading={renderFilter(true)}
          title="Два способа расчёта"
          onClose={() => setLarge(false)}
        >
          <p>
            Сначала сравниваем цену нефти и сам показатель. Затем берём их годовые изменения за те
            же годы. Жёлтым отмечены переходы в более сильную или более слабую категорию.
          </p>
          <details className="ib-check">
            <summary>
              Как проверить {CHANGED.length} из {COUNTABLE.length}
            </summary>
            <p>
              Из {BY_CHANNEL.length} показателей у двух нет данных по годам. Это зарплаты и ставка
              ИПН. Для остальных хватает хотя бы одного периода. Индекс восприятия коррупции (ИВК)
              входит по 2017–2025 годам.
            </p>
            <StrengthRule />
            <p>
              Считайте строки, в которых категория меняется хотя бы в одном периоде. Даже если
              переходов два, показатель учитываем один раз.
            </p>
          </details>
          {indicators.map((ind) => (
            <LargeMatrixRow key={ind.id} indicator={ind} open={() => setSelected(ind)} />
          ))}
        </BoardDialog>
      )}
      {selected && (
        <MethodDetails
          indicator={selected}
          example={all ? undefined : method}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
