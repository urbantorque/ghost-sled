#!/usr/bin/env bash
# Round 12, m1 (Q6's count, brief item 1): q1's probe with q2's score counting (scripts/r12/q0-count.js), round 11 (main)
# against round-12 merged, each a release build on 4916 with the pilot from a dev server of the same tree on 4917:
#   runs 1 to 3 of a fresh save by keys at 907x510 (High) and by touch at 800x450 (Medium), q0's seeds and skills;
#   run 11 from the dev save mid-10 (the dev server of each tree, `save=mid-10`), by keys and by touch.
# Beats kept as stills (0.25 and 0.9 s after): a named jump or "Jumped over it", the goal's card, a start call, the
# finish, a fall; on run 11 a bank too (the repeated figure, DECISIONS 465).
#   bash scripts/r12/m1-count.sh [side ...]   (default: main r12)
#   SKIP="main-keys main-touch" skips jobs already done (a sitting stopped and started again).
LANE=r12-m1-count
BUDGET_S=${BUDGET_S:-14400}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-m1/scripts/r12/m1-guard.sh"
BEATS="beats: ['^callout:Jumped', '^goal', '^raceCall', '^finish', '^tumble']"
BEATS11="beats: ['^callout:Jumped', '^goal', '^raceCall', '^finish', '^tumble', '^bank']"
cjob() { # side name form extra
  local side="$1" name="$2" form="$3" extra="$4" cfg tier touch base
  case "$form" in
    keys) cfg=cg-907-headless.config.json; tier=high; touch=false ;;
    touch) cfg=cg-800-headless.config.json; tier=medium; touch=true ;;
  esac
  base=http://127.0.0.1:4916/
  case "$name" in *-11) base=http://127.0.0.1:4917/ ;; esac
  case " ${SKIP:-} " in *" $name-$form "*) say "$name-$form: skipped (done before)"; return 0 ;; esac
  local dir="$OUT/count/$name/"
  mkdir -p "$dir/$form"
  local ev="warm $base http://127.0.0.1:4917/; playwright-cli -s=\"$S\" eval \"window.__q0c = { base: '$base', out: '$dir', tag: '$form', tier: '$tier', touch: $touch, mods: 'http://127.0.0.1:4917/', mode: 'count', $extra }\" >/dev/null 2>&1"
  run3 "$side" "$name-$form" "$cfg" "$dir" "$ev" "$WT/scripts/r12/q0-count.js" 1500 "$dir/$form.json"
}
SIDES="${*:-main r12}"
for side in $SIDES; do
  cjob "$side" "$side" keys "$BEATS"
  cjob "$side" "$side" touch "$BEATS"
  cjob "$side" "$side-11" keys "query: 'save=mid-10', runs: 1, $BEATS11"
  cjob "$side" "$side-11" touch "query: 'save=mid-10', runs: 1, $BEATS11"
done
say "count sitting done"
