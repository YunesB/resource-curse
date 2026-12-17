import { KZT_LINKS, linkOf, type Link } from '../../../entities/resource-curse/model/data.ts'
import type { OilChartState } from './states.ts'

/** Chapter 4 uses all observed levels, including 2016 in both periods.
 * Omitting a change removes its pair only, never a year of underlying data. */
export function readingSample(state: OilChartState, omittedYear?: number): Link | null {
  if (state === 'pair' || state === 'scatter') return null
  const mode = state.startsWith('changes-') ? 'changes' : 'levels'
  const period = state === 'p1' || state === 'changes-p1' ? 'p1' : 'p2'
  return omittedYear === undefined
    ? KZT_LINKS[mode][period]
    : linkOf('kzt', mode, period, omittedYear)
}
