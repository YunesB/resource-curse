import { createContext } from 'react'
import type { Link } from '@/entities/resource-curse'
import type { OilChartState } from './states'

// The passage follows the selection behind the button, not a temporary hover.
export type ReadingView = { state: OilChartState; year: number; omitted?: number; link: Link }
export const ReadingView = createContext<((view: ReadingView | null) => void) | null>(null)
