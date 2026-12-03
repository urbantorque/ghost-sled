#!/usr/bin/env bash
# Round 11, first2: teach1's batch under this lane's name, watching the slot every 0.1 s (at 0.5 s it lost the slot to
# other lanes' batches for 30 minutes running).
# Round 11, teach1: one hold of the browser slot for several jobs (R11_HELD tells each job the slot is held), polled
# every half second through the shared script, given back at the end.
#   scripts/playtest/r11-teach1-batch.sh "R11_EXTRA='runs: 2' scripts/playtest/r11-teach1-capture.sh smoke keys" "scripts/playtest/r11-teach1-look.sh look desk touch phone"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
LANE="${R11_LANE:-r11-first2}"
# (Watched every half second; the shared take is asked only once the slot stands empty, and given its first try whole.)
until [ "$(cut -d" " -f1 "$MAIN/shots/r8/slots/slot1/owner" 2>/dev/null)" = "$LANE" ] || { [ ! -d "$MAIN/shots/r8/slots/slot1" ] && timeout 3 bash "$MAIN/scripts/playtest/browser-slot.sh" take "$LANE" >/dev/null 2>&1; }; do sleep 0.1; done
[ "$(cut -d" " -f1 "$MAIN/shots/r8/slots/slot1/owner" 2>/dev/null)" = "$LANE" ] || { echo "lost the slot before opening a browser"; exit 2; }
echo "$(date +%H:%M:%S) batch took the slot"
for job in "$@"; do
  echo "$(date +%H:%M:%S) job: $job"
  R11_HELD=1 bash -c "$job"
done
bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) batch gave the slot back"
