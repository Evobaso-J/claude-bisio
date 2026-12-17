// The Bisiodex: pull counts, streaks and the completion edge. Pure functions
// over a JSON value the mod keeps in $.store; ported from the awk state
// machine of the old bin/_counter.sh, same rules and same numbers.

import { MAIN, pad2 } from './variants.ts'

export type DexState = {
  version: 1
  /** Pulls per canonical slug. Slugs no longer canonical are dropped on write. */
  counts: Record<string, number>
  mainStreak: { current: number; longest: number }
  nonMainStreak: { current: number; longest: number }
  /** Same slug pulled back to back. */
  dupStreak: { current: number; longest: number; slug: string | null }
  /** Run of pulls with no slug repeated; `set` holds the run's slugs. */
  diffStreak: { current: number; longest: number; set: string[] }
  lastSlug: string | null
  /** First non-main canonical pull, and the total pull count it came at. */
  firstRandom: { slug: string; pullNumber: number } | null
  /** Epoch seconds of the first recorded pull; null when unknown. */
  firstPullEpoch: number | null
  /** Banners skipped because the terminal was too small. */
  missed: number
  /** The first launch forces main; later launches roll. */
  firstShown: boolean
  /** Set once the Hall of Fame has been written; unlocks /claudiosay variants. */
  hallOfFame: boolean
}

export const emptyDex = (): DexState => ({
  version: 1,
  counts: {},
  mainStreak: { current: 0, longest: 0 },
  nonMainStreak: { current: 0, longest: 0 },
  dupStreak: { current: 0, longest: 0, slug: null },
  diffStreak: { current: 0, longest: 0, set: [] },
  lastSlug: null,
  firstRandom: null,
  firstPullEpoch: null,
  missed: 0,
  firstShown: false,
  hallOfFame: false,
})

export type PullResult = {
  state: DexState
  /** Canonical slugs caught at least once, and how many there are. */
  caught: number
  total: number
  /** The pull filled an empty canonical slot. */
  isNew: boolean
  /** The pulled slug's dex number as two digits, or '' when not canonical. */
  dexNumber: string
  /** This pull caught the last missing canonical slug. */
  justCompleted: boolean
  /** Total canonical pulls after this one. */
  pulls: number
  /** firstPullEpoch as it stood before this pull. */
  firstPullEpochBefore: number | null
}

const isComplete = (canonical: readonly string[], counts: Record<string, number>) =>
  canonical.length > 0 && canonical.every(slug => (counts[slug] ?? 0) > 0)

/** Records one shown banner of `slug`. `canonical` is the dex order. */
export function recordPull(prev: DexState, slug: string, canonical: readonly string[], nowEpoch: number): PullResult {
  const counts = { ...prev.counts }
  const preComplete = isComplete(canonical, counts)
  const wasZero = (counts[slug] ?? 0) <= 0
  counts[slug] = (counts[slug] ?? 0) + 1

  const isMain = slug === MAIN
  const mainCurrent = isMain ? prev.mainStreak.current + 1 : 0
  const nonMainCurrent = isMain ? 0 : prev.nonMainStreak.current + 1

  const pulls = canonical.reduce((n, s) => n + (counts[s] ?? 0), 0)
  const isCanonical = canonical.includes(slug)

  const dupCurrent = prev.lastSlug !== null && prev.lastSlug === slug ? prev.dupStreak.current + 1 : 1
  const dupIsLonger = dupCurrent > prev.dupStreak.longest

  const inRun = prev.diffStreak.set.includes(slug)
  const diffCurrent = inRun ? 1 : prev.diffStreak.current + 1

  const state: DexState = {
    ...prev,
    counts: Object.fromEntries(canonical.map(s => [s, counts[s] ?? 0])),
    mainStreak: { current: mainCurrent, longest: Math.max(prev.mainStreak.longest, mainCurrent) },
    nonMainStreak: { current: nonMainCurrent, longest: Math.max(prev.nonMainStreak.longest, nonMainCurrent) },
    dupStreak: {
      current: dupCurrent,
      longest: dupIsLonger ? dupCurrent : prev.dupStreak.longest,
      slug: dupIsLonger ? slug : prev.dupStreak.slug,
    },
    diffStreak: {
      current: diffCurrent,
      longest: Math.max(prev.diffStreak.longest, diffCurrent),
      set: inRun ? [slug] : [...prev.diffStreak.set, slug],
    },
    lastSlug: slug,
    firstRandom:
      prev.firstRandom ?? (isCanonical && !isMain ? { slug, pullNumber: pulls } : null),
    firstPullEpoch: prev.firstPullEpoch ?? (nowEpoch > 0 ? nowEpoch : null),
  }

  const index = canonical.indexOf(slug)
  return {
    state,
    caught: canonical.filter(s => (counts[s] ?? 0) > 0).length,
    total: canonical.length,
    isNew: wasZero && isCanonical,
    dexNumber: index >= 0 ? pad2(index + 1) : '',
    justCompleted: !preComplete && isComplete(canonical, counts),
    pulls,
    firstPullEpochBefore: prev.firstPullEpoch,
  }
}

export const recordMiss = (prev: DexState): DexState => ({ ...prev, missed: prev.missed + 1 })

/**
 * Duration since the first pull, as the Hall of Fame shows it: "Ns" under a
 * minute, else the two largest units of d/h/m/s; "unknown" without a start.
 */
export function formatDuration(firstEpoch: number | null, nowEpoch: number): string {
  if (firstEpoch === null || !(firstEpoch > 0) || !Number.isFinite(nowEpoch)) return 'unknown'
  const delta = Math.max(0, Math.floor(nowEpoch - firstEpoch))
  if (delta < 60) return `${delta}s`
  const d = Math.floor(delta / 86400)
  const h = Math.floor((delta % 86400) / 3600)
  const m = Math.floor((delta % 3600) / 60)
  const s = delta % 60
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m ${s}s`
}

/**
 * Reads the zsh plugin's counts.txt (`key value` lines, `__` keys metadata)
 * into a DexState, so a migrating user keeps their progress.
 */
export function importLegacy(countsTxt: string, firstShown: boolean, hallOfFame: boolean): DexState {
  const ints = new Map<string, number>()
  const strs = new Map<string, string>()
  const counts: Record<string, number> = {}
  for (const line of countsTxt.split('\n')) {
    const m = /^([A-Za-z0-9_]+) ([A-Za-z0-9_,-]+)$/.exec(line.trim())
    if (!m) continue
    const [, key, value] = m as unknown as [string, string, string]
    const isInt = /^[0-9]+$/.test(value)
    if (key.startsWith('__')) {
      if (isInt) ints.set(key, Number(value))
      else strs.set(key, value)
    } else if (isInt) counts[key] = Number(value)
  }
  const int = (k: string) => ints.get(k) ?? 0
  const firstRandomSlug = strs.get('__first_random_slug')
  return {
    ...emptyDex(),
    counts,
    mainStreak: { current: int('__main_streak_current'), longest: int('__main_streak_longest') },
    nonMainStreak: { current: int('__nonmain_streak_current'), longest: int('__nonmain_streak_longest') },
    dupStreak: {
      current: int('__dup_streak_current'),
      longest: int('__dup_streak_longest'),
      slug: strs.get('__dup_streak_slug') ?? null,
    },
    diffStreak: {
      current: int('__diff_streak_current'),
      longest: int('__diff_streak_longest'),
      set: (strs.get('__diff_streak_set') ?? '').split(',').filter(Boolean),
    },
    lastSlug: strs.get('__last_slug') ?? null,
    firstRandom: firstRandomSlug ? { slug: firstRandomSlug, pullNumber: int('__first_random_pull_n') } : null,
    firstPullEpoch: ints.has('__first_pull_epoch') ? int('__first_pull_epoch') : null,
    missed: int('__missed_banner'),
    firstShown,
    hallOfFame,
  }
}
