import { gpuRock } from './gpu'
import { OIL_POINTS } from '@/entities/resource-curse'
import { formatNumber } from '@/shared/lib/format'
import { brentPosition } from '@/widgets/oil-chart'
import { createRock, readRock, THICKNESS } from './rock'

type Point = { x: number; y: number }
type Disc = Point & {
  radius: number
  angle: number
  price: number
  year: number
}

const prices = OIL_POINTS.map((p) => p.brent)
const first = OIL_POINTS[0].year
const last = OIL_POINTS.at(-1)!.year
const mix = (a: number, b: number, t: number) => a + (b - a) * t
function ease(a: number, b: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Screen coordinates for a point on the front wall, in units of the radius. */
function wall(d: Disc, pitch: number, x: number) {
  const z = Math.sqrt(1 - x * x) * Math.sin(pitch)
  return {
    x: d.x + (x * Math.cos(d.angle) - z * Math.sin(d.angle)) * d.radius,
    y: d.y + (x * Math.sin(d.angle) + z * Math.cos(d.angle)) * d.radius,
  }
}

function label(
  ctx: CanvasRenderingContext2D,
  disc: Disc,
  pitch: number,
  left: boolean,
  edge: number,
  dy: number,
  small: boolean,
) {
  const dir = left ? -1 : 1
  const { x, y } = wall(disc, pitch, dir * 0.65)
  const tx = edge - dir * (small ? 32 : 45)
  const ty = y + dy
  const bend = x + (tx - x) * 0.42
  ctx.strokeStyle = '#dfc59ca8'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(bend, ty)
  ctx.lineTo(tx - dir * (small ? 35 : 45), ty)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x, y, small ? 3 : 4, 0, Math.PI * 2)
  ctx.strokeStyle = '#382616'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fillStyle = '#ffcc81'
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.fillStyle = '#fff9f0'
  ctx.font = `580 ${small ? 14 : 18}px "Golos Text Variable", sans-serif`
  ctx.fillText(String(disc.year), tx, ty - 3)
  ctx.fillStyle = '#ecc18a'
  ctx.font = `480 ${small ? 12 : 15}px "Golos Text Variable", sans-serif`
  ctx.fillText(`$${formatNumber(disc.price, 2)}`, tx, ty + (small ? 13 : 17))
}

function dust(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, progress: number) {
  for (let i = 1; i <= 290; i++) {
    const seed = Math.sin(i * 394.25)
    const radius = r * (1.2 + 2.1 * seed * seed)
    const t = i * 2.4 + progress * seed * 0.26
    ctx.fillStyle = `rgba(245,195,123,${0.1 + (i % 9) * 0.043})`
    ctx.beginPath()
    ctx.arc(
      cx + radius * Math.sin(t),
      cy + radius * Math.cos(t),
      i % 31 === 0 ? 1.4 : 0.64,
      0,
      Math.PI * 2,
    )
    ctx.fill()
  }
}

export function mountScene(root: HTMLElement) {
  const frame = root.querySelector<HTMLElement>('.core-frame')!
  const sky = root.querySelector<HTMLElement>('.core-sky')!
  const heading = root.querySelector<HTMLElement>('.core-heading')!
  const insight = root.querySelector<HTMLElement>('.core-insight')!
  const selector = root.querySelector<HTMLElement>('.core-specimen')!
  const footer = root.querySelector<HTMLElement>('.core-bottom')!
  const chart = document.querySelector<HTMLElement>('#problem .rc-graphic')!
  const canvas = root.querySelector('canvas')!
  const context = canvas.getContext('2d')
  if (!context) return
  const ctx = context

  // A chapter link scrolls after the first layout and font load. Only allocate
  // WebGL resources and fetch the rock texture if the reader sees the cover.
  const anchor = document.getElementById(window.location.hash.slice(1))
  let awaitingLink = Boolean(anchor?.closest('.rc-chapters, .rc-after'))
  let rock: ReturnType<typeof createRock> | undefined
  let gpu: ReturnType<typeof gpuRock>
  function startRenderer() {
    gpu = gpuRock(canvas, prices.length, () => {
      gpu?.dispose()
      gpu = undefined
      rock = createRock()
      loadTexture()
      redraw()
    })
    if (!gpu) rock = createRock()
    loadTexture()
  }
  let shown = 0,
    lastFrame = 0
  let layers: Disc[] = []
  let selected = 2014,
    raf = 0,
    projected = '',
    pitch = 0,
    disposed = false
  let targets: Point[] = []
  let refinement = 0
  let refining = false

  // The pinned frame doesn't move relative to its contents. Measure them together
  // only after a layout change, before any opacity or transform writes.
  function measure() {
    const box = selector.getBoundingClientRect()
    const stageY = box.y - frame.getBoundingClientRect().top
    const start = window.scrollY + root.getBoundingClientRect().top
    const run = root.offsetHeight - frame.offsetHeight
    // Native anchors and offsetHeight round fractional viewport units differently.
    const end = start + (run ? run - 1 : frame.offsetHeight)
    return { w: frame.clientWidth, h: frame.clientHeight, box, stageY, start, run, end }
  }
  let layout: ReturnType<typeof measure> | undefined
  let lastPose = -1
  let lastYear = 0

  function paint(fine: boolean) {
    layout ??= measure()
    const { w, h, box, stageY, start, run, end } = layout
    const scroll = window.scrollY - start
    const progress = run ? Math.min(1, Math.max(0, scroll / run)) : 0
    const small = box.width > w * 0.68
    // A wheel or touch gesture can end halfway through a cross-fade. Finish on
    // the cover, the price comparison or the chart, without moving the page.
    const target = progress < 0.25 ? 0 : progress < 0.78 ? 0.48 : 1
    // Interpolate only the specimen. Native scrolling, links and the reading line
    // remain attached to the page. Snap when jumping to a chapter or resizing.
    const now = performance.now()
    const dt = Math.min(30, now - lastFrame)
    lastFrame = now
    const gap = target - shown
    if (run && !fine && progress > 0 && progress < 1 && Math.abs(gap) < 0.56) {
      shown += Math.sign(gap) * Math.min(Math.abs(gap), dt / 900)
    } else {
      shown = target
    }
    if (Math.abs(shown - target) * run > 0.35) schedule()
    else shown = target
    const p = shown
    const done = window.scrollY >= end
    if (frame.inert !== done) {
      frame.toggleAttribute('data-done', done)
      frame.inert = done
      lastPose = -1
    }
    if (done || awaitingLink || !box.width || !box.height) return
    if (!gpu && !rock) startRenderer()

    // The opening and the 2014–2016 close-up each hold a still pose.
    // Changing the selected year only affects labels on the 2D overlay.
    const pose = p <= 0.55 ? Math.max(0.11, Math.min(0.42, p)) : p
    const samePose = lastPose === pose
    if (samePose && selected === lastYear && !fine) return
    lastPose = pose
    lastYear = selected
    const focus = ease(0.11, 0.42, p)
    const depart = ease(0.55, 0.78, p)
    const fade = ease(0.86, 0.99, p)
    const cover = 1 - ease(0.11, 0.28, p)
    const stats = ease(0.245, 0.37, p) * (1 - ease(0.57, 0.75, p))
    const r = Math.min(box.width / (small ? 4.25 : 4.35), box.height / 5.26) * (1 + 0.22 * focus)
    const cx = box.x + box.width * mix(0.49, 0.43, focus)
    const cy = stageY + box.height * (0.49 - focus * 0.03)
    const tilt = mix(small ? 0.5 : 0.39, 0.04, focus)
    pitch = mix(0.33, 0.235, focus)
    const dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(3900000 / (w * h)))

    // The chart is already pinned beneath the cover during the cross-fade.
    if (p >= 0.54 && !targets.length) {
      // The export note below the Brent plot is outside the axes.
      const rect = (chart.querySelector('.oil-lens') ?? chart).getBoundingClientRect()
      const offset = chart.offsetTop
      targets = OIL_POINTS.map(({ year, brent }) => {
        const point = brentPosition(rect.width, rect.height, year, brent)
        return { x: rect.x + point.x, y: offset + point.y }
      })
    }

    frame.style.pointerEvents = fade === 1 ? 'none' : ''
    sky.style.opacity = String(1 - fade)
    heading.style.opacity = String(cover)
    heading.style.transform = `translateY(${(cover - 1) * 36}px)`
    heading.style.pointerEvents = cover ? 'auto' : 'none'
    insight.style.opacity = String(stats)
    insight.style.transform = `translateY(${(1 - stats) * 24}px)`
    insight.style.pointerEvents = stats ? 'auto' : 'none'
    footer.style.opacity = String(1 - depart)
    footer.inert = depart === 1
    selector.inert = focus > 0
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    ctx.globalAlpha = 1 - depart
    if (depart < 1) dust(ctx, cx, cy, r, focus)
    // Limit work during the camera move and refine the mineral grain when it stops.
    // On high-density phones trade some texture resolution for smoother movement.
    // The labels stay sharp on their separate 2D canvas.
    const moving = !fine && ((focus > 0 && focus < 1) || (depart > 0 && p < 0.98))
    refining = gpu ? moving && small && dpr > 1.5 : !fine && focus > 0 && focus < 1
    const detail = refining ? Math.min(112, r) : Math.min(260, r * Math.max(1.6, dpr))
    const key = `${Math.round(detail)}-${focus.toFixed(3)}`
    if (gpu && !samePose) gpu.begin(w, h, refining ? 1.5 : dpr, pitch, focus)
    if (rock && key !== projected) {
      rock.project(detail, pitch, focus * 1.32, prices, focus * 0.45)
      projected = key
    }

    const step = THICKNESS * Math.cos(pitch) + 0.013
    const centers: number[] = [0]
    for (let i = 1; i < prices.length; i++) {
      const year = first + i
      const split = year >= 2014 && year <= 2017
      const gap = split ? mix(0.044, 0.345, focus) : year === 2020 || year === 2010 ? 0.046 : 0
      centers.push(centers[i - 1] + step + gap)
    }
    const mid = mix(centers.at(-1)! / 2, centers[2015 - first], focus)
    layers = OIL_POINTS.map(({ year, brent }, i) => {
      const local = ease(0.55 + 0.005 * i, 0.86 + 0.004 * i, p)
      const pos = (centers[i] - mid) * r
      const x = cx + Math.sin(tilt) * pos,
        y = cy - Math.cos(tilt) * pos
      return {
        year,
        price: brent,
        angle: tilt + local * 1.1,
        x: mix(x, targets[i]?.x ?? x, local),
        y: mix(y, targets[i]?.y ?? y, local),
        radius: mix(r, 3, ease(0, 0.8, local)),
      }
    })
    // Connect the arriving years while the page underneath is still dark.
    if (p > 0.75 && p < 0.96) {
      ctx.strokeStyle = '#e6a044'
      ctx.lineWidth = 1.6
      for (let i = 1; i < layers.length; i++) {
        const arrival = ease(0.75 + i * 0.004, 0.84 + i * 0.004, p)
        ctx.globalAlpha = arrival * (1 - ease(0.87, 0.96, p))
        ctx.beginPath()
        ctx.moveTo(layers[i - 1].x, layers[i - 1].y)
        ctx.lineTo(layers[i].x, layers[i].y)
        ctx.stroke()
      }
    }
    for (const [i, d] of layers.entries()) {
      const accent = d.year >= 2014 && d.year <= 2016
      ctx.save()
      ctx.translate(d.x, d.y)
      ctx.rotate(d.angle)
      const point = 1 - ease(3, 18, d.radius)
      // Fade the outer strata before they reach the text above and the legend below.
      const inset = Math.min(d.y - stageY, stageY + box.height - d.y)
      const ambient = 0.3 * ease(0.45 * r, 1.55 * r, inset)
      ctx.globalAlpha = (1 - point) * (accent ? 1 : mix(1, ambient, focus))
      if (point < 1 && ctx.globalAlpha > 0.001) {
        if (gpu && !samePose) gpu.layer(i, d, ctx.globalAlpha)
        rock?.slice(ctx, i, d.radius)
      }
      if (point > 0) {
        ctx.globalAlpha = point * (1 - ease(0.94, 1, p))
        ctx.fillStyle = '#d69242'
        ctx.beginPath()
        ctx.arc(0, 0, 4, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }
    ctx.globalAlpha = 1 - ease(0.12, 0.29, p)
    const tight = small || box.width < 480
    function mark(year: number, left: boolean, dy: number) {
      label(ctx, layers[year - first], pitch, left, left ? box.left : box.right, dy, tight)
    }
    if (ctx.globalAlpha) {
      const gapYears = Math.ceil((tight ? 36 : 45) / (step * r * Math.cos(tilt)))
      if (selected <= last - gapYears) mark(last, true, -r * 0.36)
      if (selected >= first + gapYears) mark(first, false, -r * 0.16)
      mark(selected, selected >= 2018, -r * 0.27)
    }
    if (stats) {
      ctx.globalAlpha = stats
      for (const year of [2014, 2015, 2016]) mark(year, false, (2015 - year) * 12)
    }
    ctx.globalAlpha = 1
  }

  function rafPaint() {
    raf = 0
    paint(false)
    window.clearTimeout(refinement)
    if (!refining || frame.inert) return
    refinement = window.setTimeout(() => {
      lastPose = -1
      paint(true)
    }, 140)
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(rafPaint)
  }
  function onScroll() {
    // No animation frames below the cover or while the static layout scrolls.
    // Keep the crossing in both directions, including a jump to the top.
    if (layout) {
      const below = window.scrollY >= layout.end
      if (below === frame.inert && (below || !layout.run)) return
    }
    schedule()
  }
  function redraw() {
    lastPose = -1
    schedule()
  }
  function resize() {
    layout = undefined
    targets = []
    redraw()
  }
  function choose(year: number) {
    year = Math.min(last, Math.max(first, year))
    if (year === selected) return
    selected = year
    selector.setAttribute('aria-valuenow', String(year))
    selector.setAttribute(
      'aria-valuetext',
      `${year} год, ${formatNumber(prices[year - first], 2)} доллара за баррель`,
    )
    schedule()
  }
  function keyboard(e: KeyboardEvent) {
    const keys: Record<string, number> = {
      ArrowDown: selected - 1,
      ArrowLeft: selected - 1,
      ArrowUp: selected + 1,
      ArrowRight: selected + 1,
      PageUp: selected + 5,
      PageDown: selected - 5,
      Home: first,
      End: last,
    }
    if (e.key in keys) {
      e.preventDefault()
      choose(keys[e.key])
    }
  }
  function pointer(e: PointerEvent) {
    if (!layers.length || (e.pointerType === 'touch' && e.type !== 'pointerup')) return
    const y = e.clientY - frame.getBoundingClientRect().top
    for (const d of layers) {
      const dx = e.clientX - d.x,
        dy = y - d.y
      const x = (dx * Math.cos(d.angle) + dy * Math.sin(d.angle)) / d.radius
      if (Math.abs(x) > 1) continue
      const distance = (dy * Math.cos(d.angle) - dx * Math.sin(d.angle)) / d.radius
      const front = Math.sqrt(1 - x * x) * Math.sin(pitch)
      if (distance < front + 0.11 && distance > (d.year === last ? -front : front) - 0.11) {
        choose(d.year)
        return
      }
    }
  }
  // A keyboard user can tab straight from the introduction to a chapter link.
  // Make that focused link visible even when the sticky cover would obscure it.
  const story = chart.closest('#problem')
  function revealStory(event: Event) {
    // Tapping a control during the cross-fade must not restart the chapter.
    const target = event.target
    if (!(target instanceof Element) || !target.matches(':focus-visible:not([tabindex="-1"])'))
      return
    if (!frame.inert && root.offsetHeight > frame.offsetHeight)
      story?.scrollIntoView({ behavior: 'instant' })
  }
  story?.addEventListener('focusin', revealStory)
  const observer = new ResizeObserver(resize)
  for (const element of [root, frame, selector, chart]) observer.observe(element)
  // Zoom and moving the window between displays can change DPR without a CSS resize.
  let ratio = window.devicePixelRatio
  function checkScale() {
    if (ratio !== window.devicePixelRatio) {
      ratio = window.devicePixelRatio
      resize()
    }
  }
  window.addEventListener('resize', checkScale)
  window.addEventListener('scroll', onScroll, { passive: true })
  selector.addEventListener('keydown', keyboard)
  selector.addEventListener('pointermove', pointer)
  selector.addEventListener('pointerup', pointer)
  async function loadTexture() {
    try {
      const stone = await readRock()
      if (disposed) return
      const renderer = gpu ?? rock
      renderer?.setMap(stone)
      projected = ''
      redraw()
    } catch {
      /* Keep the lit stone if its relief map is unavailable. */
    }
  }
  function afterFonts() {
    void document.fonts.ready.then(() => {
      if (disposed) return
      awaitingLink = false
      resize()
    })
  }
  if (awaitingLink) requestAnimationFrame(afterFonts)
  else afterFonts()
  schedule()
  return () => {
    disposed = true
    gpu?.dispose()
    story?.removeEventListener('focusin', revealStory)
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', checkScale)
    selector.removeEventListener('keydown', keyboard)
    selector.removeEventListener('pointermove', pointer)
    selector.removeEventListener('pointerup', pointer)
    observer.disconnect()
    cancelAnimationFrame(raf)
    window.clearTimeout(refinement)
  }
}
