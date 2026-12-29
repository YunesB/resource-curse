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
  KZT_LINKS,
  METHODS,
  OIL_POINTS,
  RANGES,
  methodLink,
  rateLink,
  shiftLabel,
  splitLinks,
  RULE,
  withoutEachYear,
  source,
  type Link,
  type PeriodId,
} from '@/entities/resource-curse'
import finance from '@/shared/data/finance.json'
import { formatChange, formatLogChange, formatNumber, formatSigned } from '@/shared/lib/format'
import type { ChartTableData } from '@/shared/ui/chart'
import { COVERAGE_ROWS } from '@/widgets/data-coverage'
import { indicatorCopy } from '@/widgets/indicator-atlas'
import { methodLabel } from '@/widgets/indicator-board/model/method-view'
import {
  BOUNDARIES,
  CANDIDATES,
  COMMON_INDICATORS,
  MEMBERSHIP,
  SHIFT_GROUPS,
  type Boundary,
  SHIFT_ROWS,
} from '@/widgets/link-shift'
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
    { label: 'Группа' },
    { label: 'Единица' },
    { label: 'Изменение' },
    { label: 'Гипотеза при росте Brent' },
    { label: 'Что важно знать', wrap: true },
    { label: 'Работы', wrap: true },
  ],
  rows: BY_CHANNEL.map((ind) => {
    const { title, note, study } = indicatorCopy(ind)
    return [
      title,
      CHANNEL_NAME[INDICATOR_CHANNEL[ind.id]],
      ind.id === 'kzt' ? '₸ за доллар' : (ind.unit ?? '—'),
      ind.transform === 'dlog' ? 'ln(xₜ / xₜ₋₁)' : ind.transform === 'diff' ? 'xₜ − xₜ₋₁' : '—',
      ind.signSupport === 'indirect'
        ? SIGN(ind.sign.p1)
        : ind.signSupport === 'planned'
          ? 'нет данных по годам'
          : 'без гипотезы',
      [note, study].filter(Boolean).join(' ') || '—',
      ind.refs.map((id) => source(id).cite).join(', ') || '—',
    ]
  }),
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

// Keep both quantities on one phone screen and use the exact points of the active plot.
export function perPersonTable(sample: Link): ChartTableData {
  const changes = sample.mode === 'changes'
  return {
    caption: changes
      ? `Изменения цены нефти и ВВП на человека за год · ${pairYears(sample)}`
      : 'Цена нефти и ВВП на человека в текущих международных долларах',
    columns: [
      { label: 'Год' },
      { label: changes ? 'Цена Brent' : 'Баррель Brent, $', numeric: true },
      { label: 'ВВП на человека', numeric: true },
    ],
    rows: sample.points.map(({ year, x, y }) => [
      year,
      changes ? formatLogChange(x) : formatNumber(x, 2),
      changes ? formatLogChange(y) : formatNumber(y),
    ]),
    files: [BRENT, SERIES, PAIRS],
  }
}

export function courseTable(selected: PeriodId): ChartTableData {
  const periods: PeriodId[] = [selected, selected === 'p1' ? 'p2' : 'p1']
  return {
    caption: 'Нефть и курс доллара · три шага',
    columns: [
      { label: 'Период' },
      { label: '1. Цена и курс' },
      { label: '2. Без первой точки' },
      { label: '3. Изменения за год' },
    ],
    rows: periods.map((period) => [
      pairYears(KZT_LINKS.levels[period]),
      linkCell(KZT_LINKS.levels[period]),
      linkCell(methodLink('kzt', `levels-${period}`)),
      linkCell(methodLink('kzt', `changes-${period}`)),
    ]),
    files: [BRENT, SERIES, RESULTS, PAIRS],
  }
}

export const METHOD_TABLE: ChartTableData = {
  caption: 'Все 15 показателей · два способа расчёта',
  columns: [
    { label: 'Показатель' },
    ...METHODS.map((m) => ({
      label: `${m.mode === 'levels' ? 'Значения' : 'Изменения'} · ${m.years}`,
      wrap: true,
    })),
  ],
  rows: BY_CHANNEL.map((ind) => [
    methodLabel(ind),
    ...METHODS.map((m) => {
      const value = linkCell(methodLink(ind.id, m.id))
      if (ind.id === 'growth') {
        const label =
          m.mode === 'levels'
            ? 'Цена нефти и темп роста ВВП'
            : 'Изменение цены и разница темпов роста ВВП'
        return label + ' · ' + value
      }
      return value
    }),
  ]),
  files: [RESULTS, PAIRS, METADATA],
}

const [b1, b2] = RANGES.p1.changes
const [a1, a2] = RANGES.p2.changes

const cut = BOUNDARIES.at(-1)!.year
const eligible = [...SHIFT_GROUPS.lower, ...SHIFT_GROUPS.same, ...SHIFT_GROUPS.higher]

function yearsAvailable(link: Link) {
  return link.points.length
    ? `${pairYears(link)} · лет с данными — ${link.points.length}`
    : 'Нет данных'
}

export const SAMPLE_TABLE: ChartTableData = {
  caption: 'Для каких показателей можно сравнить два периода',
  columns: [
    { label: 'Показатель' },
    { label: 'Первый период', wrap: true },
    { label: 'Второй период', wrap: true },
    { label: 'Входит в сравнение', wrap: true },
  ],
  rows: CANDIDATES.map(({ ind, before, after }) => [
    ind.id === 'cpi' || ind.id === 'pit' ? indicatorCopy(ind).title : shiftLabel(ind),
    yearsAvailable(before),
    yearsAvailable(after),
    SHIFT_ROWS.some((row) => row.ind === ind)
      ? 'Да'
      : before.points.length
        ? 'Нет, в первом периоде слишком мало лет'
        : 'Нет годовых данных',
  ]),
  files: [PAIRS, SERIES],
}

export const LISTS_TABLE: ChartTableData = {
  caption: 'Кто входит в каждую из трёх восьмёрок',
  columns: [
    { label: 'Показатель' },
    { label: 'Два способа. Категория сменилась?', wrap: true },
    { label: 'Два периода. Связь ослабла?', wrap: true },
    { label: 'Семь дат. Хватает данных?', wrap: true },
  ],
  rows: MEMBERSHIP.map(({ ind, method, weaker, eligible }) => [
    ind.id === 'cpi' ? indicatorCopy(ind).title : shiftLabel(ind),
    method ? 'Да' : 'Нет',
    weaker === null ? 'Мало лет' : weaker ? 'Да' : 'Нет',
    eligible ? 'Да' : 'Нет',
  ]),
  files: [RESULTS, { href: '/data/resource-curse-boundaries.csv', label: 'все разбиения' }],
}

export const COMMON_TABLE: ChartTableData = {
  caption: `Какие показатели остаются при всех ${BOUNDARIES.length} вариантах разделения`,
  columns: [
    { label: 'Показатель' },
    { label: `При границе в ${b2}-м`, wrap: true },
    { label: `Если второй период начнётся в ${cut + 1}-м`, wrap: true },
    { label: 'Входит в общий список', wrap: true },
  ],
  rows: eligible.map(({ ind, before, after }) => [
    shiftLabel(ind),
    after.magnitude < before.magnitude ? 'Связь ослабла' : 'Связь усилилась',
    yearsAvailable(splitLinks(ind.id, cut).after),
    COMMON_INDICATORS.includes(ind)
      ? 'Да, хватает лет во всех вариантах'
      : `Нет, нужно хотя бы ${RULE.minYears} лет`,
  ]),
  files: [{ href: '/data/resource-curse-boundaries.csv', label: 'все разбиения' }, PAIRS],
}

export const SHIFT_TABLE: ChartTableData = {
  caption: `Все ${eligible.length} показателей · Изменения за год по ${b2}-й и после`,
  columns: [
    { label: 'Показатель' },
    { label: `По ${b2} год включительно`, wrap: true },
    { label: `С ${a1} года`, wrap: true },
    { label: 'Как изменилась сила связи', wrap: true },
  ],
  rows: eligible.map((row) => [
    shiftLabel(row.ind),
    linkCell(row.before),
    linkCell(row.after),
    row.after.magnitude === row.before.magnitude
      ? 'Без изменений'
      : row.after.magnitude < row.before.magnitude
        ? row.before.strength === row.after.strength
          ? 'Ослабла, но осталась сильной'
          : 'Перешла в более слабую категорию'
        : row.before.r * row.after.r < 0
          ? 'Усилилась и сменила направление'
          : 'Усилилась',
  ]),
  files: [RESULTS, PAIRS, { href: '/data/resource-curse-boundaries.csv', label: 'границы' }],
}

// The eight-row table uses the same order as the preceding list. Include both
// coefficients so a reader can verify the selected split without leaving it.
export function splitTable(boundary: Boundary): ChartTableData {
  const { year, weaker } = boundary
  return {
    caption: `Граница в ${year}-м · Связь ослабла у ${weaker.length} из ${COMMON_INDICATORS.length}`,
    columns: [
      { label: 'Показатель' },
      { label: `${b1}–${year}`, wrap: true },
      { label: `${year + 1}–${a2}`, wrap: true },
      { label: 'Связь с нефтью', wrap: true },
    ],
    rows: eligible
      .filter(({ ind }) => COMMON_INDICATORS.includes(ind))
      .map(({ ind }) => {
        const { before, after } = splitLinks(ind.id, year)
        return [
          shiftLabel(ind),
          linkCell(before),
          linkCell(after),
          weaker.includes(ind)
            ? before.strength === after.strength
              ? 'Ослабла в той же категории'
              : 'Перешла в более слабую категорию'
            : 'Усилилась',
        ]
      }),
    files: [{ href: '/data/resource-curse-boundaries.csv', label: 'все разбиения' }, PAIRS],
  }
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
    weaker.map(shiftLabel).join(' · ') || '—',
  ]),
  files: [{ href: '/data/resource-curse-boundaries.csv', label: 'все разбиения' }, PAIRS],
}

const alternatives: [string, Link, Link][] = [
  ['Рост реального ВВП, %', rateLink('growth', 'p1'), rateLink('growth', 'p2')],
  [
    'Изменение темпа роста ВВП, процентные пункты',
    methodLink('growth', 'changes-p1'),
    methodLink('growth', 'changes-p2'),
  ],
  ['Рост объёма экспорта, %', rateLink('exportGrowth', 'p1'), rateLink('exportGrowth', 'p2')],
  [
    'Изменение выручки от экспорта в долларах',
    methodLink('exp', 'changes-p1'),
    methodLink('exp', 'changes-p2'),
  ],
  [
    'ВВП в текущих долларах, Δ ln',
    methodLink('gdp', 'changes-p1'),
    methodLink('gdp', 'changes-p2'),
  ],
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
  caption: 'Выпуск, экспорт и другие показатели в сравнении с изменениями цены нефти',
  columns: SHIFT_TABLE.columns.slice(0, 3),
  rows: alternatives.map(([name, first, second]) => [name, linkCell(first), linkCell(second)]),
  files: [SERIES, RESULTS, PAIRS],
}

export const EXPORT_YEARS: ChartTableData = {
  caption: 'Когда цена нефти и выручка менялись в одну сторону?',
  columns: [
    { label: 'Год' },
    { label: 'Цена Brent', numeric: true },
    { label: 'Выручка', numeric: true },
    { label: 'Вместе' },
  ],
  rows: methodLink('exp', 'changes-p2').points.map(({ year, x, y }) => [
    year,
    formatLogChange(x),
    formatLogChange(y),
    x * y > 0 ? 'Да' : 'Нет',
  ]),
  files: [BRENT, SERIES, PAIRS],
}

export const EXPORT_COMPARISON: ChartTableData = {
  ...ALTERNATIVES_TABLE,
  caption: 'Экспорт · объём и выручка',
  rows: ALTERNATIVES_TABLE.rows.slice(2, 4),
}
export const GROWTH_COMPARISON: ChartTableData = {
  ...ALTERNATIVES_TABLE,
  caption: 'Производство · темп роста и его изменение',
  rows: ALTERNATIVES_TABLE.rows.slice(0, 2),
}

const WGI = GOVERNANCE_PAIRS.flatMap((p) => p.indicators)
export const GOVERNANCE_TABLE: ChartTableData = {
  caption: 'Оценки Всемирного банка (WGI 2026), 90%-е интервалы и число источников',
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
    ['Фонд · все расходы', ...years.map((y) => bn(fund[y].total_uses))],
    ['Из них переводы в бюджет', ...years.map((y) => bn(fund[y].transfers))],
    [
      'Остальные расходы без разбивки',
      ...years.map((y) => bn(fund[y].total_uses - fund[y].transfers)),
    ],
    ['Фонд · гарантированный трансферт', ...years.map((y) => bn(fund[y].guaranteed))],
    ['Фонд · целевые трансферты', ...years.map((y) => bn(fund[y].targeted))],
    ['Переводы по месяцам в сумме · Нацбанк', ...years.map((y) => bn(fund[y].monthly_sum))],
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
    ['Налоги консолидированного бюджета', ...years.map((y) => bn(consolidated[y].total_tax))],
    ['Из них нефтяные', ...years.map((y) => bn(consolidated[y].oil_tax))],
    ['Из них ненефтяные', ...years.map((y) => bn(consolidated[y].nonoil_tax))],
    [
      'Их доля в налогах',
      ...years.map((y) => formatNumber(consolidated[y].nonoil_share_pct, 1) + '%'),
    ],
    ['Их отношение к ВВП', ...years.map((y) => pct(consolidated[y].nonoil_gdp_pct))],
    ['Налоги государственного бюджета', bn(state[2023].tax_total), '—', bn(state[2025].tax_total)],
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
    { label: 'К 2006 году', numeric: true },
    { label: 'К прошлому году', numeric: true },
  ],
  rows: PER_PERSON.map(({ x, y, value }, index) => [
    x,
    formatNumber(value, 1),
    pct(y),
    PER_PERSON[index - 1]?.x === x - 1
      ? formatChange(value / PER_PERSON[index - 1].value - 1, 2)
      : '—',
  ]),
  files: [SERIES],
}

function coverageYears(values: number[]) {
  if (values.length > 1 && values.every((year, i) => year === values[0] + i))
    return `${values[0]}–${values.at(-1)}`
  return values.join(', ')
}

export const COVERAGE_TABLE: ChartTableData = {
  caption: 'За какие годы есть исходные значения',
  columns: [{ label: 'Показатель' }, { label: 'Лет', numeric: true }, { label: 'Годы' }],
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
  caption: 'Оба вида переводов Нацфонда по месяцам · млрд ₸',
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

export const OMISSIONS_TABLES = BY_CHANNEL.flatMap((ind) => {
  const original = methodLink(ind.id, 'changes-p2')
  if (original.r === null) return []
  const table: ChartTableData = {
    caption: ind.id === 'cpi' ? ind.label : shiftLabel(ind),
    columns: [{ label: 'Расчёт' }, { label: 'Связь с изменением цены нефти', wrap: true }],
    rows: [
      ['Все годы', linkCell(original)],
      ...withoutEachYear(ind.id, 'changes-p2').map(({ year, link }) => [
        `Без ${year}`,
        linkCell(link),
      ]),
    ],
    files: [{ href: '/data/resource-curse-omissions.csv', label: 'без одной пары' }, PAIRS],
  }
  return [{ id: ind.id, table }]
})
