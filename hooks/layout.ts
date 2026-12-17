// Picks how the banner fits the viewport, ported from the old banner.sh:
// portrait beside the titles (side), titles under it (stacked), or the
// portrait alone (solo). Sizes are terminal cells.

import type { LayoutKind } from '../types'

export type { LayoutKind }

export type Layout = {
  kind: LayoutKind
  /** Portrait box; the art is fitted inside it keeping its aspect. */
  width: number
  height: number
}

export type LayoutInput = {
  columns: number
  rows: number
  titleWidth: number
  titleHeight: number
  /** Portrait rows per column: image height / width / 2. */
  aspect: number
  /** Rows kept free under the banner for Claude's logo and prompt. */
  reserve: number
  /** Cap on portrait rows. */
  maxHeight: number
}

export const MARGIN = 2
export const GUTTER = 4
export const MIN_COLUMNS = 30
export const MIN_ROWS = 8

/** The layout that fits, or null when the terminal is too small (a miss). */
export function chooseLayout(i: LayoutInput): Layout | null {
  if (i.columns < MIN_COLUMNS || i.rows < MIN_ROWS) return null
  const avail = Math.max(1, i.rows - MARGIN - i.reserve)
  const maxHeight = Math.max(1, i.maxHeight)
  const widthFor = (rows: number) => Math.floor(rows / i.aspect)

  // Shrinks a box taller than maxHeight, narrowing it to keep the aspect.
  const cap = (kind: LayoutKind, width: number, height: number): Layout =>
    height > maxHeight
      ? { kind, width: Math.min(width, widthFor(maxHeight)), height: maxHeight }
      : { kind, width, height }

  const sideWidth = Math.min(i.columns - i.titleWidth - GUTTER, widthFor(avail))
  if (sideWidth >= 30 && avail >= i.titleHeight) {
    const height = Math.min(Math.max(Math.floor(sideWidth * i.aspect), i.titleHeight), avail)
    return cap('side', sideWidth, height)
  }

  const stackRows = avail - i.titleHeight - 1
  const stackWidth = Math.min(i.columns, widthFor(stackRows))
  if (stackWidth >= 40 && stackRows >= 24) {
    return cap('stacked', stackWidth, Math.min(Math.floor(stackWidth * i.aspect), stackRows))
  }

  const soloWidth = Math.min(i.columns, widthFor(avail))
  if (soloWidth >= 30) {
    return cap('solo', soloWidth, Math.min(Math.floor(soloWidth * i.aspect), avail))
  }
  return null
}
