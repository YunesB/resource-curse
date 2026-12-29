import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  passageOffset,
  readingPlace,
  readingPosition,
  scrollForPlace,
  stepAt,
  storyFraction,
} from './position'

// Keep native in-page links (including the governance overview) if they
// already point into this passage. A step change should not add a Back entry.
function syncAddress(step: HTMLElement | undefined, before: boolean) {
  const url = new URL(location.href)
  const anchor = document.getElementById(url.hash.slice(1))
  if (step) {
    const chapter = step.closest('section')
    const chapterStart = anchor === chapter && !step.previousElementSibling
    if (!chapterStart && !step.contains(anchor)) url.hash = step.id
  } else if (anchor?.closest('.rc-chapters')) {
    url.hash = before ? '' : 'open-data'
  }
  const year = step?.dataset.boundary
  if (year) url.searchParams.set('boundary', year)
  else if (url.searchParams.has('boundary')) url.searchParams.delete('boundary')
  if (location.href !== url.href)
    history.replaceState({ ...history.state, storyPlace: null }, '', url)
}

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
    const first = steps.map((step) => !step!.previousElementSibling)
    const last = steps.map((step) => !step!.nextElementSibling)
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let reduced = motion.matches
    let lastScroll = window.scrollY
    let height = 0
    let width = 0
    let thresholds: number[] = []
    let stacked = false
    let tops: number[] = []
    let stops: number[] = []
    let previous = -1
    let lastProgress = -1
    let frame = 0
    let addressTimer = 0

    function update() {
      frame = 0
      const y = window.scrollY
      lastScroll = y
      const index = Math.min(count - 1, stepAt(thresholds, y))
      if (previous !== index) {
        steps[previous]?.style.removeProperty('--passage-offset')
        previous = index
        setActive(index)
      }
      if (!stacked && index >= 0) {
        const pinnedCover = index === 0 && !reduced && height >= 620
        const offset = passageOffset(
          y,
          tops[index],
          tops[index + 1],
          height,
          first[index] && !pinnedCover,
          last[index],
        )
        steps[index]!.style.setProperty('--passage-offset', offset + 'px')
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
      const insets = steps.map((node) => parseFloat(getComputedStyle(node!).scrollMarginTop))
      const { offsetHeight, offsetWidth } = stage
      const resized = height !== offsetHeight || width !== offsetWidth
      height = offsetHeight
      width = offsetWidth
      const y = window.scrollY
      stacked = insets[0] !== 0
      const oldTops = tops
      tops = steps.map((node, i) => node!.getBoundingClientRect().top + y - insets[i])
      thresholds = tops.map(
        (top, i) => top - (stacked ? (height - insets[i]) * 0.42 : height * 0.5),
      )
      const boxes = sections.map((section) => section.getBoundingClientRect())
      stops = boxes.map((box) => box.top + y)
      const end = boxes.at(-1)!.bottom + y
      tops.push(end)
      thresholds.push(end - height * 0.5)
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
      scheduleAddress()
    }
    // Wait out smooth jumps so that their intermediate steps don't overwrite
    // the requested fragment. An input can also change the selected split.
    function scheduleAddress() {
      window.clearTimeout(addressTimer)
      addressTimer = window.setTimeout(() => {
        const index = stepAt(thresholds, window.scrollY)
        syncAddress(steps[index] ?? undefined, index < 0)
      }, 120)
    }
    function resize() {
      // A resize can dispatch a scroll before ResizeObserver runs. Use the
      // previous scroll position before that event overwrites it.
      if (stage.offsetWidth !== width || stage.offsetHeight !== height) measure()
    }
    // Keep all DOM measurements out of the scroll handler.
    const observer = new ResizeObserver(measure)
    const stopTracking = trackHistory(() => tops)
    for (const node of [...steps, ...sections, stage, document.body]) observer.observe(node!)
    motion.addEventListener('change', measure)
    window.addEventListener('resize', resize)
    window.addEventListener('scroll', schedule, { passive: true })
    document.addEventListener('change', scheduleAddress)
    measure()
    return () => {
      stopTracking()
      window.clearTimeout(addressTimer)
      document.removeEventListener('change', scheduleAddress)
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', schedule)
      motion.removeEventListener('change', measure)
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [count, chapters])

  return { active, register, meter }
}
