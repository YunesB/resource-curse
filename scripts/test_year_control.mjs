import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { useYearControl, yearRange } from '../src/shared/ui/chart/year-control.ts'
import { yearTicks } from '../src/shared/ui/chart/year-ticks.ts'

const range = { min: 2010, max: 2020, year: 2015, valueText: '2015 год, 42%' }

test('axis labels respect narrow plots and keep both endpoints', () => {
  const candidates = [2006, 2010, 2015, 2020, 2025]
  const scale = (width) => (year) => 44 + (width * (year - 2006)) / 19
  assert.deepEqual(yearTicks(candidates, scale(250)), candidates)
  assert.deepEqual(yearTicks(candidates, scale(150)), [2006, 2015, 2020, 2025])
  assert.deepEqual(yearTicks(candidates, scale(100)), [2006, 2015, 2025])
  assert.deepEqual(yearTicks([2016], scale(100)), [2016])
  assert.deepEqual(yearTicks([], scale(100)), [])
})

// Use React's hook dispatcher without mounting a browser or requiring JSX.
function slider(options = {}) {
  const selected = []
  let control
  function Plot() {
    control = useYearControl({
      ...range,
      label: 'Рост',
      onSelect: (year) => selected.push(year),
      onClear: () => selected.push(null),
      ...options,
    })
    return null
  }
  renderToStaticMarkup(createElement(Plot))
  return { control, selected }
}

function pointer(x, y, pointerType = 'mouse') {
  return {
    clientX: 25 + x,
    clientY: 30 + y,
    currentTarget: { getBoundingClientRect: () => ({ left: 25, top: 30, width: 100 }) },
    isPrimary: true,
    pointerType,
  }
}

test('keyboard navigation exposes the year, stays in bounds and leaves Tab alone', () => {
  const { control, selected } = slider({ year: 2010, valueText: '2010 год, 13%' })
  assert.equal(control.role, 'slider')
  assert.equal(control['aria-valuenow'], 2010)
  assert.equal(control['aria-valuetext'], '2010 год, 13%')
  const prevented = []
  for (const key of ['ArrowLeft', 'ArrowUp', 'End', 'Home', 'Escape', 'Tab']) {
    control.onKeyDown({ key, preventDefault: () => prevented.push(key) })
  }
  control.onKeyDown({ key: 'ArrowLeft', altKey: true })
  assert.deepEqual(selected, [2010, 2011, 2020, 2010, null])
  assert.deepEqual(prevented, ['ArrowLeft', 'ArrowUp', 'End', 'Home', 'Escape'])
})

test('a sparse time series picks the nearest observation and skips missing years', () => {
  const { control, selected } = slider({ years: [2010, 2015, 2016, 2020] })
  control.onPointerMove(pointer(78, 10))
  control.onPointerMove(pointer(82, 10))
  control.onKeyDown({ key: 'ArrowDown', preventDefault() {} })
  control.onKeyDown({ key: 'ArrowRight', preventDefault() {} })
  assert.deepEqual(selected, [2016, 2020, 2010, 2016])
})

test('previewing and leaving a scatter plot preserve the pinned year', () => {
  const previews = []
  const { control, selected } = slider({
    hitTest: (x, y) => (x === 10 && y === 15 ? 2014 : undefined),
    onPreview: (hit) => previews.push(hit),
  })
  control.onPointerMove(pointer(10, 15))
  control.onPointerUp(pointer(10, 15))
  control.onPointerUp(pointer(90, 50))
  control.onPointerLeave(pointer(110, 10))
  assert.deepEqual(previews, [2014, undefined, undefined])
  assert.deepEqual(selected, [2014])
})

test('taps and horizontal swipes select a year while vertical swipes scroll', () => {
  const { control, selected } = slider()
  const touch = (x, y) => pointer(x, y, 'touch')
  control.onPointerDown(touch(20, 10))
  control.onPointerMove(touch(21, 11))
  control.onPointerUp(touch(21, 11))
  control.onPointerLeave(touch(21, 11))
  control.onPointerDown(touch(30, 10))
  control.onPointerMove(touch(48, 40))
  control.onPointerUp(touch(90, 40))
  control.onPointerDown(touch(30, 10))
  control.onPointerCancel(touch(30, 22))
  control.onPointerUp(touch(30, 40))
  control.onPointerDown(touch(30, 10))
  control.onPointerMove(touch(73, 11))
  control.onPointerUp(touch(105, 13))
  assert.deepEqual(selected, [2012, 2017, 2020])
})

test('native range sliders leave dragging and touch to the browser', () => {
  const selected = []
  const input = yearRange({ ...range, onSelect: (year) => selected.push(year) })
  input.onPointerMove(pointer(67, 10))
  input.onPointerMove({ ...pointer(90, 10), buttons: 1 })
  input.onPointerMove(pointer(30, 10, 'touch'))
  input.onChange({ currentTarget: { valueAsNumber: 2018 } })
  assert.deepEqual(selected, [2017, 2018])
})
