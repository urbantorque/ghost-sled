#!/usr/bin/env bash
# Round 10, the sketch lane: every backdrop the prototypes use, and today's game at the same ticks (r10-sketch-frames.js).
# One browser at a time through the slot (notes/r10-lanes.md); the dev server on 4950 must be up.
#   bash scripts/playtest/r10-sketch-frames.sh <desk|phone> <set>...
# Sets: first (a first ride, a mark a second to 30 s), mid50 (a run-50 ride on Ember), near (the last 300 m on both),
# results (a first, a fifth and a fiftieth finish).
ROOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
HERE="$(cd "$(dirname "$0")" && pwd)"
WT="$(cd "$HERE/../.." && pwd)"
OUT="$ROOT/shots/r10/sketch/frames/"
mkdir -p "$OUT"
S=r10-sketch
form="$1"; shift
case "$form" in desk) CFG=cli-headless.config.json ;; phone) CFG=mobile-headless.config.json ;; *) echo "desk or phone"; exit 1 ;; esac
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
bash "$SLOT" take r10-sketch-shots
run() { # name cfg-object
  playwright-cli -s=$S goto "about:blank" >/dev/null 2>&1
  playwright-cli -s=$S eval "window.__skCfg = $2" >/dev/null 2>&1
  timeout 900 playwright-cli -s=$S --raw run-code --filename="$WT/scripts/playtest/r10-sketch-frames.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/$1.json"
  echo "$1: $(head -c 300 "$OUT/$1.json")"
}
secs() { # every second from 0 to $1 as marks, "s00".."sNN"
  local a="" i; for i in $(seq 0 "$1"); do a="$a{ name: 's$(printf %02d "$i")', t: $i.$( [ "$i" = 0 ] && echo 3 || echo 0) },"; done; echo "$a"
}
playwright-cli -s=$S open --config="$WT/.playwright/$CFG" >/dev/null 2>&1
# Warm the origin: a fresh browser's first loads stall (memory: fresh-browser-load-stall).
playwright-cli -s=$S goto "http://127.0.0.1:4950/" >/dev/null 2>&1
sleep 12
for set in "$@"; do
  case "$set" in
    first) run "$form-ride-first" "{ part: 'ride', tag: '$form', m: 0, demo: 9999, every: 0.25, until: 30, marks: [$(secs 30)] }" ;;
    mid50) run "$form-ride-mid50" "{ part: 'ride', tag: '$form-m50', save: 'mid-50', m: 2, demo: 12, marks: [{ name: 'quiet', t: 8 }, { name: 'combo', t: 14, until: 'combo', mult: 2, max: 20 }, { name: 'late', t: 44 }] }" ;;
    near)
      run "$form-ride-near" "{ part: 'ride', tag: '$form-pc', m: 0, demo: 3, marks: [{ name: 'near', fromFinish: 300 }, { name: 'final', fromFinish: 120 }] }"
      run "$form-ride-near50" "{ part: 'ride', tag: '$form-m50', save: 'mid-50', m: 2, demo: 12, marks: [{ name: 'near', fromFinish: 300 }, { name: 'final', fromFinish: 120 }] }" ;;
    results) run "$form-results" "{ part: 'results', tag: '$form', runs: [{ name: 'res-first', save: '', m: 0 }, { name: 'res-mid5', save: 'mid-5', m: 0 }, { name: 'res-mid50', save: 'mid-50', m: 1 }] }" ;;
  esac
done
playwright-cli -s=$S close >/dev/null 2>&1
bash "$SLOT" give r10-sketch-shots
echo done
