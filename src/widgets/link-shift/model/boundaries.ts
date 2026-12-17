import { CARD_INDICATORS, splitLinks } from '../../../entities/resource-curse/model/data.ts'

const years = Array.from({ length: 7 }, (_, i) => 2013 + i)

// Keep the denominator fixed even when a shorter window drops below the sample minimum.
const common = CARD_INDICATORS.map((ind) => ({
  ind,
  splits: years.map((year) => splitLinks(ind.id, year)),
})).filter((row) => row.splits.every(({ before, after }) => before.r !== null && after.r !== null))

export const COMMON_INDICATORS = common.map((row) => row.ind)
export const BOUNDARIES = years.map((year, i) => ({
  year,
  weaker: common
    .filter(({ splits }) => {
      const { before, after } = splits[i]
      return before.magnitude! > after.magnitude!
    })
    .map((row) => row.ind),
}))
