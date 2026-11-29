#!/usr/bin/env bash
# Round 10, the deck2 lane: every screen's words at the save stages given, for W4's reader test (a reader at runs 1, 3,
# 11 and 21: fresh, mid-2, mid-10, mid-20). The words lane's r10-words-runs.js on this lane's dev server at 4960 (npx vite
# --port 4960 --host 127.0.0.1 --strictPort): the title, the rooms and their views, the garage and its shelves,
# settings, a ride's HUD sampled every 250 ms, the pause card, the results, Details and the title after. Takes the
# machine's one browser slot as r10-deck2-read, gives it back at the end, and writes each stage's JSON to the main
# checkout's shots/r10/deck2/<round>/raw/<form>-<stage>.json (r10-plain.ts reads them with R10_RAW).
#   scripts/playtest/r10-deck2-read.sh <round> <desk|phone> <stage>[:short] [...]
#   scripts/playtest/r10-deck2-read.sh read1 desk fresh mid-2:short mid-10:short mid-20:short
ROUND="$1"; FORM="$2"; shift 2
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
OUT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/deck2/$ROUND"
BASE="${D2_BASE:-http://127.0.0.1:4960/}"
mkdir -p "$OUT/raw"
CFG="$ROOT/.playwright/cli-headless.config.json"; TIER=high
[ "$FORM" = phone ] && { CFG="$ROOT/.playwright/mobile-headless.config.json"; TIER=medium; }
S=r10-deck2
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
# (A take asks at once and then every 20 s. On 30 November a lane's watcher took the slot within 100 ms of each give,
# and this lane waited three hours, load2's smoke five. So this asks every 100 ms too, the slot's own way: the atomic
# mkdir of shots/r8/slots/slot1 and its owner line, as browser-slot.sh writes them, in one node process with no shell
# start-up between. It gives the slot back through browser-slot.sh. One browser on the machine all the same.)
node -e "
const fs = require('fs');
const dir = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots/slot1';
const tick = () => {
  if (!fs.existsSync(dir)) {
    try { fs.mkdirSync(dir); fs.writeFileSync(dir + '/owner', 'r10-deck2-read ' + Math.floor(Date.now() / 1000) + '\n'); process.exit(0); } catch {}
  }
  setTimeout(tick, 100);
};
tick();"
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
bash "$SLOT" give r10-deck2-read >/dev/null
echo "$(date +%H:%M:%S) gave the slot back"
