#!/usr/bin/env bash
# Round 12, m1: the lane's sittings after the count, one after another (each guarded on its own: calm looks before every
# take, the slot given back after every job): the sim jobs in the heavy slot, the gates and f3's stills, R6's captures,
# the sheet, then S4 (its plan from the heavy job's tick check). Logs in shots/r12/m1/logs/.
#   bash scripts/r12/m1-chain.sh [step ...]   (default: heavy gates r6 sheet s4)
WT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-m1"
OUT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/m1"
for step in ${*:-heavy gates r6 sheet s4}; do
  echo "$(date +%H:%M:%S) chain: $step"
  case "$step" in
    heavy) bash "$WT/scripts/r12/m1-heavy.sh" > "$OUT/logs/heavy.log" 2>&1 ;;
    gates) bash "$WT/scripts/r12/m1-gates.sh" > "$OUT/logs/gates.log" 2>&1 ;;
    # (15 December, 04:26: the keys job's first four mountains rode against servers a heavy job's cleanup had stopped.)
    gates-a) bash "$WT/scripts/r12/m1-gates.sh" keys-a > "$OUT/logs/gates-a.log" 2>&1 ;;
    r6) bash "$WT/scripts/r12/m1-r6.sh" > "$OUT/logs/r6.log" 2>&1 ;;
    sheet) bash "$WT/scripts/r12/m1-sheet.sh" > "$OUT/logs/sheet.log" 2>&1 ;;
    s4)
      node "$WT/scripts/r12/m1-s4-plan.mjs" "C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/looks/sp-plan.json" "$OUT/s4/pool.json" "$OUT/s4/plan.json" > "$OUT/s4/plan.log" 2>&1
      tail -1 "$OUT/s4/plan.log"
      bash "$WT/scripts/r12/m1-s4.sh" "$OUT/s4/plan.json" > "$OUT/logs/s4.log" 2>&1 ;;
  esac
  echo "$(date +%H:%M:%S) chain: $step ended ($?)"
done
echo "$(date +%H:%M:%S) chain done"
