#!/usr/bin/env bash
# Round 12, the qa lane: one node probe that opens a browser (scripts/playtest/r11-qa-launch.cjs), inside a hold of the
# browser slot under its own lane name, given back once the probe (and its browser) has ended. Round 11's
# r11-qa-run.sh, with the take's printed word checked (not its exit code) and the slot given back on any exit.
#   bash scripts/r12/qa-run.sh <lane> <probe.cjs> [args...]
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
SLOT="$MAIN/scripts/playtest/browser-slot.sh"
LANE="$1"; shift
HELD=0
trap '[ "$HELD" = 1 ] && bash "$SLOT" give "$LANE" >/dev/null && echo "$(date +%H:%M:%S) $LANE: gave the slot back on exit"' EXIT
w=$(bash "$MAIN/scripts/playtest/slot-take.sh" "$LANE" 600 | tail -1)
[ "$w" = slot1 ] || { echo "$(date +%H:%M:%S) $LANE: no slot: $w"; exit 2; }
[ "$(cut -d' ' -f1 "$MAIN/shots/r8/slots/slot1/owner" 2>/dev/null)" = "$LANE" ] || { echo "lost the slot before opening a browser"; exit 2; }
HELD=1
echo "$(date +%H:%M:%S) $LANE: took the slot"
timeout 2400 node "$@"
code=$?
bash "$SLOT" give "$LANE" >/dev/null
HELD=0
echo "$(date +%H:%M:%S) $LANE: gave the slot back (exit $code)"
sleep 11
