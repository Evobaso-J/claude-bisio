import { describe, expect, test } from 'claude-code/testing'

import { emptyDex, formatDuration, importLegacy, recordMiss, recordPull, type DexState, type PullResult } from './dex.ts'
import { renderHallOfFame } from './hof.ts'
import { canonicalVariants, parseWeights } from './variants.ts'

// The four-variant world of the old counter.bats.
const CANON = ['main', 'allucinato', 'rapput', 'patema']
const NOW = 1_700_000_000

function pulls(slugs: string[], canonical = CANON, start = emptyDex()): PullResult {
  let state = start
  let last: PullResult | null = null
  for (const slug of slugs) {
    last = recordPull(state, slug, canonical, NOW)
    state = last.state
  }
  return last!
}

const hofFor = (r: PullResult, slug: string, canonical = CANON) =>
  renderHallOfFame({
    name: 'Ada <Lovelace>',
    date: '2026-12-17',
    pulls: r.pulls,
    finalSlug: slug,
    completionTime: formatDuration(r.firstPullEpochBefore, NOW + 90),
    state: r.state,
    variants: canonicalVariants(
      canonical.map((s, i) => `0${i + 1}-${s}.png`),
      parseWeights('main\t45\nallucinato\t30\nrapput\t20\npatema\t5\nsolai\t10'),
    ),
    imageHref: v => `hall-of-fame/${v.file}`,
  })

describe('pulls', () => {
  test('first pull on fresh state is a new catch', async () => {
    const r = pulls(['main'])
    expect(r.isNew).toBe(true)
    expect(r.dexNumber).toBe('01')
    expect(r.caught).toBe(1)
    expect(r.total).toBe(4)
    expect(r.state.counts.main).toBe(1)
  })

  test('a duplicate pull is not new', async () => {
    const r = pulls(['main', 'main'])
    expect(r.isNew).toBe(false)
    expect(r.caught).toBe(1)
    expect(r.state.counts.main).toBe(2)
  })

  test('the completion edge fires once, on the last missing slot', async () => {
    expect(pulls(['main', 'allucinato', 'rapput']).justCompleted).toBe(false)
    const edge = pulls(['main', 'allucinato', 'rapput', 'patema'])
    expect(edge.justCompleted).toBe(true)
    expect(edge.isNew).toBe(true)
    expect(recordPull(edge.state, 'main', CANON, NOW).justCompleted).toBe(false)
  })

  test('a retired variant is pruned and completion holds', async () => {
    const done = pulls(['main', 'allucinato', 'rapput', 'patema'])
    const r = recordPull(done.state, 'main', ['main', 'allucinato', 'rapput'], NOW)
    expect(r.justCompleted).toBe(false)
    expect('patema' in r.state.counts).toBe(false)
    expect(r.caught).toBe(3)
  })

  test('a variant added after completion re-arms the edge', async () => {
    const done = pulls(['main', 'allucinato', 'rapput', 'patema'])
    const r = recordPull(done.state, 'solai', [...CANON, 'solai'], NOW)
    expect(r.justCompleted).toBe(true)
    expect(hofFor(r, 'solai', [...CANON, 'solai'])).toContain('Final catch</span><strong>solai</strong>')
  })
})

describe('streaks', () => {
  test('main and non-main streaks', async () => {
    const s = pulls(['main', 'main', 'main', 'allucinato', 'main']).state
    expect(s.mainStreak).toEqual({ current: 1, longest: 3 })
    expect(s.nonMainStreak).toEqual({ current: 0, longest: 1 })
    const t = pulls(['main', 'allucinato', 'rapput', 'patema', 'main']).state
    expect(t.nonMainStreak).toEqual({ current: 0, longest: 3 })
    expect(t.mainStreak).toEqual({ current: 1, longest: 1 })
  })

  test('first random Bisio is the first non-main pull, never overwritten', async () => {
    expect(pulls(['main', 'allucinato']).state.firstRandom).toEqual({ slug: 'allucinato', pullNumber: 2 })
    expect(pulls(['main', 'allucinato', 'rapput']).state.firstRandom).toEqual({ slug: 'allucinato', pullNumber: 2 })
  })

  test('dup streak', async () => {
    const s = pulls(['main', 'main', 'main', 'allucinato']).state
    expect(s.dupStreak).toEqual({ current: 1, longest: 3, slug: 'main' })
  })

  test('all-different streak grows and resets on a repeat', async () => {
    const s = pulls(['main', 'allucinato', 'rapput', 'patema']).state
    expect(s.diffStreak.longest).toBe(4)
    expect(s.diffStreak.set).toEqual(CANON)
    const t = pulls(['main', 'allucinato', 'main']).state
    expect(t.diffStreak).toEqual({ current: 1, longest: 2, set: ['main'] })
  })

  test('a miss keeps everything else', async () => {
    const s = recordMiss(pulls(['main', 'allucinato']).state)
    expect(s.missed).toBe(1)
    expect(s.lastSlug).toBe('allucinato')
    expect(s.firstRandom?.slug).toBe('allucinato')
  })

  test('first pull epoch is set once', async () => {
    const first = recordPull(emptyDex(), 'main', CANON, NOW)
    expect(first.state.firstPullEpoch).toBe(NOW)
    expect(recordPull(first.state, 'allucinato', CANON, NOW + 50).state.firstPullEpoch).toBe(NOW)
  })
})

describe('legacy counts.txt', () => {
  test('imports counts, streaks and comma lists; skips malformed lines', async () => {
    const s = importLegacy(
      [
        'main 1',
        'allucinato 1',
        'rapput 1',
        '__diff_streak_current 3',
        '__diff_streak_longest 3',
        '__diff_streak_set main,allucinato,rapput',
        '__last_slug rapput',
        '__main_streak_longest 1',
        '__nonmain_streak_current 2',
        '__nonmain_streak_longest 2',
        '__missed_banner 4',
        '__foo bar baz',
      ].join('\n'),
      true,
      false,
    )
    expect(s.counts).toEqual({ main: 1, allucinato: 1, rapput: 1 })
    expect(s.missed).toBe(4)
    expect(s.firstShown).toBe(true)
    expect(s.firstPullEpoch).toBe(null)
    const r = recordPull(s, 'patema', CANON, NOW)
    expect(r.state.diffStreak.longest).toBe(4)
    expect(r.state.diffStreak.set).toEqual(['main', 'allucinato', 'rapput', 'patema'])
    expect(r.justCompleted).toBe(true)
  })
})

describe('hall of fame', () => {
  const edge = pulls(['main', 'allucinato', 'rapput', 'patema'])
  const html = hofFor(edge, 'patema')

  test('carries the stats and one tile per variant', async () => {
    expect(html).toContain('<title>claude-bisio · Hall of Fame</title>')
    expect(html).toMatch(/Final catch<\/span><strong>patema<\/strong>.*· pull #4</)
    expect(html).toContain('Longest non-main streak</dt><dd><b>3 pulls</b>')
    expect(html).toContain('Longest main streak</dt><dd><b>1 pulls</b>')
    for (const [n, s] of CANON.entries()) expect(html).toContain(`<h3><span class="dim">#0${n + 1}</span> ${s}</h3>`)
    expect(html).toContain('src="hall-of-fame/04-patema.png"')
    expect(html).toContain('Ada &lt;Lovelace&gt;')
  })

  test('cards carry actual vs expected and the delta class', async () => {
    // 4 pulls, even split: main 25% actual vs 45% expected.
    expect(html).toContain('25.0% <span class="sep">/</span> 45.0%</span><span class="delta-bad">-20.0<')
  })

  test('only the final catch gets the FINAL badge', async () => {
    expect(html).toContain('<article class="card legendary"><span class="badge">FINAL</span><div class="art"><img alt="patema"')
    expect(html.split('class="badge"').length).toBe(2)
  })

  test('completion time: a duration, or unknown without a first epoch', async () => {
    expect(html).toContain('<b>1m 30s</b>completion time')
    const legacy: DexState = { ...pulls(['main', 'allucinato', 'rapput']).state, firstPullEpoch: null }
    const r = recordPull(legacy, 'patema', CANON, NOW)
    expect(hofFor(r, 'patema')).toContain('<b>unknown</b>completion time')
  })
})

test('durations', async () => {
  expect(formatDuration(null, NOW)).toBe('unknown')
  expect(formatDuration(NOW, NOW + 59)).toBe('59s')
  expect(formatDuration(NOW, NOW + 61)).toBe('1m 1s')
  expect(formatDuration(NOW, NOW + 3 * 3600 + 120)).toBe('3h 2m')
  expect(formatDuration(NOW, NOW + 2 * 86400)).toBe('2d 0h')
})
