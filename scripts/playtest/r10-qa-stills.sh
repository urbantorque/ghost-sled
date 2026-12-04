#!/usr/bin/env bash
# Round 10, the qa lane: High stills of every mountain on two release builds at an equal page time (stills.js with
# `at`: a pool rider replayed on a virtual clock from the page's first script, Ride at `at` seconds on that clock), for
# blind pairs of round 9 against round 10. One fresh browser per mountain holds both builds (their order alternates),
# each origin loaded once first so neither build's first load stalls; the browser slot is taken for it and given back.
#   bash scripts/playtest/r10-qa-stills.sh <out dir> <base A name=url> <base B name=url> [mountains] [zs] [at]
#   bash scripts/playtest/r10-qa-stills.sh ".../shots/r10/qa/stills" r9=http://127.0.0.1:4936/ r10=http://127.0.0.1:4935/ "0 1 2 3 4 5 6 7" "600,1500" 25
# Frames go to <out>/<name>/high/m<m>-z<zzzz>.png, as blind-pairs.mjs reads them.
OUT="$1"; A="$2"; B="$3"; MS="${4:-0 1 2 3 4 5 6 7}"; ZS="${5:-600,1500}"; AT="${6:-25}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
TAKE="$ROOT/scripts/playtest/slot-take.sh"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
LANE="${QA_LANE:-r10-qa}"
CFG="$ROOT/.playwright/cli-headless.config.json"
an="${A%%=*}"; au="${A#*=}"; bn="${B%%=*}"; bu="${B#*=}"
mkdir -p "$OUT/$an/high" "$OUT/$bn/high"
i=0
for m in $MS; do
  s="r10-qa-st$m-$(date +%H%M%S)"
  bash "$TAKE" "$LANE" 600 >/dev/null || { echo "no slot"; exit 2; }
  echo "$(date +%H:%M:%S) m$m: took the slot"
  playwright-cli -s="$s" open --config="$CFG" >/dev/null 2>&1
  for u in "$au" "$bu"; do playwright-cli -s="$s" goto "${u}?platform=mock&debug&tier=high&m=$m" >/dev/null 2>&1; sleep 14; done
  if [ $((i % 2)) -eq 0 ]; then order="$an=$au $bn=$bu"; else order="$bn=$bu $an=$au"; fi
  for job in $order; do
    n="${job%%=*}"; u="${job#*=}"
    playwright-cli -s="$s" goto "$u" >/dev/null 2>&1
    playwright-cli -s="$s" eval "window.__stillsCfg = { base: '$u', out: '$OUT/$n/high/', tier: 'high', m: $m, demo: 0, zs: [$ZS], at: $AT }" >/dev/null 2>&1
    timeout 900 playwright-cli -s="$s" --raw run-code --filename="$ROOT/scripts/playtest/stills.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/$n/m$m.json"
    echo "$(date +%H:%M:%S) m$m $n $(head -c 220 "$OUT/$n/m$m.json")"
  done
  playwright-cli -s="$s" close >/dev/null 2>&1
  bash "$SLOT" give "$LANE" >/dev/null
  # (Ten seconds after a give before the next take: the machine rule since round 11.)
  sleep 11
  i=$((i + 1))
done
