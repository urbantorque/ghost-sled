#!/usr/bin/env bash
# Round 11, the course1 lane: the last captures in one go, each through r11-course0-sp.sh (which takes and gives the
# browser slot itself, under r11-course1): Ash Market's frames again at High, then the set pieces' beats at Low on this
# branch, then the same beats at Low on the round's base (this lane's files checked out at b42ecab for the run, then put
# back), so the draws a set piece costs on Low are counted like for like.
#   bash scripts/playtest/r11-course1-low.sh
set -u
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
O="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/course1"
SP="$ROOT/scripts/playtest/r11-course0-sp.sh"
export C0_LANE=r11-course1 C0_SESSION=r11-course1
cd "$ROOT"
C0_GROUP=1 bash "$SP" "$O/plan-r3.json" "$O/r3frames/" "" "http://127.0.0.1:4950/" || exit 1
C0_TIER=low C0_GROUP=8 bash "$SP" "$O/plan-low.json" "$O/low-after/" "" "http://127.0.0.1:4950/" || exit 1
FILES=$(git diff --name-only b42ecab HEAD -- src | grep -v -e stagedress.ts -e piecesounds.ts)
git checkout b42ecab -- $FILES
echo "$(date +%H:%M:%S) base checked out: $FILES"
C0_TIER=low C0_GROUP=8 bash "$SP" "$O/plan-low.json" "$O/low-before/" "" "http://127.0.0.1:4950/"
git checkout HEAD -- $FILES
echo "$(date +%H:%M:%S) branch restored"
git status --short
