#!/usr/bin/env bash
# Round 12, the qa lane: the lane's heavy jobs in one hold of the heavy slot, with no browser open: the candidate's
# release build (this worktree, dist/r12-qa), round 11's (the lane's own detached checkout of 6cf26432,
# .claude/worktrees/r12-qa-r11, dist/r12-qa-r11), then tsc and the full suite on the candidate (--maxWorkers=3). Each
# job under a timeout; the slot given back on exit. The take's printed word is checked, not its exit code.
#   bash scripts/r12/qa-heavy.sh [builds|suite|all]
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
SLOT="$MAIN/scripts/playtest/browser-slot.sh"
WT="$MAIN/.claude/worktrees/r12-qa"
R11="$MAIN/.claude/worktrees/r12-qa-r11"
OUT="$MAIN/shots/r12/qa"
LANE=r12-qa
WHAT="${1:-all}"
mkdir -p "$OUT"
say() { echo "$(date +%H:%M:%S) $*"; }
HV=0
givehv() { [ "$HV" = 1 ] && bash "$SLOT" give-heavy "$LANE" >/dev/null 2>&1 && say "gave the heavy slot back"; HV=0; }
trap 'givehv' EXIT
w=$(bash "$SLOT" take-heavy "$LANE" | tail -1)
[ "$w" = heavy ] || { say "no heavy slot: $w"; exit 2; }
HV=1
say "took the heavy slot"
job() { # name, dir, then the command
  local name="$1" dir="$2" t; shift 2
  t=$(date +%s)
  ( cd "$dir" && "$@" )
  say "$name: exit $? in $(($(date +%s) - t)) s"
}
if [ "$WHAT" = builds ] || [ "$WHAT" = all ]; then
  job build-r12 "$WT" timeout 900 bash -c "npx vite build --outDir dist/r12-qa --emptyOutDir > '$OUT/build-r12.log' 2>&1"
  job build-r11 "$R11" timeout 900 bash -c "npx vite build --outDir dist/r12-qa-r11 --emptyOutDir > '$OUT/build-r11.log' 2>&1"
fi
if [ "$WHAT" = suite ] || [ "$WHAT" = all ]; then
  job tsc "$WT" timeout 600 bash -c "npx tsc --noEmit -p . > '$OUT/tsc.log' 2>&1"
  job suite "$WT" timeout 1500 bash -c "npx vitest run --maxWorkers=3 > '$OUT/vitest.log' 2>&1"
fi
givehv
say "heavy done"
