#!/usr/bin/env bash
# Round 11, the smooth3 lane: a release build of this worktree into dist/<name>, in the heavy slot, with the browser slot
# held and no browser open on the machine (the lanes' rule since the 3 December bugcheck).
#   scripts/playtest/r11-smooth3-build.sh <name>     (e.g. r11-smooth3 or r11-smooth3-base)
NAME="$1"; LANE="${LANE:-r11-smooth3-build}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
LOG="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/smooth3/build-$NAME.log"
bash "$SLOT" take "$LANE" >/dev/null || { echo "no slot"; exit 3; }
bash "$SLOT" who | grep -q "slot1: $LANE " || { echo "the slot is not $LANE's"; exit 3; }
others() {
  powershell -NoProfile -Command "\$d = Get-CimInstance Win32_Process | Where-Object { \$_.CommandLine -match 'cliDaemon\.js' }; \$n = 0; foreach (\$x in \$d) { \$n += @(Get-CimInstance Win32_Process -Filter \"ParentProcessId=\$(\$x.ProcessId)\" | Where-Object { \$_.Name -eq 'chrome.exe' }).Count }; \$n" 2>/dev/null | tr -dc '0-9'
}
while [ "$(others)" != 0 ]; do sleep 2; done
bash "$SLOT" take-heavy "$LANE" >/dev/null
echo "$(date +%H:%M:%S) slots taken, building $NAME"
(cd "$ROOT" && npx vite build --sourcemap hidden --outDir "dist/$NAME" --emptyOutDir) > "$LOG" 2>&1
rc=$?
bash "$SLOT" give-heavy "$LANE" >/dev/null
bash "$SLOT" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) built $NAME rc=$rc, slots given back"
tail -3 "$LOG"
exit $rc
