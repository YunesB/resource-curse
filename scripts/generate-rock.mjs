// Run with Node 22 to regenerate the cylindrical rock's albedo / relief map.
// Only X wraps: one revolution of the core, with Y running down all the strata.
import { writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

const size = 1024
const mix = (a, b, t) => a + (b - a) * t
const smooth = (t) => t * t * (3 - 2 * t)
const clamp = (value) => Math.min(1, Math.max(0, value))

// Signed, deterministic lattice values. Every octave uses a whole number of cells.
function hash(x, y, seed) {
  let h = Math.imul(x, 461845907) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 374761393)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return (h ^ (h >>> 16)) / 2147483648
}

function noise(u, v, nx, ny, seed) {
  const x = (u * nx) / size
  const y = (v * ny) / size
  const i = Math.floor(x)
  const j = Math.floor(y)
  const a = (i + nx) % nx
  const b = (a + 1) % nx
  const t = smooth(x - i)
  const row = (k) => mix(hash(a, k, seed), hash(b, k, seed), t)
  return mix(row(j), row(j + 1), smooth(y - j))
}

function rock(x, y) {
  const n = (scale, seed) => noise(x, y, scale, scale, seed)
  const sand = hash(x, y, 42)
  const grain = 0.5 * sand + 0.3 * n(512, 1) + 0.2 * n(256, 2)
  const chips = 4 * n(64, 3) + 2 * n(128, 4) + n(256, 5) + 1.5 * grain

  // Bedding planes deformed at successively finer scales.
  const fold = y + 42 * noise(x, y, 3, 6, 6) + 17 * n(9, 7) + 8 * n(21, 8) + chips
  const bed = (sx, sy, seed) => noise(x, fold, sx, sy, seed)
  const strata = 54 * bed(6, 45, 9) + 45 * bed(11, 160, 10) + 31 * bed(26, 380, 11)
  const stone = 43 * n(21, 12) + 36 * n(54, 13) + 31 * n(113, 14)
  const pits = 50 * grain + 61 * Math.sign(sand) * Math.abs(sand) ** 14
  let value = 122 + mix(strata, stone, 0.37 + 0.36 * n(7, 15)) + pits

  // Discontinuous fractures, with a dark lip on the calcite-filled seams.
  const vein = 94 * noise(x + 0.26 * y, y, 4, 5, 16) + 32 * n(13, 17) + 11 * n(32, 18) + chips
  const width = 1.9 + 2.15 * n(8, 19) + grain
  const fault = 110 * noise(x - 0.45 * y, y, 7, 5, 20) + 30 * n(20, 21) + chips
  value += 50 * clamp(1 - Math.abs(13 * bed(5, 49, 23)))
  value -= 115 * clamp(1.65 + n(17, 22) - Math.abs(fault))
  value -= 74 * clamp(2 - Math.abs(vein + width))
  return mix(value, 236 + grain * 42, clamp(width - Math.abs(vein)))
}

// Standard grayscale PNG, filter 0, no ancillary chunks.
function chunk(name, data) {
  const result = Buffer.alloc(12 + data.length)
  result.writeUInt32BE(data.length)
  result.write(name, 4)
  data.copy(result, 8)
  result.writeUInt32BE(crc32(result.subarray(4, -4)), result.length - 4)
  return result
}

// Two 4-bit texels per byte. Lighting is computed at full precision in the viewer.
const stride = size / 2 + 1
const pixels = Buffer.alloc(stride * size)
for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
    const gray = Math.round(15 * clamp(rock(x, y) / 255))
    pixels[stride * y + (x >> 1) + 1] |= x % 2 ? gray : gray << 4
  }
}
const header = Buffer.alloc(13)
header.writeUInt32BE(size)
header.writeUInt32BE(size, 4)
header[8] = 4
const png = Buffer.concat([
  Buffer.from('89504e470d0a1a0a', 'hex'),
  chunk('IHDR', header),
  chunk('IDAT', deflateSync(pixels, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
])
writeFileSync(new URL('../src/widgets/core-sample/ui/rock.png', import.meta.url), png)
