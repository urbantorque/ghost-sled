#!/usr/bin/env bash
# Round 10, the words lane: r10-words-runs.js at each save stage given, in one headless browser on the dev server at
# 4920 (npx vite --port 4920 --host 127.0.0.1 --strictPort). Takes the machine's one browser slot as r10-words and
# gives it back at the end. Each stage's JSON goes to the main checkout's shots/r10/words/raw/<form>-<stage>.json.
#   scripts/playtest/r10-words-runs.sh <desk|phone> <stage>[:short] [...]
#   scripts/playtest/r10-words-runs.sh desk fresh mid-1 mid-5 mid-20:short novice-1:short novice-5:short
FORM="$1"; shift
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
# (W10_OUT: another folder, so a pass for one thing keeps the whole rides already taken.)
OUT="${W10_OUT:-C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/words/}"
BASE="${W10_BASE:-http://127.0.0.1:4920/}"
mkdir -p "$OUT/raw"
CFG="$ROOT/.playwright/cli-headless.config.json"; TIER=high
[ "$FORM" = phone ] && { CFG="$ROOT/.playwright/mobile-headless.config.json"; TIER=medium; }
S=r10-words
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
bash "$SLOT" take r10-words >/dev/null || { echo "no slot"; exit 2; }
echo "$(date +%H:%M:%S) took the slot"
playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
# A fresh browser's first loads stall 9 to 13 s: load the origin once before anything is judged.
playwright-cli -s="$S" goto "${BASE}?debug&save=fresh&tier=$TIER" >/dev/null 2>&1
sleep 12
for job in "$@"; do
  stage="${job%%:*}"; ride=full
  [ "$job" != "$stage" ] && ride="${job#*:}"
  playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.__w10 = { base: '$BASE', stage: '$stage', tag: '$FORM', tier: '$TIER', ride: '$ride' }" >/dev/null 2>&1
  timeout 900 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r10-words-runs.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/raw/$FORM-$stage.json"
  echo "$(date +%H:%M:%S) $FORM $stage $(head -c 120 "$OUT/raw/$FORM-$stage.json")"
done
playwright-cli -s="$S" close >/dev/null 2>&1
bash "$SLOT" give r10-words >/dev/null
echo "$(date +%H:%M:%S) gave the slot back"
