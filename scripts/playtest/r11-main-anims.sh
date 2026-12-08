#!/usr/bin/env bash
# Round 11, the main lane after the sitting (DECISIONS 447): r11-main-anims.js (what the page animates in a Low run, and its style and layout counts) on round
# 10's and round 11's builds, the Old Run and Frostfang, one browser at a time through the browser slot.
#   [MOUNTAINS="5 1"] scripts/playtest/r11-main-gl.sh <r10-dist> <r11-dist> <out>
set -u
D10="$1"; D11="$2"; OUT="$3"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
LANE=r11-main-anims
CONF="$ROOT/.playwright/cli-headless.config.json"
mkdir -p "$OUT"
(cd "$ROOT" && exec npx vite preview --outDir "$D11" --port 4956 --strictPort --host 127.0.0.1) > "$OUT/serve-r11.log" 2>&1 &
P11=$!
(cd "$ROOT" && exec npx vite preview --outDir "$D10" --port 4957 --strictPort --host 127.0.0.1) > "$OUT/serve-r10.log" 2>&1 &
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
for port in 4956 4957; do
  for i in $(seq 1 60); do curl -sf "http://127.0.0.1:$port/" >/dev/null && break; sleep 1; done
done
job() { # name base cfg
  # (JOBS="...": only those named.)
  if [ -n "${JOBS:-}" ] && [[ " $JOBS " != *" $1 "* ]]; then return; fi
  local s="r11an-$1"
  bash "$SLOT" take "$LANE" >/dev/null
  playwright-cli -s="$s" open --config="$CONF" >/dev/null 2>&1
  playwright-cli -s="$s" goto "$2" >/dev/null 2>&1
  playwright-cli -s="$s" eval "window.__anCfg = Object.assign({ base: '$2' }, $3)" >/dev/null 2>&1
  (cd "$ROOT" && playwright-cli -s="$s" --raw run-code --filename="scripts/playtest/r11-main-anims.js") > "$OUT/$1.json" 2>&1
  playwright-cli -s="$s" close >/dev/null 2>&1
  bash "$SLOT" give "$LANE" >/dev/null
  echo "$(date +%H:%M:%S) $1 $(wc -c < "$OUT/$1.json") bytes"
}
B11=http://127.0.0.1:4956/; B10=http://127.0.0.1:4957/
# (CLICK=1: the sitting's own first run, a fresh save, Ride clicked, at THROTTLE (6) from the navigation, measured from
# AT s (2) for SECONDS (25).)
for m in ${MOUNTAINS:-5 1}; do
  if [ "${CLICK:-0}" = 1 ]; then
    cfg="{ m: $m, click: true, throttle: ${THROTTLE:-6}, at: ${AT:-2}, seconds: ${SECONDS_:-25} }"
    job "first-r11-m$m" "$B11" "$cfg"
    job "first-r10-m$m" "$B10" "$cfg"
  else
    job "an-r11-m$m" "$B11" "{ m: $m, at: 15, seconds: 10 }"
    job "an-r10-m$m" "$B10" "{ m: $m, at: 15, seconds: 10 }"
  fi
done
echo "$(date +%H:%M:%S) done"
