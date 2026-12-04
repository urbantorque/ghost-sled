#!/usr/bin/env bash
# Round 11, the qa lane: one node probe that opens a browser (r11-qa-launch.cjs), inside a hold of the browser slot
# under its own lane name, given back once the probe (and its browser) has ended.
#   bash scripts/playtest/r11-qa-run.sh <lane> <probe.cjs> [args...]
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
LANE="$1"; shift
bash "$MAIN/scripts/playtest/slot-take.sh" "$LANE" 600 >/dev/null || { echo "no slot"; exit 2; }
[ "$(cut -d' ' -f1 "$MAIN/shots/r8/slots/slot1/owner" 2>/dev/null)" = "$LANE" ] || { echo "lost the slot before opening a browser"; exit 2; }
echo "$(date +%H:%M:%S) $LANE: took the slot"
timeout 2400 node "$@"
code=$?
bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) $LANE: gave the slot back (exit $code)"
sleep 11
