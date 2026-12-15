#!/usr/bin/env bash
# Round 12, m1b: the lane's sittings one after another, each guarded on its own (calm looks before every take, the slot
# given back after every job, so m2b gets its turns): the count's runs 1 to 3 by keys and by touch, the nothing-lost
# ride, the count's run 11 by keys and by touch, Lanternfall's gate by keys and by touch, the sheet by keys, the Trial.
# Logs in shots/r12/m1b/logs/.
#   bash scripts/r12/m1b-chain.sh [step ...]   (default: count-a lost-ride count-11 gates sheet lost-trial)
WT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-m1b"
OUT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/m1b"
mkdir -p "$OUT/logs"
for step in ${*:-count-a lost-ride count-11 gates sheet lost-trial}; do
  echo "$(date +%H:%M:%S) chain: $step"
  case "$step" in
    count-a) bash "$WT/scripts/r12/m1b-count.sh" keys touch > "$OUT/logs/count-a.log" 2>&1 ;;
    count-11) bash "$WT/scripts/r12/m1b-count.sh" keys-11 touch-11 > "$OUT/logs/count-11.log" 2>&1 ;;
    lost-ride) bash "$WT/scripts/r12/m1b-lost.sh" ride > "$OUT/logs/lost-ride.log" 2>&1 ;;
    lost-trial) bash "$WT/scripts/r12/m1b-lost.sh" trial > "$OUT/logs/lost-trial.log" 2>&1 ;;
    gates) bash "$WT/scripts/r12/m1b-gates.sh" > "$OUT/logs/gates.log" 2>&1 ;;
    sheet) bash "$WT/scripts/r12/m1b-sheet.sh" keys > "$OUT/logs/sheet.log" 2>&1 ;;
  esac
  echo "$(date +%H:%M:%S) chain: $step ended ($?)"
done
echo "$(date +%H:%M:%S) chain done"
