#!/usr/bin/env bash
# Round 11, the perf2 lane (after the smooth1 lane's r11-smooth1-load.sh): the first load on two builds served side by side (the base and this branch, by path on one
# preview server), interleaved, holding both slots: (1) cold first visits, a fresh browser each with an in-memory profile
# and no GPU disk cache (round 10's smooth/cold-probe.js, Ride the moment it is in the page), base then branch, `N`
# times; (2) r10-smooth.js `load` at 4x (`R` rounds each, a cleared cache and save each round after one warm load), base
# then branch, twice.
#   scripts/playtest/r11-perf2-load.sh <out-dir> [N cold each] [R rounds at 4x]   (PROBE=<path> another cold probe, FOUR=0 no 4x,
#   SIDES="m" this branch alone)
OUT="$1"; N="${2:-3}"; R="${3:-3}"; LANE="${LANE:-r11-perf2-load}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
SLOTS="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
B="${BASE_URL:-http://127.0.0.1:4921/r11-perf2-base/}"
M="${MINE_URL:-http://127.0.0.1:4921/r11-perf2/}"
mkdir -p "$OUT"
# (Since the 3 December bugcheck the shared take is the only way in: 10 s after any lane's give, a half-second poll,
# and it exits if this script has gone.)
bash "$SLOT" take "$LANE" >/dev/null || { echo "$(date +%H:%M:%S) no slot: stopping"; exit 3; }
bash "$SLOT" who | grep -q "slot1: $LANE " || { echo "$(date +%H:%M:%S) the slot is not $LANE's: stopping"; exit 3; }
# (And no other lane's Playwright browser open, slot or not: on 1 December, 04:28, one opened beside this lane's.)
others() {
  powershell -NoProfile -Command "\$d = Get-CimInstance Win32_Process | Where-Object { \$_.CommandLine -match 'cliDaemon\.js' -and \$_.CommandLine -notmatch '$LANE' }; \$n = 0; foreach (\$x in \$d) { \$n += @(Get-CimInstance Win32_Process -Filter \"ParentProcessId=\$(\$x.ProcessId)\" | Where-Object { \$_.Name -eq 'chrome.exe' }).Count }; \$n" 2>/dev/null | tr -dc '0-9'
}
while [ "$(others)" != 0 ]; do sleep 2; done
bash "$SLOT" take-heavy "$LANE" >/dev/null
echo "$(date +%H:%M:%S) both slots taken"
S="${LANE}-s"
for i in $(seq 1 "$N"); do
  for side in ${SIDES:-b m}; do
    base=$B; [ $side = m ] && base=$M
    load=$(powershell -NoProfile -Command "(Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average" 2>/dev/null | tr -dc '0-9')
    playwright-cli -s=$S open --config="$ROOT/.playwright/cold-headless.config.json" >/dev/null 2>&1
    playwright-cli -s=$S goto about:blank >/dev/null 2>&1
    playwright-cli -s=$S eval "window.__coldCfg = { base: '$base', ride: 'asap', seconds: 10 }" >/dev/null 2>&1
    (cd "$ROOT" && timeout 600 playwright-cli -s=$S --raw run-code --filename="${PROBE:-scripts/playtest/smooth/cold-probe.js}") > "$OUT/cold-$side-$i.json" 2>&1
    playwright-cli -s=$S close >/dev/null 2>&1
    echo "$(date +%H:%M:%S) cold $side $i load $load% $(node "$HERE/smooth/cold-sum.cjs" "$OUT/cold-$side-$i.json" 2>&1 | head -c 300)"
  done
done
DESK="$ROOT/.playwright/cli-headless.config.json"
# (FOUR=0 skips the 4x rounds.)
for k in $([ "${FOUR:-1}" = 0 ] || echo 1 2); do
  for side in b m; do
    base=$B; [ $side = m ] && base=$M
    playwright-cli -s=$S open --config="$DESK" >/dev/null 2>&1
    playwright-cli -s=$S eval "window.__smCfg = { base: '$base', out: '$OUT/load4x-$side-$k', mode: 'load', throttle: 4, rounds: $R }" >/dev/null 2>&1
    (cd "$ROOT" && timeout 900 playwright-cli -s=$S --raw run-code --filename=scripts/playtest/r10-smooth.js) > "$OUT/load4x-$side-$k.json" 2>&1
    playwright-cli -s=$S close >/dev/null 2>&1
    echo "$(date +%H:%M:%S) load 4x $side $k $(node -e 'const s=require("fs").readFileSync(process.argv[1],"utf8");try{const r=JSON.parse(JSON.parse(s.slice(s.indexOf("\"{"))));console.log(r.rounds.map(x=>"ride "+x.rideIn+" run "+x.runAt+" click-run "+x.clickToRun).join(" | "), r.errors.length+" errors")}catch(e){console.log("unread "+String(e).slice(0,80))}' "$OUT/load4x-$side-$k.json")"
  done
done
bash "$SLOT" give "$LANE" >/dev/null
bash "$SLOT" give-heavy "$LANE" >/dev/null
echo "$(date +%H:%M:%S) both slots given back"
