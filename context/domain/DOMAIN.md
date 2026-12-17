# Domain

<!-- exodia:section:intro -->
The "in-world" concepts the plugin presents to the user: variants, the Bisiodex collection, the Hall of Fame. Read this when touching anything user-visible (banner, dex line, naming, state semantics).

## Entities

<!-- exodia:section:entities -->
- **Variant** — a Claudio Bisio portrait. Source of truth: `assets/bisio/NN-slug.png`. Canonical when it also has a positive weight in `assets/bisio/weights.tsv` (`canonicalVariants`, `hooks/variants.ts`). Its dex number is its position in the sorted canonical set.
- **Bisiodex** — the user's collection: per-variant counts plus streak and miss metadata. `DexState` in `hooks/dex.ts`, stored under `$.store` key `dex`.
- **Hall of Fame** — the completion-edge page at `${XDG_STATE_HOME:-~/.local/state}/claude-bisio/hall-of-fame.html`, portraits beside it in `hall-of-fame/`. Renderer: `renderHallOfFame` (`hooks/hof.ts`). Shows per-variant tiles by tier, longest main / non-main streaks, missed banners, time to complete.
- **Pull** — one welcome banner that showed a variant (`recordPull`). A banner that could not fit the terminal is a **miss** (`recordMiss`).
- **Streak** — consecutive `main` or non-`main` pulls (current and longest), plus duplicate and all-different streaks. Rules: `recordPull` in `hooks/dex.ts`.

## Relationships

<!-- exodia:section:relationships -->
- Variant **belongs to** Bisiodex. Counts for slugs that left the canonical set are pruned on the next pull.
- Pull **increments** the variant's count and **updates** the streaks.
- Bisiodex **completes** when every canonical variant has count > 0. The pull that makes it complete (`justCompleted`) writes the Hall of Fame and shows the celebration line.
- Adding a variant after completion **re-arms** the edge: it fires again on the pull that fills the new slot (`hooks/dex.test.ts`).

## User Journey

<!-- exodia:section:journey -->
1. User installs: `/plugin install bisio --marketplace Evobaso-J/claude-bisio`.
2. Next Claude session: the welcome banner shows **main** (first launch is forced; the dex line is hidden on that launch).
3. Later sessions draw a weighted-random variant; a first catch shows "New Bisio discovered: #NN slug!" on the dex line.
4. The session that catches the last variant fills the bar (`N/N`) and shows "All Bisio discovered!" with a link to the Hall of Fame.
5. `/bisio` draws another banner on demand. `/claudiosay <text>` draws a small Bisio with a speech bubble; it stays **main** until the Hall of Fame exists, unless `counter` is off. The shell `scripts/claudiosay.sh` follows the same lock by checking the Hall of Fame file. `/halloffame` opens the Hall of Fame; it only exists once the dex is complete.
6. Users of the old zsh plugin keep their progress: the first run seeds the store from `counts.txt`.

## Type System

<!-- exodia:section:types -->
- `types/index.d.ts` — what the module keeps in `$.state` (`Banner`, `Say`, `Row`) and their shared pieces (`Art`, `LayoutKind`).
- `DexState` (`hooks/dex.ts`) — the stored Bisiodex, `version: 1`. Bump `version` and migrate in `readDex` when its shape changes.
- `Variant` (`hooks/variants.ts`) — dex number, slug, file, weight.

## L3 Data

<!-- exodia:section:l3 -->
- `glossary.yaml`: extended terminology and synonyms.
