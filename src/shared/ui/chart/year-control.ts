import {
  useRef,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'

type YearRange = {
  min: number
  max: number
  year: number
  valueText: string
  onSelect: (year: number) => void
}

function yearAt(event: PointerEvent, min: number, max: number, years?: readonly number[]) {
  const { left, width } = event.currentTarget.getBoundingClientRect()
  const fraction = width ? Math.max(0, Math.min(1, (event.clientX - left) / width)) : 0
  const position = min + fraction * (max - min)
  if (!years) return Math.round(position)
  return years.reduce(
    (best, t) => (Math.abs(t - position) < Math.abs(best - position) ? t : best),
    min,
  )
}

/** Native sliders already handle touch, dragging and keys. Add mouse hover only. */
export function yearRange({ min, max, year, valueText, onSelect }: YearRange) {
  return {
    type: 'range',
    className: 'chart-range',
    min,
    max,
    value: year,
    'aria-label': 'Год наблюдения',
    'aria-valuetext': valueText,
    onChange: (e: ChangeEvent<HTMLInputElement>) => onSelect(e.currentTarget.valueAsNumber),
    onPointerMove(e: PointerEvent) {
      if (e.pointerType === 'mouse' && !e.buttons) onSelect(yearAt(e, min, max))
    },
  }
}

type YearControl = YearRange & {
  label: string
  /** Ordered observations for series where a year can be absent. */
  years?: readonly number[]
  onClear: () => void
  /** When a click pins the year, hovering only previews it. */
  onPreview?: (year: number | undefined) => void
  hitTest?: (x: number, y: number) => number | undefined
}

/** Slider surface for charts that draw their own cursor or pick points in two dimensions. */
export function useYearControl({
  min,
  max,
  year,
  years,
  label,
  valueText,
  onSelect,
  onClear,
  onPreview,
  hitTest,
}: YearControl) {
  const touch = useRef<{ x: number; y: number; horizontal?: boolean } | null>(null)
  function pick(e: PointerEvent) {
    if (!hitTest) return yearAt(e, min, max, years)
    const { left, top } = e.currentTarget.getBoundingClientRect()
    return hitTest(e.clientX - left, e.clientY - top)
  }
  function step(delta: number) {
    if (years) return years[years.indexOf(year) + delta] ?? year
    return Math.max(min, Math.min(max, year + delta))
  }
  function preview(next?: number) {
    if (onPreview) onPreview(next)
    else if (next === undefined) onClear()
    else onSelect(next)
  }
  // Wait for the direction of a swipe before changing the chart during page scroll.
  function canPick(e: PointerEvent, released: boolean) {
    if (e.pointerType !== 'touch') return true
    const start = touch.current
    if (!start) return false
    if (released) touch.current = null
    const dx = Math.abs(e.clientX - start.x)
    const dy = Math.abs(e.clientY - start.y)
    if (start.horizontal === undefined && Math.max(dx, dy) >= 10) start.horizontal = dx > dy
    return start.horizontal ?? released
  }
  return {
    role: 'slider',
    tabIndex: 0,
    'aria-label': label,
    'aria-valuemin': min,
    'aria-valuemax': max,
    'aria-valuenow': year,
    'aria-valuetext': valueText,
    onPointerDown(e: PointerEvent) {
      if (!e.isPrimary) return
      if (e.pointerType === 'touch') touch.current = { x: e.clientX, y: e.clientY }
      else preview(pick(e))
    },
    onPointerMove(e: PointerEvent) {
      if (e.isPrimary && canPick(e, false)) preview(pick(e))
    },
    onPointerUp(e: PointerEvent) {
      if (!e.isPrimary || !canPick(e, true)) return
      const next = pick(e)
      if (next === undefined) preview()
      else onSelect(next)
    },
    onPointerCancel(e: PointerEvent) {
      if (!e.isPrimary) return
      if (e.pointerType !== 'touch' || touch.current?.horizontal) preview()
      touch.current = null
    },
    onPointerLeave(e: PointerEvent) {
      if (e.pointerType !== 'touch') preview()
    },
    onFocus(e: FocusEvent) {
      if (!onPreview && e.currentTarget.matches(':focus-visible')) onSelect(year)
    },
    onBlur: () => preview(),
    onKeyDown(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      switch (e.key) {
        case 'ArrowLeft':
        case 'ArrowDown':
          onSelect(step(-1))
          break
        case 'ArrowRight':
        case 'ArrowUp':
          onSelect(step(1))
          break
        case 'Home':
          onSelect(min)
          break
        case 'End':
          onSelect(max)
          break
        case 'Escape':
          onClear()
          break
        default:
          return
      }
      e.preventDefault()
    },
  }
}
