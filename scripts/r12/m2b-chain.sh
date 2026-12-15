#!/usr/bin/env bash
# Round 12, the m2b lane: m2b-batches.sh's batches in turn, each run from a snapshot of this checkout's scripts folder
# taken at the chain's start (so a script can be edited while a batch runs: bash reads a script as it goes, and an edit
# under a running one breaks it), with `M2B_GAP` s (60) between batches so a waiting lane can take the browser slot. A
# STOP file in shots/r12/m2b ends the chain before its next batch.
#   bash scripts/r12/m2b-chain.sh <batch> [<batch> ...]
G="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/m2b"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
LOG="$G/chain.log"
SNAP="$G/run/$(date +%H%M%S)"
mkdir -p "$SNAP"
cp -r "$ROOT/scripts" "$SNAP/scripts"
echo "$(date +%H:%M:%S) chain $* from $SNAP" >> "$LOG"
first=1
for b in "$@"; do
  [ -f "$G/STOP" ] && { echo "$(date +%H:%M:%S) STOP file: ending before $b" >> "$LOG"; exit 0; }
  [ $first = 1 ] || sleep "${M2B_GAP:-60}"
  first=0
  echo "$(date +%H:%M:%S) $b: start" >> "$LOG"
  bash "$SNAP/scripts/r12/m2b-batches.sh" "$b" > "$G/$b.out" 2>&1
  echo "$(date +%H:%M:%S) $b: exit $?" >> "$LOG"
done
echo "$(date +%H:%M:%S) chain done" >> "$LOG"
