import { scaleLinear } from 'd3-scale'
import { area, line } from 'd3-shape'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import {
  CHANNEL_NAME,
  ChannelMark,
  INDICATOR_CHANNEL,
  kazYears,
  source,
  type Indicator,
  type Source,
} from '@/entities/resource-curse'
import { formatNumber } from '@/shared/lib/format'
import { useSize } from '@/shared/lib/use-size'
import { BottomAxis, GridRows, PointMarker, yearRange, yearTicks } from '@/shared/ui/chart'
import { ScrollHint } from '@/shared/ui/scroll-hint'
import { indicatorCopy } from '../model/copy'
import './series-detail.css'

function units({ id, unit }: Indicator) {
  if (unit === 'US$') return { divisor: 1e9, label: 'млрд $', digits: 2 }
  if (id === 'gdppc') return { divisor: 1000, label: 'тыс. международных долларов', digits: 2 }
  if (id === 'kzt') return { divisor: 1, label: '₸ за доллар', digits: 2 }
  if (id === 'cpi') return { divisor: 1, label: 'из 100', digits: 0 }
  return { divisor: 1, label: unit, digits: 1 }
}

function Timeline({ indicator, years }: { indicator: Indicator; years: number[] }) {
  const [ref, size] = useSize<HTMLDivElement>()
  const gradient = useId()
  const first = years[0]
  const last = years.at(-1)!
  const [year, setYear] = useState(last)
  const { divisor, label, digits } = units(indicator)
  const value = (t: number) => indicator.series.KAZ[t] / divisor
  const present = (t: number) => Number.isFinite(value(t))
  const selected = present(year) ? `${formatNumber(value(year), digits)} ${label}` : 'нет данных'

  const w = size.width || 400
  const h = size.height || 180
  const left = 33
  const right = w - 17
  const bottom = h - 26
  const x = scaleLinear([first, last], [left, right])
  const values = years.map(value)
  const max = indicator.id === 'cpi' ? 100 : Math.max(0, ...values)
  const y = scaleLinear([Math.min(0, ...values), max], [bottom, 12]).nice(4)
  const row = (t: number) => y(value(t))
  // Explicit missing years break the trace instead of interpolating across gaps.
  const span = Array.from({ length: last - first + 1 }, (_, i) => first + i)
  const trace = line<number>().defined(present).x(x).y(row)(span)!
  const fill = area<number>().defined(present).x(x).y0(y(0)).y1(row)(span)!
  const dates = yearTicks(
    span.filter((t) => t === first || t === last || t % 5 === 0),
    x,
  )
  return (
    <>
      <div className="sd-reading">
        <span>{year}</span>
        <strong className="display">
          {present(year) ? formatNumber(value(year), digits) : 'Нет данных'}
        </strong>
        {present(year) && label}
      </div>
      <div className="sd-plot" ref={ref}>
        <svg viewBox={`0 0 ${w} ${h}`} className="chart-svg" aria-hidden>
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".32" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".02" />
            </linearGradient>
          </defs>
          <GridRows
            ticks={y.ticks(4)}
            scale={y}
            x0={left}
            x1={right}
            gap={7}
            baseline={0}
            format={(v) => formatNumber(v, Number.isInteger(v) ? 0 : 1)}
          />
          <BottomAxis ticks={dates} scale={x} y={h - 4} active={year} />
          <path d={fill} fill={`url(#${gradient})`} />
          <path
            d={trace}
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
            fill="none"
          />
          {years.map((t) => (
            <circle key={t} cx={x(t)} cy={row(t)} r="2.6" fill="currentColor" />
          ))}
          <line x1={x(year)} x2={x(year)} y1={4} y2={bottom} className="chart-guide" />
          {present(year) && <PointMarker x={x(year)} y={row(year)} />}
        </svg>
        <input
          {...yearRange({
            min: first,
            max: last,
            year,
            valueText: `${year} год, ${selected}`,
            onSelect: setYear,
          })}
          style={{ left, width: right - left }}
        />
      </div>
    </>
  )
}

export function SeriesDetail({
  indicator,
  onClose,
}: {
  indicator: Indicator
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const title = useId()
  const copy = indicatorCopy(indicator)
  const channel = INDICATOR_CHANNEL[indicator.id]
  const years = kazYears(indicator.id)
  const sign = indicator.sign.p1
  const refs: Pick<Source, 'cite' | 'url'>[] = indicator.refs.map(source)
  if (indicator.source === 'wb')
    refs.unshift({
      cite: 'Всемирный банк · ' + indicator.code,
      url: `https://data.worldbank.org/indicator/${indicator.code}?locations=KZ`,
    })

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      className="ocp-dialog series-detail"
      data-channel={channel}
      ref={ref}
      aria-labelledby={title}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
      onClose={(event) => {
        // Strict Mode can queue a close event before opening the dialog again.
        if (!event.currentTarget.open) onClose()
      }}
    >
      <div>
        <header>
          <span aria-hidden>
            <ChannelMark channel={channel} />
          </span>
          {CHANNEL_NAME[channel]} · Казахстан
          <button type="button" aria-label="Закрыть" onClick={() => ref.current?.close()}>
            ×
          </button>
        </header>
        <h3 className="display" id={title}>
          {copy.title}
        </h3>
        {years.length ? (
          <>
            <Timeline key={indicator.id} indicator={indicator} years={years} />
            <p className="sd-hypothesis">
              {sign === null ? (
                'Гипотезы о направлении связи с ценой нефти нет.'
              ) : (
                <>Гипотеза при росте Brent · {sign > 0 ? '↑ рост' : '↓ снижение'}</>
              )}
            </p>
          </>
        ) : (
          <p className="sd-hypothesis">Пока нет данных по годам для расчёта</p>
        )}
        <p>{copy.note}</p>
        {copy.study && (
          <>
            <h4>Что изучали авторы исследования</h4>
            <p>{copy.study}</p>
          </>
        )}
        <footer>
          {indicator.source === 'taldau' && (
            <span>Бюро национальной статистики · Талдау {indicator.code}</span>
          )}
          {refs.map(({ cite, url }) =>
            url ? (
              <a className="link" key={cite} href={url} target="_blank" rel="noreferrer">
                {cite} ↗
              </a>
            ) : (
              <span key={cite}>{cite}</span>
            ),
          )}
        </footer>
        <ScrollHint />
      </div>
    </dialog>
  )
}
