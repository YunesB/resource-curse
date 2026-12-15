import { useCallback, useEffect, useRef, useState } from 'react'

const LINE = { wide: 0.55, narrow: 0.8 }
export const NARROW_QUERY = '(max-width: 900px)'

/** Keep the last step whose top crossed the reading line, including jumps directly to tables. */
export function useActiveStep(count: number) {
  const nodes = useRef<(HTMLElement | null)[]>([])
  const [active, setActive] = useState(-1)

  useEffect(() => {
    const media = matchMedia(NARROW_QUERY)
    let frame = 0
    const measure = () => {
      frame = 0
      const line = window.innerHeight * (media.matches ? LINE.narrow : LINE.wide)
      let lo = 0
      let hi = count
      while (lo < hi) {
        const mid = (lo + hi) >>> 1
        const node = nodes.current[mid]
        if (node && node.getBoundingClientRect().top <= line) lo = mid + 1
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
    (index: number) => (node: HTMLElement | null) => {
      nodes.current[index] = node
    },
    [],
  )

  return [active, register] as const
}
