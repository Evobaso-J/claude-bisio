// Renders a Hall of Fame preview from mock state into assets/hof-demo.html,
// for visual iteration on hooks/hof.ts: edit, run, reload in the browser.
// Tiles point at assets/bisio/ directly. The output is gitignored.
// Usage: node scripts/demo-hof.mts   (Node 22.18+)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { importLegacy } from '../hooks/dex.ts'
import { renderHallOfFame } from '../hooks/hof.ts'
import { canonicalVariants, parseWeights } from '../hooks/variants.ts'

const repo = join(dirname(fileURLToPath(import.meta.url)), '..')
const bisio = join(repo, 'assets', 'bisio')
const variants = canonicalVariants(readdirSync(bisio), parseWeights(readFileSync(join(bisio, 'weights.tsv'), 'utf8')))

// A realistic-looking distribution that exercises every visual branch:
// most-pulled, dup streak with holder, all-different streak, missed banners,
// first-random slug, every rarity tier. Slugs must match assets/bisio/.
const state = importLegacy(
  `main 14
allucinato 13
photo 12
presentabisio 11
pensierisio 10
ridisio 9
hair 7
joestar 6
shrek 5
acchiappisio 5
palloncisio 4
pomodorisio 3
solisio 3
rapput 3
notbisio 2
pate 1
duxio 1
__missed_banner 3
__main_streak_longest 5
__nonmain_streak_longest 4
__dup_streak_longest 5
__dup_streak_slug main
__diff_streak_longest 4
__first_random_slug allucinato
__first_random_pull_n 2`,
  true,
  true,
)
const pulls = Object.values(state.counts).reduce((n, c) => n + c, 0)

const out = join(repo, 'assets', 'hof-demo.html')
writeFileSync(
  out,
  renderHallOfFame({
    name: 'Demo Bisio',
    date: new Date().toISOString().slice(0, 10),
    pulls,
    finalSlug: 'duxio',
    completionTime: '4d 12h',
    state,
    variants,
    imageHref: v => `bisio/${v.file}`,
  }),
)
console.log(`Wrote ${out}`)
