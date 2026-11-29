#!/usr/bin/env bash
# Round 10, the smooth2 lane: the compile lab (lab-time.js) on a lab folder's jobs.json, in a fresh browser with
# privileged WebGL extensions (smooth-lab.config.json), under the browser slot as r10-smooth2-lab.
#   bash scripts/playtest/smooth/lab.sh <abs lab dir> [origin]
DIR="$1"; B="${2:-http://127.0.0.1:4911/}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
SL="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
LANE=r10-smooth2-lab
mine() { [ "$(cut -d' ' -f1 "$SL/slot1/owner" 2>/dev/null)" = $LANE ] || [ "$(cut -d' ' -f1 "$SL/slot2/owner" 2>/dev/null)" = $LANE ]; }
for i in $(seq 1 7200); do
  mine && break
  bash "$SLOT" take $LANE >/dev/null; mine && break
  sleep 0.5
done
echo "$(date +%H:%M:%S) took the slot"
S=r10-smooth2-lab
playwright-cli -s=$S open --config="$ROOT/.playwright/smooth-lab.config.json" >/dev/null 2>&1
playwright-cli -s=$S goto about:blank >/dev/null 2>&1
playwright-cli -s=$S eval "window.__labCfg = { base: '$B', dir: '$DIR' }" >/dev/null 2>&1
(cd "$ROOT" && timeout 1500 playwright-cli -s=$S --raw run-code --filename=scripts/playtest/smooth/lab-time.js) > "$DIR/out-$(date +%H%M).json" 2>&1
playwright-cli -s=$S close >/dev/null 2>&1
bash "$SLOT" give $LANE >/dev/null
echo "$(date +%H:%M:%S) gave the slot"
ls -t "$DIR"/out-*.json | head -1 | xargs cat | head -c 3000
