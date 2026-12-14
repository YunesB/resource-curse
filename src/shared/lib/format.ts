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
