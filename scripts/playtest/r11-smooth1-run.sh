#!/usr/bin/env bash
# Round 11, the smooth1 lane: the blind pairs' stills (r11-smooth1-stills.js) in one browser, through the browser slot
# (asked for every half second, after this lane's 15 s since it last gave it, and only once no other lane's browser is
# open), given back as it closes. No timing, so not the heavy slot.
#   scripts/playtest/r11-smooth1-run.sh <out-dir>
OUT="$1"; LANE=r11-smooth1
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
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
others() {
  powershell -NoProfile -Command "\$d = Get-CimInstance Win32_Process | Where-Object { \$_.CommandLine -match 'cliDaemon\.js' -and \$_.CommandLine -notmatch '$LANE' }; \$n = 0; foreach (\$x in \$d) { \$n += @(Get-CimInstance Win32_Process -Filter \"ParentProcessId=\$(\$x.ProcessId)\" | Where-Object { \$_.Name -eq 'chrome.exe' }).Count }; \$n" 2>/dev/null | tr -dc '0-9'
}
while [ "$(others)" != 0 ]; do sleep 2; done
echo "$(date +%H:%M:%S) slot taken"
S=r11-smooth1-st
playwright-cli -s=$S open --config="$ROOT/.playwright/cli-headless.config.json" >/dev/null 2>&1
playwright-cli -s=$S goto "http://127.0.0.1:4920/r11-smooth1/?platform=mock" >/dev/null 2>&1
sleep 12
playwright-cli -s=$S eval "window.__stCfg = { base: 'http://127.0.0.1:4920/r11-smooth1/', out: '$OUT' }" >/dev/null 2>&1
(cd "$ROOT" && timeout 900 playwright-cli -s=$S --raw run-code --filename=scripts/playtest/r11-smooth1-stills.js) > "$OUT/stills.json" 2>&1
playwright-cli -s=$S close >/dev/null 2>&1
bash "$SLOT" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) done: $(head -c 300 "$OUT/stills.json")"
