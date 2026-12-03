#!/usr/bin/env bash
# Round 8, the light lane: takes the one browser slot (two until 21 November) exactly as browser-slot.sh does (an atomic mkdir under
# the main checkout's shots/r8/slots, the same owner file, the same stale rule), asking every 0.3 s rather than
# every 20 s, so a lane that takes and gives back in a tight loop does not hold both slots between its own turns. Prints
# the slot; give it back with browser-slot.sh give <lane>.
# (Round 11, after a capture loop orphaned by its stopped wrapper took the slot through here on 1 December: the same
# rules as browser-slot.sh's take. A hold is stale only after 4 hours, not 90 minutes; the owner file is read back
# before the slot is called this lane's; and a lane that gave the slot under 15 s ago waits its turn. After the 3
# December bugcheck: 10 s after any lane's give before any take, a 0.5 s poll like browser-slot.sh's, and a take whose
# caller has gone exits.)
#   scripts/playtest/slot-take.sh <lane> [minutes]
SLOTS="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
lane="$1"; deadline=$(( $(date +%s) + ${2:-60} * 60 ))
[ -z "$lane" ] && { echo "usage: slot-take.sh <lane> [minutes]"; exit 1; }
mkdir -p "$SLOTS"
while :; do
  for s in 1; do  # one browser on the machine since the 21 November crash with two
    d="$SLOTS/slot$s"
    if [ -f "$d/owner" ]; then
      [ "$(cut -d' ' -f1 "$d/owner")" = "$lane" ] && { echo "slot$s"; exit 0; }
      since=$(cut -d' ' -f2 "$d/owner" 2>/dev/null || echo 0)
      [ $(( $(date +%s) - since )) -gt 14400 ] && rm -rf "$d"
    fi
    gave=$(cat "$SLOTS/gave-$lane" 2>/dev/null || echo 0)
    anygave=$(cat "$SLOTS/gave-any" 2>/dev/null || echo 0)
    if [ $(( $(date +%s) - gave )) -ge 15 ] && [ $(( $(date +%s) - anygave )) -ge 10 ] && mkdir "$d" 2>/dev/null; then
      echo "$lane $(date +%s)" > "$d/owner"
      [ "$(cut -d' ' -f1 "$d/owner" 2>/dev/null)" = "$lane" ] && { echo "slot$s"; exit 0; }
    fi
  done
  [ "$(date +%s)" -gt "$deadline" ] && { echo "no slot"; exit 2; }
  kill -0 "$PPID" 2>/dev/null || { echo "the caller has gone"; exit 3; }
  sleep 0.5
done
