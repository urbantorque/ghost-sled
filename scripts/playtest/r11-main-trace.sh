#!/usr/bin/env bash
# Round 11, the main lane after the quiet sitting (DECISIONS 446): r11-main-trace.js on round 10's and round 11's builds
# with source maps (vite build --sourcemap), served by vite preview from each checkout, one browser at a time through
# the browser slot under this lane's name. The first ride at 4x (two rounds a build) and Low at 6x on the Old Run and
# Gullhaven (one 10 s profile a build), interleaved.
#   scripts/playtest/r11-main-trace.sh <r10-src> <r11-src> <out>   (<out>/dist-r10 and <out>/dist-r11 built already)
set -u
R10="$1"; R11="$2"; OUT="$3"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
LANE=r11-main-trace
CONF="$ROOT/.playwright/cli-headless.config.json"
(cd "$R11" && exec npx vite preview --outDir "$OUT/dist-r11" --port 4950 --strictPort --host 127.0.0.1) > "$OUT/serve-r11.log" 2>&1 &
P11=$!
(cd "$R10" && exec npx vite preview --outDir "$OUT/dist-r10" --port 4951 --strictPort --host 127.0.0.1) > "$OUT/serve-r10.log" 2>&1 &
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
for port in 4950 4951; do
  for i in $(seq 1 60); do curl -sf "http://127.0.0.1:$port/" >/dev/null && break; sleep 1; done
done
job() { # name base cfg
  local s="r11tr-$1"
  bash "$SLOT" take "$LANE" >/dev/null
  playwright-cli -s="$s" open --config="$CONF" >/dev/null 2>&1
  playwright-cli -s="$s" goto "$2" >/dev/null 2>&1
  playwright-cli -s="$s" eval "window.__trCfg = Object.assign({ base: '$2' }, $3)" >/dev/null 2>&1
  (cd "$ROOT" && playwright-cli -s="$s" --raw run-code --filename=scripts/playtest/r11-main-trace.js) > "$OUT/$1.json" 2>&1
  playwright-cli -s="$s" close >/dev/null 2>&1
  bash "$SLOT" give "$LANE" >/dev/null
  echo "$(date +%H:%M:%S) $1 $(wc -c < "$OUT/$1.json") bytes"
}
B11=http://127.0.0.1:4950/; B10=http://127.0.0.1:4951/
job ride-r11 "$B11" "{ mode: 'ride', throttle: 4, rounds: 2 }"
job ride-r10 "$B10" "{ mode: 'ride', throttle: 4, rounds: 2 }"
job low-r10-m5 "$B10" "{ mode: 'low', throttle: 6, m: 5, rounds: 1, seconds: 10 }"
job low-r11-m5 "$B11" "{ mode: 'low', throttle: 6, m: 5, rounds: 1, seconds: 10 }"
job low-r11-m6 "$B11" "{ mode: 'low', throttle: 6, m: 6, rounds: 1, seconds: 10 }"
job low-r10-m6 "$B10" "{ mode: 'low', throttle: 6, m: 6, rounds: 1, seconds: 10 }"
echo "$(date +%H:%M:%S) done"
