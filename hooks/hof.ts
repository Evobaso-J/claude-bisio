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

const signed = (n: number) => (n.toFixed(1) === '-0.0' ? '+0.0' : `${n >= 0 ? '+' : ''}${n.toFixed(1)}`)

export function renderHallOfFame(h: HallOfFame): string {
  const s = h.state
  const name = esc(h.name)
  const count = (v: Variant) => s.counts[v.slug] ?? 0
  const totalCount = h.variants.reduce((n, v) => n + count(v), 0)
  const totalWeight = h.variants.reduce((n, v) => n + v.weight, 0)
  const caught = h.variants.filter(v => count(v) > 0).length
  const total = h.variants.length
  const pct = (n: number, of: number) => (of > 0 ? (n * 100) / of : 0)

  // Most pulled: count desc, slug asc.
  const most = [...h.variants].sort((a, b) => count(b) - count(a) || (a.slug < b.slug ? -1 : 1))[0]
  const row = (label: string, value: string, note = '') =>
    `<div><dt>${label}</dt><dd><b>${value}</b>${note ? ` <span class="dim">${note}</span>` : ''}</dd></div>`
  const luck = [
    most ? row('Most pulled', most.slug, `${count(most)}×`) : row('Most pulled', '—'),
    s.firstRandom && s.firstRandom.pullNumber > 0
      ? row('First variant seen', s.firstRandom.slug, `pull #${s.firstRandom.pullNumber}`)
      : row('First variant seen', '—'),
  ].join('')
  const streaks = [
    row('Longest main streak', `${s.mainStreak.longest} pulls`),
    row('Longest non-main streak', `${s.nonMainStreak.longest} pulls`),
    s.dupStreak.longest > 0
      ? row('Longest dup streak', `${s.dupStreak.longest} pulls`, s.dupStreak.slug ? `(${s.dupStreak.slug})` : '')
      : row('Longest dup streak', '—'),
    row('Longest all-different streak', s.diffStreak.longest > 0 ? `${s.diffStreak.longest} pulls` : '—'),
  ].join('')

  // Bars share one scale so lengths compare across cards.
  const scale =
    Math.ceil(Math.max(...h.variants.flatMap(v => [pct(count(v), totalCount), pct(v.weight, totalWeight)]), 0)) || 1
  const cards = h.variants
    .map(v => {
      const t = tier(v.weight)
      const actual = pct(count(v), totalCount)
      const expected = pct(v.weight, totalWeight)
      const delta = actual - expected
      const cls = Math.abs(delta) < 5 ? 'delta-good' : Math.abs(delta) < 15 ? 'delta-warn' : 'delta-bad'
      return `<article class="card ${t.cls}">${v.slug === h.finalSlug ? '<span class="badge">FINAL</span>' : ''}<div class="art"><img alt="${v.slug}" src="${esc(h.imageHref(v))}"></div><div class="body"><h3><span class="dim">#${String(v.dex).padStart(2, '0')}</span> ${v.slug}</h3><div class="row"><span class="tier">${t.label}</span><span class="dim"><b>${count(v)}</b>×</span></div><div class="bar" role="img" aria-label="Actual ${actual.toFixed(1)}% of pulls, expected ${expected.toFixed(1)}%"><span class="fill" style="width:${((actual / scale) * 100).toFixed(2)}%"></span><span class="tick" style="left:${((expected / scale) * 100).toFixed(2)}%"></span></div><div class="row dim"><span>${actual.toFixed(1)}% <span class="sep">/</span> ${expected.toFixed(1)}%</span><span class="${cls}">${signed(delta)}</span></div></div></article>`
    })
    .join('\n')

  // One weight per tier, in tier() order.
  const tiers = [5, 20, 30, Infinity]
    .map(tier)
    .map(
      t =>
        `<li class="${t.cls}"><span class="sw" aria-hidden="true"></span><span class="tier">${t.label}</span><span>${h.variants.filter(v => tier(v.weight).cls === t.cls).length}</span></li>`,
    )
    .join('')

  const fin = h.variants.find(v => v.slug === h.finalSlug)
  const finTier = fin ? tier(fin.weight) : null

  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<title>claude-bisio · Hall of Fame</title>
<style>
  :root { --bg:#0d0d0d; --fg:#d4d4d4; --acc:#ffd700; --title:#D97757; --dim:#888; --line:#333; --card:#161616; --track:#2a2a2a; --good:#7cc97c; --warn:#e0c068; --bad:#e57c7c; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--fg); font: 14px/1.4 "SF Mono","Cascadia Mono",Menlo,Consolas,monospace; }
  a { color: var(--acc); text-decoration: none; }
  a:hover { color: #fff1a0; }
  h1, h2, h3, p, dl, dd, ul { margin: 0; }
  .dim { color: var(--dim); }
  .wrap { max-width: 1400px; margin: 0 auto; padding: 24px 32px 32px; }
  header { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 24px; padding-bottom: 16px; border-bottom: 1px solid var(--line); }
  h1 { color: var(--title); font-size: 22px; letter-spacing: .04em; }
  .progress { margin-left: auto; display: flex; align-items: center; gap: 12px; }
  .track { width: 140px; height: 6px; border-radius: 3px; background: var(--track); overflow: hidden; }
  .track div { height: 100%; background: var(--acc); }
  .progress b { color: var(--acc); font-size: 16px; }
  .layout { display: flex; flex-wrap: wrap; gap: 24px; margin-top: 20px; align-items: flex-start; }
  main { flex: 999 1 720px; min-width: 0; }
  h2 { color: var(--acc); font-size: 15px; letter-spacing: .06em; text-transform: uppercase; }
  .dex-head { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; margin-bottom: 12px; font-size: 12px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
  .legendary { --t:#D97757; } .rare { --t:#c060e0; } .uncommon { --t:#6cb0ff; } .common { --t:#888; }
  .tier { color: var(--t); font-weight: 700; letter-spacing: .06em; text-transform: uppercase; font-size: 11px; }
  .card { position: relative; display: flex; flex-direction: column; background: var(--card); border: 1px solid color-mix(in srgb, var(--t) 60%, transparent); border-radius: 6px; overflow: hidden; outline: 1px solid transparent; outline-offset: 3px; transition: outline-color .15s, transform .15s; }
  .card:hover { outline-color: var(--acc); transform: translateY(-2px); }
  .card.common { border-color: var(--line); }
  .card.legendary { --c: 34px; border: 2px solid var(--t); box-shadow: 0 0 0 1px #D9775733, 0 0 22px #D9775740; }
  .card::before { content: ""; position: absolute; top: 0; left: 0; z-index: 1; border-top: var(--c, 24px) solid var(--t); border-right: var(--c, 24px) solid transparent; }
  .badge { position: absolute; top: 8px; right: 8px; z-index: 1; padding: 2px 6px; border-radius: 3px; background: var(--acc); color: var(--bg); font-size: 11px; font-weight: 700; letter-spacing: .05em; }
  .art { height: 150px; padding: 10px 10px 0; display: flex; align-items: flex-end; justify-content: center; background: radial-gradient(ellipse at 50% 85%, color-mix(in srgb, var(--t) 20%, transparent), transparent 70%); }
  .common .art { background: radial-gradient(ellipse at 50% 85%, color-mix(in srgb, var(--t) 12%, transparent), transparent 70%); }
  .art img { display: block; max-width: 100%; max-height: 100%; object-fit: contain; }
  .body { padding: 10px 10px 12px; display: flex; flex-direction: column; gap: 6px; }
  .card h3 { font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
  .card h3 .dim { font-weight: 400; }
  .row { display: flex; justify-content: space-between; align-items: baseline; font-size: 12px; font-variant-numeric: tabular-nums; }
  .row b { color: var(--fg); font-size: 14px; }
  .sep { color: #666; }
  .bar { position: relative; height: 12px; margin-top: 2px; }
  .bar::before { content: ""; position: absolute; inset: 3px 0; border-radius: 3px; background: var(--track); }
  .fill { position: absolute; left: 0; top: 3px; height: 6px; min-width: 3px; border-radius: 3px; background: var(--t); }
  .tick { position: absolute; top: 0; width: 2px; height: 12px; margin-left: -1px; background: var(--fg); }
  .delta-good { color: var(--good); } .delta-warn { color: var(--warn); } .delta-bad { color: var(--bad); }
  .legend { border: 1px dashed var(--line); border-radius: 6px; padding: 12px; display: flex; flex-direction: column; gap: 10px; font-size: 12px; line-height: 1.45; color: var(--dim); }
  .legend h3 { font-size: 12px; color: var(--fg); letter-spacing: .06em; text-transform: uppercase; }
  .legend ul { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 4px; }
  .legend li { display: flex; align-items: center; gap: 8px; }
  .legend li > :last-child { margin-left: auto; }
  .sw { border-top: 10px solid var(--t); border-right: 10px solid transparent; }
  .player { flex: 1 1 320px; max-width: 100%; position: sticky; top: 24px; background: var(--card); border: 1px solid var(--line); border-radius: 8px; overflow: hidden; }
  .player > * { padding: 16px 18px; border-bottom: 1px solid var(--line); }
  .player > :last-child { border-bottom: 0; }
  .pc-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; font-size: 12px; }
  .player h3 { margin-bottom: 12px; color: var(--title); font-size: 12px; letter-spacing: .08em; text-transform: uppercase; }
  .big { display: flex; gap: 16px; margin-bottom: 14px; font-size: 12px; color: var(--dim); }
  .big > div { flex: 1; }
  .big b { display: block; margin-bottom: 4px; color: var(--acc); font-size: 30px; line-height: 1; }
  .final-catch { display: flex; align-items: center; gap: 12px; padding: 8px 10px; border: 1px solid var(--title); border-radius: 6px; background: var(--bg); font-size: 12px; }
  .final-catch img { width: 52px; height: 60px; flex: none; object-fit: contain; }
  .final-catch > div { min-width: 0; }
  .final-catch strong { display: block; font-size: 16px; overflow-wrap: anywhere; }
  .player dl { display: flex; flex-direction: column; gap: 8px; font-size: 13px; }
  .player dl > div { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
  .player dt { color: var(--dim); }
  .player dd { flex: none; text-align: right; }
  .player dd b { color: var(--acc); }
  .player dl.missed { margin-top: 12px; padding-top: 12px; border-top: 1px dashed var(--line); }
  .player dl.missed b { color: var(--fg); }
  footer { margin-top: 28px; padding-top: 14px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; font-size: 13px; color: var(--dim); }
</style>
</head><body><div class="wrap">
<header><h1>✦ Hall of Fame ✦</h1><p class="dim">${name} · <time datetime="${h.date}">${h.date}</time></p><div class="progress"><div class="track" aria-hidden="true"><div style="width:${pct(caught, total).toFixed(2)}%"></div></div><p><b>${caught}/${total}</b> complete</p></div></header>
<div class="layout">
<main>
<div class="dex-head"><h2>Bisiodex</h2><p class="dim">${total} variants · dex order · ${h.pulls} pulls</p></div>
<div class="grid">
${cards}
<aside class="legend common" aria-label="How to read the cards"><h3>Legend</h3><ul>${tiers}</ul><div class="bar" aria-hidden="true"><span class="fill" style="width:62%"></span><span class="tick" style="left:48%"></span></div><p>Bar: your share of ${totalCount} pulls. Tick: expected share (weight / ${totalWeight}). Right: gap in points.</p></aside>
</div>
</main>
<aside class="player" aria-labelledby="pc-title">
<div class="pc-head"><h2 id="pc-title">Player card</h2><span class="dim">${name}</span></div>
<section><h3>Completion</h3><div class="big"><div><b>${h.pulls}</b>total pulls</div><div><b>${h.completionTime}</b>completion time</div></div><div class="final-catch ${finTier?.cls ?? ''}">${fin ? `<img alt="" src="${esc(h.imageHref(fin))}">` : ''}<div><span class="dim">Final catch</span><strong>${h.finalSlug}</strong>${finTier ? `<span class="tier">${finTier.label}</span> ` : ''}<span class="dim">· pull #${h.pulls}</span></div></div></section>
<section><h3>Luck</h3><dl>${luck}</dl></section>
<section><h3>Streaks</h3><dl>${streaks}</dl><dl class="missed">${row('Missed (tiny terminal)', String(s.missed))}</dl></section>
</aside>
</div>
<footer><span>Bisiodex completed by ${name} on ${h.date}</span><a href="https://github.com/Evobaso-J/claude-bisio">github.com/Evobaso-J/claude-bisio</a></footer>
</div></body></html>
`
}
