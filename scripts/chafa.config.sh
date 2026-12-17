# shellcheck shell=sh
# chafa render preset for scripts/claudiosay.sh, the one piece still drawn
# with chafa (the banner itself is the mod's own renderer). Empty string =
# flag omitted. Boolean flags: "yes" to enable, "" to skip.
#
# Override without editing: export the variable before running claudiosay.
# The `: "${VAR=default}"` form assigns only when the variable is unset, so an
# exported value (including an explicit empty string) wins.

: "${CHAFA_SYMBOLS=block}"            # block | sextant | ascii | half | vhalf | quad | braille | all | ...
: "${CHAFA_COLORS=256}"               # 2 | 8 | 16 | 240 | 256 | full | none
: "${CHAFA_FORMAT=symbols}"           # symbols | sixels | kitty | iterm | ...
: "${CHAFA_FG_ONLY=yes}"              # "yes" => --fg-only

: "${CHAFA_DITHER=ordered}"           # none | ordered | diffusion
: "${CHAFA_DITHER_GRAIN=}"            # 1 | 2 | 4 | 8 (or WxH)
: "${CHAFA_DITHER_INTENSITY=1.0}"     # float, e.g. 1.0 | 1.5

: "${CHAFA_INVERT=}"                  # "yes" => --invert
: "${CHAFA_THRESHOLD=}"               # float 0..1
: "${CHAFA_FONT_RATIO=}"              # WxH, e.g. 1x2

# Free-form escape hatch for flags not modelled above. Word-split intentional.
: "${CHAFA_EXTRA=--probe=off --polite=on}"
