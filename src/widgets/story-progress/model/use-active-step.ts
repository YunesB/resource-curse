import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { stepAt, storyFraction } from './position'

const STACKED = '(max-width: 900px) and (orientation: portrait)'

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
    const stacked = matchMedia(STACKED)
    let line = 0
    let tops: number[] = []
    let stops: number[] = []
    let previous = -1
    let lastProgress = -1
    let frame = 0

    function update() {
      frame = 0
      const y = window.scrollY
      const index = stepAt(tops, y + line)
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
      const y = window.scrollY
      const height = stage.offsetHeight
      // On phones, the plot covers the upper half of the viewport.
      line = height * (stacked.matches ? 0.71 : 0.55)
      tops = steps.map((node) => node!.getBoundingClientRect().top + y)
      const boxes = sections.map((section) => section.getBoundingClientRect())
      stops = boxes.map((box) => box.top + y)
      stops.push(boxes.at(-1)!.bottom + y - height)
      update()
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    // Measure the pinned viewport (100svh), not the moving browser toolbar.
    // A scroll only looks up cached numbers and scales the fill.
    const observer = new ResizeObserver(measure)
    for (const node of [...steps, ...sections, stage, document.body]) observer.observe(node!)
    window.addEventListener('scroll', schedule, { passive: true })
    measure()
    return () => {
      window.removeEventListener('scroll', schedule)
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [count, chapters])

  return { active, register, meter }
}
