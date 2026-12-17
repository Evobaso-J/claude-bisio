// Text pieces of the banner and of /claudiosay, kept apart from the JSX so
// the tests can check them as plain strings.

import { GUTTER, type LayoutKind } from './layout.ts'

const FILLED = '▰'
const EMPTY = '▱'

export type DexLineInput = { caught: number; total: number; isNew: boolean; slug: string; dexNumber: string }

/** "New Bisio discovered: #NN slug!   ▰▰▱▱▱▱▱▱▱▱  4/17": the bar is ten segments. */
export function dexLine(d: DexLineInput): string {
  let segments = 0
  if (d.total > 0) {
    segments = Math.min(10, Math.max(0, Math.floor((d.caught * 10 + Math.floor(d.total / 2)) / d.total)))
    // At least one segment once anything is caught; never full until it is.
    if (d.caught > 0 && segments === 0) segments = 1
    if (d.caught < d.total && segments >= 10) segments = 9
  }
  const bar = FILLED.repeat(segments) + EMPTY.repeat(10 - segments)
  const prefix = d.isNew
    ? d.dexNumber
      ? `New Bisio discovered: #${d.dexNumber} ${d.slug}!   `
      : `New Bisio discovered: ${d.slug}!   `
    : ''
  return `${prefix}${bar}  ${d.caught}/${d.total}`
}

/**
 * Left padding that puts the dex line's right edge under the titles' right
 * edge (side, stacked) or centres it under the portrait (solo).
 */
export function dexPad(kind: LayoutKind, artColumns: number, titleWidth: number, lineWidth: number): number {
  const pad =
    kind === 'solo'
      ? Math.floor((artColumns - lineWidth) / 2)
      : kind === 'stacked'
        ? Math.floor((artColumns + titleWidth) / 2) - lineWidth
        : artColumns + GUTTER + titleWidth - lineWidth
  return Math.max(0, pad)
}

/** Wraps at spaces to `width`, breaking a longer word, as `fold -s` does. */
export function wrap(text: string, width: number): string[] {
  const out: string[] = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const word of paragraph.split(' ')) {
      let rest = word
      while (rest.length > 0 || line === '') {
        const room = width - (line ? line.length + 1 : 0)
        if (rest.length <= room) {
          line = line ? `${line} ${rest}` : rest
          rest = ''
          break
        }
        if (line) {
          out.push(line)
          line = ''
          continue
        }
        out.push(rest.slice(0, width))
        rest = rest.slice(width)
      }
    }
    out.push(line)
  }
  return out
}

/** The cowsay-style bubble, its "/" tail on the two rows under it. */
export function bubble(message: string, maxWidth: number): string[] {
  const lines = wrap(message, Math.max(1, maxWidth))
  const width = Math.max(1, ...lines.map(l => l.length))
  const edge = '-'.repeat(width + 2)
  return [
    `   .${edge}.`,
    ...lines.map(l => `   | ${l.padEnd(width)} |`),
    `   '${edge}'`,
    '  /',
    ' /',
  ]
}

/** Bubble width for a terminal `columns` wide beside a portrait `artColumns` wide. */
export const bubbleWidth = (columns: number, artColumns: number) => Math.min(56, Math.max(8, columns - artColumns - 2 - 3 - 4))

/** /claudiosay's portrait: about a third of the terminal, 12 to 24 columns. */
export const sayColumns = (columns: number) => Math.min(24, Math.max(12, Math.floor(columns / 3)))
