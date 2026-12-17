import { kazSeries, oilPoint } from '../../../entities/resource-curse/model/data.ts'

export const SHOCK_KEYS = ['brent', 'exp', 'gdp', 'realgdp'] as const
export type ShockKey = (typeof SHOCK_KEYS)[number]
export type ShockPoint = { year: number } & Record<ShockKey, number>

const baseYear = 2014

/** All four series share the same base year. Round only when displaying a value. */
function level(key: ShockKey, year: number) {
  const value = key === 'brent' ? oilPoint(year).brent : kazSeries(key)[year]
  if (!Number.isFinite(value) || (year === baseYear && value === 0)) {
    throw new Error(`Cannot index ${key} in ${year}`)
  }
  return value
}

export const SHOCK_POINTS: ShockPoint[] = [baseYear, 2015, 2016].map((year) => {
  const index = (key: ShockKey) => (level(key, year) / level(key, baseYear)) * 100
  return {
    year,
    brent: index('brent'),
    exp: index('exp'),
    gdp: index('gdp'),
    realgdp: index('realgdp'),
  }
})
