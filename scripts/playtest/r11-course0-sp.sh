#!/usr/bin/env bash
# Round 11, milestone 0, the course0 lane: shoots r11-course0-pick.mjs's plan (r11-course0-sp.js), one fresh browser a
# mountain, the browser slot taken for each mountain and given back as soon as its browser is closed.
#   bash scripts/playtest/r11-course0-sp.sh <plan.json> <out dir/> [mountain ids] [base] [extra query]
# Frames go to <out>/<name>.png, a log per run to <out>/log-<id>-demo<N>.json. C0_TIER=low shoots another tier.
PLAN="$1"; OUT="$2"; ONLY="${3:-}"; BASE="${4:-http://127.0.0.1:4950/}"; EXTRA="${5:-}"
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
# C0_GROUP=N shoots N mountains a take of the slot (each about 2.5 min held), one fresh browser each.
GROUP="${C0_GROUP:-1}"
k=0
mkdir -p "$OUT"
IDS=$(node -e "const p=require(process.argv[1]);console.log([...new Set(p.map(r=>r.id))].join(' '))" "$PLAN")
for id in $IDS; do
  if [ -n "$ONLY" ] && ! echo " $ONLY " | grep -q " $id "; then continue; fi
  if [ $((k % GROUP)) -eq 0 ]; then
    take_slot || { echo "no slot"; exit 2; }
    echo "$(date +%H:%M:%S) $id: took the slot"
  fi
  k=$((k + 1))
  playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
  M=$(node -e "const p=require(process.argv[1]);console.log(p.find(r=>r.id===process.argv[2]).m)" "$PLAN" "$id")
  # (A fresh browser's first load stalls 9 to 13 s: the origin once first.)
  playwright-cli -s="$S" goto "${BASE}?platform=mock&debug&tier=$TIER&m=$M" >/dev/null 2>&1; sleep 14
  N=$(node -e "const p=require(process.argv[1]);console.log(p.filter(r=>r.id===process.argv[2]).length)" "$PLAN" "$id")
  for i in $(seq 0 $((N - 1))); do
    CFGJS=$(node -e "const p=require(process.argv[1]).filter(r=>r.id===process.argv[2])[+process.argv[3]];console.log(JSON.stringify({base:process.argv[4],out:process.argv[5],tier:process.argv[7],m:p.m,demo:p.demo,shots:p.shots,extra:process.argv[6]}))" "$PLAN" "$id" "$i" "$BASE" "$OUT" "$EXTRA" "$TIER")
    DEMO=$(node -e "console.log(JSON.parse(process.argv[1]).demo)" "$CFGJS")
    playwright-cli -s="$S" eval "window.__c0Cfg = $CFGJS" >/dev/null 2>&1
    timeout 900 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r11-course0-sp.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/log-$id-demo$DEMO.json"
    echo "$(date +%H:%M:%S) $id demo $DEMO: $(head -c 160 "$OUT/log-$id-demo$DEMO.json" | tr -d '\n')"
  done
  playwright-cli -s="$S" close >/dev/null 2>&1
  if [ $((k % GROUP)) -eq 0 ]; then
    bash "$SLOT" give "$LANE" >/dev/null
    echo "$(date +%H:%M:%S) $id: gave the slot"
    # (The main lane: 15 s after a give before the next take, so the other lane gets its turn.)
    sleep 15
  fi
done
bash "$SLOT" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) all done"
