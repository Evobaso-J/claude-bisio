import { inflate } from './inflate.ts'

export type Image = { width: number; height: number; rgba: Uint8Array }

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }

/**
 * Decodes a non-interlaced PNG of any color type at bit depth 8 (or 16, kept
 * to its high byte) into 8-bit RGBA. Throws on anything else: the shipped
 * portraits are all 8-bit RGB or RGBA.
 */
export function decodePng(bytes: Uint8Array): Image {
  if (bytes.length < 33 || SIGNATURE.some((b, i) => bytes[i] !== b)) throw new Error('png: bad signature')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let width = 0
  let height = 0
  let depth = 0
  let type = 0
  let palette: Uint8Array | null = null
  let paletteAlpha: Uint8Array | null = null
  const idat: Uint8Array[] = []

  for (let pos = 8; pos + 8 <= bytes.length; ) {
    const length = view.getUint32(pos)
    const name = String.fromCharCode(bytes[pos + 4]!, bytes[pos + 5]!, bytes[pos + 6]!, bytes[pos + 7]!)
    const data = bytes.subarray(pos + 8, pos + 8 + length)
    pos += 12 + length
    if (name === 'IHDR') {
      width = view.getUint32(data.byteOffset - bytes.byteOffset)
      height = view.getUint32(data.byteOffset - bytes.byteOffset + 4)
      depth = data[8]!
      type = data[9]!
      if (data[12] !== 0) throw new Error('png: interlaced images unsupported')
    } else if (name === 'PLTE') palette = data
    else if (name === 'tRNS') paletteAlpha = data
    else if (name === 'IDAT') idat.push(data)
    else if (name === 'IEND') break
  }

  const channels = CHANNELS[type]
  if (!width || !height || channels === undefined) throw new Error('png: bad header')
  if (depth !== 8 && depth !== 16) throw new Error(`png: bit depth ${depth} unsupported`)
  if (type === 3 && (!palette || depth !== 8)) throw new Error('png: bad palette')

  const compressed = new Uint8Array(idat.reduce((n, c) => n + c.length, 0))
  idat.reduce((at, c) => (compressed.set(c, at), at + c.length), 0)

  const bpp = channels * (depth / 8)
  const stride = width * bpp
  const raw = inflate(compressed, height * (stride + 1))
  if (raw.length < height * (stride + 1)) throw new Error('png: truncated image data')

  // Undo the per-row filters in place, into `lines` (rows without the filter byte).
  const lines = new Uint8Array(height * stride)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!
    const src = y * (stride + 1) + 1
    const row = y * stride
    const prev = row - stride
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? lines[row + x - bpp]! : 0
      const b = y > 0 ? lines[prev + x]! : 0
      const c = x >= bpp && y > 0 ? lines[prev + x - bpp]! : 0
      let v = raw[src + x]!
      if (filter === 1) v += a
      else if (filter === 2) v += b
      else if (filter === 3) v += (a + b) >> 1
      else if (filter === 4) {
        const p = a + b - c
        const pa = Math.abs(p - a)
        const pb = Math.abs(p - b)
        const pc = Math.abs(p - c)
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      } else if (filter !== 0) throw new Error('png: bad filter')
      lines[row + x] = v & 0xff
    }
  }

  const rgba = new Uint8Array(width * height * 4)
  const step = depth / 8 // 16-bit samples keep their high byte
  for (let i = 0, o = 0; i < width * height; i++, o += 4) {
    const s = i * bpp
    const v0 = lines[s]!
    if (type === 3) {
      rgba[o] = palette![v0 * 3] ?? 0
      rgba[o + 1] = palette![v0 * 3 + 1] ?? 0
      rgba[o + 2] = palette![v0 * 3 + 2] ?? 0
      rgba[o + 3] = paletteAlpha?.[v0] ?? 255
    } else if (type === 0 || type === 4) {
      rgba[o] = rgba[o + 1] = rgba[o + 2] = v0
      rgba[o + 3] = type === 4 ? lines[s + step]! : 255
    } else {
      rgba[o] = v0
      rgba[o + 1] = lines[s + step]!
      rgba[o + 2] = lines[s + 2 * step]!
      rgba[o + 3] = type === 6 ? lines[s + 3 * step]! : 255
    }
  }
  return { width, height, rgba }
}
