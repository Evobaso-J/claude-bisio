import { describe, expect, test } from 'claude-code/testing'

import { fitColumns, renderArt, rowsFor, toCells } from './art.ts'
import { decodeBase64, encodeBase64 } from './base64.ts'
import { PALETTE_PNG, PALLONCISIO, PALLONCISIO_PIXELS } from './fixtures.ts'
import { chooseLayout } from './layout.ts'
import { decodePng } from './png.ts'
import { canonicalVariants, parseWeights, pick } from './variants.ts'
import { bubble, dexLine, dexPad, wrap } from './view.ts'

describe('png', () => {
  test('decodes a real portrait to the same pixels as ImageMagick', async () => {
    const img = decodePng(decodeBase64(PALLONCISIO))
    expect([img.width, img.height]).toEqual([156, 216])
    for (const [x, y, rgba] of PALLONCISIO_PIXELS) {
      const i = (y * img.width + x) * 4
      expect([...img.rgba.subarray(i, i + 4)]).toEqual(rgba)
    }
  })

  test('decodes a palette PNG with transparency and a stored block', async () => {
    const img = decodePng(decodeBase64(PALETTE_PNG))
    expect([...img.rgba]).toEqual([
      ...[255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 255],
      ...[0, 0, 255, 255, 0, 255, 0, 128, 255, 0, 0, 255],
    ])
  })

  test('refuses what is not a PNG', async () => {
    expect(() => decodePng(new Uint8Array(40))).toThrow('bad signature')
  })
})

test('base64 round-trips every length', async () => {
  for (let n = 0; n < 8; n++) {
    const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 97) & 255)
    expect([...decodeBase64(encodeBase64(bytes))]).toEqual([...bytes])
  }
  expect(encodeBase64(new Uint8Array([102, 111, 111, 98]))).toBe('Zm9vYg==')
})

describe('art', () => {
  const img = { width: 2, height: 4, rgba: new Uint8Array(32) }
  // Column 0: opaque red over transparent; column 1: transparent over opaque blue.
  img.rgba.set([255, 0, 0, 255], 0)
  img.rgba.set([255, 0, 0, 255], 8)
  img.rgba.set([0, 0, 255, 255], 20)
  img.rgba.set([0, 0, 255, 255], 28)

  test('half blocks: top pixel is the foreground, transparency the default color', async () => {
    const cells = toCells(img, 2, 2)
    expect([...cells.subarray(0, 3)]).toEqual([0x2580, 0xff0000, 0xff0000])
    expect([...cells.subarray(3, 6)]).toEqual([0x20, 0x01000000, 0x01000000])
    expect([...cells.subarray(6, 9)]).toEqual([0x20, 0x01000000, 0x01000000])
    expect([...cells.subarray(9, 12)]).toEqual([0x2580, 0x0000ff, 0x0000ff])
  })

  test('sizes keep the aspect, two pixels a cell', async () => {
    const portrait = { width: 456, height: 547, rgba: new Uint8Array(0) }
    expect(rowsFor(portrait, 40)).toBe(24)
    expect(fitColumns(portrait, 100, 24)).toBe(40)
    expect(fitColumns(portrait, 30, 24)).toBe(30)
    const art = renderArt(img, 2)
    expect(decodeBase64(art.cells).length).toBe(2 * art.rows * 12)
  })
})

describe('layout', () => {
  const base = { titleWidth: 56, titleHeight: 16, aspect: 0.6, reserve: 4, maxHeight: 35 }

  test('side by side on a wide terminal, capped at maxHeight', async () => {
    expect(chooseLayout({ ...base, columns: 200, rows: 60 })).toEqual({ kind: 'side', width: 58, height: 35 })
  })

  test('stacked when too narrow for the titles beside the portrait', async () => {
    expect(chooseLayout({ ...base, columns: 70, rows: 60 })?.kind).toBe('stacked')
  })

  test('portrait alone when only it fits; null on a tiny terminal', async () => {
    expect(chooseLayout({ ...base, columns: 70, rows: 30 })?.kind).toBe('solo')
    expect(chooseLayout({ ...base, columns: 29, rows: 60 })).toBe(null)
    expect(chooseLayout({ ...base, columns: 80, rows: 7 })).toBe(null)
  })
})

describe('variants', () => {
  const weights = parseWeights('# comment\nmain\t50\nrare\t5\nzero\t0\n')

  test('canonical = NN-prefixed files with a positive weight, in dex order', async () => {
    const v = canonicalVariants(['02-rare.png', 'notes.txt', '01-main.png', '03-zero.png', 'stray.png', '04-unknown.png'], weights)
    expect(v.map(x => [x.dex, x.slug])).toEqual([
      [1, 'main'],
      [2, 'rare'],
    ])
  })

  test('weighted pick', async () => {
    const v = canonicalVariants(['01-main.png', '02-rare.png'], weights)
    expect(pick(v, () => 0)?.slug).toBe('main')
    expect(pick(v, () => 0.95)?.slug).toBe('rare')
    expect(pick([], () => 0.5)).toBe(null)
  })
})

describe('view', () => {
  test('dex line: bar, counter and new-catch prefix', async () => {
    expect(dexLine({ caught: 4, total: 17, isNew: false, slug: 'main', dexNumber: '01' })).toBe('▰▰▱▱▱▱▱▱▱▱  4/17')
    expect(dexLine({ caught: 1, total: 17, isNew: true, slug: 'duxio', dexNumber: '05' })).toBe(
      'New Bisio discovered: #05 duxio!   ▰▱▱▱▱▱▱▱▱▱  1/17',
    )
    expect(dexLine({ caught: 16, total: 17, isNew: false, slug: 'x', dexNumber: '' })).toBe('▰▰▰▰▰▰▰▰▰▱  16/17')
    expect(dexLine({ caught: 17, total: 17, isNew: false, slug: 'x', dexNumber: '' })).toBe('▰▰▰▰▰▰▰▰▰▰  17/17')
  })

  test('dex padding aligns right edges', async () => {
    expect(dexPad('side', 50, 56, 16)).toBe(50 + 4 + 56 - 16)
    expect(dexPad('solo', 40, 0, 16)).toBe(12)
    expect(dexPad('stacked', 60, 56, 100)).toBe(0)
  })

  test('wrap folds at spaces and breaks long words', async () => {
    expect(wrap('ciao a tutti quanti', 8)).toEqual(['ciao a', 'tutti', 'quanti'])
    expect(wrap('supercalifragilistic', 8)).toEqual(['supercal', 'ifragili', 'stic'])
    expect(wrap('a\nb', 8)).toEqual(['a', 'b'])
  })

  test('bubble', async () => {
    expect(bubble('solai', 20)).toEqual(['   .-------.', '   | solai |', "   '-------'", '  /', ' /'])
  })
})
