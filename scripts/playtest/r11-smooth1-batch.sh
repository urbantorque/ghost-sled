#!/usr/bin/env bash
# Round 11, the smooth1 lane: one batch of r11-matrix.js probes (a jobs file) holding both slots for its timing: the
# browser slot first (asked for every half second, after this lane's 15 s since it last gave it), then the heavy slot,
# so the heavy slot is never held while waiting for a browser. r11-matrix.sh gives the browser slot back as it closes;
# this gives the heavy slot back after it.
#   scripts/playtest/r11-smooth1-batch.sh <out-dir> [config: desk|phone|path]   (the jobs are <out-dir>/jobs.txt)
OUT="$1"; CONF="${2:-desk}"; LANE=r11-smooth1
HERE="$(cd "$(dirname "$0")" && pwd)"
SLOTS="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
d="$SLOTS/slot1"
while :; do
  gave=$(cat "$SLOTS/gave-$LANE" 2>/dev/null || echo 0)
  if [ $(( $(date +%s) - gave )) -ge 15 ] && mkdir "$d" 2>/dev/null; then
    echo "$LANE $(date +%s)" > "$d/owner"
    [ "$(cut -d' ' -f1 "$d/owner" 2>/dev/null)" = "$LANE" ] && break
  fi
  if [ -f "$d/owner" ] && read -r o _ < "$d/owner" && [ "$o" = "$LANE" ]; then break; fi
  sleep 0.5
done
echo "$(date +%H:%M:%S) browser slot taken"
# (And no other lane's Playwright browser open, slot or not: on 1 December, 04:28, one opened beside this lane's.)
others() {
  powershell -NoProfile -Command "\$d = Get-CimInstance Win32_Process | Where-Object { \$_.CommandLine -match 'cliDaemon\.js' -and \$_.CommandLine -notmatch '$LANE' }; \$n = 0; foreach (\$x in \$d) { \$n += @(Get-CimInstance Win32_Process -Filter \"ParentProcessId=\$(\$x.ProcessId)\" | Where-Object { \$_.Name -eq 'chrome.exe' }).Count }; \$n" 2>/dev/null | tr -dc '0-9'
}
while [ "$(others)" != 0 ]; do sleep 2; done
bash "$SLOT" take-heavy "$LANE" >/dev/null
echo "$(date +%H:%M:%S) heavy slot taken"
bash "$HERE/r11-matrix.sh" http://127.0.0.1:4920/r11-smooth1/ "$OUT" "$CONF" "$OUT/jobs.txt" "$LANE"
bash "$SLOT" give "$LANE" >/dev/null
bash "$SLOT" give-heavy "$LANE" >/dev/null
echo "$(date +%H:%M:%S) both slots given back"
