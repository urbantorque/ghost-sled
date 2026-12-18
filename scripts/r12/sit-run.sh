#!/usr/bin/env bash
# Round 12, the sitting (notes/r12-sit.md): the rest of the sitting when the machine is free (the owner's "run it when
# free", 18 December). Waits for a fit machine (sit-wait.sh), makes the save fixtures for the UTC day, runs sit-chain.sh
# with what is left of four hours of batches, and when a batch stops on an unfit machine (sit.sh's 8 or 9) waits again.
#   bash scripts/r12/sit-run.sh "<cap, as date -d reads it>" <minutes of batches> "<batch>" "<batch>" ...
# Exits 0 when every batch ran; 6 when the minutes ran out with batches left; 5 on an event 41, 1001 or 6008; 7 when
# the cap passed in a wait; 10 on two unfit stops in a row with no probe done between them; else the failing step's code.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
R11="${R11:-$MAIN/.claude/worktrees/r12-qa-r11}"
OUT="${OUT:-$MAIN/shots/r12/sit}"
LOG="$OUT/sit.log"
CAP_AT="$1"; MIN="$2"; BUDGET=$((MIN * 60)); shift 2
say() { echo "$(date '+%m-%d %H:%M:%S') run: $*" | tee -a "$LOG"; }
oks() { find "$OUT" -name '*.ok' | wc -l | tr -d ' '; }
used=0
atunfit=""   # the count of probes done at the last unfit stop
say "begins: the cap $CAP_AT, $MIN minutes of batches, $(oks) probes done so far"
while :; do
  bash "$HERE/sit-wait.sh" "$CAP_AT"
  rc=$?
  [ "$rc" = 0 ] || { say "the wait ended ($rc): handing back"; exit "$rc"; }
  left=$((BUDGET - used))
  # (Five minutes or less left counts as none: the chain reads its deadline as a clock minute.)
  [ "$left" -le 300 ] && { say "the minutes of batches are used: handing back"; exit 6; }
  # The fixtures for the UTC day (sit-fixture.ts dates them itself), made by round 11's own devsave, read only.
  fx=$(cd "$ROOT" && npx tsx scripts/r12/sit-fixture.ts "$R11" "$OUT/fixtures" mid-50 mid-100 2>&1 | tr '\n' ';')
  say "fixtures: $fx"
  [ -n "$(git -C "$R11" status --short)" ] && { say "round 11's worktree is not clean after the fixtures: stopping"; exit 3; }
  dl=$(date -d "@$(($(date +%s) + left))" +%H:%M)
  t0=$(date +%s)
  say "the chain begins, its deadline $dl ($((left / 60)) minutes of batches left)"
  bash "$HERE/sit-chain.sh" "$dl" "$@"
  rc=$?
  used=$((used + $(date +%s) - t0))
  case "$rc" in
    0) say "every batch ran ($((used / 60)) minutes of batches)"; exit 0 ;;
    6) say "the minutes of batches ran out with batches left: handing back"; exit 6 ;;
    8|9)
      n=$(oks)
      if [ -n "$atunfit" ] && [ "$n" = "$atunfit" ]; then
        say "a second unfit stop ($rc) with no probe done since the first: handing back"; exit 10
      fi
      atunfit=$n
      say "an unfit stop ($rc), $n probes done: waiting again" ;;
    *) say "the chain ended ($rc): handing back"; exit "$rc" ;;
  esac
done
