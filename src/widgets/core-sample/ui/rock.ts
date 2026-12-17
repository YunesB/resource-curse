import textureUrl from './rock.png'

export const THICKNESS = 0.195
const SIZE = 1024

/** WebGL can upload the grayscale PNG directly, without a canvas readback. */
export async function readRock() {
  const stone = new Image()
  stone.src = textureUrl
  await stone.decode()
  return stone
}

function readChannel(stone: HTMLImageElement) {
  const surface = document.createElement('canvas')
  surface.width = surface.height = SIZE
  const ctx = surface.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(stone, 0, 0, SIZE, SIZE)
  const pixels = ctx.getImageData(0, 0, SIZE, SIZE).data
  const gray = new Uint8Array(SIZE * SIZE)
  for (let i = 0; i < gray.length; i++) gray[i] = pixels[i * 4]
  return gray
}

/**
 * Orthographic projection of a stack of cylinders. In camera space a vertical ray strip
 * at x meets the front wall at z = sqrt(1 − x²), and the lid from −z to +z.
 * Resolve those intersections once per column. Changing azimuth rotates both texture
 * coordinates and the chipped edges. No WebGL context or continuous render loop.
 */
export function createRock() {
  const surface = document.createElement('canvas')
  const paint = surface.getContext('2d')!
  let map: Uint8Array | undefined
  let raster: ImageData
  let pitch = 0,
    radius = 0,
    depth = 0,
    half = 0,
    stride = 0

  function project(
    r: number,
    elevation: number,
    azimuth: number,
    prices: number[],
    exposed: number,
  ) {
    pitch = Math.sin(elevation)
    radius = Math.round(r)
    depth = Math.cos(elevation) * THICKNESS * radius
    half = Math.ceil(pitch * radius + depth / 2 + 0.045 * radius)
    stride = radius * 2
    const rows = 2 * half * prices.length
    // Reuse the atlas through small changes of pitch and zoom. Shrink again
    // when switching from the full-resolution still to the moving preview.
    if (
      !raster ||
      surface.width < stride ||
      surface.height < rows ||
      surface.width > stride * 1.5
    ) {
      surface.width = Math.ceil(stride / 32) * 32
      surface.height = Math.ceil(rows / 256) * 256
      raster = paint.createImageData(surface.width, surface.height)
    } else raster.data.fill(0)

    const pixels = raster.data
    const rowWidth = raster.width
    const cos = Math.cos(azimuth),
      sin = Math.sin(azimuth)
    const scale = SIZE / prices.length
    for (let i = 0; i < prices.length; i++) {
      const center = (2 * i + 1) * half
      const sandstone = Math.min(1, Math.max(0, (114 - prices[i]) / 73))
      const base = 36 + 172 * sandstone
      const green = 0.81 - 0.1 * Math.sin(sandstone * Math.PI)
      const blue = 0.67 - 0.21 * Math.sin(sandstone * Math.PI)
      const v0 = (prices.length - 1 - i) * scale
      for (let col = 0; col < stride; col++) {
        const x = (col + 0.5) / radius - 1
        const u = (SIZE * (1.5 + (Math.asin(x) + azimuth) / (2 * Math.PI))) & 1023
        const chip = (map?.[Math.floor(v0 + 18) * SIZE + u] ?? 128) / 255
        const z2 = 0.984 + chip * 0.03 - x * x
        if (z2 < 0) continue
        const z = Math.sqrt(z2)
        const lip = pitch * radius * z
        const cut = (chip - 0.5) * radius * 0.05
        const top = center + lip - depth / 2 + cut
        const end = Math.floor(center + lip + depth / 2 + cut)
        const key = Math.max(0, -x * 0.76 + z * 0.65)
        const rim = Math.pow(1 - Math.min(z, 1), 3)
        const diffuse = 0.245 + key * 0.84 + rim * 0.82
        const highlight = 48 * Math.pow(key, 22) + rim * 98
        for (let row = Math.ceil(top - 2 * lip); row <= end; row++) {
          const side = row >= top
          let light: number, spec: number, index: number
          if (side) {
            const t = (row - top) / depth
            const seam = Math.max(0, 1 - t * 11)
            light = diffuse * (0.72 + 0.32 * t + 0.28 * exposed - seam * 0.36)
            spec = highlight + (row === end ? 28 * key : 0)
            index = Math.floor(v0 + t * scale) * SIZE + u
          } else {
            // Inverse rotation of the planar top face into the sample's own coordinates.
            const back = z + (row - top) / (radius * pitch)
            const tx = 512 + 184 * (x * cos + back * sin)
            const tz = 512 + 184 * (back * cos - x * sin)
            index = ((tz + i * 61) & 1023) * SIZE + ((tx + i * 151) & 1023)
            const edge = Math.max(0, 1 - (z - Math.abs(back)) * 35)
            const ambient = i === prices.length - 1 ? 1 : 0.14 + exposed * 0.52
            light = ambient * (0.95 - 0.39 * x - 0.18 * back) + edge * 0.2
            spec = (edge * 70 + 27 - x * 24) * ambient
          }

          const grain = map?.[index] ?? 127
          const relief = ((map?.[(index - SIZE - 1) & 1048575] ?? 127) - grain) / 255
          const vein = Math.max(0, grain - 205)
          const value = (base + (grain - 127) * (0.34 + base * 0.003)) * light
          const shine = spec * Math.max(0, 0.8 + relief * 5) + vein * 1.75 * light
          const hue = x * x * x * 0.15
          const pixel = 4 * (row * rowWidth + col)
          pixels[pixel] = value + shine
          pixels[pixel + 1] = value * green + shine * (0.93 - hue)
          pixels[pixel + 2] = value * blue + shine * (0.8 - hue * 2)
          pixels[pixel + 3] = 255
        }
      }
    }
    paint.putImageData(raster, 0, 0)
  }

  function slice(ctx: CanvasRenderingContext2D, i: number, size: number) {
    const height = (half * size) / radius
    ctx.drawImage(surface, 0, i * 2 * half, stride, 2 * half, -size, -height, size * 2, height * 2)
  }

  return {
    project,
    slice,
    setMap(stone: HTMLImageElement) {
      map = readChannel(stone)
    },
  }
}
