// zlib (RFC 1950) + DEFLATE (RFC 1951) decoder. The mod runtime has no
// DecompressionStream, so PNG IDAT data is inflated here. Table-driven:
// each Huffman tree is a lookup indexed by the next `bits` input bits.

const LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258]
const LEN_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0]
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577]
const DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13]
const CL_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]

type Table = { entries: Int32Array; bits: number }

// Canonical Huffman code → lookup table of (symbol << 4 | length), indexed by
// the code's bits reversed (DEFLATE packs Huffman codes MSB-first into an
// LSB-first stream).
function buildTable(lengths: ArrayLike<number>): Table {
  let bits = 0
  for (let i = 0; i < lengths.length; i++) bits = Math.max(bits, lengths[i] ?? 0)
  if (bits === 0) return { entries: new Int32Array(1).fill(-1), bits: 1 }
  const count = new Uint16Array(16)
  for (let i = 0; i < lengths.length; i++) {
    const l = lengths[i] ?? 0
    count[l] = count[l]! + 1
  }
  count[0] = 0
  const next = new Uint16Array(16)
  for (let len = 1, code = 0; len < 16; len++) {
    code = (code + count[len - 1]!) << 1
    next[len] = code
  }
  const size = 1 << bits
  const entries = new Int32Array(size).fill(-1)
  for (let sym = 0; sym < lengths.length; sym++) {
    const len = lengths[sym] ?? 0
    if (len === 0) continue
    let code = next[len]!
    next[len] = code + 1
    let rev = 0
    for (let i = 0; i < len; i++) {
      rev = (rev << 1) | (code & 1)
      code >>= 1
    }
    for (let i = rev; i < size; i += 1 << len) entries[i] = (sym << 4) | len
  }
  return { entries, bits }
}

const FIXED_LIT = buildTable(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)))
const FIXED_DIST = buildTable(new Array<number>(30).fill(5))

/**
 * Inflates a zlib stream. `sizeHint` (the expected output size, when known)
 * avoids regrowing the output buffer.
 */
export function inflate(input: Uint8Array, sizeHint = input.length * 4): Uint8Array {
  if (input.length < 2 || (input[0]! & 0x0f) !== 8 || ((input[0]! << 8) | input[1]!) % 31 !== 0) {
    throw new Error('inflate: not a zlib stream')
  }
  if (input[1]! & 0x20) throw new Error('inflate: preset dictionary unsupported')

  let pos = 2
  let buf = 0
  let cnt = 0
  let out = new Uint8Array(Math.max(sizeHint, 1024))
  let len = 0

  const need = (n: number) => {
    while (cnt < n) {
      // Past the end reads zeros; a truncated stream fails on a bad symbol.
      buf |= (input[pos++] ?? 0) << cnt
      cnt += 8
    }
  }
  const take = (n: number) => {
    need(n)
    const v = buf & ((1 << n) - 1)
    buf >>>= n
    cnt -= n
    return v
  }
  const symbol = (t: Table) => {
    need(t.bits)
    const e = t.entries[buf & ((1 << t.bits) - 1)]!
    if (e < 0) throw new Error('inflate: invalid code')
    const l = e & 15
    buf >>>= l
    cnt -= l
    return e >> 4
  }
  const grow = (extra: number) => {
    if (len + extra <= out.length) return
    const bigger = new Uint8Array(Math.max(out.length * 2, len + extra))
    bigger.set(out.subarray(0, len))
    out = bigger
  }

  for (let last = 0; !last; ) {
    last = take(1)
    const type = take(2)
    if (type === 0) {
      buf = 0
      pos -= cnt >> 3 // give back whole bytes the bit buffer read ahead
      cnt = 0
      const n = input[pos]! | (input[pos + 1]! << 8)
      pos += 4
      if (pos + n > input.length) throw new Error('inflate: truncated stored block')
      grow(n)
      out.set(input.subarray(pos, pos + n), len)
      len += n
      pos += n
      continue
    }
    let lit = FIXED_LIT
    let dist = FIXED_DIST
    if (type === 2) {
      const hlit = take(5) + 257
      const hdist = take(5) + 1
      const hclen = take(4) + 4
      const cl = new Uint8Array(19)
      for (let i = 0; i < hclen; i++) cl[CL_ORDER[i]!] = take(3)
      const clTable = buildTable(cl)
      const lengths = new Uint8Array(hlit + hdist)
      for (let i = 0; i < hlit + hdist; ) {
        const s = symbol(clTable)
        if (s < 16) lengths[i++] = s
        else {
          const [repeat, value] =
            s === 16 ? [3 + take(2), i > 0 ? lengths[i - 1]! : -1] : s === 17 ? [3 + take(3), 0] : [11 + take(7), 0]
          if (value < 0 || i + repeat > lengths.length) throw new Error('inflate: bad code lengths')
          lengths.fill(value, i, i + repeat)
          i += repeat
        }
      }
      lit = buildTable(lengths.subarray(0, hlit))
      dist = buildTable(lengths.subarray(hlit))
    } else if (type !== 1) {
      throw new Error('inflate: bad block type')
    }
    for (;;) {
      const s = symbol(lit)
      if (s < 256) {
        grow(1)
        out[len++] = s
      } else if (s === 256) {
        break
      } else {
        const li = s - 257
        if (li >= 29) throw new Error('inflate: bad length symbol')
        const n = LEN_BASE[li]! + take(LEN_EXTRA[li]!)
        const di = symbol(dist)
        if (di >= 30) throw new Error('inflate: bad distance symbol')
        const d = DIST_BASE[di]! + take(DIST_EXTRA[di]!)
        if (d > len) throw new Error('inflate: distance too far back')
        grow(n)
        for (let i = 0; i < n; i++, len++) out[len] = out[len - d]!
      }
    }
  }
  return out.subarray(0, len)
}
