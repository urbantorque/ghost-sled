#!/usr/bin/env bash
# Round 10, the smooth2 lane: one probe in a fresh browser under the browser slot (taken as r10-smooth2-<name>, given
# back at the end), its output to a file. Several runs: give several "cfg|out" pairs.
#   bash scripts/playtest/smooth/run1.sh <name> <config json> <script> "<cfg js>|<abs out>" ["<cfg js>|<abs out>" ...]
NAME="$1"; CONF="$2"; SCRIPT="$3"; shift 3
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
SL="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
LANE=r10-smooth2-$NAME
mine() { [ "$(cut -d' ' -f1 "$SL/slot1/owner" 2>/dev/null)" = $LANE ] || [ "$(cut -d' ' -f1 "$SL/slot2/owner" 2>/dev/null)" = $LANE ]; }
for i in $(seq 1 7200); do
  mine && break
  bash "$SLOT" take $LANE >/dev/null; mine && break
  sleep 0.5
done
echo "$(date +%H:%M:%S) took the slot"
S=$LANE
for pair in "$@"; do
  cfg=${pair%%|*}; out=${pair#*|}
  mkdir -p "$(dirname "$out")"
  playwright-cli -s=$S open --config="$ROOT/$CONF" >/dev/null 2>&1
  playwright-cli -s=$S goto about:blank >/dev/null 2>&1
  playwright-cli -s=$S eval "$cfg" >/dev/null 2>&1
  (cd "$ROOT" && timeout 900 playwright-cli -s=$S --raw run-code --filename="$SCRIPT") > "$out" 2>&1
  playwright-cli -s=$S close >/dev/null 2>&1
  echo "$(date +%H:%M:%S) $(basename "$out") $(head -c 300 "$out")"
done
bash "$SLOT" give $LANE >/dev/null
echo "$(date +%H:%M:%S) gave the slot"
