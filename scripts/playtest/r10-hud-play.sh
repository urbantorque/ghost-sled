#!/usr/bin/env bash
# Round 10, the hud lane: the play lane's r10-play.js over several forms in one hold of the browser slot (r10-play.sh
# takes and gives the slot per form; six lanes share it, so a batch holds it once). Raw JSON and frames go to the main
# checkout's shots/r10/hud/<name>/ (raw/ for the JSON), read by r10-play-bars.mjs.
#   bash scripts/playtest/r10-hud-play.sh <form[,form...]> <name> <job>="<config>" [...]
#   bash scripts/playtest/r10-hud-play.sh desk,phone play first="{ part: 'first', runs: 2 }" stage-mid50="{ part: 'stage', stage: 'mid-50' }"
# Forms as r10-play.sh: cg907, cg1920, cg800 (touch), cg1080 (touch), desk, phone (touch). BASE defaults to this lane's
# dev server (4950).
ROOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
HERE="$(cd "$(dirname "$0")" && pwd)"
WT="$(cd "$HERE/../.." && pwd -W)"
BASE="${BASE:-http://127.0.0.1:4950/}"
forms="$1"; name="$2"; shift 2
OUT="$ROOT/shots/r10/hud/$name/"
mkdir -p "$OUT/raw"
S=r10-hud-play
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
# (R10_HELD=1: a caller already holds the slot, r10-hud-session.sh.)
[ -z "$R10_HELD" ] && { bash "$SLOT" take r10-hud-play >/dev/null; }
echo "$(date +%H:%M:%S) took the slot ($forms)"
for FORM in ${forms//,/ }; do
  TIER=high; TOUCH=false
  case "$FORM" in
    cg907) CFG="$WT/.playwright/cg-907-headless.config.json" ;;
    cg1920) CFG="$WT/.playwright/cg-1920-headless.config.json" ;;
    cg800) CFG="$WT/.playwright/cg-800-headless.config.json"; TIER=medium; TOUCH=true ;;
    cg1080) CFG="$WT/.playwright/cg-1080-headless.config.json"; TIER=medium; TOUCH=true ;;
    desk) CFG="$WT/.playwright/cli-headless.config.json" ;;
    phone) CFG="$WT/.playwright/mobile-headless.config.json"; TIER=medium; TOUCH=true ;;
    *) echo "unknown form $FORM"; continue ;;
  esac
  playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
  # A fresh browser's first loads stall 9 to 13 s: load the origin once before anything is judged.
  playwright-cli -s="$S" goto "${BASE}?debug&save=fresh&tier=$TIER" >/dev/null 2>&1
  sleep 12
  for job in "$@"; do
    jn="${job%%=*}"; obj="${job#*=}"
    playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
    playwright-cli -s="$S" eval "window.__p10 = Object.assign({ base: '$BASE', out: '$OUT', tag: '$FORM', tier: '$TIER', touch: $TOUCH }, $obj)" >/dev/null 2>&1
    timeout 1500 playwright-cli -s="$S" --raw run-code --filename="$WT/scripts/playtest/r10-play.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/raw/$FORM-$jn.json"
    echo "$(date +%H:%M:%S) $FORM $jn $(head -c 160 "$OUT/raw/$FORM-$jn.json")"
  done
  playwright-cli -s="$S" close >/dev/null 2>&1
done
[ -z "$R10_HELD" ] && { bash "$SLOT" give r10-hud-play >/dev/null; }
echo "$(date +%H:%M:%S) gave the slot back"
