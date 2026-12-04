#!/usr/bin/env bash
# Round 10's "Smooth" bars (prompts/round-10-ready-for-crazygames.md section 2) as one runner over r10-smooth.js, on a
# release build served by vite preview. Each probe is a fresh browser (open, run, close), taken through the browser
# slot under $SLOT_LANE (default r10-smooth) and given back after it, so other lanes can go between probes. Every
# probe's JSON lands in OUT (SLOT_LANE=none skips the slot, for a caller that already holds it); r10-smooth-bars.mjs reads them all and prints the bars with today's figures.
#   scripts/playtest/r10-smooth.sh http://127.0.0.1:4910/ "C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/perf/bars" [parts...]
# Parts (all when none is named), in this order:
#   load     the JavaScript fetched before the title; first frame and Ride working at 4x (5 rounds) and 1x (3)
#   three    three minutes of riding from a first run (Run Again keeps the pilot riding), the picked tier and each
#            forced tier, on the desk (1280x720) and the phone (390x844, DPR 2)
#   switch   Pinecrest to each new mountain and Ember to Sakura: frames over 100 ms once the new run starts
#   low      Low at 6x on all eight, 45 s each, a fresh browser each (the median and the 95th percentile frame)
#   sixty    Ultra, High, Medium and the phone at its picked tier on all eight, 45 s each
#   hz       a pool rider on a virtual clock at 60, 144 and 165 Hz: the sim, the clock, the camera; then real time at
#            each rate (no vsync, a rAF shim at the rate): the rate achieved, the HUD's changes and the draws a second
#   memory   twenty runs in one session (a switch every seven): heap, DOM, GPU objects, run 20 against run 1
# For a quiet sitting: mains power, the machine held awake, nothing else running (the lane rules).
B="$1"; OUT="$2"; shift 2
PARTS="${*:-load three switch low sixty hz memory}"
LANE="${SLOT_LANE:-r10-smooth}"
# Subsets, for a short sitting: the tiers of the three-minute runs and of the 60 fps rows, and the mountains (indices).
# (Round 10, the smooth lane: set and empty means none of that form.)
THREE_DESK="${THREE_DESK-auto low medium high ultra}"
THREE_PHONE="${THREE_PHONE-auto low medium high}"
SIXTY_TIERS="${SIXTY_TIERS:-ultra high medium}"
MOUNTAINS="${MOUNTAINS:-0 1 2 3 4 5 6 7}"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
FX="${FIXTURE:-C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/perf/fixtures/mid-50.json}"
mkdir -p "$OUT"
DESK="$ROOT/.playwright/cli-headless.config.json"
PHONE="$ROOT/.playwright/mobile-headless.config.json"
probe() { # name config cfg-object-literal
  local name=$1 conf=$2 cfg=$3 s="r10s-$1"
  [ "$LANE" = none ] || bash "$SLOT" take "$LANE" >/dev/null
  playwright-cli -s="$s" open --config="$conf" >/dev/null 2>&1
  playwright-cli -s="$s" goto "$B" >/dev/null 2>&1
  playwright-cli -s="$s" eval "window.__smCfg = Object.assign({ base: '$B', out: '$OUT/$name' }, $cfg)" >/dev/null 2>&1
  (cd "$ROOT" && playwright-cli -s="$s" --raw run-code --filename=scripts/playtest/r10-smooth.js) > "$OUT/$name.json" 2>&1
  playwright-cli -s="$s" close >/dev/null 2>&1
  [ "$LANE" = none ] || bash "$SLOT" give "$LANE" >/dev/null
  echo "$(date +%H:%M:%S) $name $(head -c 160 "$OUT/$name.json" | tr -d '\n')"
}
# The save a switch and the memory run ride from: a mid-50 fixture moved to today (every mountain open), read by the
# probe through a route (it is too long for a command line). Make it with r10-fixture.ts.
for part in $PARTS; do
  case $part in
    load)
      probe load-4x "$DESK" "{ mode: 'load', throttle: 4, rounds: 5 }"
      probe load-1x "$DESK" "{ mode: 'load', throttle: 1, rounds: 3 }"
      probe load-4x-phone "$PHONE" "{ mode: 'load', throttle: 4, rounds: 3 }" ;;
    three)
      for t in $THREE_DESK; do probe "three-desk-$t" "$DESK" "{ mode: 'ride', tier: '$t', minutes: 3, trace: false }"; done
      for t in $THREE_PHONE; do probe "three-phone-$t" "$PHONE" "{ mode: 'ride', tier: '$t', minutes: 3, trace: false }"; done ;;
    switch)
      for to in oldrun gullhaven gablefall; do probe "switch-pinecrest-$to" "$DESK" "{ mode: 'ride', saveFile: '$FX', from: 'pinecrest', to: '$to', seconds: 60, trace: false }"; done
      probe "switch-ember-sakura" "$DESK" "{ mode: 'ride', saveFile: '$FX', from: 'ember', to: 'sakura', seconds: 60, trace: false }" ;;
    low)
      for m in $MOUNTAINS; do probe "low6x-m$m" "$DESK" "{ mode: 'ride', tier: 'low', throttle: 6, extra: '&m=$m', seconds: 45, pops: false, trace: false }"; done ;;
    sixty)
      for m in $MOUNTAINS; do
        for t in $SIXTY_TIERS; do probe "sixty-$t-m$m" "$DESK" "{ mode: 'ride', tier: '$t', extra: '&m=$m', seconds: 45, pops: false, trace: false }"; done
        probe "sixty-phone-m$m" "$PHONE" "{ mode: 'ride', tier: 'auto', extra: '&debug&m=$m', seconds: 45, pops: false, trace: false }"
      done ;;
    hz)
      probe hz-m0 "$DESK" "{ mode: 'hz', tier: 'medium', m: 0, demo: 0 }"
      probe hz-m7 "$DESK" "{ mode: 'hz', tier: 'medium', m: 7, demo: 0 }"
      # Real time at each rate, in a browser without vsync or a frame-rate limit (its own config), a fresh one each.
      for r in 60 144 165; do probe "hzreal-$r" "$ROOT/.playwright/cli-headless-unvsync.config.json" "{ mode: 'hzreal', hz: [$r], tier: 'medium', seconds: 20 }"; done ;;
    memory)
      # (Round 11's bar is forty runs: MEM_RUNS=40.)
      probe memory "$DESK" "{ mode: 'memory', saveFile: '$FX', from: 'pinecrest', runs: ${MEM_RUNS:-20}, seconds: 20, switchEvery: 7 }" ;;
  esac
done
node "$HERE/r10-smooth-bars.mjs" "$OUT" > "$OUT/bars.md" 2>&1
cat "$OUT/bars.md"
