#!/usr/bin/env bash
# Round 11, wave B, the course2 lane (notes/r11-course2.md section 4): the set pieces' own sounds rendered offline in the
# page (probe.ts renderPieces, through render.js), in one take of the browser slot under this script's own lane name.
#   bash scripts/playtest/r11-course2-sound.sh <base url> <out.json>
BASE="${1:-http://127.0.0.1:4953/}"; OUT="$2"
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
# (Taken with slot-take.sh, browser-slot.sh's rules asked every 0.3 s: at browser-slot.sh's 20 s a lane polling quickly
# took the slot first every time it fell free, and this script waited 40 minutes.)
TAKE="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/slot-take.sh"
LANE="r11-course2-sound"
S="r11-course2-sound"
got=$(bash "$TAKE" "$LANE" 360) || exit 2
[ "$got" = "slot1" ] || exit 2
bash "$SLOT" who | grep -q "^slot1: $LANE " || exit 2
echo "$(date +%H:%M:%S) took the slot"
playwright-cli -s="$S" open --config="$ROOT/.playwright/cli-headless.config.json" >/dev/null 2>&1
# (A fresh browser's first load stalls 9 to 13 s: the origin once first.)
playwright-cli -s="$S" goto "${BASE}?platform=mock&debug" >/dev/null 2>&1; sleep 14
playwright-cli -s="$S" eval "window.__renCfg = { base: '$BASE', kind: 'pieces' }" >/dev/null 2>&1
timeout 900 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/render.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT"
playwright-cli -s="$S" close >/dev/null 2>&1
bash "$SLOT" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) gave the slot: $(head -c 200 "$OUT")"
