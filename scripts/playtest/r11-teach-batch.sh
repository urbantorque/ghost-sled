#!/usr/bin/env bash
# Round 11, teach0: several browser jobs in one take of the machine's browser slot (each job's own script re-takes it,
# re-entrant, and keeps it: R11_KEEP), given back once at the end, whatever a job did. One browser at a time throughout:
# each job closes its own before the next opens one.
#   scripts/playtest/r11-teach-batch.sh '<command>' ['<command>' ...]
#   scripts/playtest/r11-teach-batch.sh 'bash scripts/playtest/r11-teach-protoshots.sh p keys=prototypes/r11/lists/keys-ward.json'
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
LANE="${R11_LANE:-r11-teach0}"
SLOTS="$MAIN/shots/r8/slots"
take() {
  local d="$SLOTS/slot1"
  while :; do
    if [ -f "$d/owner" ]; then
      [ "$(cut -d' ' -f1 "$d/owner")" = "$LANE" ] && return 0
      local since; since=$(cut -d' ' -f2 "$d/owner" 2>/dev/null || echo 0)
      [ $(( $(date +%s) - since )) -gt 5400 ] && rm -rf "$d"
    fi
    if mkdir "$d" 2>/dev/null; then
      echo "$LANE $(date +%s)" > "$d/owner" 2>/dev/null
      sleep 0.4
      [ "$(cut -d' ' -f1 "$d/owner" 2>/dev/null)" = "$LANE" ] && return 0
    fi
    sleep 0.5
  done
}
take
echo "$(date +%H:%M:%S) batch took the slot"
export R11_KEEP=1
for cmd in "$@"; do
  echo "$(date +%H:%M:%S) batch: $cmd"
  bash -c "$cmd"
done
bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) batch gave the slot back"
