#!/usr/bin/env bash
# Round 12, m1: the lane's sim-only jobs in the heavy slot, with no browser open, one take of the heavy slot a job and
# the slot given back between them (m2 times frames beside this lane): S4's tick check (m1-s4-pool.ts on round 11's
# looks plan), then the Lamp Road's trace (m1-lamproad.ts): the first gate at 110 and 575 m (80 seeds a variant, the
# first 40 f3's), the same with no charm at the first gate, and at places either side of 575 (40 seeds).
# (The heavy take itself waits while any browser is open or the browser slot is held: browser-slot.sh.)
#   bash scripts/r12/m1-heavy.sh
LANE=r12-m1-heavy
BUDGET_S=${BUDGET_S:-10800}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-m1/scripts/r12/m1-guard.sh"
HV=0
givehv() { [ "$HV" = 1 ] && bash "$SLOT" give-heavy "$LANE" >/dev/null 2>&1 && say "gave the heavy slot back"; HV=0; }
trap 'givehv; cleanup' EXIT
mkdir -p "$OUT/lamproad" "$OUT/s4"
hv() { # name, then the command
  local name="$1" w t; shift
  wait_take || return 1
  w=$(bash "$SLOT" take-heavy "$LANE" | tail -1)
  [ "$w" = heavy ] || { say "$name: no heavy slot: $w"; return 1; }
  HV=1
  say "$name: took the heavy slot"
  t=$(date +%s)
  ( cd "$WT" && "$@" )
  say "$name: exit $? in $(($(date +%s) - t)) s"
  givehv
  sleep 20
}
hv s4-pool bash -c "npx tsx scripts/r12/m1-s4-pool.ts --json '$OUT/s4/pool.json' --plan '$MAIN/shots/r11/looks/sp-plan.json' > '$OUT/s4/pool.log' 2>&1"
hv lamproad bash -c "npx tsx scripts/r12/m1-lamproad.ts --gates 110,575 --seeds 80 --out '$OUT/lamproad/trace.json' > '$OUT/lamproad/trace.log' 2>&1"
hv lamproad-nocharm bash -c "npx tsx scripts/r12/m1-lamproad.ts --gates 110,575 --nocharm --out '$OUT/lamproad/nocharm.json' > '$OUT/lamproad/nocharm.log' 2>&1"
hv lamproad-near bash -c "npx tsx scripts/r12/m1-lamproad.ts --gates 545,560,590,605 --out '$OUT/lamproad/near.json' > '$OUT/lamproad/near.log' 2>&1"
cat "$OUT/lamproad/"*.log
say "heavy done"
