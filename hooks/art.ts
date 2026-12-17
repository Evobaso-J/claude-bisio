import type { Art } from '../types'
import { encodeBase64 } from './base64.ts'
import type { Image } from './png.ts'

export type { Art }

// Raster's "terminal default" colour: transparent pixels show the terminal's
// own background, as the old fg-only chafa render did.
const DEFAULT = 0x01000000
const UPPER = 0x2580 // ▀
const LOWER = 0x2584 // ▄
const SPACE = 0x20
const OPAQUE = 128

/** Terminal cells are about twice as tall as wide; each holds 1×2 pixels. */
export const rowsFor = (img: Image, columns: number) => Math.max(1, Math.round((columns * img.height) / img.width / 2))

/** Widest column count whose rows fit `maxRows`, capped at `maxColumns`. */
export const fitColumns = (img: Image, maxColumns: number, maxRows: number) =>
  Math.max(1, Math.min(maxColumns, Math.floor((maxRows * 2 * img.width) / img.height)))

/**
 * Box-filters `img` down to `width`×`height` pixels, averaging colour weighted
 * by alpha so transparent edges do not darken the figure.
 */
export function resize(img: Image, width: number, height: number): Uint8Array {
  const out = new Uint8Array(width * height * 4)
  for (let ty = 0; ty < height; ty++) {
    const y0 = Math.floor((ty * img.height) / height)
    const y1 = Math.max(y0 + 1, Math.floor(((ty + 1) * img.height) / height))
    for (let tx = 0; tx < width; tx++) {
      const x0 = Math.floor((tx * img.width) / width)
      const x1 = Math.max(x0 + 1, Math.floor(((tx + 1) * img.width) / width))
      let r = 0
      let g = 0
      let b = 0
      let a = 0
      for (let y = y0; y < y1; y++) {
        for (let x = x0, i = (y * img.width + x0) * 4; x < x1; x++, i += 4) {
          const al = img.rgba[i + 3]!
          r += img.rgba[i]! * al
          g += img.rgba[i + 1]! * al
          b += img.rgba[i + 2]! * al
          a += al
        }
      }
      const o = (ty * width + tx) * 4
      const n = (x1 - x0) * (y1 - y0)
      if (a > 0) {
        out[o] = Math.round(r / a)
        out[o + 1] = Math.round(g / a)
        out[o + 2] = Math.round(b / a)
      }
      out[o + 3] = Math.round(a / n)
    }
  }
  return out
}

/** `[codePoint, fg, bg]` per cell, row-major: half blocks, two pixels each. */
export function toCells(img: Image, columns: number, rows: number): Uint32Array {
  const px = resize(img, columns, rows * 2)
  const words = new Uint32Array(columns * rows * 3)
  const color = (i: number) => (px[i]! << 16) | (px[i + 1]! << 8) | px[i + 2]!
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const top = ((r * 2) * columns + c) * 4
      const bottom = ((r * 2 + 1) * columns + c) * 4
      const hasTop = px[top + 3]! >= OPAQUE
      const hasBottom = px[bottom + 3]! >= OPAQUE
      const w = (r * columns + c) * 3
      if (hasTop) words.set([UPPER, color(top), hasBottom ? color(bottom) : DEFAULT], w)
      else if (hasBottom) words.set([LOWER, color(bottom), DEFAULT], w)
      else words.set([SPACE, DEFAULT, DEFAULT], w)
    }
  }
  return words
}

/** The portrait at `columns` wide, ready for a Raster. */
export function renderArt(img: Image, columns: number): Art {
  const rows = rowsFor(img, columns)
  const words = toCells(img, columns, rows)
  // Raster wants little-endian u32s; every host this runs on is little-endian.
  return { columns, rows, cells: encodeBase64(new Uint8Array(words.buffer)) }
}

/** Truecolor ANSI for the same cells, for the dev preview scripts. */
export function toAnsi(img: Image, columns: number): string {
  const rows = rowsFor(img, columns)
  const words = toCells(img, columns, rows)
  const rgb = (v: number) => `${(v >> 16) & 255};${(v >> 8) & 255};${v & 255}`
  const lines: string[] = []
  for (let r = 0; r < rows; r++) {
    let line = ''
    for (let c = 0; c < columns; c++) {
      const w = (r * columns + c) * 3
      const [cp, fg, bg] = [words[w]!, words[w + 1]!, words[w + 2]!]
      line += fg === DEFAULT ? '\x1b[39m' : `\x1b[38;2;${rgb(fg)}m`
      line += bg === DEFAULT ? '\x1b[49m' : `\x1b[48;2;${rgb(bg)}m`
      line += String.fromCharCode(cp)
    }
    lines.push(`${line}\x1b[0m`)
  }
  return lines.join('\n')
}
