#!/usr/bin/env bash
# Round 10, the cg lane: parts of r10-cg.js in one headless browser at one size, on the lane's dev server (4970).
# Takes the machine's one browser slot as r10-cg (R10_LANE to name it otherwise) and gives it back at the end.
# Each job's raw JSON goes to the main checkout's shots/r10/cg/raw/<form>-<name>.json, its frames beside them.
#   scripts/playtest/r10-cg.sh <form> <name>="<config object literal>" [...]
#   scripts/playtest/r10-cg.sh desk session="{ part: 'session' }" basic="{ part: 'offers', q: '&platform=mock&mockAdFail=adsDisabled', adclock: 5 }"
# Forms: cg907 907x510, cg1920 1920x1080, cg800 800x450 (touch), cg1080 1080x607 (touch), desk 1280x720, phone 390x844.
FORM="$1"; shift
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
OUT="${R10_OUT:-C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/cg/}"
BASE="${R10_BASE:-http://127.0.0.1:4970/}"
mkdir -p "$OUT/raw"
TIER=medium; TOUCH=false
case "$FORM" in
  cg907) CFG="$ROOT/.playwright/cg-907-headless.config.json" ;;
  cg1920) CFG="$ROOT/.playwright/cg-1920-headless.config.json" ;;
  cg800) CFG="$ROOT/.playwright/cg-800-headless.config.json"; TOUCH=true ;;
  cg1080) CFG="$ROOT/.playwright/cg-1080-headless.config.json"; TOUCH=true ;;
  desk) CFG="$ROOT/.playwright/cli-headless.config.json" ;;
  phone) CFG="$ROOT/.playwright/mobile-headless.config.json"; TOUCH=true ;;
  *) echo "unknown form $FORM"; exit 1 ;;
esac
S="${R10_S:-r10-cg}"
LANE="${R10_LANE:-r10-cg}"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
bash "$SLOT" take "$LANE" >/dev/null || { echo "no slot"; exit 2; }
echo "$(date +%H:%M:%S) took the slot ($FORM)"
playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
# A fresh browser's first loads stall 9 to 13 s: load the origin once before anything is judged.
playwright-cli -s="$S" goto "${BASE}?debug&save=fresh&tier=$TIER" >/dev/null 2>&1
sleep 12
for job in "$@"; do
  name="${job%%=*}"; obj="${job#*=}"
  playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.__cg = Object.assign({ base: '$BASE', out: '$OUT', tag: '$FORM', tier: '$TIER', touch: $TOUCH, name: '$name' }, $obj)" >/dev/null 2>&1
  timeout 1500 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r10-cg.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/raw/$FORM-$name.json"
  echo "$(date +%H:%M:%S) $FORM $name $(head -c 160 "$OUT/raw/$FORM-$name.json")"
done
playwright-cli -s="$S" close >/dev/null 2>&1
bash "$SLOT" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) gave the slot back"
