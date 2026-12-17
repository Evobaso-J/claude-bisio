# Operations

<!-- exodia:section:intro -->
How the plugin reaches a user's machine, how it stays current, what CI does, and the per-variant axis (portraits).

## Environments

<!-- exodia:section:environments -->
One environment: the user's Claude Code, terminal surface. The plugin is installed from the repo's marketplace and runs from Claude Code's plugin cache, not from a clone. State: `$.store` (inside Claude Code's config dir) plus the Hall of Fame under `${XDG_STATE_HOME:-$HOME/.local/state}/claude-bisio/`.

Development: `claude --plugin-dir <repo>` loads the working copy (hot reload on save in an interactive session).

## Variants

<!-- exodia:section:variants -->
Canonical variants = `assets/bisio/NN-slug.png` with a positive weight in `assets/bisio/weights.tsv`. Registry: `variants.yaml`.

Adding a variant: drop `assets/bisio/NN-newslug.png` and add `newslug<TAB><weight>` to `weights.tsv` (tier thresholds in `tier()`, `hooks/hof.ts`). `tests/bisio_assets.bats` fails when the two lists differ. Full hunt → cutout → approval → release flow: `/bisiodex-release`.

**Aspect contract.** `height ≥ width`. The side layout (`hooks/layout.ts`) sizes the portrait for a portrait aspect.

**Tightness contract.** No transparent left/right padding: the renderer fits the whole canvas into the cell box, so horizontal padding shrinks the figure. Vertical padding to square is fine. `scripts/trim-bisios.sh` fixes both (needs ImageMagick); `tests/bisio_assets.bats` enforces them.

To judge candidates, `scripts/preview-bisio.sh OUT.png IN.png...` builds a sheet with each source next to its terminal render, drawn by the mod's own renderer through `scripts/render-bisio.mts` (`--render OUT.png IN.png` writes the render alone; the bisiodex-release review page uses it). Needs Node 22.18+, ImageMagick and python3.

**Tuning a variant:** `scripts/tune-bisio.sh NN-slug.png` re-renders live with the banner's renderer while keys adjust brightness/saturation/contrast/gamma/sharpen/zoom/pan; `w` saves the original to `assets/bisio/src/` and a row to `assets/bisio/recipes.tsv`, then regenerates the asset. `--apply` regenerates every tuned asset.

**Hall of Fame preview:** `node scripts/demo-hof.mts` writes `assets/hof-demo.html` (gitignored) from mock state.

## Configuration System

<!-- exodia:section:config -->
`userConfig` in `.claude-plugin/plugin.json`, edited in `/config` (or `pluginConfigs.bisio.options` in settings.json): `reserve`, `maxHeight`, `titleColor`, `dexColor`, `counter`. A change reloads the module. Defaults also live in `readOptions` (`hooks/register.tsx`) as a fallback.

The shell `claudiosay` reads `CHAFA_*` from `scripts/chafa.config.sh` (env overrides win) and `CLAUDE_BISIO_NO_COUNTER`.

## Deploy

<!-- exodia:section:deploy -->
- **CI**: `.github/workflows/test.yml` on push to `main` and PRs. Job `mod`: install Claude Code from npm, `claude plugin validate .`, `claude plugin test .`. Job `shell`: shellcheck errors-only on `scripts/*.sh`, `bats tests/`.
- **Release**: release-please (`.github/workflows/release-please.yml`) opens a release PR from conventional commits on `main` (`feat:` = minor); merging it tags `vX.Y.Z` and bumps `plugin.json` `version`. Users get it through the marketplace (`claude plugin update bisio`, or auto-update when enabled for the marketplace).
- **User install**: `/plugin install bisio --marketplace Evobaso-J/claude-bisio` at the Claude Code prompt.
- **Old zsh installs** (`~/.claude-bisio` clone sourced from `.zshrc`) pull this version through their old updater and get `claude-bisio.plugin.zsh`, the migration shim.

## Localization / i18n (if applicable)

<!-- exodia:section:i18n -->
N/A. UI strings are English-only.

## L3 Data

<!-- exodia:section:l3 -->
- `variants.yaml`: portrait variants — slug, dex#, asset.
