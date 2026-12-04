#!/usr/bin/env bash
# Round 11, the looks lane (notes/r11-looks.md): what holding full size would cost. For one screen size, High and Ultra
# on Pinecrest (a forest) and Frostfang (open), each ridden 40 s with the resolution scaler free and with it held at
# full size, two passes, the held and the free in turn (which goes first swaps pass to pass). perf0's r11-matrix.js
# through r11-matrix.sh, a fresh browser a probe (FRESH=1), a mid-50 save, a clear day (mood 0, event 0), the safe-line
# pilot. The scaler is held by the probe's own switch (`holdScaler`: its frame() made a no-op from the page's first
# frame, so it never leaves 1); the game's code is not touched.
# Ride is pressed from the page with Math.random seeded first (`rideBy`), so the run's seed, and with it the field and
# the set pieces' variants, is the same in every probe and in r11-looks-strip.js's captures of the same stretch.
#   bash scripts/playtest/r11-looks-time.sh <base> <out dir> <desk|1920>
B="$1"; OUT="$2"; SIZE="$3"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd -W)"
FX="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf0/fixtures/mid-50.json"
case "$SIZE" in
  desk) CONF=desk ;;
  1920) CONF="$ROOT/.playwright/cg-1920-headless.config.json" ;;
  *) echo "size: desk or 1920"; exit 1 ;;
esac
mkdir -p "$OUT"
SEEDED='let s = 436; Math.random = function () { s = (s + 1831565813) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; g.ride();'
POST='const r = g.run; return JSON.stringify({ seed: g.chaos ? g.chaos.seed : null, mood: g.chaos ? g.chaos.mood : null, plays: r ? r.sim.plays.map((p) => p.variantKey).join(" ") : null, z: r ? Math.round(r.sim.s.z) : null });'
JOBS="$OUT/jobs.txt"
: > "$JOBS"
for pass in 1 2; do
  for m in 0 1; do
    mt=pine; [ $m = 1 ] && mt=frost
    for tier in high ultra; do
      # (Pass 1: High free first, Ultra held first; pass 2 the other way round.)
      if { [ $pass = 1 ] && [ $tier = high ]; } || { [ $pass = 2 ] && [ $tier = ultra ]; }; then order="free held"; else order="held free"; fi
      for h in $order; do
        hold=false; [ $h = held ] && hold=true
        echo "$mt-$tier-$h-p$pass|{ kind: 'ride', tier: '$tier', saveFile: '$FX', q: '&m=$m&mood=0&event=0', look: 2000, seconds: 40, holdScaler: $hold, rideBy: '$SEEDED', post: '$POST' }" >> "$JOBS"
      done
    done
  done
done
FRESH=1 bash "$HERE/r11-matrix.sh" "$B" "$OUT" "$CONF" "$JOBS" "${LOOKS_LANE:-r11-looks-time}"
