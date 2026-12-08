#!/usr/bin/env bash
# Round 11, the main lane after the sitting (DECISIONS 447): r11-main-ablate.js, each per-frame cost taken away on every
# other frame of one Low run (at 1x unless THROTTLE says), on round 11's build, one browser at a time through the browser slot under this
# lane's name.
#   [JOBS="..."] [MOUNTAINS="5 1"] [TOGGLES="none gpu ..."] scripts/playtest/r11-main-ablate.sh <r10-dist> <r11-dist> <out>
set -u
D10="$1"; D11="$2"; OUT="$3"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
LANE=r11-main-ablate
CONF="$ROOT/.playwright/cli-headless.config.json"
mkdir -p "$OUT"
(cd "$ROOT" && exec npx vite preview --outDir "$D11" --port 4952 --strictPort --host 127.0.0.1) > "$OUT/serve-r11.log" 2>&1 &
P11=$!
(cd "$ROOT" && exec npx vite preview --outDir "$D10" --port 4953 --strictPort --host 127.0.0.1) > "$OUT/serve-r10.log" 2>&1 &
P10=$!
stop() {
  for p in $P11 $P10; do
    w=$(cat "/proc/$p/winpid" 2>/dev/null)
    [ -n "$w" ] && taskkill //PID "$w" //T //F >/dev/null 2>&1
    kill "$p" 2>/dev/null
  done
  echo "$(date +%H:%M:%S) servers stopped"
}
trap stop EXIT
for port in 4952 4953; do
  for i in $(seq 1 60); do curl -sf "http://127.0.0.1:$port/" >/dev/null && break; sleep 1; done
done
job() { # name base cfg
  if [ -n "${JOBS:-}" ] && [[ " $JOBS " != *" $1 "* ]]; then return; fi
  local s="r11ab-$1"
  bash "$SLOT" take "$LANE" >/dev/null
  playwright-cli -s="$s" open --config="$CONF" >/dev/null 2>&1
  playwright-cli -s="$s" goto "$2" >/dev/null 2>&1
  playwright-cli -s="$s" eval "window.__abCfg = Object.assign({ base: '$2' }, $3)" >/dev/null 2>&1
  (cd "$ROOT" && playwright-cli -s="$s" --raw run-code --filename="scripts/playtest/r11-main-ablate.js") > "$OUT/$1.json" 2>&1
  playwright-cli -s="$s" close >/dev/null 2>&1
  bash "$SLOT" give "$LANE" >/dev/null
  echo "$(date +%H:%M:%S) $1 $(wc -c < "$OUT/$1.json") bytes"
}
B11=http://127.0.0.1:4952/; B10=http://127.0.0.1:4953/
for m in ${MOUNTAINS:-5 1}; do
  for t in ${TOGGLES:-none gpu hints hud ghosts labels all}; do
    job "r11-$t-m$m" "$B11" "{ m: $m, toggle: '$t', throttle: ${THROTTLE:-1}, seconds: 40, settle: 6 }"
  done
done
echo "$(date +%H:%M:%S) done"
