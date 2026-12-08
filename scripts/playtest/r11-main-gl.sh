#!/usr/bin/env bash
# Round 11, the main lane after the sitting (DECISIONS 447): r11-main-gl.js (the WebGL calls a Low frame makes) on round
# 10's and round 11's builds, the Old Run and Frostfang, one browser at a time through the browser slot.
#   [MOUNTAINS="5 1"] scripts/playtest/r11-main-gl.sh <r10-dist> <r11-dist> <out>
set -u
D10="$1"; D11="$2"; OUT="$3"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
LANE=r11-main-gl
CONF="$ROOT/.playwright/cli-headless.config.json"
mkdir -p "$OUT"
(cd "$ROOT" && exec npx vite preview --outDir "$D11" --port 4954 --strictPort --host 127.0.0.1) > "$OUT/serve-r11.log" 2>&1 &
P11=$!
(cd "$ROOT" && exec npx vite preview --outDir "$D10" --port 4955 --strictPort --host 127.0.0.1) > "$OUT/serve-r10.log" 2>&1 &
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
for port in 4954 4955; do
  for i in $(seq 1 60); do curl -sf "http://127.0.0.1:$port/" >/dev/null && break; sleep 1; done
done
job() { # name base cfg
  local s="r11gl-$1"
  bash "$SLOT" take "$LANE" >/dev/null
  playwright-cli -s="$s" open --config="$CONF" >/dev/null 2>&1
  playwright-cli -s="$s" goto "$2" >/dev/null 2>&1
  playwright-cli -s="$s" eval "window.__glCfg = Object.assign({ base: '$2' }, $3)" >/dev/null 2>&1
  (cd "$ROOT" && playwright-cli -s="$s" --raw run-code --filename="scripts/playtest/r11-main-gl.js") > "$OUT/$1.json" 2>&1
  playwright-cli -s="$s" close >/dev/null 2>&1
  bash "$SLOT" give "$LANE" >/dev/null
  echo "$(date +%H:%M:%S) $1 $(wc -c < "$OUT/$1.json") bytes"
}
B11=http://127.0.0.1:4954/; B10=http://127.0.0.1:4955/
for m in ${MOUNTAINS:-5 1}; do
  job "gl-r11-m$m" "$B11" "{ m: $m, seconds: 12, settle: 5 }"
  job "gl-r10-m$m" "$B10" "{ m: $m, seconds: 12, settle: 5 }"
done
echo "$(date +%H:%M:%S) done"
