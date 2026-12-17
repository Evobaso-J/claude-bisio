import { atom, read, update } from 'claude-code'
import type { Elements, EngineInterface, PluginOptions, Register } from 'claude-code'

import type { Art, Banner, Row } from '../types'
import { fitColumns, renderArt } from './art.ts'
import { decodeBase64 } from './base64.ts'
import { emptyDex, formatDuration, importLegacy, recordMiss, recordPull, type DexState } from './dex.ts'
import { renderHallOfFame } from './hof.ts'
import { chooseLayout, GUTTER } from './layout.ts'
import { decodePng } from './png.ts'
import { canonicalVariants, MAIN, parseWeights, pick, type Variant } from './variants.ts'
import { bubble, bubbleWidth, dexLine, dexPad, sayColumns } from './view.ts'

const welcome = atom({ plugin: 'bisio', key: 'welcome' } as const, null, { shape: 'welcome-1' })
const rows = atom({ plugin: 'bisio', key: 'rows' } as const, {}, { shape: 'rows-1' })

type $ = EngineInterface

type Options = {
  reserve: number
  maxHeight: number
  titleColor: string
  dexColor: string
  counter: boolean
}

type Assets = { variants: Variant[]; claudeCode: string[]; bisio: string[] }

const DEX_KEY = 'dex'
const DEFAULT_ROWS = 40

// Module state: starts over on a reload, which is fine for all of it.
let options: Options = readOptions({})
let welcomeStarted = false
let lastRows = DEFAULT_ROWS
let placedCount = 0
let assets: Promise<Assets> | null = null

function readOptions(raw: PluginOptions): Options {
  const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
  return {
    reserve: num(raw.reserve, 4),
    maxHeight: num(raw.maxHeight, 35),
    titleColor: typeof raw.titleColor === 'string' && raw.titleColor ? raw.titleColor : '#D97757',
    dexColor: typeof raw.dexColor === 'string' && raw.dexColor ? raw.dexColor : '#FFC367',
    counter: raw.counter !== false,
  }
}

const lines = (text: string) => text.replace(/\n+$/, '').split('\n')
const widest = (ls: readonly string[]) => Math.max(0, ...ls.map(l => l.length))

// ---- files and state --------------------------------------------------------

function loadAssets($: $): Promise<Assets> {
  assets ??= readAssets($).catch(err => {
    assets = null
    throw err
  })
  return assets
}

async function readAssets($: $): Promise<Assets> {
  const dir = `${$.plugin.root}/assets`
  const [weights, files, claudeCode, bisio] = await Promise.all([
    $.fs.read(`${dir}/bisio/weights.tsv`),
    $.fs.list(`${dir}/bisio`),
    $.fs.read(`${dir}/title-claude-code.txt`),
    $.fs.read(`${dir}/title-bisio.txt`),
  ])
  return {
    variants: canonicalVariants(
      files.map(f => f.name),
      parseWeights(weights),
    ),
    claudeCode: lines(claudeCode),
    bisio: lines(bisio),
  }
}

/** Where the zsh plugin kept its state; the Hall of Fame still goes there. */
async function stateDir($: $): Promise<string> {
  const xdg = await $.env.get('XDG_STATE_HOME')
  const home = await $.env.get('HOME')
  return `${xdg || `${home ?? ''}/.local/state`}/claude-bisio`
}

function exists($: $, path: string): Promise<boolean> {
  return $.fs.stat(path).then(
    () => true,
    () => false,
  )
}

/** The mod's first run: carries over the zsh plugin's counts.txt, if any. */
async function freshDex($: $): Promise<DexState> {
  const dir = await stateDir($)
  const [firstShown, hallOfFame] = await Promise.all([
    exists($, `${dir}/first-shown`),
    exists($, `${dir}/hall-of-fame.html`),
  ])
  const legacy = await $.fs.read(`${dir}/counts.txt`).catch(() => null)
  return legacy === null ? { ...emptyDex(), firstShown, hallOfFame } : importLegacy(legacy, firstShown, hallOfFame)
}

const isDex = (v: unknown): v is DexState => (v as DexState | undefined)?.version === 1

async function readDex($: $): Promise<DexState> {
  const value = await $.store.get(DEX_KEY)
  return isDex(value) ? value : freshDex($)
}

/** Applies `change` to the stored dex, retrying when another session wrote first. */
async function changeDex<T>($: $, change: (dex: DexState) => { state: DexState; result: T }): Promise<T> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const held = await $.store.get(DEX_KEY, { isVersioned: true })
    const next = change(isDex(held.value) ? held.value : await freshDex($))
    const { isSet } = await $.store.set(DEX_KEY, next.state, { ifVersion: held.version })
    if (isSet) return next.result
  }
  throw new Error('the Bisiodex store stayed busy')
}

async function identity($: $): Promise<string> {
  const git = await $.process.run(['git', 'config', '--global', 'user.name']).catch(() => null)
  const name = git?.exitCode === 0 ? git.stdout.trim() : ''
  return name || (await $.env.get('USER')) || 'anonymous'
}

async function writeHallOfFame(
  $: $,
  a: Assets,
  state: DexState,
  slug: string,
  pulls: number,
  firstEpoch: number | null,
): Promise<string> {
  const dir = await stateDir($)
  const nowMs = await $.clock.now()
  const d = new Date(nowMs)
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  await Promise.all(a.variants.map(v => $.fs.copy(`${$.plugin.root}/assets/bisio/${v.file}`, `${dir}/hall-of-fame/${v.file}`)))
  const html = renderHallOfFame({
    name: await identity($),
    date,
    pulls,
    finalSlug: slug,
    completionTime: formatDuration(firstEpoch, Math.floor(nowMs / 1000)),
    state,
    variants: a.variants,
    imageHref: v => `hall-of-fame/${v.file}`,
  })
  const path = `${dir}/hall-of-fame.html`
  await $.fs.write(path, html)
  return `file://${path}`
}

/** The Hall of Fame command, offered once the Bisiodex is complete. */
async function registerHallOfFame($: $) {
  await $.command.register({ name: 'halloffame', description: 'Open your Bisio Hall of Fame' })
}

async function openHallOfFame($: $): Promise<string> {
  const path = `${await stateDir($)}/hall-of-fame.html`
  if (!(await exists($, path))) return `No Hall of Fame at ${path}.`
  const { platform } = await $.session.info()
  const argv =
    platform === 'macos' ? ['open', path] : platform === 'windows' ? ['cmd', '/c', 'start', '', path] : ['xdg-open', path]
  await $.process.run(argv).catch((err: unknown) => $.ui.log(`bisio: Hall of Fame not opened: ${String(err)}`, { to: 'debug' }))
  return `file://${path}`
}

async function decode($: $, v: Variant) {
  const { base64 } = await $.fs.read(`${$.plugin.root}/assets/bisio/${v.file}`, { as: 'bytes' })
  return decodePng(decodeBase64(base64))
}

// ---- the banner ---------------------------------------------------------------

/** Picks, renders and records one banner; null when the terminal is too small. */
async function makeBanner($: $, columns: number, termRows: number): Promise<Banner | null> {
  const a = await loadAssets($)
  const dex = await readDex($)
  const firstEver = !dex.firstShown
  const main = a.variants.find(v => v.slug === MAIN)
  const variant = (firstEver && main) || pick(a.variants, Math.random)
  if (!variant) return null

  const img = await decode($, variant)
  const titleWidth = Math.max(widest(a.claudeCode), widest(a.bisio))
  const layout = chooseLayout({
    columns,
    rows: termRows,
    titleWidth,
    titleHeight: a.claudeCode.length + 2 + a.bisio.length,
    aspect: img.height / img.width / 2,
    reserve: options.reserve,
    maxHeight: options.maxHeight,
  })
  if (!layout) {
    if (options.counter) await changeDex($, d => ({ state: recordMiss(d), result: null }))
    return null
  }

  const art = renderArt(img, fitColumns(img, layout.width, layout.height))
  const banner: Banner = {
    layout: layout.kind,
    art,
    claudeCode: layout.kind === 'solo' ? [] : a.claudeCode,
    bisio: layout.kind === 'solo' ? [] : a.bisio,
    dex: null,
    hallOfFame: null,
  }
  if (!options.counter) {
    if (firstEver) await changeDex($, d => ({ state: { ...d, firstShown: true }, result: null }))
    return banner
  }

  const nowEpoch = Math.floor((await $.clock.now()) / 1000)
  const canonical = a.variants.map(v => v.slug)
  const pull = await changeDex($, d => {
    const r = recordPull(d, variant.slug, canonical, nowEpoch)
    return { state: { ...r.state, firstShown: true, hallOfFame: r.state.hallOfFame || r.justCompleted }, result: r }
  })
  // The first launch introduces main without the progress line.
  if (!firstEver) {
    const text = dexLine({ ...pull, slug: variant.slug })
    banner.dex = { text, pad: dexPad(layout.kind, art.columns, titleWidth, text.length), isNew: pull.isNew }
  }
  if (pull.justCompleted) {
    banner.hallOfFame = await writeHallOfFame($, a, pull.state, variant.slug, pull.pulls, pull.firstPullEpochBefore).catch(
      (err: unknown) => {
        $.ui.log(`bisio: Hall of Fame not written: ${String(err)}`, { to: 'debug' })
        return null
      },
    )
    if (banner.hallOfFame) await registerHallOfFame($)
  }
  return banner
}

async function makeSay($: $, message: string, columns: number): Promise<Row> {
  const a = await loadAssets($)
  const dex = await readDex($)
  // Variants stay a banner-only discovery until the Hall of Fame.
  const locked = options.counter && !dex.hallOfFame
  const variant = (locked && a.variants.find(v => v.slug === MAIN)) || pick(a.variants, Math.random)
  if (!variant) throw new Error('no portrait found')
  const art = renderArt(await decode($, variant), sayColumns(columns))
  return { kind: 'say', say: { art, bubble: bubble(message, bubbleWidth(columns, art.columns)) } }
}

async function startWelcome($: $, columns: number, termRows: number) {
  try {
    const b = await makeBanner($, columns, termRows)
    await update($, welcome, () => b)
  } catch (err) {
    $.ui.log(`bisio: banner failed: ${String(err)}`, { to: 'debug' })
  }
}

async function place($: $, row: Row) {
  const id = `row-${placedCount++}-${Math.floor(Math.random() * 1e9)}`
  await update($, rows, all => ({ ...all, [id]: row }))
  await $.ui.place({ id })
}

// ---- drawing -----------------------------------------------------------------

type El = Elements['terminal']

function drawArt(el: El, art: Art) {
  const { Raster } = el
  return <Raster key="art" columns={art.columns} rows={art.rows} cells={art.cells} />
}

function drawTitles(el: El, b: Banner, center: number | null) {
  const { Text } = el
  const block = (ls: string[], k: string) => {
    const pad = center === null ? 0 : Math.max(0, Math.floor((center - widest(ls)) / 2))
    return ls.map((l, i) => (
      <Text key={`${k}${i}`} color={options.titleColor} bold wrap="clip">
        {' '.repeat(pad) + l}
      </Text>
    ))
  }
  return [...block(b.claudeCode, 'cc'), <Text key="gap"> </Text>, ...block(b.bisio, 'bi')]
}

function drawBanner(el: El, b: Banner) {
  const { Box, Text, Link } = el
  const titleHeight = b.claudeCode.length + 2 + b.bisio.length
  const body =
    b.layout === 'side' ? (
      <Box key="body" flexDirection="row">
        {drawArt(el, b.art)}
        <Box
          key="titles"
          flexDirection="column"
          marginLeft={GUTTER}
          paddingTop={Math.max(0, Math.floor((b.art.rows - titleHeight) / 2))}
        >
          {drawTitles(el, b, null)}
        </Box>
      </Box>
    ) : b.layout === 'stacked' ? (
      <Box key="body" flexDirection="column">
        {drawArt(el, b.art)}
        <Text key="sp"> </Text>
        {drawTitles(el, b, b.art.columns)}
      </Box>
    ) : (
      <Box key="body">{drawArt(el, b.art)}</Box>
    )
  return (
    <Box flexDirection="column" marginTop={1} marginBottom={1}>
      {body}
      {b.dex ? (
        <Text key="dex" color={options.dexColor} bold wrap="clip">
          {' '.repeat(b.dex.pad) + b.dex.text}
        </Text>
      ) : null}
      {b.hallOfFame ? (
        <Text key="hof">
          <Text key="all" color="yellow" bold>
            {'All Bisio discovered! '}
          </Text>
          <Link key="link" href={b.hallOfFame} label="Access the hall of fame" />
        </Text>
      ) : null}
    </Box>
  )
}

function drawSay(el: El, row: Row & { kind: 'say' }) {
  const { Box, Text } = el
  return (
    <Box flexDirection="row" marginTop={1} marginBottom={1}>
      {drawArt(el, row.say.art)}
      <Box key="bubble" flexDirection="column" marginLeft={2}>
        {row.say.bubble.map((l, i) => (
          <Text key={`b${i}`} wrap="clip">
            {l}
          </Text>
        ))}
      </Box>
    </Box>
  )
}

// ---- hooks -----------------------------------------------------------------------

export const register: Register = (on, raw) => {
  options = readOptions(raw)

  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'bisio', description: 'Show a Bisio banner (counts as a Bisiodex pull)' })
    await $.command.register({ name: 'claudiosay', description: 'Bisio says your text in a speech bubble' })
    if (options.counter && (await readDex($)).hallOfFame) await registerHallOfFame($)
    return next(e)
  })

  // The banner sits above Claude's own logo, on both terminal layouts.
  on('ui.render', { component: 'Welcome' }, async ($, e, next) => {
    const logo = await next(e)
    if (!e.props.isLive || !e.viewport) return logo
    lastRows = e.viewport.rows
    if (!welcomeStarted) {
      welcomeStarted = true
      void startWelcome($, e.viewport.columns, e.viewport.rows)
    }
    const b = await read($, welcome)
    if (!b) return logo
    const el = $.ui.resolve(e)
    if (!('Raster' in el)) return logo
    const { Box } = el
    return (
      <Box flexDirection="column">
        {drawBanner(el, b)}
        {logo}
      </Box>
    )
  })

  on('ui.render', { component: 'Placed' }, async ($, e, next) => {
    if (e.props.plugin !== $.plugin.name) return next(e)
    const el = $.ui.resolve(e)
    const row = (await read($, rows))[e.props.id]
    // Raster is the terminal's alone; other surfaces get nothing.
    if (!row || !('Raster' in el)) return next(e)
    return row.kind === 'banner' ? drawBanner(el, row.banner) : drawSay(el, row)
  })

  on('command.run', { command: 'bisio' }, async ($, e) => {
    const b = await makeBanner($, e.presentation.columns, lastRows)
    if (!b) return { text: 'Terminal too small for a Bisio.', isTextDisplayOnly: true }
    await place($, { kind: 'banner', banner: b })
    return { isTextDisplayOnly: true }
  })

  on('command.run', { command: 'halloffame' }, async $ => ({ text: await openHallOfFame($), isTextDisplayOnly: true }))

  on('command.run', { command: 'claudiosay' }, async ($, e) => {
    const message = e.args.trim()
    if (!message) return { text: 'usage: /claudiosay <text>', isTextDisplayOnly: true }
    await place($, await makeSay($, message, e.presentation.columns))
    return { isTextDisplayOnly: true }
  })
}
