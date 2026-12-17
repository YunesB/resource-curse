import { useEffect, useId, useRef } from 'react'
import fragment from './oil-drop.frag?raw'

const vertex = `
attribute vec2 corner;
varying vec2 point;
void main() {
  point = corner;
  gl_Position = vec4(corner,0.,1.);
}`

/** One quad. The fragment shader finds the surface and its normal analytically. */
function reflector(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', {
    antialias: false,
    depth: false,
    premultipliedAlpha: false,
    powerPreference: 'low-power',
  })
  if (!gl) return
  const program = gl.createProgram()
  if (!program) return
  for (const [type, text] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) {
      gl.deleteProgram(program)
      return
    }
    gl.shaderSource(shader, text)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  const position = gl.getAttribLocation(program, 'corner')
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  const light = gl.getUniformLocation(program, 'light')
  return {
    draw(x: number, y: number) {
      gl.uniform2f(light, x, y)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}

export function OilDrop() {
  const id = useId()
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current!
    const stage = el.closest<HTMLElement>('.cd')!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let renderer: ReturnType<typeof reflector>
    let frame = 0
    let pending: PointerEvent | undefined
    let x = 0,
      y = 0,
      tx = 0,
      ty = 0
    const paint = () => {
      frame = 0
      if (pending) {
        // Read layout at most once per frame, even with a high-rate pointing device.
        const rect = stage.getBoundingClientRect()
        if (rect.width && rect.height) {
          tx = (2 * (pending.clientX - rect.left)) / rect.width - 1
          ty = (2 * (pending.clientY - rect.top)) / rect.height - 1
        }
        pending = undefined
      }
      x += (tx - x) * 0.22
      y += (ty - y) * 0.22
      renderer?.draw(x, y)
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.007) frame = requestAnimationFrame(paint)
    }
    const move = (e: PointerEvent) => {
      if (!renderer || e.pointerType === 'touch' || reduce.matches) return
      if (e.type === 'pointerleave') {
        pending = undefined
        tx = ty = 0
      } else pending = e
      if (!frame) frame = requestAnimationFrame(paint)
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
      pending = undefined
      if (x || y) renderer?.draw(0, 0)
      x = y = tx = ty = 0
    }
    const lost = () => {
      renderer = undefined
      stop()
      el.removeAttribute('data-ready')
    }
    // End the reflection easing if the scene leaves the viewport mid-gesture.
    const visibility = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) stop()
    })
    // Keep startup and normal scrolling free of per-frame GPU work.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        renderer = reflector(el)
        if (renderer) {
          renderer.draw(0, 0)
          el.setAttribute('data-ready', '')
          visibility.observe(stage)
          reduce.addEventListener('change', stop)
        }
      },
      { rootMargin: '75% 0px' },
    )
    observer.observe(stage)
    el.addEventListener('webglcontextlost', lost)
    stage.addEventListener('pointermove', move)
    stage.addEventListener('pointerleave', move)
    return () => {
      observer.disconnect()
      visibility.disconnect()
      reduce.removeEventListener('change', stop)
      cancelAnimationFrame(frame)
      el.removeEventListener('webglcontextlost', lost)
      stage.removeEventListener('pointermove', move)
      stage.removeEventListener('pointerleave', move)
      renderer?.dispose()
    }
  }, [])
  return (
    <div className="cd-drop" aria-hidden>
      <canvas ref={ref} width="384" height="612" />
      <svg viewBox="0 0 128 204" fill="none">
        <defs>
          <radialGradient id={id} cx=".44" cy=".59" r=".53">
            <stop stopColor="#181310" />
            <stop offset=".57" stopColor="#291b11" />
            <stop offset=".82" stopColor="#a3581d" />
            <stop offset=".96" stopColor="#f5b34d" />
            <stop offset="1" stopColor="#633914" />
          </radialGradient>
          <linearGradient id={id + '-glint'} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#ffb84d" stopOpacity=".2" />
            <stop offset=".62" stopColor="#ffedce" />
            <stop offset="1" stopColor="#ffedce" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M64 3C51 41 3 92 3 139a61 61 0 1 0 122 0C125 92 77 41 64 3Z"
          stroke="#efb867"
          fill={`url(#${id})`}
        />
        <path d="M62 25Q48 59 31 113T22 158Q3 127 39 67Z" fill={`url(#${id}-glint)`} />
        <path d="M98 83Q142 161 88 181" stroke="#ffcd7c" strokeWidth="3" />
      </svg>
    </div>
  )
}
