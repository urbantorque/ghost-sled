#!/usr/bin/env bash
# Round 12, milestone 0, the s0 lane (notes/r12-s0.md section 6): the critic's strips. Each rider in s0-strips-plan.ts's
# plan is replayed as the player (?demo=N) on the dev server at 4950 and shot at its ticks by r11-course0-sp.js (the HUD's
# DOM hidden, a virtual clock), in one take of the browser slot under the lane's name; the browser is opened only once
# `who` says slot1 is the lane's, and the slot is given back once it is closed. The dev server must be up already.
#   bash scripts/r12/s0-strips.sh <plan.json> <out dir>
# Writes <out dir>/raw/<shot>.png and <out dir>/raw/<id>.json (the capture's own account: what the sim said at each shot).
PLAN="$1"; OUT="$2"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd -W)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
LANE="r12-s0"
S="r12-s0"
CFG="$ROOT/.playwright/cli-headless.config.json"
BASE="http://127.0.0.1:4950/"
mkdir -p "$OUT/raw"
curl -s -o /dev/null "$BASE" || { echo "no dev server at $BASE"; exit 1; }
got=$(bash "$SLOT" take "$LANE") || { echo "no slot"; exit 2; }
[ "$got" = "slot1" ] || { echo "no slot ($got)"; exit 2; }
bash "$SLOT" who | grep -q "^slot1: $LANE " || { echo "slot1 is not $LANE's"; exit 2; }
echo "$(date +%H:%M:%S) took the slot; $(bash "$SLOT" who | tr '\n' ' ')"
playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
# (A fresh browser's first loads stall 9 to 13 s: the origin is loaded once first.)
playwright-cli -s="$S" goto "${BASE}?platform=mock" >/dev/null 2>&1; sleep 14
playwright-cli -s="$S" goto "about:blank" >/dev/null 2>&1
n=$(node -e "console.log(require(process.argv[1]).length)" "$PLAN")
for ((i = 0; i < n; i++)); do
  id=$(node -e "console.log(require(process.argv[1])[+process.argv[2]].id)" "$PLAN" "$i")
  cfg=$(node -e "const p=require(process.argv[1])[+process.argv[2]];console.log(JSON.stringify({base:process.argv[3],out:process.argv[4],m:p.m,demo:p.demo,shots:p.shots}))" "$PLAN" "$i" "$BASE" "$OUT/raw/")
  playwright-cli -s="$S" eval "window.__c0Cfg = $cfg" >/dev/null 2>&1
  timeout 900 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r11-course0-sp.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/raw/$id.json"
  echo "$(date +%H:%M:%S) $id: $(head -c 200 "$OUT/raw/$id.json" | tr -d '\n')"
done
playwright-cli -s="$S" close >/dev/null 2>&1
bash "$SLOT" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) gave the slot; all done"
