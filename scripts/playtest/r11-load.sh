#!/usr/bin/env bash
# Round 11, the perf0 lane: the first load, as round 10 measured it, in this lane's own sessions and one hold of the
# browser slot: (1) r10-smooth.js `load` at 4x (5 rounds) and 1x (3 rounds) in one browser, each round a fresh save and
# a cleared HTTP cache after one warm load; (2) cold first visits, a fresh browser each with an in-memory profile and no
# GPU disk cache (round 10's smooth/cold-probe.js, Ride the moment it is in the page); (3) one traced first load at 4x
# ridden at once through r11-matrix.js (`rideAsap`), for the parts.
#   scripts/playtest/r11-load.sh <base> <out-dir> [cold-rounds]
B="$1"; OUT="$2"; N="${3:-3}"; LANE=r11-perf0
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
SLOTS="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
mkdir -p "$OUT"
d="$SLOTS/slot1"
while :; do
  if mkdir "$d" 2>/dev/null; then echo "$LANE $(date +%s)" > "$d/owner"; break; fi
  if [ -f "$d/owner" ] && read -r o _ < "$d/owner" && [ "$o" = "$LANE" ]; then break; fi
  sleep 0.5
done
# (And no other lane's Playwright browser open, slot or not.)
others() {
  powershell -NoProfile -Command "\$d = Get-CimInstance Win32_Process | Where-Object { \$_.CommandLine -match 'cliDaemon\.js' -and \$_.CommandLine -notmatch 'r11-perf0' }; \$n = 0; foreach (\$x in \$d) { \$n += @(Get-CimInstance Win32_Process -Filter \"ParentProcessId=\$(\$x.ProcessId)\" | Where-Object { \$_.Name -eq 'chrome.exe' }).Count }; \$n" 2>/dev/null | tr -dc '0-9'
}
while [ "$(others)" != 0 ]; do sleep 2; done
echo "$(date +%H:%M:%S) slot taken"
S=r11-perf0-load
DESK="$ROOT/.playwright/cli-headless.config.json"
for t in "4 5" "1 3"; do
  set -- $t
  playwright-cli -s=$S open --config="$DESK" >/dev/null 2>&1
  playwright-cli -s=$S eval "window.__smCfg = { base: '$B', out: '$OUT/load-${1}x', mode: 'load', throttle: $1, rounds: $2 }" >/dev/null 2>&1
  (cd "$ROOT" && timeout 900 playwright-cli -s=$S --raw run-code --filename=scripts/playtest/r10-smooth.js) > "$OUT/load-${1}x.json" 2>&1
  playwright-cli -s=$S close >/dev/null 2>&1
  echo "$(date +%H:%M:%S) load ${1}x done"
done
for i in $(seq 1 "$N"); do
  load=$(powershell -NoProfile -Command "(Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average" 2>/dev/null | tr -dc '0-9')
  playwright-cli -s=$S open --config="$ROOT/.playwright/cold-headless.config.json" >/dev/null 2>&1
  playwright-cli -s=$S goto about:blank >/dev/null 2>&1
  playwright-cli -s=$S eval "window.__coldCfg = { base: '$B', ride: 'asap', seconds: 10 }" >/dev/null 2>&1
  (cd "$ROOT" && timeout 600 playwright-cli -s=$S --raw run-code --filename=scripts/playtest/smooth/cold-probe.js) > "$OUT/cold-$i.json" 2>&1
  playwright-cli -s=$S close >/dev/null 2>&1
  echo "$(date +%H:%M:%S) cold $i load $load% $(node "$HERE/smooth/cold-sum.cjs" "$OUT/cold-$i.json" 2>&1 | head -c 300)"
done
# The traced first load at 4x, ridden at once (a warm browser: the origin loaded once first, then the cache cleared).
playwright-cli -s=$S open --config="$DESK" >/dev/null 2>&1
playwright-cli -s=$S eval "window.__mxCfg = { base: '$B', out: '$OUT/trace-4x', name: 'trace-4x', kind: 'ride', rideAsap: true, look: 0, fresh: true, warmFirst: true, throttle: 4, seconds: 6, pops: false, trace: true }" >/dev/null 2>&1
(cd "$ROOT" && timeout 600 playwright-cli -s=$S --raw run-code --filename=scripts/playtest/r11-matrix.js) > "$OUT/trace-4x.json" 2>&1
playwright-cli -s=$S close >/dev/null 2>&1
# (KEEP=1: a caller runs more in this hold of the slot and gives it back itself.)
[ "${KEEP:-0}" = 1 ] || bash "$ROOT/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) load done"
