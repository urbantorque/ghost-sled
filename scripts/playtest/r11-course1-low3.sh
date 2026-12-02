#!/usr/bin/env bash
# Round 11, the course1 lane: three runs at Low, this branch then the round's base (this lane's files checked out at
# b42ecab for the run, then put back), each shot logging the draws of the frame, the set pieces' kit and every scene
# root's visible draw objects, to find where a whole-frame difference comes from (r11-course1-low.sh found -5 to +6).
#   bash scripts/playtest/r11-course1-low3.sh
set -u
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
O="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/course1"
SP="$ROOT/scripts/playtest/r11-course0-sp.sh"
export C0_LANE=r11-course1 C0_SESSION=r11-course1
cd "$ROOT"
C0_TIER=low C0_GROUP=3 bash "$SP" "$O/plan-low3.json" "$O/low3-after/" "" "http://127.0.0.1:4950/" || exit 1
FILES=$(git diff --name-only b42ecab HEAD -- src | grep -v -e stagedress.ts -e piecesounds.ts)
git checkout b42ecab -- $FILES
echo "$(date +%H:%M:%S) base checked out"
C0_TIER=low C0_GROUP=3 bash "$SP" "$O/plan-low3.json" "$O/low3-before/" "" "http://127.0.0.1:4950/"
git checkout HEAD -- $FILES
echo "$(date +%H:%M:%S) branch restored"
git status --short
# (Then Ash Market's frames again at High on the branch.)
C0_GROUP=1 bash "$SP" "$O/plan-r3.json" "$O/r3frames/" "" "http://127.0.0.1:4950/"
