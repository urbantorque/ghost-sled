#!/usr/bin/env bash
# Round 11, the smooth3 lane: a jobs file of run-code probes in one headless browser, through the shared browser slot
# (taken under this batch's own lane name, read back with `who`, and only once no other Playwright browser is open on the
# machine), closed and given back at the end. A job line is `name|script|{ cfg }`: the cfg is put in the page as
# window.__cfg (and as the script's own cfg global, below), the script run with `run-code`, its answer written to
# <out-dir>/<name>.json. FRESH=1 closes and opens the browser between jobs.
#   LANE=r11-smooth3-x scripts/playtest/r11-smooth3-batch.sh <out-dir> <config: desk|phone|cold|path> <jobs-file>
OUT="$1"; CONF="$2"; JOBS="$3"; LANE="${LANE:-r11-smooth3}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
case "$CONF" in
  desk) CONF="$ROOT/.playwright/cli-headless.config.json" ;;
  phone) CONF="$ROOT/.playwright/mobile-headless.config.json" ;;
  cold) CONF="$ROOT/.playwright/cold-headless.config.json" ;;
esac
mkdir -p "$OUT"
echo "$$" > "$OUT/batch.pid"
others() {
  powershell -NoProfile -Command "\$d = Get-CimInstance Win32_Process | Where-Object { \$_.CommandLine -match 'cliDaemon\.js' -and \$_.CommandLine -notmatch '$LANE' }; \$n = 0; foreach (\$x in \$d) { \$n += @(Get-CimInstance Win32_Process -Filter \"ParentProcessId=\$(\$x.ProcessId)\" | Where-Object { \$_.Name -eq 'chrome.exe' }).Count }; \$n" 2>/dev/null | tr -dc '0-9'
}
bash "$SLOT" take "$LANE" >/dev/null || { echo "$(date +%H:%M:%S) no slot: stopping"; exit 3; }
bash "$SLOT" who | grep -q "slot1: $LANE " || { echo "$(date +%H:%M:%S) the slot is not $LANE's: stopping"; exit 3; }
while [ "$(others)" != 0 ]; do sleep 2; done
echo "$(date +%H:%M:%S) slot taken"
S="${LANE}-s"
open() {
  playwright-cli -s="$S" open --config="$CONF" >/dev/null 2>&1
  # (WARM=<url>: a fresh browser's first loads stall 9 to 13 s on any build, so the origin is loaded once first.)
  if [ -n "$WARM" ]; then playwright-cli -s="$S" goto "$WARM" >/dev/null 2>&1; sleep 12; fi
  playwright-cli -s="$S" goto "about:blank" >/dev/null 2>&1
}
open
while IFS= read -r line; do
  [ -z "$line" ] && continue
  case "$line" in \#*) continue ;; esac
  name="${line%%|*}"; rest="${line#*|}"; script="${rest%%|*}"; cfg="${rest#*|}"
  # (Each script reads its own cfg global: window.__stCfg, __mxCfg, __coldCfg, __cfg. All four are set.)
  playwright-cli -s="$S" eval "window.__cfg = window.__stCfg = window.__mxCfg = window.__coldCfg = Object.assign({ out: '$OUT/$name', name: '$name' }, $cfg)" >/dev/null 2>&1
  (cd "$ROOT" && timeout 1200 playwright-cli -s="$S" --raw run-code --filename="$script") > "$OUT/$name.json" 2>&1
  echo "$(date +%H:%M:%S) $name $(head -c 160 "$OUT/$name.json" | tr -d '\n')"
  if [ "${FRESH:-0}" = 1 ]; then playwright-cli -s="$S" close >/dev/null 2>&1; open; fi
done < "$JOBS"
playwright-cli -s="$S" close >/dev/null 2>&1
bash "$SLOT" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) slot given back"
