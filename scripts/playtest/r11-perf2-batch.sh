#!/usr/bin/env bash
# Round 11, the perf2 lane: one batch of r11-matrix.js probes (a jobs file) in one browser, through the browser slot
# (asked for every half second, after this lane's 15 s since it last gave it, and only once no other lane's browser is
# open), and, with HEAVY=1, the heavy slot too for figures that want the machine to itself (taken after the browser
# slot, so it is never held while waiting for one). r11-matrix.sh gives the browser slot back as it closes; this gives
# the heavy slot back after it. The script's own name is the slot's, so a second batch queued under it cannot open a
# browser beside this one (re-entrant takes are per name): give each queued batch its own LANE.
#   scripts/playtest/r11-perf2-batch.sh <out-dir> [config: desk|phone|path] [warm url]   (the jobs are <out-dir>/jobs.txt)
OUT="$1"; CONF="${2:-desk}"; WARM="${3:-http://127.0.0.1:4921/r11-perf2/}"; LANE="${LANE:-r11-perf2}"
HERE="$(cd "$(dirname "$0")" && pwd)"
SLOTS="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
d="$SLOTS/slot1"
echo "$$" > "$OUT/batch.pid"
while :; do
  gave=$(cat "$SLOTS/gave-$LANE" 2>/dev/null || echo 0)
  if [ $(( $(date +%s) - gave )) -ge 15 ] && mkdir "$d" 2>/dev/null; then
    echo "$LANE $(date +%s)" > "$d/owner"
    [ "$(cut -d' ' -f1 "$d/owner" 2>/dev/null)" = "$LANE" ] && break
  fi
  if [ -f "$d/owner" ] && read -r o _ < "$d/owner" && [ "$o" = "$LANE" ]; then break; fi
  sleep 0.5
done
# (Read back through who, as the lanes' rules ask, before any browser opens.)
bash "$SLOT" who | grep -q "slot1: $LANE " || { echo "$(date +%H:%M:%S) the slot is not $LANE's: stopping"; exit 3; }
echo "$(date +%H:%M:%S) browser slot taken"
others() {
  powershell -NoProfile -Command "\$d = Get-CimInstance Win32_Process | Where-Object { \$_.CommandLine -match 'cliDaemon\.js' -and \$_.CommandLine -notmatch '$LANE' }; \$n = 0; foreach (\$x in \$d) { \$n += @(Get-CimInstance Win32_Process -Filter \"ParentProcessId=\$(\$x.ProcessId)\" | Where-Object { \$_.Name -eq 'chrome.exe' }).Count }; \$n" 2>/dev/null | tr -dc '0-9'
}
while [ "$(others)" != 0 ]; do sleep 2; done
if [ "${HEAVY:-0}" = 1 ]; then bash "$SLOT" take-heavy "$LANE" >/dev/null; echo "$(date +%H:%M:%S) heavy slot taken"; fi
bash "$HERE/r11-matrix.sh" "$WARM" "$OUT" "$CONF" "$OUT/jobs.txt" "$LANE"
bash "$SLOT" give "$LANE" >/dev/null
[ "${HEAVY:-0}" = 1 ] && bash "$SLOT" give-heavy "$LANE" >/dev/null
echo "$(date +%H:%M:%S) slots given back"
