#!/usr/bin/env bash
# Round 12, m1: the lane's sim-only jobs in the heavy slot, with no browser open, all four in one take (15 December,
# 03:52: a lane that has given the heavy slot may not take it again for 2 minutes, and m2 holds the browser slot 20
# minutes a turn, so four takes would wait about an hour for ten minutes of work): S4's tick check (m1-s4-pool.ts on round 11's
# looks plan), then the Lamp Road's trace (m1-lamproad.ts): the first gate at 110 and 575 m (80 seeds a variant, the
# first 40 f3's), the same with no charm at the first gate, and 30 m either side of 575 (40 seeds); each job under a timeout, so the hold stays under about 45 minutes.
# (The heavy take itself waits while any browser is open or the browser slot is held: browser-slot.sh.)
#   bash scripts/r12/m1-heavy.sh
#   bash scripts/r12/m1-heavy.sh wide   (04:20: the first read left 575's fall at the edge of chance, so the gate from 545
#   to 605 m every 15 m and at 110 m, 300 seeds a variant, in one more take: about 5,400 rides, near three minutes)
LANE=r12-m1-heavy
BUDGET_S=${BUDGET_S:-10800}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-m1/scripts/r12/m1-guard.sh"
HV=0
givehv() { [ "$HV" = 1 ] && bash "$SLOT" give-heavy "$LANE" >/dev/null 2>&1 && say "gave the heavy slot back"; HV=0; }
# (15 December, 04:25: the guard's cleanup closes the lane's browser session and stops 4916 and 4917, which this script
# never starts; run beside a sitting it stopped that sitting's servers. Only the heavy slot is given back here.)
trap 'givehv' EXIT
mkdir -p "$OUT/lamproad" "$OUT/s4"
take() {
  local w
  wait_take || return 1
  w=$(bash "$SLOT" take-heavy "$LANE" | tail -1)
  [ "$w" = heavy ] || { say "no heavy slot: $w"; return 1; }
  HV=1
  say "took the heavy slot"
}
hv() { # name, then the command
  local name="$1" t; shift
  t=$(date +%s)
  ( cd "$WT" && "$@" )
  say "$name: exit $? in $(($(date +%s) - t)) s"
}
take || exit 1
if [ "${1:-}" = wide ]; then
  hv lamproad-wide timeout 900 bash -c "npx tsx scripts/r12/m1-lamproad.ts --gates 110,545,560,575,590,605 --seeds 300 --out '$OUT/lamproad/wide.json' > '$OUT/lamproad/wide.log' 2>&1"
  givehv
  cat "$OUT/lamproad/wide.log"
  say "heavy done"
  exit 0
fi
hv s4-pool timeout 600 bash -c "npx tsx scripts/r12/m1-s4-pool.ts --json '$OUT/s4/pool.json' --plan '$MAIN/shots/r11/looks/sp-plan.json' > '$OUT/s4/pool.log' 2>&1"
hv lamproad timeout 900 bash -c "npx tsx scripts/r12/m1-lamproad.ts --gates 110,575 --seeds 80 --out '$OUT/lamproad/trace.json' > '$OUT/lamproad/trace.log' 2>&1"
hv lamproad-nocharm timeout 600 bash -c "npx tsx scripts/r12/m1-lamproad.ts --gates 110,575 --nocharm --out '$OUT/lamproad/nocharm.json' > '$OUT/lamproad/nocharm.log' 2>&1"
hv lamproad-near timeout 600 bash -c "npx tsx scripts/r12/m1-lamproad.ts --gates 545,605 --out '$OUT/lamproad/near.json' > '$OUT/lamproad/near.log' 2>&1"
givehv
cat "$OUT/lamproad/"*.log
say "heavy done"
