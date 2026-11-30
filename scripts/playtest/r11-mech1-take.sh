#!/usr/bin/env bash
# Round 11, the mech1 lane: takes the machine's one browser slot for r11-mech1, polling every half second as the lane
# rules ask (browser-slot.sh take sleeps 20 s between tries and lost every race to the lanes that poll fast), and reads
# its owner file back before it says the slot is ours. It never takes a slot held by another lane unless the hold is
# over 4 hours old (browser-slot.sh's stale rule), and it waits out the 15 s after our own give.
#   scripts/playtest/r11-mech1-take.sh
SLOTS="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
LANE="r11-mech1"
d="$SLOTS/slot1"
while :; do
  if [ -f "$d/owner" ]; then
    [ "$(cut -d' ' -f1 "$d/owner")" = "$LANE" ] && { echo slot1; exit 0; }
    since=$(cut -d' ' -f2 "$d/owner" 2>/dev/null || echo 0)
    [ $(( $(date +%s) - since )) -gt 14400 ] && rm -rf "$d"
  fi
  gave=$(cat "$SLOTS/gave-$LANE" 2>/dev/null || echo 0)
  if [ $(( $(date +%s) - gave )) -ge 15 ] && mkdir "$d" 2>/dev/null; then
    echo "$LANE $(date +%s)" > "$d/owner" 2>/dev/null
    sleep 0.4
    [ "$(cut -d' ' -f1 "$d/owner" 2>/dev/null)" = "$LANE" ] && { echo slot1; exit 0; }
  fi
  sleep 0.5
done
