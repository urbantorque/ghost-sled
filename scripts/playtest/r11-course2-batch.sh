#!/usr/bin/env bash
# Round 11, wave B, the course2 lane (notes/r11-course2.md): a batch of capture jobs in ONE take of the browser slot
# (course0's capture, r11-course0-sp.js), a fresh browser a job, so the lane's queue costs one wait for the slot, not
# one a mountain (three lanes share it, and a take a mountain waited 10 to 30 minutes each time).
#   bash scripts/playtest/r11-course2-batch.sh <jobs file>
# Each line of the jobs file, fields split by |: <plan.json>|<mountain id>|<url>|<out dir/>|<tier> (or SOUND|<url>|<out.json>). Under its own lane name (C2_LANE, default
# r11-course2-batch), taken with slot-take.sh (browser-slot.sh's rules, asked every 0.3 s), the browser opened only once
# `who` says slot1 is that lane's, and given back when the last job's browser is closed.
JOBS="$1"
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
TAKE="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/slot-take.sh"
LANE="${C2_LANE:-r11-course2-batch}"
S="$LANE"
CFG="$ROOT/.playwright/cli-headless.config.json"
got=$(bash "$TAKE" "$LANE" 360) || { echo "no slot"; exit 2; }
[ "$got" = "slot1" ] || { echo "no slot"; exit 2; }
bash "$SLOT" who | grep -q "^slot1: $LANE " || { echo "no slot"; exit 2; }
echo "$(date +%H:%M:%S) took the slot"
# (The jobs are read on their own descriptor: playwright-cli reads stdin.)
while IFS='|' read -r PLAN id BASE OUT TIER <&3; do
  [ -z "$id" ] && continue
  # (A line SOUND <url> <out.json>: the set pieces' sounds rendered offline in the page, probe.ts renderPieces.)
  if [ "$PLAN" = "SOUND" ]; then
    URL="$id"; OUTJ="$BASE"
    playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
    playwright-cli -s="$S" goto "${URL}?platform=mock&debug" >/dev/null 2>&1; sleep 14
    playwright-cli -s="$S" eval "window.__renCfg = { base: '$URL', kind: 'pieces' }" >/dev/null 2>&1
    timeout 900 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/render.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUTJ"
    playwright-cli -s="$S" close >/dev/null 2>&1
    echo "$(date +%H:%M:%S) sound -> $OUTJ: $(head -c 90 "$OUTJ" | tr -d '\n')"
    continue
  fi
  mkdir -p "$OUT"
  playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
  M=$(node -e "const p=require(process.argv[1]);console.log(p.find(r=>r.id===process.argv[2]).m)" "$PLAN" "$id")
  N=$(node -e "const p=require(process.argv[1]);console.log(p.filter(r=>r.id===process.argv[2]).length)" "$PLAN" "$id")
  # (A fresh browser's first load of an origin stalls 9 to 13 s: the origin once first.)
  playwright-cli -s="$S" goto "${BASE}?platform=mock&debug&tier=$TIER&m=$M" >/dev/null 2>&1; sleep 14
  for i in $(seq 0 $((N - 1))); do
    CFGJS=$(node -e "const p=require(process.argv[1]).filter(r=>r.id===process.argv[2])[+process.argv[3]];console.log(JSON.stringify({base:process.argv[4],out:process.argv[5],tier:process.argv[6],m:p.m,demo:p.demo,shots:p.shots,extra:''}))" "$PLAN" "$id" "$i" "$BASE" "$OUT" "$TIER")
    DEMO=$(node -e "console.log(JSON.parse(process.argv[1]).demo)" "$CFGJS")
    playwright-cli -s="$S" eval "window.__c0Cfg = $CFGJS" >/dev/null 2>&1
    timeout 900 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r11-course0-sp.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/log-$id-demo$DEMO.json"
    echo "$(date +%H:%M:%S) $id $TIER demo $DEMO -> $OUT: $(head -c 90 "$OUT/log-$id-demo$DEMO.json" | tr -d '\n')"
  done
  playwright-cli -s="$S" close >/dev/null 2>&1
done 3< "$JOBS"
bash "$SLOT" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) gave the slot; all done"
