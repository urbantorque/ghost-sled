#!/usr/bin/env bash
# Round 12, m1b (Q6's count, brief item 1): q1's probe with q2's score counting (scripts/r12/q0-count.js) as m1 and q3
# ran it (m1-count.sh, q3-count.sh), on round-12 at f7c12c07 (q3 and both its mends merged): runs 1 to 3 of a fresh save
# by keys at 907x510 (High) and by touch at 800x450 (Medium), q0's seeds and skills, on this worktree's release build on
# 4916 with the pilot from its dev server on 4917; and run 11 from the dev save mid-10 (the dev server, `save=mid-10`),
# by keys and by touch. q3's last count was on 59f832b3, before b24963db (a relabel told to the Voice), so the whole
# count is taken fresh here.
#   [TAG=r12] bash scripts/r12/m1b-count.sh [job ...]   (default: keys touch keys-11 touch-11; out: count/$TAG and
#   count/$TAG-11)
LANE=r12-m1b-count
TAG=${TAG:-r12}
BUDGET_S=${BUDGET_S:-14400}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-m1b/scripts/r12/m1b-guard.sh"
BEATS="beats: ['^callout:Jumped', '^goal', '^raceCall', '^finish', '^tumble']"
BEATS11="beats: ['^callout:Jumped', '^goal', '^raceCall', '^finish', '^tumble', '^bank']"
cjob() { # name form extra
  local name="$1" form="$2" extra="$3" cfg tier touch base
  case "$form" in
    keys) cfg=cg-907-headless.config.json; tier=high; touch=false ;;
    touch) cfg=cg-800-headless.config.json; tier=medium; touch=true ;;
  esac
  base=http://127.0.0.1:4916/
  case "$name" in *-11) base=http://127.0.0.1:4917/ ;; esac
  local dir="$OUT/count/$name/"
  mkdir -p "$dir/$form"
  local ev="warm $base http://127.0.0.1:4917/; playwright-cli -s=\"$S\" eval \"window.__q0c = { base: '$base', out: '$dir', tag: '$form', tier: '$tier', touch: $touch, mods: 'http://127.0.0.1:4917/', mode: 'count', $extra }\" >/dev/null 2>&1"
  run3 r12 "$name-$form" "$cfg" "$dir" "$ev" "$WT/scripts/r12/q0-count.js" 1500 "$dir/$form.json"
}
for j in ${*:-keys touch keys-11 touch-11}; do
  case "$j" in
    keys) cjob "$TAG" keys "$BEATS" ;;
    touch) cjob "$TAG" touch "$BEATS" ;;
    keys-11) cjob "$TAG-11" keys "query: 'save=mid-10', runs: 1, $BEATS11" ;;
    touch-11) cjob "$TAG-11" touch "query: 'save=mid-10', runs: 1, $BEATS11" ;;
  esac
done
say "count sitting done"
