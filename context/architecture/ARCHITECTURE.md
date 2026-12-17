# Architecture

<!-- exodia:section:intro -->
A Claude Code mod (plugin `bisio`): a TypeScript hooks module that draws a Claudio Bisio banner inside Claude Code's own terminal UI, above the welcome logo, on both the fullscreen and the main-screen layout. No build step: the engine loads `hooks/register.tsx` directly. Decision history: `decisions.jsonl` `adr_20261217_172000_b7c2` (why a mod replaced the zsh wrapper of `a001`), `a008` (the SessionStart-hook attempts that predate mods).

## Entry Points & Routing

<!-- exodia:section:routing -->
- `.claude-plugin/plugin.json` — manifest: name `bisio`, version (release-please bumps it), `userConfig` options, `types`.
- `.claude-plugin/marketplace.json` — makes the repo a marketplace: `/plugin install bisio --marketplace Evobaso-J/claude-bisio`.
- `hooks/hooks.json` → `hooks/register.tsx` — the hooks module. It hooks:
  - `session.start`: registers `/bisio` and `/claudiosay`, plus `/halloffame` when the stored dex has `hallOfFame` (and `counter` is on). The banner that completes the dex registers it too.
  - `ui.render` on `Welcome`: draws the banner above `next(e)` (Claude's logo). The first live render starts the banner job; until it lands the logo draws alone.
  - `ui.render` on `Placed`: draws the rows `/bisio` and `/claudiosay` placed with `$.ui.place`.
  - `command.run` for `bisio`, `claudiosay` and `halloffame`: answer their own commands. `halloffame` opens the Hall of Fame file with the platform opener (`open`, `xdg-open`, `cmd /c start`) and prints its `file://` URL.
- `claude-bisio.plugin.zsh` — not part of the mod. A migration shim for old zsh installs: prints the install line on bare `claude` (once a day) and keeps the shell `claudiosay`.
- `scripts/claudiosay.sh` — standalone POSIX shell `claudiosay`, chafa-rendered.

## Modules & Boundaries

<!-- exodia:section:modules -->
Pure modules (no `$`, importable by tests and by the Node dev scripts):
- `hooks/inflate.ts` — zlib/DEFLATE decoder (the runtime has no DecompressionStream).
- `hooks/png.ts` — PNG → 8-bit RGBA (any color type, depth 8/16, non-interlaced).
- `hooks/art.ts` — alpha-weighted box resize, half-block cells (`▀`/`▄`, fg top, bg bottom, transparent = terminal default), Raster payload, truecolor ANSI for dev previews.
- `hooks/layout.ts` — side / stacked / solo layout from viewport, titles, image aspect, `reserve`, `maxHeight` (port of the old banner.sh algorithm).
- `hooks/variants.ts` — `weights.tsv` parsing, canonical set, weighted pick.
- `hooks/dex.ts` — Bisiodex state machine: pulls, streaks, misses, completion edge, legacy counts.txt import, duration format.
- `hooks/hof.ts` — Hall of Fame HTML.
- `hooks/view.ts` — dex line text and padding, `/claudiosay` bubble and wrap.
- `hooks/base64.ts` — base64 both ways.

`hooks/register.tsx` is the only module that touches `$`: files, store, env, state atoms, drawing. Helpers that take `$` are top-level functions (validation requires it; gotcha `c1a0`).

Shared types live in `types/index.d.ts` (the plugin's state contract; must import nothing, gotcha `c1a1`).

## State Management

<!-- exodia:section:state -->
- `$.store` key `dex` — the Bisiodex (`DexState` in `hooks/dex.ts`, `version: 1`). Shared by every session of the user; written with `ifVersion` and retried, so concurrent launches do not drop pulls. When unset, it is seeded from the zsh plugin's `${XDG_STATE_HOME:-~/.local/state}/claude-bisio/counts.txt` and `first-shown` sentinel, if present.
- `$.state` atoms (session only, survive a hot reload): `bisio.welcome` (the rendered welcome banner) and `bisio.rows` (placed rows by id). Declared in `types/index.d.ts`.
- Files: the Hall of Fame goes to `${XDG_STATE_HOME:-~/.local/state}/claude-bisio/hall-of-fame.html` with portrait copies in `hall-of-fame/` beside it (one page would pass the 4 MiB write limit, gotcha `c1a2`). `scripts/claudiosay.sh` reads that path to unlock random portraits.
- No render cache: decoding and resizing a portrait takes milliseconds.

## Build

<!-- exodia:section:build -->
None. The engine compiles TS/TSX on load. Releases: release-please tags `vX.Y.Z` and bumps `.claude-plugin/plugin.json` `version` (extra-files in `release-please-config.json`); installed copies update through the marketplace.

## Runtime Model

<!-- exodia:section:runtime -->
Per session: first `Welcome` render with a viewport → `startWelcome` → `makeBanner` (load assets once, read dex, pick, decode PNG, choose layout, render cells, record pull or miss, maybe write the Hall of Fame) → `update(welcome)` redraws the Welcome site with the banner. Nothing blocks the prompt. The welcome banner is drawn on the terminal surface only (`Raster` is terminal-only); other surfaces get the plain logo.

## L3 Data

<!-- exodia:section:l3 -->
- `decisions.jsonl`: Architecture Decision Records for non-obvious choices.
