import { useId, useState } from 'react'
import { area, line } from 'd3-shape'
import { scaleLinear } from 'd3-scale'
import {
  INDICATOR_GROUPS,
  SIGN_HYPOTHESES,
  STORY_YEARS,
  indicator,
  kazYears,
  shortLabel,
  type ChannelId,
  type Indicator,
} from '@/entities/resource-curse'
import { useSize } from '@/shared/lib/use-size'
import { indicatorCopy } from '../model/copy'
import { Barrel } from './barrel'
import { SeriesDetail } from './series-detail'
import { Specimens } from './specimens'
import './indicator-atlas.css'

export type AtlasState = 'overview' | ChannelId | 'signs'
type Inspect = (indicator: Indicator) => void

// Keep the three series named in the passage together on the first phone screen.
// Planned indicators are drawn as hollow sections at the top of each stack.
function rowOrder(item: Indicator) {
  if (['kzt', 'exp', 'imp'].includes(item.id)) return -1
  return item.signSupport === 'planned' ? 1 : 0
}

const groups = INDICATOR_GROUPS.map(({ channel, members }) => ({
  channel,
  items: [...members].sort((a, b) => rowOrder(a) - rowOrder(b)),
}))
const { from, to } = STORY_YEARS
const years = Array.from({ length: to - from + 1 }, (_, i) => i + from)
const x = scaleLinear([from, to], [0, 380])

/** Same calendar for every row. Break both the line and its fill across unobserved years. */
function Trace({ item }: { item: Indicator }) {
  const id = useId()
  const series = item.series.KAZ
  const data = kazYears(item.id).map((t) => series[t])
  const y = scaleLinear([Math.min(...data), Math.max(...data)], [36, 4])
  const present = (t: number) => Number.isFinite(series[t])
  const ordinate = (t: number) => y(series[t])
  const curve = line<number>().defined(present).x(x).y(ordinate)(years)!
  const fill = area<number>().defined(present).x(x).y1(ordinate).y0(40)(years)!
  return (
    <svg className="ia-trace" aria-hidden viewBox="0 0 380 40" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".52" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".04" />
        </linearGradient>
      </defs>
      <path d={fill} fill={`url(#${id})`} />
      <path
        d={curve}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

const names: Record<string, string> = {
  gdp: 'ВВП в долларах',
  exp: 'Выручка от экспорта',
  growth: 'Рост реального ВВП',
  gdppc: 'ВВП на человека',
  kzt: 'Курс доллара в тенге',
  fdi: 'Прямые инвестиции',
  res: 'Резервы с золотом',
  wages: 'Зарплаты по регионам',
  tax: 'Налоговые доходы центрального правительства',
  debt: 'Долг правительства',
  mil: 'Военные расходы',
}

const compactNames: Record<string, string> = {
  exp: 'Выручка от экспорта',
  kzt: 'Курс доллара',
  gdppc: 'ВВП на человека',
  fdi: 'Прямые инвестиции',
  mil: 'Военные расходы',
}

function SeriesList({ items, inspect }: { items: Indicator[]; inspect: Inspect }) {
  const [ref, { height }] = useSize<HTMLDivElement>()
  const [page, setPage] = useState(0)
  const pageSize = 5
  const paged = height < 415 && items.length > pageSize
  const rows = paged ? items.slice(page * pageSize, (page + 1) * pageSize) : items
  const nextPage = (page + 1) % Math.ceil(items.length / pageSize)
  const start = nextPage * pageSize + 1
  const end = Math.min((nextPage + 1) * pageSize, items.length)
  const exports = items.find((item) => item.id === 'exp')
  return (
    <div className="ia-list" ref={ref}>
      {paged ? (
        <nav className="ia-pages" aria-label="Показатели экономики">
          <span aria-live="polite">
            Показатели {page * pageSize + 1}–{Math.min((page + 1) * pageSize, items.length)} из{' '}
            {items.length}
          </span>
          <button type="button" onClick={() => setPage(nextPage)}>
            {nextPage < page && <span aria-hidden>← </span>}
            Показать {start === end ? start : `${start}–${end}`}
            {nextPage > page && <span aria-hidden> →</span>}
          </button>
        </nav>
      ) : (
        <div className="ia-head" aria-hidden>
          <span>Показатель</span>
          <span className="ia-axis">
            <span>{from}</span>
            <span>2016</span>
            <span>{to}</span>
          </span>
          <span>Годы</span>
        </div>
      )}
      <div className="ia-rows">
        {rows.map((item, index) => {
          const available = kazYears(item.id)
          const period = available.length
            ? `${available[0]}–${available.at(-1)}`
            : 'Нет данных по годам'
          return (
            <button
              type="button"
              key={item.id}
              className="ia-row"
              onClick={() => inspect(item)}
              aria-haspopup="dialog"
              aria-description={`${indicatorCopy(item).title} · ${period}. Подробнее`}
              style={{ animationDelay: index * 24 + 'ms' }}
            >
              <span className="ia-wide">{names[item.id] ?? shortLabel(item)}</span>
              <span className="ia-compact">{compactNames[item.id] ?? shortLabel(item)}</span>
              {available.length > 0 && (
                <span className="ia-strip">
                  <Trace item={item} />
                </span>
              )}
              <span className="ia-period">
                {item.id === 'wages' ? 'Почему нет данных?' : period}
              </span>
              <span className="ia-more" aria-hidden>
                ›
              </span>
            </button>
          )
        })}
      </div>
      <p className="ia-note">
        <strong>У линий разные шкалы.</strong>
        {exports ? (
          <button
            type="button"
            className="link"
            aria-haspopup="dialog"
            onClick={() => inspect(exports)}
          >
            Выручка по годам
          </button>
        ) : (
          'Выберите показатель.'
        )}
      </p>
    </div>
  )
}

function Perceptions({ item, inspect }: { item: Indicator; inspect: Inspect }) {
  const years = kazYears(item.id)
  const series = item.series.KAZ
  const last = years.at(-1)!
  const max = 100
  return (
    <button
      type="button"
      className="ia-index"
      onClick={() => inspect(item)}
      aria-haspopup="dialog"
      aria-description={`${item.label}. Посмотреть баллы по годам`}
    >
      <span className="ia-index-name">{item.label}</span>
      <span className="ia-index-unit">Казахстан · баллы из 100</span>
      <span className="ia-bars" aria-hidden>
        {[0, max / 2, max].map((tick) => (
          <span key={tick} className="ia-rule" style={{ bottom: (tick / max) * 100 + '%' }}>
            <span>{tick}</span>
          </span>
        ))}
        {years.map((t, i) => (
          <span key={t} className="ia-column" data-recent={t >= last - 1 || undefined}>
            <span
              className="ia-bar"
              style={{ height: (series[t] / max) * 100 + '%', animationDelay: i * 26 + 'ms' }}
            >
              <span className="ia-score">{series[t]}</span>
            </span>
            {((i % 4 === 0 && t < last - 1) || t === last) && <span className="ia-year">{t}</span>}
          </span>
        ))}
      </span>
      <span className="ia-note">
        Посмотреть по годам{' '}
        <span className="ia-more" aria-hidden>
          ›
        </span>
      </span>
    </button>
  )
}

const signNames: Record<string, string> = {
  gdp: 'ВВП в долларах',
  exp: 'Выручка от экспорта',
  imp: 'Импорт в долларах',
  kzt: 'Доллар дешевле, тенге крепче',
}

function Signs({ inspect }: { inspect: Inspect }) {
  const id = useId()
  return (
    <div className="ia-signs">
      <p className="ia-note">
        Ожидания при росте цены нефти
        <button
          type="button"
          className="link"
          aria-haspopup="dialog"
          onClick={() => inspect(indicator('imp'))}
        >
          Почему может вырасти импорт?
        </button>
      </p>
      <div className="ia-oil">
        <div>
          <Barrel />
        </div>
        <p className="display">Brent ↑</p>
      </div>
      <svg aria-hidden className="ia-paths" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <linearGradient id={id}>
            <stop stopColor="#f2b967" />
            <stop offset="1" stopColor="#85c8ff" />
          </linearGradient>
        </defs>
        {SIGN_HYPOTHESES.map((item, i) => {
          const y = ((i + 0.5) * 100) / SIGN_HYPOTHESES.length
          const d = `M0 50 C48 50 40 ${y} 100 ${y}`
          return (
            <g key={item.id} stroke={`url(#${id})`}>
              <path d={d} vectorEffect="non-scaling-stroke" strokeWidth="1.5" opacity=".63" />
              <path
                className="ia-flow"
                pathLength="100"
                d={d}
                vectorEffect="non-scaling-stroke"
                strokeWidth="2.5"
              />
            </g>
          )
        })}
      </svg>
      <div className="ia-outcomes">
        {SIGN_HYPOTHESES.map((item) => {
          const up = item.sign.p1! > 0
          return (
            <button
              type="button"
              key={item.id}
              onClick={() => inspect(item)}
              aria-haspopup="dialog"
              aria-description={`${item.label}. Гипотеза — ${up ? 'рост' : 'снижение'}. Подробнее`}
            >
              <span className="ia-direction" aria-hidden>
                {up ? '↑' : '↓'}
              </span>
              <span>{signNames[item.id] ?? item.label}</span>
              <span className="ia-more" aria-hidden>
                ›
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

type Props = { state: AtlasState; onSelect: (channel: ChannelId) => void }

export function IndicatorAtlas({ state, onSelect }: Props) {
  const [item, inspect] = useState<Indicator | null>(null)
  const group = groups.find((g) => g.channel === state)
  return (
    <div className="ia">
      <div className="ia-scene" key={state}>
        {state === 'overview' && (
          <Specimens
            groups={groups}
            onSelect={onSelect}
            onExport={() => inspect(indicator('exp'))}
          />
        )}
        {group &&
          (group.channel === 'institutions' ? (
            <Perceptions item={group.items[0]} inspect={inspect} />
          ) : (
            <SeriesList items={group.items} inspect={inspect} />
          ))}
        {state === 'signs' && <Signs inspect={inspect} />}
      </div>
      {item && <SeriesDetail indicator={item} onClose={() => inspect(null)} />}
    </div>
  )
}
