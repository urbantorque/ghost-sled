#!/usr/bin/env bash
# Round 10, the smooth lane: the second sitting. Rebuilds this lane's release (the heavy slot), then under one hold of
# the browser slot: three minutes from a first run on the desk and the phone at the picked tier, twenty runs' memory,
# and the stills pairs against the base (the look held to the bit, or not). Servers: the base on 4911, mine on 4910.
#   bash scripts/playtest/smooth/chunk2.sh <abs out dir>
OUT="$1"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
SL="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
bash "$SLOT" take-heavy r10-smooth >/dev/null
(cd "$ROOT" && npx vite build --outDir dist/r10-smooth --emptyOutDir > "$OUT.build.txt" 2>&1)
bash "$SLOT" give-heavy r10-smooth >/dev/null
echo "$(date +%H:%M:%S) built $(cd "$ROOT" && git rev-parse --short HEAD)"
for i in $(seq 1 7200); do
  if [ ! -d "$SL/slot1" ]; then bash "$SLOT" take r10-smooth >/dev/null; [ "$(cut -d' ' -f1 "$SL/slot1/owner" 2>/dev/null)" = r10-smooth ] && break; fi
  [ "$(cut -d' ' -f1 "$SL/slot1/owner" 2>/dev/null)" = r10-smooth ] && break
  sleep 0.5
done
echo "$(date +%H:%M:%S) took the slot"
mkdir -p "$OUT/mine"
(export SLOT_LANE=none THREE_DESK=auto THREE_PHONE=auto; bash "$HERE/../r10-smooth.sh" http://127.0.0.1:4910/ "$OUT/mine" three) | grep -v '^#\|^|\|^$' | tail -2
(export SLOT_LANE=none; bash "$HERE/../r10-smooth.sh" http://127.0.0.1:4910/ "$OUT/mine" memory) | grep -v '^#\|^|\|^$' | tail -2
echo "$(date +%H:%M:%S) bars done"
# (stills-pair takes the slot itself: it is ours already, and its take is the same lane's.)
bash "$HERE/stills-pair.sh" http://127.0.0.1:4911/ http://127.0.0.1:4910/ "$OUT/pairs" "high:7 high:5 low:0" "[300,1200,2400]" 2>&1 | tail -12
node "$HERE/../r10-smooth-bars.mjs" "$OUT/mine" > "$OUT/mine/bars.md" 2>&1
echo "$(date +%H:%M:%S) done"
