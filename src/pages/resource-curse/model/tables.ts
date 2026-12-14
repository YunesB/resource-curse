import {
  CARD_INDICATORS,
  CHANNEL_NAME,
  COUNTRIES,
  GOVERNANCE_PAIRS,
  INDICATOR_CHANNEL,
  METHODS,
  OIL_POINTS,
  RANGES,
  methodLink,
  source,
  type ChannelId,
  type Link,
} from '@/entities/resource-curse'
import { formatChange, formatNumber, formatSigned } from '@/shared/lib/format'
import type { ChartTableData } from '@/shared/ui/chart'
import { COVERAGE_ROWS } from '@/widgets/data-coverage'
import { SHIFT_ROWS } from '@/widgets/link-shift'

/* The data behind each graphic of the story, as a table under it. */

const SERIES = { href: '/data/resource-curse-series.csv', label: 'ряды по годам' }
const BRENT = { href: '/data/resource-curse-brent.csv', label: 'Brent' }
const SOURCES_CSV = { href: '/data/resource-curse-sources.csv', label: 'источники' }

const CHANNELS: ChannelId[] = ['economy', 'tax', 'institutions']
const BY_CHANNEL = CHANNELS.flatMap((c) =>
  CARD_INDICATORS.filter((i) => INDICATOR_CHANNEL[i.id] === c),
)

const LEVEL = { strong: 'сильная', moderate: 'умеренная', weak: 'слабая' }

function linkCell(link: Link) {
  if (link.r === null) return link.points.length ? `мало лет: ${link.points.length}` : 'нет ряда'
  const word = link.aligned! < 0 ? 'против ожидаемого' : LEVEL[link.strength!]
  return `${formatSigned(link.r)} · ${word}`
}

const SIGN = (sign: number | null) => (sign === null ? '—' : sign > 0 ? '↑ растёт' : '↓ падает')

export const OIL_TABLE: ChartTableData = {
  caption: 'Brent и курс тенге по годам',
  columns: [
    { label: 'Год' },
    { label: 'Brent, $ за баррель', numeric: true },
    { label: 'Тенге за доллар', numeric: true },
  ],
  rows: OIL_POINTS.map((p) => [p.year, formatNumber(p.brent, 1), formatNumber(p.kzt, 1)]),
  files: [BRENT, SERIES],
}

export const BOARD_TABLE: ChartTableData = {
  caption: '15 показателей и как они должны двигаться с нефтью',
  columns: [
    { label: 'Показатель' },
    { label: 'Путь' },
    { label: 'С нефтью, 2006–2016' },
    { label: 'С нефтью, 2016–2025' },
    { label: 'Работы', wrap: true },
  ],
  rows: BY_CHANNEL.map((ind) => [
    ind.label,
    CHANNEL_NAME[INDICATOR_CHANNEL[ind.id]],
    SIGN(ind.sign.p1),
    SIGN(ind.sign.p2),
    ind.refs.map((id) => source(id).cite).join(', ') || '—',
  ]),
  files: [SOURCES_CSV],
}

const change = (d: number | undefined) => (d === undefined ? '—' : formatChange(Math.exp(d) - 1))

export const READ_TABLE: ChartTableData = {
  caption: 'Brent и курс тенге: уровни и изменения за год',
  columns: [
    { label: 'Год' },
    { label: 'Brent, $', numeric: true },
    { label: 'Тенге за $', numeric: true },
    { label: 'Brent за год', numeric: true },
    { label: 'Курс за год', numeric: true },
  ],
  rows: OIL_POINTS.map((p) => [
    p.year,
    formatNumber(p.brent, 1),
    formatNumber(p.kzt, 1),
    change(p.dBrent),
    change(p.dKzt),
  ]),
  files: [BRENT, SERIES],
}

export const METHOD_TABLE: ChartTableData = {
  caption: 'Связь с нефтью при четырёх способах счёта',
  columns: [
    { label: 'Показатель' },
    ...METHODS.map((m) => ({ label: `${m.how[0].toUpperCase()}${m.how.slice(1)}, ${m.years}` })),
  ],
  rows: BY_CHANNEL.map((ind) => [
    ind.label,
    ...METHODS.map((m) => linkCell(methodLink(ind.id, m.id))),
  ]),
  files: [SERIES, BRENT],
}

const [b1, b2] = RANGES.p1.changes
const [a1, a2] = RANGES.p2.changes

export const SHIFT_TABLE: ChartTableData = {
  caption: 'Связь на изменениях за год до и после 2016 года, r в ожидаемую сторону',
  columns: [
    { label: 'Показатель' },
    { label: `${b1}–${b2}`, numeric: true },
    { label: `${a1}–${a2}`, numeric: true },
    { label: 'Сдвиг', numeric: true },
  ],
  rows: SHIFT_ROWS.map((row) => [
    row.ind.label,
    formatSigned(row.before.aligned!),
    formatSigned(row.after.aligned!),
    formatSigned(row.after.aligned! - row.before.aligned!),
  ]),
  files: [SERIES, BRENT],
}

const WGI = GOVERNANCE_PAIRS.flatMap((p) => p.indicators)
const LATEST = Math.max(...Object.keys(WGI[0].series.KAZ).map(Number))
const WGI_YEARS = [2006, 2016, LATEST]

export const GOVERNANCE_TABLE: ChartTableData = {
  caption: `Индикаторы госуправления, ${WGI_YEARS.join(', ')}; 0 — среднее по миру`,
  columns: [
    { label: 'Индикатор' },
    { label: 'Страна' },
    ...WGI_YEARS.map((y) => ({ label: String(y), numeric: true })),
  ],
  rows: WGI.flatMap((ind) =>
    Object.keys(COUNTRIES).map((geo) => [
      ind.label,
      COUNTRIES[geo],
      ...WGI_YEARS.map((y) => {
        const v = ind.series[geo]?.[y]
        return v == null ? '—' : formatSigned(v)
      }),
    ]),
  ),
  files: [SERIES],
}

export const COVERAGE_TABLE: ChartTableData = {
  caption: 'Какие годы есть у каждого ряда',
  columns: [{ label: 'Ряд' }, { label: 'Лет', numeric: true }, { label: 'Годы' }],
  rows: COVERAGE_ROWS.map((row) => [
    row.label,
    row.missing ? '—' : row.years.length,
    row.missing ?? `${row.years[0]}–${row.years[row.years.length - 1]}`,
  ]),
  files: [SERIES, BRENT],
}
