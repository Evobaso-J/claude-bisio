# Debugging

<!-- exodia:section:intro -->
How to diagnose the banner, the Bisiodex or the install. The zsh-era SessionStart-hook history (`a001`, `a008`, gotchas `g002`–`g011`) explains why classic settings hooks cannot draw a banner; a mod's `ui.render` hook is a different mechanism and does not inherit those failures.

## Local Environment Setup

<!-- exodia:section:env-setup -->
- Claude Code with mod support (the `claude plugin test` command exists).
- `claude --plugin-dir <repo>` to run the working copy; `claude --debug` for the debug log.
- Optional: `bats`, `shellcheck`, ImageMagick (asset tests and dev scripts), Node 22.18+ (`scripts/*.mts`), `chafa` (shell `claudiosay` only).

State to reset: the store key `dex` (`$.store`; a JSON file of the plugin's under Claude Code's config dir) and `${XDG_STATE_HOME:-$HOME/.local/state}/claude-bisio/` (Hall of Fame, legacy counts.txt).

## How to use this module

<!-- exodia:section:how-to-use -->
1. Reproduce the symptom.
2. Search `playbooks.jsonl` for matching symptoms.
3. If found → follow the playbook's fix.
4. If not found → once solved, append a new playbook entry per the Self-Update Rules.
5. For recurring footguns (not tied to a specific bug), append to `gotchas.jsonl` instead.

## Common Topics

<!-- exodia:section:topics -->
- **No banner at all** — check the plugin loaded: `claude plugin validate .` passes, `/plugin` lists `bisio`, and a hot-reloading session shows a dim line naming any hook that failed. `claude --debug` has `bisio: banner failed: …` for errors inside the banner job.
- **Banner missing on a small terminal** — `chooseLayout` returns null under 30×8 cells or when no layout fits; that records a miss. Lower `reserve` / `maxHeight` in `/config` if it misses on a normal terminal.
- **Banner pushes the prompt off screen** — raise `reserve`.
- **No welcome banner on desktop / VS Code** — by design: `Welcome` is raised on the terminal only. On desktop `/bisio` and `/claudiosay` show the portrait as an `Image`; a cloud session or Remote Control viewer shows its alt text; VS Code and mobile draw nothing.
- **Progress lost or doubled** — every write goes through `changeDex` with `ifVersion`; a raw `$.store.set` elsewhere would race. Legacy import runs only while the `dex` key is unset.
- **Hall of Fame images broken** — the page needs its `hall-of-fame/` folder beside it; `$.fs.write` refuses pages over 4 MiB (gotcha `c1a2`).
- **Validation errors after an edit** — `$` passed to a nested function (`c1a0`), an import in `types/index.d.ts` (`c1a1`), a missing `.ts` extension in an import (`c1a6`).
- **A PNG will not decode** — `decodePng` supports non-interlaced 8/16-bit images only; re-save with `magick f -strip PNG32:f`.

## L3 Data

<!-- exodia:section:l3 -->
- `gotchas.jsonl`: known footguns and how to avoid them.
- `playbooks.jsonl`: symptom → root cause → fix recipes.
