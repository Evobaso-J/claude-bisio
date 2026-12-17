# shellcheck shell=sh
# Weighted-random portrait picker for scripts/claudiosay.sh. Weights come from
# assets/bisio/weights.tsv, the list the mod reads too.
#
# Usage: path=$(bisio_pick_portrait "/path/to/assets/bisio")
#   Prints chosen *.png path on stdout, or nothing if dir missing/empty/all-zero-weight.
#
# Files must be named `NN-slug.png` (e.g. `01-main.png`). The `NN-` prefix
# is the canonical-membership gate alongside a positive weight in
# weights.tsv. Unprefixed PNGs are silently skipped.
#
# Subshell body keeps positional-param mutation ("set --") out of the caller.

bisio_pick_portrait() (
  dir=$1
  [ -d "$dir" ] || exit 0
  set --
  for f in "$dir"/[0-9][0-9]-*.png; do
    [ -f "$f" ] && set -- "$@" "$f"
  done
  [ "$#" -gt 0 ] || exit 0
  [ -f "$dir/weights.tsv" ] || exit 0

  # Mix PID with seconds — BSD awk srand() has 1-sec resolution, so
  # back-to-back calls in the same second would otherwise pick the same idx.
  seed=$(( $$ ^ $(date +%s 2>/dev/null || echo 0) ))
  {
    grep -v '^#' "$dir/weights.tsv"
    printf '%s\n' '---'
    printf '%s\n' "$@"
  } | awk -v s="$seed" '
    BEGIN { srand(s); phase = 1 }
    phase == 1 && $0 == "---" { phase = 2; next }
    phase == 1 {
      # slug<TAB>weight
      n = split($0, kv, "\t")
      if (n >= 2) w[kv[1]] = kv[2] + 0
      next
    }
    {
      n = split($0, p, "/"); base = p[n]
      sub(/^[0-9][0-9]-/, "", base); sub(/\.png$/, "", base)
      if ((base in w) && w[base] > 0) {
        paths[++count] = $0; weights[count] = w[base]; total += w[base]
      }
    }
    END {
      if (count == 0 || total <= 0) exit
      r = rand() * total; cum = 0
      for (i = 1; i <= count; i++) {
        cum += weights[i]
        if (r < cum) { print paths[i]; exit }
      }
      print paths[count]
    }
  '
)
