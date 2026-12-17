#!/usr/bin/env bash
# Round 12, m1b: the lane's heavy jobs in one take of the heavy slot, no browser open (q3-heavy.sh's, for this
# worktree): the release build of round-12 merged (dist/r12-m1b).
#   bash scripts/r12/m1b-heavy.sh build
LANE=r12-m1b-heavy
BUDGET_S=${BUDGET_S:-7200}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-m1b/scripts/r12/m1b-guard.sh"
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
    build) ( cd "$WT" && timeout 900 npx vite build --outDir dist/r12-m1b --emptyOutDir > "$LOG/build.log" 2>&1 ); say "build: exit $? in $(($(date +%s) - t)) s ($(tail -1 "$LOG/build.log"))" ;;
  esac
done
say "heavy done"
