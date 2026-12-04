#!/usr/bin/env bash
# Round 11, the qa lane: one node probe that opens a browser (r11-qa-launch.cjs), inside a hold of the browser slot
# under its own lane name, given back once the probe (and its browser) has ended.
#   bash scripts/playtest/r11-qa-run.sh <lane> <probe.cjs> [args...]
# One browser on the machine: the shared take waits on any playwright Chrome or Edge, but not on Playwright's own
# headless Chromium (headless_shell.exe, as a `playwright test` run opens). So this waits while one is open, before
# the take and again once the slot is held (given back and taken again if one opened in between).
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
LANE="$1"; shift
shell_open() { [ "$(powershell.exe -NoProfile -NonInteractive -Command "@(Get-Process headless_shell -ErrorAction SilentlyContinue).Count" 2>/dev/null | tr -d '\r ')" != "0" ]; }
while :; do
  while shell_open; do sleep 10; done
  bash "$MAIN/scripts/playtest/slot-take.sh" "$LANE" 600 >/dev/null || { echo "no slot"; exit 2; }
  [ "$(cut -d' ' -f1 "$MAIN/shots/r8/slots/slot1/owner" 2>/dev/null)" = "$LANE" ] || { echo "lost the slot before opening a browser"; exit 2; }
  if shell_open; then
    bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null
    echo "$(date +%H:%M:%S) $LANE: a headless_shell opened; gave the slot back to wait"
    sleep 16
    continue
  fi
  break
done
echo "$(date +%H:%M:%S) $LANE: took the slot"
timeout 2400 node "$@"
code=$?
bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) $LANE: gave the slot back (exit $code)"
sleep 11
