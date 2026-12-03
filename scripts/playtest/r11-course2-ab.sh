#!/usr/bin/env bash
# Round 11, wave B, the course2 lane (notes/r11-course2.md): a plan's runs shot on one or two builds in ONE take of the
# browser slot a mountain (r11-course0-sp.js, course0's capture), so the old and the new frames of a mountain come from
# one browser, one after the other, and the slot is held a few minutes, not twice as many takes.
#   bash scripts/playtest/r11-course2-ab.sh <plan.json> <mountain ids> <url>=<out dir/> [<url>=<out dir/>]
# Under its own lane name (C2_LANE, default r11-course2-ab), taken by browser-slot.sh's rules, the browser opened only once
# `who` says slot1 is that lane's, and given back as each mountain's browser closes. C0_TIER=low shoots another tier.
PLAN="$1"; ONLY="$2"; shift 2
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
# (Taken with slot-take.sh, browser-slot.sh's rules asked every 0.3 s: at browser-slot.sh's 20 s a lane polling quickly
# took the slot first every time it fell free, and this script waited 40 minutes.)
TAKE="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/slot-take.sh"
LANE="${C2_LANE:-r11-course2-ab}"
S="$LANE"
CFG="$ROOT/.playwright/cli-headless.config.json"
TIER="${C0_TIER:-high}"
take_slot() {
  local got
  got=$(bash "$TAKE" "$LANE" 360) || return 1
  [ "$got" = "slot1" ] || return 1
  bash "$SLOT" who | grep -q "^slot1: $LANE " || return 1
}
for id in $ONLY; do
  take_slot || { echo "no slot"; exit 2; }
  echo "$(date +%H:%M:%S) $id: took the slot"
  playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
  M=$(node -e "const p=require(process.argv[1]);console.log(p.find(r=>r.id===process.argv[2]).m)" "$PLAN" "$id")
  N=$(node -e "const p=require(process.argv[1]);console.log(p.filter(r=>r.id===process.argv[2]).length)" "$PLAN" "$id")
  for pair in "$@"; do
    BASE="${pair%%=*}"; OUT="${pair#*=}"
    mkdir -p "$OUT"
    # (A fresh browser's first load of an origin stalls 9 to 13 s: each origin once first.)
    playwright-cli -s="$S" goto "${BASE}?platform=mock&debug&tier=$TIER&m=$M" >/dev/null 2>&1; sleep 14
    for i in $(seq 0 $((N - 1))); do
      CFGJS=$(node -e "const p=require(process.argv[1]).filter(r=>r.id===process.argv[2])[+process.argv[3]];console.log(JSON.stringify({base:process.argv[4],out:process.argv[5],tier:process.argv[6],m:p.m,demo:p.demo,shots:p.shots,extra:''}))" "$PLAN" "$id" "$i" "$BASE" "$OUT" "$TIER")
      DEMO=$(node -e "console.log(JSON.parse(process.argv[1]).demo)" "$CFGJS")
      playwright-cli -s="$S" eval "window.__c0Cfg = $CFGJS" >/dev/null 2>&1
      timeout 900 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r11-course0-sp.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/log-$id-demo$DEMO.json"
      echo "$(date +%H:%M:%S) $id demo $DEMO -> $OUT: $(head -c 100 "$OUT/log-$id-demo$DEMO.json" | tr -d '\n')"
    done
  done
  playwright-cli -s="$S" close >/dev/null 2>&1
  bash "$SLOT" give "$LANE" >/dev/null
  echo "$(date +%H:%M:%S) $id: gave the slot"
  sleep 15
done
echo "$(date +%H:%M:%S) all done"
