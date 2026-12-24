import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { readingPlace, readingPosition, scrollForPlace, stepAt, storyFraction } from './position'

// Back can reopen the original URL fragment long after the reader passed it.
// Keep the reading place on that history entry, even across a phone rotation.
function trackHistory(anchors: () => readonly number[]) {
  let frame = 0
  function remember(event: MouseEvent) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return
    if (!(event.target instanceof Element) || !event.target.closest('a[href^="#"], a[href^="/#"]'))
      return
    const place = readingPlace(window.scrollY, anchors())
    if (place || history.state?.storyPlace)
      history.replaceState({ ...history.state, storyPlace: place }, '')
  }
  function restore(event: PopStateEvent) {
    cancelAnimationFrame(frame)
    const place = event.state?.storyPlace
    if (!place) return
    frame = requestAnimationFrame(() => {
      const top = scrollForPlace(place, anchors())
      if (top !== null && Math.abs(window.scrollY - top) > 1)
        window.scrollTo({ top, behavior: 'instant' })
    })
  }
  document.addEventListener('click', remember)
  window.addEventListener('popstate', restore)
  return () => {
    document.removeEventListener('click', remember)
    window.removeEventListener('popstate', restore)
    cancelAnimationFrame(frame)
  }
}

export function useActiveStep(count: number, chapters: readonly { id: string }[]) {
  const nodes = useRef<(HTMLElement | null)[]>([])
  const meter = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(-1)
  // Keep callback refs attached across changes of the active scene.
  const register = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => (node: HTMLElement | null) => {
        nodes.current[i] = node
      }),
    [count],
  )

  useLayoutEffect(() => {
    const bar = meter.current!
    const sections = chapters.map((c) => document.getElementById(c.id)!)
    const steps = nodes.current.slice(0, count)
    const stage = sections[0].querySelector<HTMLElement>('.ocp-stage')!
    const copy = sections[0].querySelector<HTMLElement>('.ocp-copy')!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let reduced = motion.matches
    let lastScroll = window.scrollY
    let height = 0
    let width = 0
    let line = 0
    let tops: number[] = []
    let stops: number[] = []
    let previous = -1
    let lastProgress = -1
    let frame = 0

    function update() {
      frame = 0
      const y = window.scrollY
      lastScroll = y
      const index = Math.min(count - 1, stepAt(tops, y + line))
      if (previous !== index) {
        previous = index
        setActive(index)
      }
      const fraction = storyFraction(stops, y)
      if (fraction !== lastProgress) {
        bar.style.transform = `scaleX(${fraction})`
        lastProgress = fraction
      }
    }
    function measure() {
      cancelAnimationFrame(frame)
      // Match the CSS anchor offset and the unobstructed part of the screen.
      const inset = parseFloat(getComputedStyle(copy).paddingTop)
      const { offsetHeight, offsetWidth } = stage
      const resized = height !== offsetHeight || width !== offsetWidth
      height = offsetHeight
      width = offsetWidth
      const y = window.scrollY
      line = inset ? (height - inset) * 0.42 : height * 0.55
      const oldTops = tops
      tops = steps.map((node) => node!.getBoundingClientRect().top + y - inset)
      const boxes = sections.map((section) => section.getBoundingClientRect())
      stops = boxes.map((box) => box.top + y)
      const end = boxes.at(-1)!.bottom + y
      tops.push(end)
      stops.push(end - height)
      // Use the previous frame's offset, since scroll anchoring may already have
      // moved the page. Collapsing browser toolbars don't resize the svh layout.
      let position = null
      if (resized || reduced !== motion.matches)
        position = scrollForPlace(readingPlace(lastScroll, oldTops), tops)
      if (position === null && reduced !== motion.matches)
        position = readingPosition(lastScroll, oldTops[0], tops[0])
      reduced = motion.matches
      if (position !== null && Math.abs(position - y) > 1)
        window.scrollTo({ top: position, behavior: 'instant' })
      update()
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    function resize() {
      // A resize can dispatch a scroll before ResizeObserver runs. Use the
      // previous scroll position before that event overwrites it.
      if (stage.offsetWidth !== width || stage.offsetHeight !== height) measure()
    }
    // A scroll only looks up cached numbers and scales the fill.
    const observer = new ResizeObserver(measure)
    const stopTracking = trackHistory(() => tops)
    for (const node of [...steps, ...sections, stage, document.body]) observer.observe(node!)
    motion.addEventListener('change', measure)
    window.addEventListener('resize', resize)
    window.addEventListener('scroll', schedule, { passive: true })
    measure()
    return () => {
      stopTracking()
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', schedule)
      motion.removeEventListener('change', measure)
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [count, chapters])

  return { active, register, meter }
}
