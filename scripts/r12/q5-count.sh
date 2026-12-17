#!/usr/bin/env bash
# Round 12, q5 (as q4 ran it, scripts/r12/q4-count.sh; the brief's rules: no bar gets worse): m1b's count (scripts/r12/m1b-count.sh: q1's probe with q2's
# score counting, scripts/r12/q0-count.js, q0's seeds and skills, the game's bot riding) before and after q5's fixes:
# runs 1 to 3 of a fresh save by keys at 907x510 (High) and by touch at 800x450 (Medium), on the release build on 4970
# with the pilot from this worktree's dev server on 4971.
#   [AFTER_DIST=<dist>] bash scripts/r12/q5-count.sh <side> [job ...]   side: before or after; jobs: keys touch
#   (out: shots/r12/q5/count/<side>/<form>)
SIDE="${1:?usage: q5-count.sh before|after [keys] [touch]}"
shift
LANE=${LANE:-r12-q5-count-$SIDE}
# (The count is a timed take: it waits for mains, q4-guard.sh bat_ok.)
Q4_BATTERY_OK=0
BUDGET_S=${BUDGET_S:-5400}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-q5/scripts/r12/q5-guard.sh"
BEATS="beats: ['^callout:Jumped', '^goal', '^raceCall', '^finish', '^tumble', '^bank']"
cjob() { # form
  local form="$1" cfg tier touch base
  case "$form" in
    keys) cfg=cg-907-headless.config.json; tier=high; touch=false ;;
    touch) cfg=cg-800-headless.config.json; tier=medium; touch=true ;;
  esac
  base=http://127.0.0.1:4970/
  local dir="$OUT/count/$SIDE/"
  mkdir -p "$dir/$form"
  local ev="warm $base http://127.0.0.1:4971/; playwright-cli -s=\"$S\" eval \"window.__q0c = { base: '$base', out: '$dir', tag: '$form', tier: '$tier', touch: $touch, mods: 'http://127.0.0.1:4971/', mode: 'count', $BEATS }\" >/dev/null 2>&1"
  run3 "$SIDE" "$SIDE-$form" "$cfg" "$dir" "$ev" "$WT/scripts/r12/q0-count.js" 1500 "$dir/$form.json"
}
for j in ${*:-keys touch}; do cjob "$j"; done
say "count sitting done"
