#!/usr/bin/env bash
# Round 12, m1: the lane's sim-only jobs in the heavy slot, with no browser open (four calm looks first, the slot's
# printed word checked): the Lamp Road's trace (m1-lamproad.ts: the first gate at 110 and 575 m, with and without its
# charm, and at places either side of 575), and S4's tick check (m1-s4-pool.ts on round 11's looks plan).
#   bash scripts/r12/m1-heavy.sh
LANE=r12-m1-heavy
BUDGET_S=${BUDGET_S:-7200}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-m1/scripts/r12/m1-guard.sh"
HV=0
givehv() { [ "$HV" = 1 ] && bash "$SLOT" give-heavy "$LANE" >/dev/null 2>&1 && say "gave the heavy slot back"; HV=0; }
trap 'givehv; cleanup' EXIT
mkdir -p "$OUT/lamproad" "$OUT/s4"
wait_calm || exit 1
w=$(bash "$SLOT" take-heavy "$LANE" | tail -1)
[ "$w" = heavy ] || { say "no heavy slot: $w"; exit 1; }
HV=1
say "took the heavy slot"
cd "$WT" || exit 1
t=$(date +%s); npx tsx scripts/r12/m1-s4-pool.ts --json "$OUT/s4/pool.json" --plan "$MAIN/shots/r11/looks/sp-plan.json" > "$OUT/s4/pool.log" 2>&1; say "s4 pool: exit $? in $(($(date +%s) - t)) s"
t=$(date +%s); npx tsx scripts/r12/m1-lamproad.ts --gates 110,575 --out "$OUT/lamproad/trace.json" > "$OUT/lamproad/trace.log" 2>&1; say "lamproad 110,575: exit $? in $(($(date +%s) - t)) s"
t=$(date +%s); npx tsx scripts/r12/m1-lamproad.ts --gates 110,575 --nocharm --out "$OUT/lamproad/nocharm.json" > "$OUT/lamproad/nocharm.log" 2>&1; say "lamproad nocharm: exit $? in $(($(date +%s) - t)) s"
t=$(date +%s); npx tsx scripts/r12/m1-lamproad.ts --gates 545,560,590,605 --out "$OUT/lamproad/near.json" > "$OUT/lamproad/near.log" 2>&1; say "lamproad near: exit $? in $(($(date +%s) - t)) s"
cat "$OUT/lamproad/"*.log
say "heavy done"
