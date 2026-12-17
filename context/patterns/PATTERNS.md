# Patterns

<!-- exodia:section:intro -->
Conventions for the TypeScript mod in `hooks/` and the remaining shell in `scripts/`. Read before adding code.

## Component / Module Conventions

<!-- exodia:section:components -->
- Pure logic goes in a `hooks/<topic>.ts` module with no `$`; `hooks/register.tsx` wires it to the engine. That keeps it testable under `claude plugin test` (no fs there) and importable by `scripts/*.mts`.
- Imports between hooks modules spell the `.ts` extension (`./png.ts`) so Node's type stripping can run them (gotcha `c1a6`). Types shared with the state contract come from `../types`.
- Functions that take `$` are top-level declarations in `register.tsx` (gotcha `c1a0`). Module-level `let` state resets on reload; anything that must survive a reload is a `$.state` atom, anything that must survive the session is `$.store`.
- Drawing: elements come from `$.ui.resolve(e)`; branch on `e.surface`, not on `'Raster' in el` (gotcha `c1a7`). `forSurface` in `register.tsx` hands the draw functions a Raster only on the terminal; elsewhere `drawArt` shows the PNG as an `Image`.
- Shell: POSIX sh in `scripts/*.sh`, `#!/bin/sh` for executables, `# shellcheck shell=sh` for sourced helpers (`_pick_portrait.sh`, `_chafa_args.sh`, `chafa.config.sh`). Dev scripts in Node are `.mts`.
- Asset files use `NN-slug.png`; the two-digit prefix is the canonical-membership gate (ADR `a002`), with a positive weight in `assets/bisio/weights.tsv`.

## Reusable Utilities

<!-- exodia:section:utilities -->
- `decodePng` (`hooks/png.ts`), `renderArt` / `fitColumns` / `toAnsi` (`hooks/art.ts`), `chooseLayout` (`hooks/layout.ts`).
- `canonicalVariants`, `pick`, `parseWeights` (`hooks/variants.ts`).
- `recordPull`, `recordMiss`, `importLegacy`, `formatDuration` (`hooks/dex.ts`); `renderHallOfFame` (`hooks/hof.ts`).
- `changeDex` (`hooks/register.tsx`) — versioned read-modify-write of the store with retry; use it for every dex write.
- Shell: `bisio_pick_portrait <dir>` (`scripts/_pick_portrait.sh`), `scripts/_chafa_args.sh` after `scripts/chafa.config.sh`.

## API & External Services

<!-- exodia:section:api -->
Engine nouns used: `$.fs` (assets, legacy state, Hall of Fame), `$.store`, `$.state` atoms, `$.env` (`HOME`, `XDG_STATE_HOME`, `USER`), `$.process.run` (`git config --global user.name` for the Hall of Fame byline), `$.clock`, `$.ui.place` / `resolve` / `log`, `$.command.register`. `claude plugin validate .` lists them.

The shell `claudiosay` needs `chafa`. The banner needs nothing outside the engine.

## Authentication

<!-- exodia:section:auth -->
N/A — local only, no network.

## Observability / Telemetry (if applicable)

<!-- exodia:section:tracking -->
No telemetry. Failures go to the debug log (`$.ui.log(..., { to: 'debug' })`, visible with `claude --debug`); a failed hook shows as a dim transcript line in sessions that hot-reload the plugin.

## Testing

<!-- exodia:section:testing -->
- Mod: `claude plugin test .` runs `hooks/*.test.ts` in the hooks runtime (`test`/`expect` from `claude-code/testing`, no fs). PNG fixtures are base64 in `hooks/fixtures.ts`.
- `claude plugin validate .` — manifest, hooks module, types contract, TypeScript errors.
- Shell and assets: `bats tests/` (aspect, tightness, recipes, weights ↔ portraits, picker) and `shellcheck --severity=error scripts/*.sh`.
- CI: `.github/workflows/test.yml` runs both jobs.

## Accessibility & i18n (if applicable)

<!-- exodia:section:a11y -->
- The welcome banner is terminal-only (`Welcome` is raised there alone). The desktop app draws `/bisio` and `/claudiosay` rows with the portrait as an `Image` (alt `Claudio Bisio #NN slug`); VS Code and mobile get nothing, since they would only show the alt.
- Transparent pixels use the terminal's default background, so light and dark themes both work.
- No i18n. UI strings are English.

## L3 Data

<!-- exodia:section:l3 -->
- `reviews.jsonl`: PR review checks, migrations, anti-patterns.
