// The portrait set: which files are Bisiodex entries, their weights, the pick.

export type Variant = {
  /** Dex number, 1-based, from the file's NN- prefix order. */
  dex: number
  slug: string
  file: string
  weight: number
}

export const MAIN = 'main'
const FILE = /^(\d\d)-([a-z0-9]+)\.png$/

/** Parses weights.tsv: `slug<TAB>weight` lines, `#` comments. */
export function parseWeights(text: string): Map<string, number> {
  const weights = new Map<string, number>()
  for (const line of text.split('\n')) {
    const [slug, weight] = line.split('\t')
    if (!slug || slug.startsWith('#') || weight === undefined) continue
    const n = Number(weight.trim())
    if (Number.isInteger(n)) weights.set(slug.trim(), n)
  }
  return weights
}

/**
 * Canonical variants in dex order: files named NN-slug.png whose slug has a
 * positive weight. Unprefixed files and unweighted slugs are skipped.
 */
export function canonicalVariants(files: readonly string[], weights: Map<string, number>): Variant[] {
  return files
    .filter(f => FILE.test(f))
    .sort()
    .flatMap(file => {
      const slug = FILE.exec(file)![2]!
      const weight = weights.get(slug) ?? 0
      return weight > 0 ? [{ slug, file, weight }] : []
    })
    .map((v, i) => ({ ...v, dex: i + 1 }))
}

/** Weighted-random pick; `random` returns [0, 1). */
export function pick(variants: readonly Variant[], random: () => number): Variant | null {
  const total = variants.reduce((n, v) => n + v.weight, 0)
  if (total <= 0) return null
  let r = random() * total
  for (const v of variants) {
    r -= v.weight
    if (r < 0) return v
  }
  return variants[variants.length - 1] ?? null
}

export const pad2 = (n: number) => String(n).padStart(2, '0')
