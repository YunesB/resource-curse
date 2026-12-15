const integer = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })

export function formatInt(value: number) {
  return integer.format(Math.round(value))
}

export function formatTenge(value: number) {
  return `${formatInt(value)} ₸`
}

/** 443 315 → «443 тыс.» */
export function formatThousands(value: number) {
  return `${formatInt(value / 1000)} тыс.`
}

export function formatDecimal(value: number, digits = 1) {
  return value.toFixed(digits).replace('.', ',')
}

/** 0.718 → «72%» */
export function formatShare(value: number, digits = 0) {
  return `${formatDecimal(value * 100, digits)}%`
}

/** 0.043 → «+4,3%», −0.018 → «−1,8%» */
export function formatChange(value: number, digits = 1) {
  const sign = value > 0 ? '+' : value < 0 ? '−' : ''
  return `${sign}${formatDecimal(Math.abs(value) * 100, digits)}%`
}

/** Display a log return as an ordinary percentage in both chart tooltips and tables. */
export function formatLogChange(delta: number | undefined) {
  if (delta === undefined) return '—'
  const change = Math.expm1(delta)
  if (change !== 0 && Math.abs(change) < 0.0005) {
    return change < 0 ? 'снижение < 0,1%' : 'рост < 0,1%'
  }
  return formatChange(change)
}

const numberFormats = new Map<number, Intl.NumberFormat>()

/** Russian number with a true minus sign: −0,56; 1 234. */
export function formatNumber(value: number, digits = 0) {
  let format = numberFormats.get(digits)
  if (!format) {
    format = new Intl.NumberFormat('ru-RU', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    })
    numberFormats.set(digits, format)
  }
  return format.format(value).replace('-', '−')
}

/** +0,56 / −0,56 */
export function formatSigned(value: number, digits = 2) {
  return (value > 0 ? '+' : '') + formatNumber(value, digits)
}

/** Russian plural: plural(5, 'показатель', 'показателя', 'показателей') → «показателей». */
export function plural(n: number, one: string, few: string, many: string) {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}
