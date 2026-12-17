#!/usr/bin/env bats
# Asset contract: every assets/bisio/NN-slug.png must be portrait or square
# (height >= width). The side layout in hooks/layout.ts sizes the portrait
# box for a portrait aspect; a wide PNG comes out short and wide next to the
# titles, or pushes them under the image.
# See: context/operations/OPERATIONS.md ("Adding a variant").

@test "every bisio asset is portrait or square (h >= w)" {
  shopt -s nullglob 2>/dev/null || true
  for png in "$BATS_TEST_DIRNAME"/../assets/bisio/[0-9][0-9]-*.png; do
    [ -f "$png" ] || continue
    bytes=$(od -An -tx1 -N 8 -j 16 "$png" | tr -d ' \n')
    [ "${#bytes}" -eq 16 ] || { echo "$png: cannot read IHDR"; return 1; }
    w=$(printf '%d' "0x${bytes%????????}")
    h=$(printf '%d' "0x${bytes#????????}")
    if [ "$h" -lt "$w" ]; then
      echo "$png: ${w}x${h} (h<w) — must be portrait or square"
      return 1
    fi
  done
}

# Tightness contract: the renderer fits the whole canvas into the cell box, so any
# transparent left/right padding shrinks the visible figure. Vertical pad to
# square is fine (canonical fix for naturally landscape source art); only
# horizontal alpha padding is disallowed. Detected by full-bbox trim and
# comparing widths only — vertical trim is ignored.
@test "no horizontal alpha padding on bisio variants" {
  if command -v magick >/dev/null 2>&1; then
    im_id() { magick identify -format "$1" "$2"; }
    im_trim_w() { magick "$1" -trim +repage -format '%w' info:; }
  elif command -v identify >/dev/null 2>&1 && command -v convert >/dev/null 2>&1; then
    im_id() { identify -format "$1" "$2"; }
    im_trim_w() { convert "$1" -trim +repage -format '%w' info:; }
  else
    skip "imagemagick not installed"
  fi
  shopt -s nullglob 2>/dev/null || true
  for png in "$BATS_TEST_DIRNAME"/../assets/bisio/[0-9][0-9]-*.png; do
    [ -f "$png" ] || continue
    orig_w=$(im_id '%w' "$png")
    trim_w=$(im_trim_w "$png")
    if [ "$orig_w" != "$trim_w" ]; then
      echo "$png: width ${orig_w}→${trim_w} after alpha trim — has transparent left/right padding. Run scripts/trim-bisios.sh on it."
      return 1
    fi
  done
}

# Recipe contract: scripts/tune-bisio.sh regenerates each tuned asset from
# assets/bisio/src/<file> using its row in recipes.tsv, so every row must
# point at an existing original + asset and carry 8 integer params.
@test "every tune recipe has its original and asset" {
  recipes="$BATS_TEST_DIRNAME/../assets/bisio/recipes.tsv"
  [ -f "$recipes" ] || skip "no recipes"
  while IFS='	' read -r file rest; do
    case $file in ''|'#'*) continue ;; esac
    [ -f "$BATS_TEST_DIRNAME/../assets/bisio/src/$file" ] || { echo "$file: missing src/$file"; return 1; }
    [ -f "$BATS_TEST_DIRNAME/../assets/bisio/$file" ] || { echo "$file: missing asset"; return 1; }
    printf '%s\n' "$rest" | awk -F'\t' 'NF != 8 { exit 1 } { for (i = 1; i <= 8; i++) if ($i !~ /^-?[0-9]+$/) exit 1 }' \
      || { echo "$file: expected 8 integer params, got '$rest'"; return 1; }
  done < "$recipes"
}

# Weights contract: assets/bisio/weights.tsv is the one list the mod and
# scripts/claudiosay.sh pick from. A portrait without a positive weight would
# never show, and a weight without its portrait is a typo.
@test "weights.tsv and the portraits match one to one" {
  dir="$BATS_TEST_DIRNAME/../assets/bisio"
  slugs=$(for png in "$dir"/[0-9][0-9]-*.png; do b=${png##*/}; b=${b#[0-9][0-9]-}; echo "${b%.png}"; done | sort)
  weighted=$(awk -F'\t' '!/^#/ && NF == 2 && $2 ~ /^[0-9]+$/ && $2 > 0 { print $1 }' "$dir/weights.tsv" | sort)
  if [ "$slugs" != "$weighted" ]; then
    echo "portraits vs weights.tsv:"
    diff <(echo "$slugs") <(echo "$weighted") || true
    return 1
  fi
}

@test "the shell picker returns a weighted portrait" {
  . "$BATS_TEST_DIRNAME/../scripts/_pick_portrait.sh"
  png=$(bisio_pick_portrait "$BATS_TEST_DIRNAME/../assets/bisio")
  [ -f "$png" ]
  case "${png##*/}" in [0-9][0-9]-*.png) ;; *) return 1 ;; esac
}
