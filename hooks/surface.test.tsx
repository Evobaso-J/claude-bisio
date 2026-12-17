import { expect, test } from 'claude-code/testing'

import type { Row } from '../types'
import { renderArt } from './art.ts'
import { PALETTE_PNG } from './fixtures.ts'

const ROW: Row = {
  kind: 'say',
  say: {
    art: {
      ...renderArt({ width: 1, height: 2, rgba: new Uint8Array([255, 0, 0, 255, 0, 0, 255, 255]) }, 1),
      png: PALETTE_PNG,
      alt: 'Claudio Bisio #01 main',
    },
    bubble: ['   ciao'],
  },
}

const PLACED = { plugin: 'bisio', component: 'Placed', requestId: 'r1', props: { plugin: 'bisio', id: 'r1' } } as const

test('a placed row draws cells on the terminal and the PNG on desktop', async ($, on) => {
  on('state.get', (_, e) =>
    e.key === 'rows' ? { value: { value: { shape: 'rows-2', value: { r1: ROW } }, version: 1 } } : { value: { value: undefined, version: 0 } },
  )

  const term = await $.ui.mount({ ...PLACED, surface: 'terminal' })
  expect(await term.find({ type: 'Raster' })).toBeDefined()
  expect(await term.find({ type: 'Image' })).toBeUndefined()
  await term.unmount()

  const desk = await $.ui.mount({ ...PLACED, surface: 'desktop' })
  const img = await desk.find({ type: 'Image' })
  expect(img?.props.alt).toBe('Claudio Bisio #01 main')
  expect(await desk.find({ type: 'Text', text: /ciao/ })).toBeDefined()
  await desk.unmount()
})
