#!/usr/bin/env bash
# Round 12, q3: q1's count (scripts/r12/q0-count.js) as m1 ran it (scripts/r12/m1-count.sh), after q3's fixes: runs 1 to
# 3 of a fresh save by keys at 907x510 (High) and by touch at 800x450 (Medium), q0's seeds and skills, on this worktree's
# release build on 4918 with the pilot from its dev server on 4919; and run 11 from the dev save mid-10 (the dev server,
# `save=mid-10`), by keys and by touch. m1's round-12 count is the before: src and tests unchanged from 43bdad90 to
# a6631a02, the base of r12-q3.
#   [TAG=after2] bash scripts/r12/q3-count.sh [job ...]   (default: keys touch keys-11 touch-11; out: count/$TAG and
#   count/$TAG-11, TAG after by default: after2 is the count after the critic's read of c7be3f03 was mended)
LANE=r12-q3-count
TAG=${TAG:-after}
BUDGET_S=${BUDGET_S:-14400}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-q3/scripts/r12/q3-guard.sh"
BEATS="beats: ['^callout:Jumped', '^goal', '^raceCall', '^finish', '^tumble']"
BEATS11="beats: ['^callout:Jumped', '^goal', '^raceCall', '^finish', '^tumble', '^bank']"
cjob() { # name form extra
  local name="$1" form="$2" extra="$3" cfg tier touch base
  case "$form" in
    keys) cfg=cg-907-headless.config.json; tier=high; touch=false ;;
    touch) cfg=cg-800-headless.config.json; tier=medium; touch=true ;;
  esac
  base=http://127.0.0.1:4918/
  case "$name" in *-11) base=http://127.0.0.1:4919/ ;; esac
  local dir="$OUT/count/$name/"
  mkdir -p "$dir/$form"
  local ev="warm $base http://127.0.0.1:4919/; playwright-cli -s=\"$S\" eval \"window.__q0c = { base: '$base', out: '$dir', tag: '$form', tier: '$tier', touch: $touch, mods: 'http://127.0.0.1:4919/', mode: 'count', $extra }\" >/dev/null 2>&1"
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
