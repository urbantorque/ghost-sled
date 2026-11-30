#!/usr/bin/env bash
# Round 10, the deck3 lane: every screen's words at the save stages given, for W4's reader rounds from the fifth (a
# reader at runs 1, 3, 11 and 21: fresh, mid-2, mid-10, mid-20; mid-1 for the run 3 reader's memory of run 2). The
# deck2 lane's r10-deck2-read.sh, with this lane's names: the words lane's r10-words-runs.js on a frozen copy of the
# branch served at 4965 (npx vite --port 4965 --host 127.0.0.1 --strictPort, run in the copy, so no edit reloads it
# mid-capture). It takes the machine's one browser slot through browser-slot.sh as r10-deck3-read, gives it back at the
# end, and writes each stage's JSON to the main checkout's shots/r10/deck3/<round>/raw/<form>-<stage>.json.
#   scripts/playtest/r10-deck3-read.sh <round> <desk|phone> <stage>[:short] [...]
#   scripts/playtest/r10-deck3-read.sh read5 desk fresh mid-1 mid-2 mid-10 mid-20
ROUND="$1"; FORM="$2"; shift 2
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
OUT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/deck3/$ROUND"
BASE="${D3_BASE:-http://127.0.0.1:4965/}"
mkdir -p "$OUT/raw"
CFG="$ROOT/.playwright/cli-headless.config.json"; TIER=high
[ "$FORM" = phone ] && { CFG="$ROOT/.playwright/mobile-headless.config.json"; TIER=medium; }
S=r10-deck3
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
bash "$SLOT" take r10-deck3-read >/dev/null || { echo "no slot"; exit 2; }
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
# D3_LOOK=1: in the same hold of the slot, frames of the screens this lane changed (r10-deck3-look.js), this form's,
# then a phone's (the mobile config, touch), each browser closed before the next opens.
look() { # tag
  playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.__d3 = { base: '$BASE', out: '$OUT/look/', tag: '$1', tier: '$2' }" >/dev/null 2>&1
  timeout 600 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r10-deck3-look.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/look/$1.json"
  echo "$(date +%H:%M:%S) look $1 $(head -c 300 "$OUT/look/$1.json")"
}
if [ -n "$D3_LOOK" ]; then
  mkdir -p "$OUT/look"
  look "$FORM" "$TIER"
  playwright-cli -s="$S" close >/dev/null 2>&1
  playwright-cli -s="$S" open --config="$ROOT/.playwright/mobile-headless.config.json" >/dev/null 2>&1
  playwright-cli -s="$S" goto "${BASE}?debug&save=fresh&tier=medium" >/dev/null 2>&1
  sleep 12
  look phone medium
fi
playwright-cli -s="$S" close >/dev/null 2>&1
bash "$SLOT" give r10-deck3-read >/dev/null
echo "$(date +%H:%M:%S) gave the slot back"
