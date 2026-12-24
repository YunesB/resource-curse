import {
  BY_CHANNEL,
  CHANNEL_NAME,
  COUNTRIES,
  GOVERNANCE_PAIRS,
  GOVERNANCE_YEARS,
  formatAgreement,
  formatReason,
  pairYears,
  linkDirection,
  STRENGTH_LABEL,
  INDICATOR_CHANNEL,
  METHODS,
  OIL_POINTS,
  RANGES,
  methodLink,
  rateLink,
  shortLabel,
  withoutEachYear,
  source,
  type Link,
} from '@/entities/resource-curse'
import finance from '@/shared/data/finance.json'
import { formatChange, formatLogChange, formatNumber, formatSigned } from '@/shared/lib/format'
import type { ChartTableData } from '@/shared/ui/chart'
import { COVERAGE_ROWS } from '@/widgets/data-coverage'
import { BOUNDARIES, COMMON_INDICATORS, SHIFT_ROWS } from '@/widgets/link-shift'
import { SHOCK_KEYS, SHOCK_POINTS, type ShockKey } from '@/widgets/oil-chart'
import { FUND_YEARS as years, MONTHS, MONTHLY_TRANSFERS, transferAmount } from './finance'
import { PER_PERSON } from './chapters'

const SERIES = { href: '/data/resource-curse-series.csv', label: 'ряды по годам' }
const BRENT = { href: '/data/resource-curse-brent.csv', label: 'Brent' }
const SOURCES_CSV = { href: '/data/resource-curse-sources.csv', label: 'источники' }

const RESULTS = { href: '/data/resource-curse-results.csv', label: 'коэффициенты' }
const PAIRS = { href: '/data/resource-curse-pairs.csv', label: 'пары' }
const FINANCE = { href: '/data/resource-curse-finance.csv', label: 'бюджет и фонд' }
const MONTHLY = { href: '/data/resource-curse-monthly.csv', label: 'месяцы' }
const WGI_CSV = { href: '/data/resource-curse-wgi.csv', label: 'интервалы WGI' }
const METADATA = { href: '/data/resource-curse-indicators.csv', label: 'словарь' }

function linkCell(link: Link) {
  if (link.r === null) return `${formatReason(link)} · ${pairYears(link)}`
  const agreement = link.agreement ? ` · ${formatAgreement(link)}` : ''
  return `${STRENGTH_LABEL[link.strength]}, ${linkDirection(link)} · ${pairYears(link)} · ${formatSigned(link.r, 3)}${agreement}`
}

const SIGN = (sign: number | null) => (sign === null ? '—' : sign > 0 ? '↑ растёт' : '↓ падает')

export const OIL_TABLE: ChartTableData = {
  caption: 'Brent и курс тенге по годам',
  columns: [
    { label: 'Год' },
    { label: 'Brent, $ за баррель', numeric: true },
    { label: 'Тенге за доллар', numeric: true },
  ],
  rows: OIL_POINTS.map((p) => [p.year, formatNumber(p.brent, 2), formatNumber(p.kzt, 2)]),
  files: [BRENT, SERIES, FINANCE],
}

const SHOCK_LABEL: Record<ShockKey, string> = {
  brent: 'Цена Brent',
  exp: 'Экспорт товаров и услуг, текущие $',
  gdp: 'ВВП, текущие $',
  realgdp: 'Реальный ВВП',
}

export const SHOCK_TABLE: ChartTableData = {
  caption: 'Индексы за 2014–2016 годы (2014 = 100)',
  columns: [
    { label: 'Показатель', wrap: true },
    ...SHOCK_POINTS.map(({ year }) => ({ label: String(year), numeric: true })),
    { label: 'За два года', numeric: true },
  ],
  rows: SHOCK_KEYS.map((key) => [
    SHOCK_LABEL[key],
    ...SHOCK_POINTS.map((p) => formatNumber(p[key], 1)),
    formatChange(SHOCK_POINTS.at(-1)![key] / 100 - 1),
  ]),
  files: [BRENT, SERIES],
}

export const BOARD_TABLE: ChartTableData = {
  caption: 'Показатели, гипотезы и единицы',
  columns: [
    { label: 'Показатель' },
    { label: 'Путь' },
    { label: 'Единица' },
    { label: 'Изменение' },
    { label: 'Гипотеза при росте Brent' },
    { label: 'Ограничения', wrap: true },
    { label: 'Работы', wrap: true },
  ],
  rows: BY_CHANNEL.map((ind) => [
    ind.label,
    CHANNEL_NAME[INDICATOR_CHANNEL[ind.id]],
    ind.id === 'kzt' ? 'KZT/USD' : (ind.unit ?? '—'),
    ind.transform === 'dlog' ? 'ln(xₜ / xₜ₋₁)' : ind.transform === 'diff' ? 'xₜ − xₜ₋₁' : '—',
    ind.signSupport === 'indirect'
      ? SIGN(ind.sign.p1)
      : ind.signSupport === 'planned'
        ? 'нет ряда'
        : 'без гипотезы',
    ind.note ?? '—',
    ind.refs.map((id) => source(id).cite).join(', ') || '—',
  ]),
  files: [SERIES, METADATA, SOURCES_CSV],
}

export const READ_TABLE: ChartTableData = {
  caption: 'Brent и курс тенге: уровни и изменения за год',
  columns: [
    { label: 'Год' },
    { label: 'Brent, $', numeric: true },
    { label: 'Тенге за $', numeric: true },
    { label: 'Brent за год', numeric: true },
    { label: 'Курс за год', numeric: true },
    { label: 'Δ ln Brent', numeric: true },
    { label: 'Δ ln курса', numeric: true },
  ],
  rows: OIL_POINTS.map((p) => [
    p.year,
    formatNumber(p.brent, 1),
    formatNumber(p.kzt, 1),
    formatLogChange(p.dBrent),
    formatLogChange(p.dKzt),
    p.dBrent === undefined ? '—' : formatSigned(p.dBrent, 4),
    p.dKzt === undefined ? '—' : formatSigned(p.dKzt, 4),
  ]),
  files: [BRENT, SERIES, RESULTS, PAIRS],
}

export const METHOD_TABLE: ChartTableData = {
  caption: 'Связь с нефтью при двух способах сравнения',
  columns: [
    { label: 'Показатель' },
    ...METHODS.map((m) => ({
      label: `${m.how[0].toUpperCase()}${m.how.slice(1)}, ${m.years}`,
      wrap: true,
    })),
  ],
  rows: BY_CHANNEL.map((ind) => [
    ind.label,
    ...METHODS.map((m) => linkCell(methodLink(ind.id, m.id))),
  ]),
  files: [RESULTS, PAIRS, METADATA],
}

const [b1, b2] = RANGES.p1.changes
const [a1, a2] = RANGES.p2.changes

export const SHIFT_TABLE: ChartTableData = {
  caption: 'Годовые изменения до и после 2016 года',
  columns: [
    { label: 'Показатель' },
    { label: `${b1}–${b2}`, wrap: true },
    { label: `${a1}–${a2}`, wrap: true },
    { label: 'Как изменилась сила связи', wrap: true },
  ],
  rows: SHIFT_ROWS.map((row) => [
    ['growth', 'infl'].includes(row.ind.id) ? shortLabel(row.ind, 'changes') : row.ind.label,
    linkCell(row.before),
    linkCell(row.after),
    row.after.magnitude === row.before.magnitude
      ? 'Без изменений'
      : row.after.magnitude < row.before.magnitude
        ? 'Слабее'
        : 'Сильнее',
  ]),
  files: [RESULTS, PAIRS, { href: '/data/resource-curse-boundaries.csv', label: 'границы' }],
}

export const BOUNDARY_TABLE: ChartTableData = {
  caption: 'Как меняется результат при выборе другого года разделения',
  columns: [
    { label: 'Периоды' },
    { label: 'Связь ослабла', wrap: true },
    { label: 'У каких показателей', wrap: true },
  ],
  rows: BOUNDARIES.map(({ year, weaker }) => [
    `${b1}–${year} / ${year + 1}–${a2}`,
    `${weaker.length} из ${COMMON_INDICATORS.length}`,
    weaker.map((ind) => shortLabel(ind, 'changes')).join(' · ') || '—',
  ]),
  files: [{ href: '/data/resource-curse-boundaries.csv', label: 'все разбиения' }, PAIRS],
}

const alternatives: [string, Link, Link][] = [
  ['Рост реального ВВП, %', rateLink('growth', 'p1'), rateLink('growth', 'p2')],
  ['Реальный рост экспорта, %', rateLink('exportGrowth', 'p1'), rateLink('exportGrowth', 'p2')],
  ['Реальный ВВП, Δ ln', methodLink('realgdp', 'changes-p1'), methodLink('realgdp', 'changes-p2')],
  [
    'Реальный ВВП на душу по ППС, Δ ln',
    methodLink('realpc', 'changes-p1'),
    methodLink('realpc', 'changes-p2'),
  ],
  [
    'Реальная добавленная стоимость обработки, Δ ln',
    methodLink('realmanuf', 'changes-p1'),
    methodLink('realmanuf', 'changes-p2'),
  ],
  [
    'Резервы без золота, Δ ln',
    methodLink('nonGold', 'changes-p1'),
    methodLink('nonGold', 'changes-p2'),
  ],
]
export const ALTERNATIVES_TABLE: ChartTableData = {
  caption: 'Дополнительные сравнения с изменениями Brent',
  columns: SHIFT_TABLE.columns.slice(0, 3),
  rows: alternatives.map(([name, first, second]) => [name, linkCell(first), linkCell(second)]),
  files: [SERIES, RESULTS, PAIRS],
}

const WGI = GOVERNANCE_PAIRS.flatMap((p) => p.indicators)
export const GOVERNANCE_TABLE: ChartTableData = {
  caption: 'WGI 2026 · оценка EST, 90%-й интервал и число источников',
  columns: [
    { label: 'Индикатор' },
    { label: 'Страна' },
    ...GOVERNANCE_YEARS.map((y) => ({ label: String(y) })),
  ],
  rows: WGI.flatMap((ind) =>
    Object.keys(COUNTRIES).map((geo) => [
      ind.label,
      COUNTRIES[geo],
      ...GOVERNANCE_YEARS.map((y) => {
        const { lower, upper, sources } = ind.intervals![geo][y]
        return `${formatSigned(ind.series[geo][y], 3)} [${formatSigned(lower, 3)} … ${formatSigned(upper, 3)}] · ${sources}`
      }),
    ]),
  ),
  files: [WGI_CSV],
}

const { fund, revenue, balance, consolidated, state } = finance
const bn = (value: number) => formatNumber(value, 1)
const pct = (value: number) => `${formatNumber(value, 2)}%`

export const FISCAL_TABLE: ChartTableData = {
  caption: 'Бюджет и Нацфонд · млрд ₸ и доли',
  columns: [{ label: 'Показатель' }, ...years.map((y) => ({ label: String(y), numeric: true }))],
  rows: [
    ['Фонд · на начало года', ...years.map((y) => bn(fund[y].opening))],
    ['Фонд · поступления без инвестдохода', ...years.map((y) => bn(fund[y].inflows))],
    ['Из них прямые налоги нефтяного сектора', ...years.map((y) => bn(fund[y].direct_oil_taxes))],
    ['Фонд · инвестиционный доход', ...years.map((y) => bn(fund[y].investment_income))],
    ['В инвестдоходе · курсовая разница', ...years.map((y) => bn(fund[y].fx_in_investment))],
    [
      'Фонд · прочие корректировки',
      ...years.map((y) => formatNumber(fund[y].other_adjustments, 3)),
    ],
    ['Фонд · использование', ...years.map((y) => bn(fund[y].total_uses))],
    ['Фонд · гарантированный трансферт', ...years.map((y) => bn(fund[y].guaranteed))],
    ['Фонд · целевые трансферты', ...years.map((y) => bn(fund[y].targeted))],
    ['Фонд · сумма трансфертов', ...years.map((y) => bn(fund[y].transfers))],
    ['Фонд · сумма по месяцам НБК', ...years.map((y) => bn(fund[y].monthly_sum))],
    ['Фонд · на конец года', ...years.map((y) => bn(fund[y].closing))],
    ['Фонд · изменение остатка', ...years.map((y) => bn(fund[y].balance_change))],
    [
      'Республиканский · доходы',
      '—',
      bn(revenue[2024].revenue_incl_transfers),
      bn(revenue[2025].revenue_incl_transfers),
    ],
    [
      'Республиканский · все трансферты',
      '—',
      bn(revenue[2024].all_transfers),
      bn(revenue[2025].all_transfers),
    ],
    [
      'Республиканский · доля Нацфонда',
      '—',
      pct(revenue[2024].fund_share_pct),
      pct(revenue[2025].fund_share_pct),
    ],
    ['Республиканский · дефицит', ...years.map((y) => bn(-balance[y].overall_balance))],
    [
      'Пошлина на сырую нефть',
      bn(state[2023].crude_export_duty),
      '—',
      bn(state[2025].crude_export_duty),
    ],
    ['Республиканский · ненефтяной дефицит', ...years.map((y) => bn(-balance[y].non_oil_balance))],
    [
      'Ненефтяной дефицит к ВВП',
      ...years.map((y) => formatNumber(-balance[y].non_oil_balance_pct_gdp, 1) + '%'),
    ],
    ['ВВП в отчёте ВАП', ...years.map((y) => bn(balance[y].gdp))],
    ['Консолидированный · налоги', ...years.map((y) => bn(consolidated[y].total_tax))],
    ['Из них ненефтяные', ...years.map((y) => bn(consolidated[y].nonoil_tax))],
    [
      'Их доля в налогах',
      ...years.map((y) => formatNumber(consolidated[y].nonoil_share_pct, 1) + '%'),
    ],
    ['Их отношение к ВВП', ...years.map((y) => pct(consolidated[y].nonoil_gdp_pct))],
    ['Государственный · налоги', bn(state[2023].tax_total), '—', bn(state[2025].tax_total)],
    ['Государственный · ИПН', bn(state[2023].pit), '—', bn(state[2025].pit)],
    [
      'Государственный · доля ИПН в налогах',
      pct(state[2023].pit_share_pct),
      '—',
      pct(state[2025].pit_share_pct),
    ],
  ],
  files: [FINANCE, MONTHLY],
}

export const GROWTH_TABLE: ChartTableData = {
  caption: 'Реальный ВВП на человека в Казахстане',
  columns: [
    { label: 'Год' },
    { label: 'В международных долларах 2021 года', numeric: true },
    { label: 'Рост с 2006 года', numeric: true },
  ],
  rows: PER_PERSON.map(({ x, y, value }) => [x, formatNumber(value, 1), pct(y)]),
  files: [SERIES],
}

function coverageYears(values: number[]) {
  if (values.length > 1 && values.every((year, i) => year === values[0] + i))
    return `${values[0]}–${values.at(-1)}`
  return values.join(', ')
}

export const COVERAGE_TABLE: ChartTableData = {
  caption: 'Какие годы есть у каждого ряда',
  columns: [{ label: 'Ряд' }, { label: 'Лет', numeric: true }, { label: 'Годы' }],
  rows: COVERAGE_ROWS.map((row) => [
    row.label,
    row.missing ? '—' : row.years.length,
    row.missing ?? coverageYears(row.years),
  ]),
  files: [
    SERIES,
    BRENT,
    FINANCE,
    MONTHLY,
    { href: '/data/resource-curse-omissions.csv', label: 'без одной пары' },
  ],
}

export const MONTHLY_TABLE: ChartTableData = {
  caption: 'Переводы Нацфонда по месяцам · млрд ₸',
  columns: [
    { label: 'Месяц' },
    ...MONTHLY_TRANSFERS.map((row) => ({ label: String(row.year), numeric: true })),
  ],
  rows: [
    ...MONTHS.map((name, i) => [
      name,
      ...MONTHLY_TRANSFERS.map((row) => transferAmount(row.values[i])),
    ]),
    ['Сумма месяцев', ...MONTHLY_TRANSFERS.map((row) => transferAmount(row.total))],
    [
      'Годовой отчёт',
      ...MONTHLY_TRANSFERS.map((row) =>
        row.reportedTotal === undefined ? '—' : transferAmount(row.reportedTotal),
      ),
    ],
  ],
  files: [MONTHLY, FINANCE],
}

export const OMISSIONS_TABLE: ChartTableData = {
  caption: 'Что меняется, если пропустить один год · 2017–2025',
  columns: [
    { label: 'Показатель' },
    { label: 'Пропущенный год' },
    { label: 'Исходная связь', wrap: true },
    { label: 'Без этого изменения', wrap: true },
  ],
  rows: BY_CHANNEL.flatMap((ind) => {
    const original = methodLink(ind.id, 'changes-p2')
    if (original.r === null) return []
    return withoutEachYear(ind.id, 'changes-p2').map(({ year, link }) => [
      shortLabel(ind, 'changes'),
      year,
      linkCell(original),
      linkCell(link),
    ])
  }),
  files: [{ href: '/data/resource-curse-omissions.csv', label: 'без одной пары' }, PAIRS],
}
