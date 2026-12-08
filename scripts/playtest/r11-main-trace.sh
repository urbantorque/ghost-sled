#!/usr/bin/env bash
# Round 11, the main lane after the quiet sitting (DECISIONS 446): r11-main-trace.js on round 10's and round 11's builds
# with source maps (vite build --sourcemap), served by vite preview from each checkout, one browser at a time through
# the browser slot under this lane's name. The first ride at 4x (two rounds a build) and Low at 6x on the Old Run and
# Gullhaven (one 10 s profile a build), interleaved.
#   [JOBS="..."] [PORTS="4950 4951"] scripts/playtest/r11-main-trace.sh <r10-src> <r11-src> <out>   (<out>/dist-r10 and dist-r11 built already)
set -u
R10="$1"; R11="$2"; OUT="$3"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
LANE=r11-main-trace
# (DECISIONS 447: the ports given, so a sitting on 4950 and 4951 can run beside it.)
read -r PA PB <<< "${PORTS:-4950 4951}"
CONF="$ROOT/.playwright/cli-headless.config.json"
(cd "$R11" && exec npx vite preview --outDir "$OUT/dist-r11" --port "$PA" --strictPort --host 127.0.0.1) > "$OUT/serve-r11.log" 2>&1 &
P11=$!
(cd "$R10" && exec npx vite preview --outDir "$OUT/dist-r10" --port "$PB" --strictPort --host 127.0.0.1) > "$OUT/serve-r10.log" 2>&1 &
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
for port in $PA $PB; do
  for i in $(seq 1 60); do curl -sf "http://127.0.0.1:$port/" >/dev/null && break; sleep 1; done
done
job() { # name base cfg [probe]   (the probe: r11-main-trace.js unless named; it reads __trCfg or __drCfg)
  # (DECISIONS 447: JOBS="ride-r11 ride-r10 ..." runs only those named.)
  if [ -n "${JOBS:-}" ] && [[ " $JOBS " != *" $1 "* ]]; then return; fi
  local s="r11tr-$1"
  bash "$SLOT" take "$LANE" >/dev/null
  playwright-cli -s="$s" open --config="$CONF" >/dev/null 2>&1
  playwright-cli -s="$s" goto "$2" >/dev/null 2>&1
  playwright-cli -s="$s" eval "window.__trCfg = window.__drCfg = Object.assign({ base: '$2' }, $3)" >/dev/null 2>&1
  (cd "$ROOT" && playwright-cli -s="$s" --raw run-code --filename="scripts/playtest/${4:-r11-main-trace.js}") > "$OUT/$1.json" 2>&1
  playwright-cli -s="$s" close >/dev/null 2>&1
  bash "$SLOT" give "$LANE" >/dev/null
  echo "$(date +%H:%M:%S) $1 $(wc -c < "$OUT/$1.json") bytes"
}
B11=http://127.0.0.1:$PA/; B10=http://127.0.0.1:$PB/
job ride-r11 "$B11" "{ mode: 'ride', throttle: 4, rounds: 2 }"
job ride-r10 "$B10" "{ mode: 'ride', throttle: 4, rounds: 2 }"
# (DECISIONS 447: the same without the profiler, the click's landing timed in the page, three a build, alternated.)
for k in a b c; do
  job "land-r11-$k" "$B11" "{ mode: 'ride', throttle: 4, rounds: 2, noProfile: true }"
  job "land-r10-$k" "$B10" "{ mode: 'ride', throttle: 4, rounds: 2, noProfile: true }"
done
job low-r10-m5 "$B10" "{ mode: 'low', throttle: 6, m: 5, rounds: 1, seconds: 10 }"
job low-r11-m5 "$B11" "{ mode: 'low', throttle: 6, m: 5, rounds: 1, seconds: 10 }"
job low-r11-m6 "$B11" "{ mode: 'low', throttle: 6, m: 6, rounds: 1, seconds: 10 }"
job low-r10-m6 "$B10" "{ mode: 'low', throttle: 6, m: 6, rounds: 1, seconds: 10 }"
# (DECISIONS 447: Frostfang too, whose timeline had round 11's frames 5 ms of script heavier at 6x.)
job low-r11-m1 "$B11" "{ mode: 'low', throttle: 6, m: 1, rounds: 1, seconds: 10 }"
job low-r10-m1 "$B10" "{ mode: 'low', throttle: 6, m: 1, rounds: 1, seconds: 10 }"
# (DECISIONS 447: and at 1x, where a frame's script is steady: the frame callback against the work between frames.)
for m in 5 6; do
  job "low1x-r11-m$m" "$B11" "{ mode: 'low', throttle: 1, m: $m, rounds: 1, seconds: 10 }"
  job "low1x-r10-m$m" "$B10" "{ mode: 'low', throttle: 1, m: $m, rounds: 1, seconds: 10 }"
done
# (DECISIONS 447: Low at 6x as a timeline, the browser's own work named, r11-main-trace.js timeline.)
for m in 5 1; do
  job "tl-r11-m$m" "$B11" "{ mode: 'low', throttle: 6, m: $m, rounds: 1, seconds: 8, timeline: true }"
  job "tl-r10-m$m" "$B10" "{ mode: 'low', throttle: 6, m: $m, rounds: 1, seconds: 8, timeline: true }"
done
# (DECISIONS 447: what Low draws along the Old Run and Gullhaven, r11-main-draws.js, no throttle.)
for m in 5 6; do
  job "draws-r11-m$m" "$B11" "{ m: $m, seconds: 40, every: 50 }" r11-main-draws.js
  job "draws-r10-m$m" "$B10" "{ m: $m, seconds: 40, every: 50 }" r11-main-draws.js
done
# (DECISIONS 447: the sitting's own Low run, a fresh save's first, its first 30 s profiled: r11-main-trace.js first.)
for m in 1 6; do
  job "first-r11-m$m" "$B11" "{ mode: 'low', first: true, throttle: 6, m: $m, rounds: 1, seconds: 30 }"
  job "first-r10-m$m" "$B10" "{ mode: 'low', first: true, throttle: 6, m: $m, rounds: 1, seconds: 30 }"
done
# (The same at 1x, where a frame is steady enough to price what each costs: first1x.)
for m in 1 6; do
  job "first1x-r11-m$m" "$B11" "{ mode: 'low', first: true, throttle: 1, m: $m, rounds: 1, seconds: 30 }"
  job "first1x-r10-m$m" "$B10" "{ mode: 'low', first: true, throttle: 1, m: $m, rounds: 1, seconds: 30 }"
done
echo "$(date +%H:%M:%S) done"
