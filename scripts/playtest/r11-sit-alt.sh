#!/usr/bin/env bash
# Round 11, the fix round after the quiet sitting (DECISIONS 447): round 10 against round 11's fixed build, alternated
# probe by probe rather than part by part, so a machine whose load swings from minute to minute (other sessions, other
# apps) falls on both alike. r10-smooth.sh's own probes, a fresh browser each, through the browser slot.
#   scripts/playtest/r11-sit-alt.sh <r10-src> <r11-src> <out> [parts...]   (parts: load low; both when none is named)
# Builds both (`vite build`, the release's) into <out>/dist-r10 and dist-r11 in the heavy slot with the browser slot held
# (BUILD=0 serves what is there), serves them on 4950 and 4951, then PASSES passes (2): in each, load (the three load
# probes, one build then the other) and Low at 6x on each mountain (MOUNTAINS, all eight), the build that goes first
# swapping each time. Pass 1 writes <out>/r10 and <out>/r11, pass 2 <out>/r10-2 and <out>/r11-2, as r11-sit.sh does, so
# its readers read them.
set -u
R10="$1"; R11="$2"; OUT="$3"; shift 3
PARTS="${*:-load low}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
LANE="${SLOT_LANE:-r11-sit-alt}"
mkdir -p "$OUT"
LOG="$OUT/sit.log"
say() { echo "$(date +%H:%M:%S) $*" | tee -a "$LOG"; }
state() {
  powershell -NoProfile -Command "\$b = Get-CimInstance Win32_Battery; \$c = (Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average; 'battery status ' + \$b.BatteryStatus + ' charge ' + \$b.EstimatedChargeRemaining + '% cpu ' + [int]\$c" 2>/dev/null | tr -d '\r'
}

if [ "${BUILD:-1}" = 1 ]; then
  bash "$SLOT" take "$LANE" >/dev/null
  bash "$SLOT" take-heavy "$LANE" >/dev/null
  say "heavy taken; round 10 at $(git -C "$R10" rev-parse --short HEAD), round 11 at $(git -C "$R11" rev-parse --short HEAD) (its working tree)"
  (cd "$R10" && npx vite build --outDir "$OUT/dist-r10" --emptyOutDir) > "$OUT/build-r10.log" 2>&1; say "r10 build exit $?"
  (cd "$R11" && npx vite build --outDir "$OUT/dist-r11" --emptyOutDir) > "$OUT/build-r11.log" 2>&1; say "r11 build exit $?"
  bash "$SLOT" give-heavy "$LANE" >/dev/null
  bash "$SLOT" give "$LANE" >/dev/null
fi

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
  say "servers stopped"
}
trap stop EXIT
for port in 4950 4951; do
  for i in $(seq 1 60); do curl -sf "http://127.0.0.1:$port/" >/dev/null && break; sleep 1; done
done
B11=http://127.0.0.1:4950/; B10=http://127.0.0.1:4951/
say "served; $(state)"

# One part on one build: r10-smooth.sh's, into the pass's folder for that build.
run() { # build pass part [mountain]
  local b=$1 pass=$2 part=$3 m=${4:-} base=$B11 dir
  # (On battery below MIN_CHARGE (25%), the sitting stops rather than let the laptop sleep in a probe.)
  local s; s="$(state)"
  if [[ "$s" == "battery status 1 "* ]] && [ "$(echo "$s" | sed -E 's/.*charge ([0-9]+)%.*/\1/')" -lt "${MIN_CHARGE:-25}" ]; then say "stopped: $s"; exit 1; fi
  [ "$b" = r10 ] && base=$B10
  dir="$OUT/$b"; [ "$pass" = 2 ] && dir="$OUT/$b-2"
  say "start $b pass $pass: $part${m:+ m$m} ($(state))"
  SLOT_LANE="$LANE" MOUNTAINS="${m:-0}" bash "$HERE/r10-smooth.sh" "$base" "$dir" "$part" >> "$OUT/run.log" 2>&1
}

k=0
for pass in $(seq 1 "${PASSES:-2}"); do
  for part in $PARTS; do
    case $part in
      load)
        if [ $(( k % 2 )) = 0 ]; then order="r11 r10"; else order="r10 r11"; fi
        k=$(( k + 1 ))
        for b in $order; do run "$b" "$pass" load; done ;;
      low)
        for m in ${MOUNTAINS:-0 1 2 3 4 5 6 7}; do
          if [ $(( k % 2 )) = 0 ]; then order="r11 r10"; else order="r10 r11"; fi
          k=$(( k + 1 ))
          for b in $order; do run "$b" "$pass" low "$m"; done
        done ;;
    esac
  done
done

for b in r11 r10; do
  [ -d "$OUT/$b" ] && node "$HERE/r10-smooth-bars.mjs" "$OUT/$b" > "$OUT/$b-bars.md" 2>&1
  [ -d "$OUT/$b-2" ] && node "$HERE/r10-smooth-bars.mjs" "$OUT/$b-2" > "$OUT/$b-2-bars.md" 2>&1
done
say "done"
