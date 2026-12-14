#!/usr/bin/env bash
# Round 12, the m2 lane: several of m2-batches.sh's batches in turn, each from a copy of the script taken at its start
# (so the script can be edited between batches without touching one that runs), with `M2_GAP` s (30) between them so a
# waiting lane can take the browser slot. A STOP file in shots/r12/m2 ends the chain before its next batch.
#   bash scripts/r12/m2-chain.sh <batch> [<batch> ...]
G="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/m2"
HERE="$(cd "$(dirname "$0")" && pwd)"
LOG="$G/chain.log"
first=1
for b in "$@"; do
  [ -f "$G/STOP" ] && { echo "$(date +%H:%M:%S) STOP file: ending before $b" >> "$LOG"; exit 0; }
  [ $first = 1 ] || sleep "${M2_GAP:-30}"
  first=0
  cp "$HERE/m2-batches.sh" "$HERE/.m2-batches.$b.sh"
  echo "$(date +%H:%M:%S) $b: start" >> "$LOG"
  bash "$HERE/.m2-batches.$b.sh" "$b" > "$G/$b.out" 2>&1
  echo "$(date +%H:%M:%S) $b: exit $?" >> "$LOG"
  rm -f "$HERE/.m2-batches.$b.sh"
done
echo "$(date +%H:%M:%S) chain done" >> "$LOG"
