import { useCallback, useEffect, useRef, useState } from 'react'

const LINE = { wide: 0.55, narrow: 0.8 }
export const NARROW_QUERY = '(max-width: 900px)'

/** Keep the last step whose top crossed the reading line, including jumps directly to tables. */
export function useActiveStep(count: number) {
  const nodes = useRef<({ node: HTMLElement; splitInLandscape: boolean } | null)[]>([])
  const [active, setActive] = useState(-1)

  useEffect(() => {
    const media = matchMedia(NARROW_QUERY)
    const landscape = matchMedia('(orientation: landscape)')
    let frame = 0
    const measure = () => {
      frame = 0
      const height = window.innerHeight
      let lo = 0
      let hi = count
      while (lo < hi) {
        const mid = (lo + hi) >>> 1
        const step = nodes.current[mid]
        // Some graphics still sit beside their text in a narrow landscape viewport.
        const stacked = media.matches && !(step?.splitInLandscape && landscape.matches)
        const line = height * (stacked ? LINE.narrow : LINE.wide)
        if (step && step.node.getBoundingClientRect().top <= line) lo = mid + 1
        else hi = mid
      }
      setActive(lo - 1)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    const resize = new ResizeObserver(schedule)
    resize.observe(document.body)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    measure()
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      resize.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [count])

  const register = useCallback(
    (index: number, splitInLandscape = false) =>
      (node: HTMLElement | null) => {
        nodes.current[index] = node ? { node, splitInLandscape } : null
      },
    [],
  )

  return [active, register] as const
}
