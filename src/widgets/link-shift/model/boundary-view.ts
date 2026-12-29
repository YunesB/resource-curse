import { createContext, type Dispatch, type SetStateAction } from 'react'
import type { Boundary } from './boundaries'

// The choice belongs to the chapter, since the reader may go back to the
// previous list and return to this comparison without leaving the chapter.
export const BoundaryView = createContext<[Boundary, Dispatch<SetStateAction<Boundary>>] | null>(
  null,
)
