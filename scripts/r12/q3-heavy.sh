#!/usr/bin/env bash
# Round 12, q3: the lane's heavy jobs in one take of the heavy slot, no browser open: the release build of this worktree
# (dist/r12-q3), or the full suite (`suite`), or both (`build suite`).
#   bash scripts/r12/q3-heavy.sh build | suite | build suite
LANE=r12-q3-heavy
BUDGET_S=${BUDGET_S:-7200}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-q3/scripts/r12/q3-guard.sh"
HV=0
givehv() { [ "$HV" = 1 ] && bash "$SLOT" give-heavy "$LANE" >/dev/null 2>&1 && say "gave the heavy slot back"; HV=0; }
# (As m1-heavy.sh: only the heavy slot is given back here; the guard's own cleanup is not run, so no server is stopped.)
trap 'givehv' EXIT
take() {
  local w
  wait_take || return 1
  w=$(bash "$SLOT" take-heavy "$LANE" | tail -1)
  [ "$w" = heavy ] || { say "no heavy slot: $w"; return 1; }
  HV=1
  say "took the heavy slot"
}
take || exit 1
for j in "$@"; do
  t=$(date +%s)
  case "$j" in
    build) ( cd "$WT" && timeout 900 npx vite build --outDir dist/r12-q3 --emptyOutDir > "$LOG/build.log" 2>&1 ); say "build: exit $? in $(($(date +%s) - t)) s ($(tail -1 "$LOG/build.log"))" ;;
    suite) ( cd "$WT" && timeout 2400 npx vitest run --maxWorkers=3 > "$LOG/suite.log" 2>&1 ); say "suite: exit $? in $(($(date +%s) - t)) s ($(grep -E 'Test Files|Tests ' "$LOG/suite.log" | tr '\n' ' '))" ;;
  esac
done
say "heavy done"
