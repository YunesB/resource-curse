import { useCallback, useEffect, useRef, useState } from 'react'

/** Where the reading line sits, as a share of the viewport height. Lower on phones: the graphic takes the top. */
const LINE = { wide: 0.55, narrow: 0.8 }
export const NARROW_QUERY = '(max-width: 900px)'

/**
 * Scrollytelling: which of the registered steps crosses the reading line.
 * Returns −1 until the reader reaches the first step.
 */
export function useActiveStep(count: number) {
  const nodes = useRef<(HTMLElement | null)[]>([])
  const [active, setActive] = useState(-1)

  useEffect(() => {
    const line = matchMedia(NARROW_QUERY).matches ? LINE.narrow : LINE.wide
    const top = Math.round(line * 100)
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(nodes.current.indexOf(entry.target as HTMLElement))
        }
      },
      { rootMargin: `-${top}% 0px -${99 - top}% 0px` },
    )
    for (const node of nodes.current.slice(0, count)) if (node) observer.observe(node)
    return () => observer.disconnect()
  }, [count])

  const register = useCallback(
    (index: number) => (node: HTMLElement | null) => {
      nodes.current[index] = node
    },
    [],
  )

  return [active, register] as const
}
