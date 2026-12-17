// Prints a PNG the way the mod's banner draws it (half blocks, truecolor),
// fitted into a WxH cell box. Dev helper for preview-bisio.sh and
// tune-bisio.sh; runs the mod's own decoder and renderer.
// Usage: node scripts/render-bisio.mts [--size WxH] file.png   (Node 22.18+)
import { readFileSync } from 'node:fs'

import { fitColumns, toAnsi } from '../hooks/art.ts'
import { decodePng } from '../hooks/png.ts'

const args = process.argv.slice(2)
let size = '40x40'
if (args[0] === '--size') {
  size = args[1] ?? size
  args.splice(0, 2)
}
const [w, h] = size.split('x').map(Number)
const file = args[0]
if (!file || !w || !h) {
  console.error('usage: node scripts/render-bisio.mts [--size WxH] file.png')
  process.exit(2)
}
const img = decodePng(new Uint8Array(readFileSync(file)))
process.stdout.write(`${toAnsi(img, fitColumns(img, w, h))}\n`)
