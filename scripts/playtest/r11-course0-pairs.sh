#!/usr/bin/env bash
# Round 11, milestone 0, the course0 lane: a sketch's before and after in ONE take of the browser slot. As
# r11-course0-sp.sh, but each run of the plan may carry its own `extra` (the query, e.g. "&c11=look") and `out` (its
# folder), so the plain build and the sketch are shot one after the other in the same browser, at the same ticks.
#   bash scripts/playtest/r11-course0-pairs.sh <plan.json> [base]
# The slot is taken once for the whole plan (a few minutes) and given back at the end.
PLAN="$1"; BASE="${2:-http://127.0.0.1:4950/}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
TAKE="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/slot-take.sh"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
# (Round 11, the course1 lane, at the main lane's word: the slot is taken with browser-slot.sh itself, by this script's
# own lane name, and the browser opens only once `who` says slot1 is that lane's. slot-take.sh's quicker poll came with
# a 90-minute stale rule; browser-slot.sh holds a slot four hours and keeps a lane that just gave it waiting 15 s.)
take_slot() {
  local got
  got=$(bash "$SLOT" take "$LANE") || return 1
  [ "$got" = "slot1" ] || return 1
  bash "$SLOT" who | grep -q "^slot1: $LANE " || return 1
}
LANE="${C0_LANE:-r11-course0}"
S="${C0_SESSION:-r11-course0}"
CFG="$ROOT/.playwright/cli-headless.config.json"
TIER="${C0_TIER:-high}"
N=$(node -e "console.log(require(process.argv[1]).length)" "$PLAN")
take_slot || { echo "no slot"; exit 2; }
echo "$(date +%H:%M:%S) took the slot"
playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
M0=$(node -e "console.log(require(process.argv[1])[0].m)" "$PLAN")
# (A fresh browser's first load stalls 9 to 13 s: the origin once first.)
playwright-cli -s="$S" goto "${BASE}?platform=mock&debug&tier=$TIER&m=$M0" >/dev/null 2>&1; sleep 14
for i in $(seq 0 $((N - 1))); do
  CFGJS=$(node -e "const p=require(process.argv[1])[+process.argv[2]];console.log(JSON.stringify({base:process.argv[3],out:p.out,tier:process.argv[4],m:p.m,demo:p.demo,shots:p.shots,extra:p.extra||''}))" "$PLAN" "$i" "$BASE" "$TIER")
  OUT=$(node -e "console.log(JSON.parse(process.argv[1]).out)" "$CFGJS")
  ID=$(node -e "console.log(require(process.argv[1])[+process.argv[2]].id)" "$PLAN" "$i")
  DEMO=$(node -e "console.log(JSON.parse(process.argv[1]).demo)" "$CFGJS")
  mkdir -p "$OUT"
  playwright-cli -s="$S" eval "window.__c0Cfg = $CFGJS" >/dev/null 2>&1
  timeout 900 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r11-course0-sp.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/log-$ID-demo$DEMO.json"
  echo "$(date +%H:%M:%S) $ID demo $DEMO -> $OUT: $(head -c 120 "$OUT/log-$ID-demo$DEMO.json" | tr -d '\n')"
done
playwright-cli -s="$S" close >/dev/null 2>&1
bash "$SLOT" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) gave the slot; all done"
