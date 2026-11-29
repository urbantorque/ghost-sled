#!/usr/bin/env bash
# Round 10, the deck lane: r10-deck-shots.js at each save stage given, in one headless browser on the deck lane's dev
# server (npx vite --port 4960 --host 127.0.0.1 --strictPort). Takes the machine's one browser slot as r10-deck-shots and
# gives it back at the end. Frames go to the main checkout's shots/r10/deck/<form>/<stage>-<screen>.png, and each
# stage's words to shots/r10/deck/raw/<form>-<stage>.json (r10-plain.ts reads them with R10_RAW).
#   scripts/playtest/r10-deck-shots.sh <desk|phone> <stage> [...]
FORM="$1"; shift
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
OUT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/deck/$FORM"
BASE="${DK_BASE:-http://127.0.0.1:4960/}"
mkdir -p "$OUT" "$OUT/../raw"
CFG="$ROOT/.playwright/cli-headless.config.json"; TIER=high
[ "$FORM" = phone ] && { CFG="$ROOT/.playwright/mobile-headless.config.json"; TIER=medium; }
[ -n "$DK_CFG" ] && CFG="$DK_CFG"
S=r10-deck-shots
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
bash "$SLOT" take "$S" >/dev/null || { echo "no slot"; exit 2; }
echo "$(date +%H:%M:%S) took the slot"
playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
# A fresh browser's first loads stall 9 to 13 s: load the origin once before anything is judged.
playwright-cli -s="$S" goto "${BASE}?debug&save=fresh&tier=$TIER" >/dev/null 2>&1
sleep 12
for stage in "$@"; do
  playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.__dk = { base: '$BASE', stage: '$stage', out: '$OUT', tier: '$TIER', form: '$FORM' }" >/dev/null 2>&1
  timeout 600 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r10-deck-shots.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/../raw/$FORM-$stage.json"
  echo "$(date +%H:%M:%S) $FORM $stage $(head -c 200 "$OUT/../raw/$FORM-$stage.json")"
done
playwright-cli -s="$S" close >/dev/null 2>&1
bash "$SLOT" give "$S" >/dev/null
echo "$(date +%H:%M:%S) gave the slot back"
