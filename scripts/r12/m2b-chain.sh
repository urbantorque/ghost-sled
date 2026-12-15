#!/usr/bin/env bash
# Round 12, the m2b lane: m2b-batches.sh's batches in turn, each run from a snapshot of this checkout's scripts folder
# taken at the chain's start (so a script can be edited while a batch runs: bash reads a script as it goes, and an edit
# under a running one breaks it), with `M2B_GAP` s (60) between batches so a waiting lane can take the browser slot. A
# STOP file in shots/r12/m2b ends the chain before its next batch.
# Off mains or beside a load a page script stops (f4-pages.sh at once off mains, else after 10 minutes; g6.sh after 5):
# so before each batch the chain waits for a fit machine (scripts/r12/m2-guard.ps1's `ok`, twice 30 s apart: on mains,
# the CPU under 50%, no live Playwright browser), up to 6 hours, and a batch that stopped off mains or on an unfit
# machine is taken again from its start once the machine is fit, four times at most; the stopped try's pages are moved
# to shots/r12/m2b/void/<batch>-try<n>.
#   bash scripts/r12/m2b-chain.sh <batch> [<batch> ...]
G="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/m2b"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
LOG="$G/chain.log"
SNAP="$G/run/$(date +%H%M%S)"
mkdir -p "$SNAP"
cp -r "$ROOT/scripts" "$SNAP/scripts"
echo "$(date +%H:%M:%S) chain $* from $SNAP" >> "$LOG"
GUARD_PS="$(cygpath -w "$ROOT/scripts/r12/m2-guard.ps1")"
guard() { powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$GUARD_PS" -MaxBrowsers 0 -MaxCpu 50 2>/dev/null | tr -d '\r'; }
fit() { [[ "$(guard)" == ok* ]] && sleep 30 && [[ "$(guard)" == ok* ]]; }
wait_mains() {
  local t0=$SECONDS said=0
  until fit; do
    [ $said = 0 ] && { echo "$(date +%H:%M:%S) the machine is not fit ($(guard)): waiting" >> "$LOG"; said=1; }
    [ -f "$G/STOP" ] && { echo "$(date +%H:%M:%S) STOP file: ending while waiting" >> "$LOG"; return 1; }
    [ $((SECONDS - t0)) -ge 21600 ] && { echo "$(date +%H:%M:%S) not fit for 6 hours: ending" >> "$LOG"; return 1; }
    sleep 30
  done
  [ $said = 1 ] && { echo "$(date +%H:%M:%S) fit again ($(guard)): 2 minutes' settle" >> "$LOG"; sleep 120; }
  return 0
}
first=1
for b in "$@"; do
  [ -f "$G/STOP" ] && { echo "$(date +%H:%M:%S) STOP file: ending before $b" >> "$LOG"; exit 0; }
  [ $first = 1 ] || sleep "${M2B_GAP:-60}"
  first=0
  for try in 1 2 3 4 5; do
    wait_mains || exit 0
    [ -f "$G/STOP" ] && { echo "$(date +%H:%M:%S) STOP file: ending before $b" >> "$LOG"; exit 0; }
    mark="$G/run/mark-$b-$try"; touch "$mark"
    echo "$(date +%H:%M:%S) $b: start (try $try)" >> "$LOG"
    bash "$SNAP/scripts/r12/m2b-batches.sh" "$b" > "$G/$b.out" 2>&1
    rc=$?
    echo "$(date +%H:%M:%S) $b: exit $rc" >> "$LOG"
    grep -q "off mains\|the machine is not fit\|not starting" "$G/$b.out" || break
    echo "$(date +%H:%M:%S) $b: stopped off mains or unfit; again once the laptop is fit" >> "$LOG"
    cp "$G/$b.out" "$G/$b.try$try.out"
    # The stopped try's pages are void: moved aside, so a later try that stops sooner leaves none of them behind.
    V="$G/void/$b-try$try"; mkdir -p "$V"
    find "$G" -path "$G/run" -prune -o -path "$G/void" -prune -o -type f -name '*.json' -newer "$mark" -print | while read -r p; do
      mv "$p" "$V/$(basename "$(dirname "$p")")--$(basename "$p")"
    done
    echo "$(date +%H:%M:%S) $b: try $try's pages moved to void/$b-try$try ($(ls "$V" | wc -l))" >> "$LOG"
  done
done
echo "$(date +%H:%M:%S) chain done" >> "$LOG"
