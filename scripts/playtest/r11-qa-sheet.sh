#!/usr/bin/env bash
# Round 11, the qa lane (item 7): clear5's capture of runs 1 to 6 (r11-qa-sheet.js) on the release build, one job per
# form, each in a fresh headless browser (cg-907 for keys at High, cg-800 for touch at Medium, as clear5's), the browser
# slot taken under r11-qa-sheet and given back once the browser is closed. The pilot's module comes from a dev server of
# the same tree on another origin (MODS, default http://127.0.0.1:4937/), warmed with the origin.
#   bash scripts/playtest/r11-qa-sheet.sh <out-name> <form> [<form> ...]
#   R11_EXTRA="chaos2: 863172, pine: true, pineAt: [1, 5]" (the default)
NAME="$1"; shift
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
OUT="$MAIN/shots/r11/qa/sheet/$NAME/"
BASE="${R11_BASE:-http://127.0.0.1:4935/}"
MODS="${MODS:-http://127.0.0.1:4937/}"
EXTRA="${R11_EXTRA:-chaos2: 863172, pine: true, pineAt: [1, 5]}"
LANE="${R11_LANE:-r11-qa-sheet}"
mkdir -p "$OUT"
for FORM in "$@"; do
  case "$FORM" in
    keys) CFG="$ROOT/.playwright/cg-907-headless.config.json"; TIER=high; TOUCH=false ;;
    touch) CFG="$ROOT/.playwright/cg-800-headless.config.json"; TIER=medium; TOUCH=true ;;
    *) echo "unknown form $FORM"; continue ;;
  esac
  S="r11-qa-sheet-$FORM"
  mkdir -p "$OUT/$FORM"
  bash "$MAIN/scripts/playtest/slot-take.sh" "$LANE" 600 >/dev/null || { echo "no slot"; exit 2; }
  [ "$(cut -d' ' -f1 "$MAIN/shots/r8/slots/slot1/owner" 2>/dev/null)" = "$LANE" ] || { echo "lost the slot before opening a browser"; exit 2; }
  echo "$(date +%H:%M:%S) $FORM: took the slot"
  playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
  # A fresh browser's first loads stall 9 to 13 s: the origin loaded once, and the pilot's modules fetched once.
  playwright-cli -s="$S" goto "${BASE}?platform=mock" >/dev/null 2>&1
  sleep 12
  playwright-cli -s="$S" eval "import('${MODS}src/bot/bot.ts').then(() => 'ok')" >/dev/null 2>&1
  sleep 3
  playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.__t11c = { base: '$BASE', out: '$OUT', tag: '$FORM', tier: '$TIER', touch: $TOUCH, mods: '$MODS', $EXTRA }" >/dev/null 2>&1
  timeout 2700 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r11-qa-sheet.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/$FORM.json"
  echo "$(date +%H:%M:%S) $FORM $(head -c 200 "$OUT/$FORM.json")"
  playwright-cli -s="$S" close >/dev/null 2>&1
  bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null
  echo "$(date +%H:%M:%S) $FORM: gave the slot back"
  sleep 11
done
