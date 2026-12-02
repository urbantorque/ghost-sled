#!/usr/bin/env bash
# Round 11, the perf0 lane: runs a jobs file of r11-matrix.js scenarios in one browser (one config), taken through the
# browser slot (asked for every half second, the lane rules) and given back when it closes.
#   scripts/playtest/r11-matrix.sh <base> <out-dir> <config: desk|phone|path> <jobs-file> [lane]
# A jobs line is `name|{ ...r11-matrix.js cfg... }` (blank lines and lines starting with # are skipped). FRESH=1 closes
# and opens the browser between jobs (a fresh browser per probe, for figures a sitting would take); the slot is held
# for the whole file either way.
B="$1"; OUT="$2"; CONF="$3"; JOBS="$4"; LANE="${5:-r11-perf0}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
SLOTS="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
case "$CONF" in
  desk) CONF="$ROOT/.playwright/cli-headless.config.json" ;;
  phone) CONF="$ROOT/.playwright/mobile-headless.config.json" ;;
esac
mkdir -p "$OUT"
# (Round 11, the smooth1 lane: the session and the other-browser check by the lane given, not perf0's alone.)
S="${LANE}-mx"
take() {
  local d="$SLOTS/slot1"
  # (The atomic mkdir first, and the owner line read only when it fails: each tool is a process on Windows, so a check
  # first cost this lane every race for the slot on 1 December, 01:30 to 01:55.)
  while :; do
    if mkdir "$d" 2>/dev/null; then echo "$LANE $(date +%s)" > "$d/owner"; break; fi
    if [ -f "$d/owner" ] && read -r o _ < "$d/owner" && [ "$o" = "$LANE" ]; then break; fi
    sleep 0.5
  done
  # (And no other lane's Playwright browser open, slot or not: on 30 November one opened over this lane's slot.)
  while [ "$(others)" != 0 ]; do sleep 2; done
}
# Playwright browsers open on the machine that are not this lane's (a browser's main process under a cliDaemon of
# another session).
others() {
  powershell -NoProfile -Command "\$d = Get-CimInstance Win32_Process | Where-Object { \$_.CommandLine -match 'cliDaemon\.js' -and \$_.CommandLine -notmatch '$LANE' }; \$n = 0; foreach (\$x in \$d) { \$n += @(Get-CimInstance Win32_Process -Filter \"ParentProcessId=\$(\$x.ProcessId)\" | Where-Object { \$_.Name -eq 'chrome.exe' }).Count }; \$n" 2>/dev/null | tr -dc '0-9'
}
give() { bash "$ROOT/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null; }
# QUIET=<percent>: before each job, wait (up to 15 min) until the whole machine's CPU over 4 s is under it, for figures
# that need a quiet machine; 0 (the default) does not wait.
quiet() {
  [ "${QUIET:-0}" = 0 ] && return 0
  local end=$(( $(date +%s) + 900 )) v
  while :; do
    v=$(powershell -NoProfile -Command "[int]((Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 2 -MaxSamples 2).CounterSamples | Measure-Object CookedValue -Average).Average" 2>/dev/null | tr -d '\r')
    [ -n "$v" ] && [ "$v" -le "$QUIET" ] && { echo "$(date +%H:%M:%S) quiet ($v%)"; return 0; }
    [ "$(date +%s)" -gt "$end" ] && { echo "$(date +%H:%M:%S) never quiet ($v%), going on"; return 0; }
    sleep 5
  done
}
open() {
  playwright-cli -s="$S" open --config="$CONF" >/dev/null 2>&1
  playwright-cli -s="$S" goto "${B}?platform=mock" >/dev/null 2>&1
  sleep 12
  playwright-cli -s="$S" goto "about:blank" >/dev/null 2>&1
}
take
echo "$(date +%H:%M:%S) slot taken"
open
while IFS= read -r line; do
  [ -z "$line" ] && continue
  case "$line" in \#*) continue ;; esac
  name="${line%%|*}"; cfg="${line#*|}"
  quiet
  playwright-cli -s="$S" eval "window.__mxCfg = Object.assign({ base: '$B', out: '$OUT/$name', name: '$name' }, $cfg)" >/dev/null 2>&1
  (cd "$ROOT" && timeout 900 playwright-cli -s="$S" --raw run-code --filename=scripts/playtest/r11-matrix.js) > "$OUT/$name.json" 2>&1
  echo "$(date +%H:%M:%S) $name $(node -e 'try{const r=require(process.argv[1])(process.argv[2]);console.log(JSON.stringify(r.sums), r.meta&&r.meta.tier, (r.errors||[]).length+" errors")}catch(e){console.log("unreadable: "+String(e).slice(0,120))}' "C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf0/readj.cjs" "$OUT/$name.json" | cut -c1-400)"
  if [ "${FRESH:-0}" = 1 ]; then playwright-cli -s="$S" close >/dev/null 2>&1; open; fi
done < "$JOBS"
playwright-cli -s="$S" close >/dev/null 2>&1
give
echo "$(date +%H:%M:%S) slot given back"
