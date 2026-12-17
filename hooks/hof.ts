// The Hall of Fame page, written once when the Bisiodex completes. Ported
// from the old bin/_counter.sh. Tiles point at PNG copies beside the page:
// inlined as base64 they would pass $.fs.write's 4 MiB limit.

import type { DexState } from './dex.ts'
import type { Variant } from './variants.ts'

export type HallOfFame = {
  name: string
  /** YYYY-MM-DD */
  date: string
  /** Total pulls; the final catch is pull number `pulls`. */
  pulls: number
  finalSlug: string
  completionTime: string
  state: DexState
  variants: readonly Variant[]
  /** The tile image's URL, relative to the page. */
  imageHref: (v: Variant) => string
}

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;').replace(/"/g, '&quot;')

export function tier(weight: number): { cls: string; label: string } {
  if (weight <= 5) return { cls: 'legendary', label: 'Legendary' }
  if (weight <= 20) return { cls: 'rare', label: 'Rare' }
  if (weight <= 30) return { cls: 'uncommon', label: 'Uncommon' }
  return { cls: 'common', label: 'Common' }
}

const signed = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}`

export function renderHallOfFame(h: HallOfFame): string {
  const s = h.state
  const count = (v: Variant) => s.counts[v.slug] ?? 0
  const totalCount = h.variants.reduce((n, v) => n + count(v), 0)
  const totalWeight = h.variants.reduce((n, v) => n + v.weight, 0)

  // Most pulled: count desc, slug asc.
  const most = [...h.variants].sort((a, b) => count(b) - count(a) || (a.slug < b.slug ? -1 : 1))[0]
  const mostValue = most ? `<b>${most.slug}</b> (${count(most)}×)` : '—'
  const firstRandomValue =
    s.firstRandom && s.firstRandom.pullNumber > 0 ? `<b>${s.firstRandom.slug}</b> (pull #${s.firstRandom.pullNumber})` : '—'
  const dupValue =
    s.dupStreak.longest > 0
      ? s.dupStreak.slug
        ? `<b>${s.dupStreak.longest} pulls</b> (${s.dupStreak.slug})`
        : `<b>${s.dupStreak.longest} pulls</b>`
      : '—'
  const diffValue = s.diffStreak.longest > 0 ? `<b>${s.diffStreak.longest} pulls</b>` : '—'

  const rngRows = h.variants
    .map(v => {
      const actual = totalCount > 0 ? (count(v) * 100) / totalCount : 0
      const expected = totalWeight > 0 ? (v.weight * 100) / totalWeight : 0
      const delta = actual - expected
      const cls = Math.abs(delta) < 5 ? 'delta-good' : Math.abs(delta) < 15 ? 'delta-warn' : 'delta-bad'
      return `<tr><td>${v.slug}</td><td class="num">${actual.toFixed(1)}%</td><td class="num">${expected.toFixed(1)}%</td><td class="num ${cls}">${signed(delta)}%</td></tr>`
    })
    .join('\n')

  const tiles = h.variants
    .map(v => {
      const t = tier(v.weight)
      return `<article class="tile"><img alt="${v.slug}" src="${esc(h.imageHref(v))}"><h3>#${String(v.dex).padStart(2, '0')} ${v.slug}</h3><div class="tile-footer"><span class="tile-rarity rarity-${t.cls}">${t.label}</span><span class="tile-pulls">Number of Pulls: <b>${count(v)}</b></span></div></article>`
    })
    .join('\n')

  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<title>claude-bisio · Hall of Fame</title>
<style>
  :root { --bg:#0d0d0d; --fg:#d4d4d4; --acc:#ffd700; --dim:#888; --line:#333; --card:#161616; --good:#7cc97c; --warn:#e0c068; --bad:#e57c7c; }
  * { box-sizing: border-box; }
  body { background: var(--bg); color: var(--fg); font-family: "SF Mono","Cascadia Mono",Menlo,Consolas,monospace; margin: 0 auto; padding: 2rem; max-width: 1100px; }
  h1, h2, h3 { color: var(--acc); margin: 0 0 .5rem; }
  h1 { font-size: 1.6rem; letter-spacing: .04em; }
  h2 { font-size: 1.05rem; margin: 0 0 .75rem; letter-spacing: .03em; }
  header { display: flex; justify-content: space-between; align-items: baseline; gap: 1rem; flex-wrap: wrap; border-bottom: 1px solid var(--line); padding-bottom: 1rem; margin-bottom: 1.5rem; }
  header .meta { color: var(--dim); font-size: .9rem; }
  header .repo-link { color: var(--acc); text-decoration: none; font-size: .85rem; white-space: nowrap; }
  header .repo-link:hover { text-decoration: underline; }
  .stats-card { background: var(--card); border: 1px solid var(--line); border-radius: 6px; padding: 1.25rem 1.5rem; margin-bottom: 2rem; }
  .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.1rem 1.5rem; }
  .stat { min-width: 0; font-size: 1rem; line-height: 1.35; }
  .stat-label { display: block; color: var(--dim); font-size: .72rem; text-transform: uppercase; letter-spacing: .06em; margin-bottom: .15rem; }
  .stat b { color: var(--acc); font-weight: 600; }
  section.panel { background: var(--card); border: 1px solid var(--line); border-radius: 6px; padding: 1rem 1.25rem; margin-bottom: 1.5rem; }
  section.panel ol, section.panel ul { margin: 0; padding-left: 1.25rem; }
  section.panel li { margin: .15rem 0; }
  section.panel li b { color: var(--acc); }
  .table-wrap { overflow-x: auto; }
  table.dex { width: 100%; border-collapse: collapse; font-size: .92rem; }
  table.dex th, table.dex td { padding: .4rem 1rem; text-align: left; border-bottom: 1px solid var(--line); white-space: nowrap; }
  table.dex th:first-child, table.dex td:first-child { padding-left: 0; }
  table.dex th:last-child, table.dex td:last-child { padding-right: 0; }
  table.dex th { color: var(--acc); font-weight: 600; }
  table.dex tbody tr:nth-child(even) { background: rgba(255,255,255,0.02); }
  table.dex th.num, table.dex td.num { text-align: right; font-variant-numeric: tabular-nums; }
  .delta-good { color: var(--good); }
  .delta-warn { color: var(--warn); }
  .delta-bad  { color: var(--bad); }
  .panels-2col { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem; }
  @media (max-width: 700px) { .panels-2col { grid-template-columns: 1fr; } }
  .panels-2col > section.panel { margin-bottom: 0; }
  .table-scroll { max-height: 200px; overflow-y: auto; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-top: 1rem; }
  @media (max-width: 800px) { .grid { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 500px) { .grid { grid-template-columns: 1fr; } }
  .tile { display: flex; flex-direction: column; align-items: center; border: 1px solid var(--line); padding: .8rem; text-align: center; transition: border-color .15s; }
  .tile:hover { border-color: var(--acc); }
  .tile img { max-width: 100%; max-height: 280px; width: auto; height: auto; object-fit: contain; margin: 0 auto; image-rendering: pixelated; }
  .tile h3 { font-size: 1rem; margin-top: auto; padding-top: .5rem; }
  .tile-footer { display: flex; justify-content: space-between; align-items: baseline; width: 100%; padding-top: .5rem; font-size: .9rem; }
  .tile-pulls { color: var(--dim); }
  .tile-pulls b { color: var(--fg); font-weight: 600; }
  .tile-rarity { font-weight: 600; letter-spacing: .04em; text-transform: uppercase; font-size: .8rem; }
  .rarity-legendary { color: #D97757; }
  .rarity-rare      { color: #c060e0; }
  .rarity-uncommon  { color: #6cb0ff; }
  .rarity-common    { color: #888; }
  footer { margin-top: 2rem; padding-top: 1rem; border-top: 1px solid var(--line); color: var(--dim); font-size: .85rem; }
  footer a { color: var(--acc); text-decoration: none; }
</style>
</head><body>
<header><div class="header-title"><h1>✦ Hall of Fame ✦</h1><div class="meta">${esc(h.name)} · ${h.date}</div></div><a class="repo-link" href="https://github.com/Evobaso-J/claude-bisio">github.com/Evobaso-J/claude-bisio</a></header>
<div class="stats-card">
<section class="stats">
<div class="stat"><span class="stat-label">Total pulls:</span> <b>${h.pulls}</b></div>
<div class="stat"><span class="stat-label">Completion time:</span> <b>${h.completionTime}</b></div>
<div class="stat"><span class="stat-label">Final catch:</span> <b>${h.finalSlug}</b> (pull #${h.pulls})</div>
<div class="stat"><span class="stat-label">Most pulled:</span> ${mostValue}</div>
<div class="stat"><span class="stat-label">First variant seen:</span> ${firstRandomValue}</div>
<div class="stat"><span class="stat-label">Longest streak of main bisio:</span> <b>${s.mainStreak.longest} pulls</b></div>
<div class="stat"><span class="stat-label">Longest non-main streak:</span> <b>${s.nonMainStreak.longest} pulls</b></div>
<div class="stat"><span class="stat-label">Longest dup streak:</span> ${dupValue}</div>
<div class="stat"><span class="stat-label">Longest all-different streak:</span> ${diffValue}</div>
<div class="stat"><span class="stat-label">Missed (tiny terminal):</span> <b>${s.missed}</b></div>
</section>
</div>
<section class="panel"><h2>RNG sanity</h2><div class="table-wrap table-scroll">
<table class="dex"><thead><tr><th>Variant</th><th class="num">Actual %</th><th class="num">Expected %</th><th class="num">Δ</th></tr></thead><tbody>
${rngRows}
</tbody></table></div></section>
<section class="grid">
${tiles}
</section>
</body></html>
`
}
