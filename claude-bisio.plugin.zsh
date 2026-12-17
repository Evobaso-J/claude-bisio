# claude-bisio is now a Claude Code plugin: the banner, the Bisiodex and
# /claudiosay live inside Claude (see README.md). This file stays only for
# zsh installs made before the switch: it tells them how to move over, and
# keeps the shell `claudiosay` working. Safe to delete with its source line.

typeset -g CLAUDE_BISIO_DIR="${0:A:h}"

# Shown on a bare `claude`, at most once a day, until the source line goes.
function _claude_bisio_moved_notice() {
  local state="${XDG_STATE_HOME:-$HOME/.local/state}/claude-bisio"
  local stamp="$state/moved-notice"
  local today
  today=$(date +%Y-%m-%d)
  [[ -f "$stamp" && "$(<"$stamp")" == "$today" ]] && return 0
  mkdir -p "$state" 2>/dev/null && print -r -- "$today" >| "$stamp" 2>/dev/null
  print -P "%F{208}%Bclaude-bisio is now a Claude Code plugin.%b%f Inside Claude, run:"
  print -r -- "  /plugin install bisio --marketplace Evobaso-J/claude-bisio"
  print -r -- "then remove the claude-bisio line from ~/.zshrc. Your Bisiodex carries over."
  print
}

# A shell that sourced the old plugin still has its alias; a function of the
# same name would not parse over it.
unalias claude 2>/dev/null

function claude() {
  if [[ $# -eq 0 && -t 0 && -t 1 ]]; then
    _claude_bisio_moved_notice
  fi
  command claude "$@"
}

function claudiosay() {
  "$CLAUDE_BISIO_DIR/scripts/claudiosay.sh" "$@"
}
