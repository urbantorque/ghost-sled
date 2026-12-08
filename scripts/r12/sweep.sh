#!/usr/bin/env bash
# Round 12, milestone 0, the F0 lane: one batch of the feel lab's sweeps in the heavy slot, one process at a time.
# Each step's raw output lands under shots/r12/f0/ (feel-lab.ts, feel-probes.ts, feel-worth.ts, feel-gate.ts), the log
# beside it with what else was running at the start and the end (the sweeps count sim ticks, not wall time: only the
# steps' own durations are timed figures).
#   bash scripts/r12/sweep.sh <batch name> '<step>' ['<step>' ...]   (a step: a script name and its arguments, or
#   ! and a shell command)
set -u
ROOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
WT="$ROOT/.claude/worktrees/r12-f0"
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
OUT="$ROOT/shots/r12/f0"
name="$1"
shift
log="$OUT/sweep-$name.log"
mkdir -p "$OUT"
cd "$WT" || exit 1
others() {
  echo "-- $(date '+%H:%M:%S') slots:"
  bash "$SLOT" who 2>&1 | sed 's/^/   /'
  echo "-- node and chrome processes:"
  tasklist //FI "IMAGENAME eq node.exe" //FO CSV //NH 2>/dev/null | wc -l | sed 's/^/   node: /'
  tasklist //FI "IMAGENAME eq chrome.exe" //FO CSV //NH 2>/dev/null | wc -l | sed 's/^/   chrome: /'
}
{
  echo "== batch $name, waiting for the heavy slot from $(date '+%H:%M:%S')"
  # (take-heavy gives up after an hour: then nothing runs.)
  bash "$SLOT" take-heavy r12-f0 || { echo "== no heavy slot by $(date '+%H:%M:%S'): nothing ran"; exit 2; }
  trap 'bash "$SLOT" give-heavy r12-f0' EXIT
  echo "== heavy slot taken $(date '+%H:%M:%S')"
  others
  for step in "$@"; do
    echo "== $step ($(date '+%H:%M:%S'))"
    t0=$(date +%s)
    # (A step that starts with ! is a shell command: the suite, the build, the pools.)
    if [[ "$step" == "!"* ]]; then
      eval "${step:1}" 2>&1
    else
      # shellcheck disable=SC2086
      npx tsx $step 2>&1
    fi
    echo "== done in $(($(date +%s) - t0)) s"
  done
  others
  echo "== steps done, giving the heavy slot $(date '+%H:%M:%S')"
} >"$log" 2>&1
