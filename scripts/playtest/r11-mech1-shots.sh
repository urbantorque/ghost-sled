#!/usr/bin/env bash
# Round 11, the mech1 lane: stills of the lamplit line and the ghosts' gift (r11-mech1-shots.js), one job a mountain and
# rules, in one headless browser on the lane's dev server (4930). The lane must already hold the machine's one browser
# slot (browser-slot.sh take r11-mech1): this reads it back before it opens a browser, and does not give it back.
#   scripts/playtest/r11-mech1-shots.sh <out-name> <form> <job> [<job> ...]     job: <m>:<rules>[:<tier>]
#   scripts/playtest/r11-mech1-shots.sh look desk 0:r11 5:r11 6:r11 7:r11
# Forms: desk (1280x720), phone (800x450, CrazyGames' mobile: touch and a phone's user agent), cg907 (907x510).
# Frames and JSON under shots/r11/mech1/<out-name>/<form>/.
NAME="$1"; FORM="$2"; shift 2
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
OUT="$MAIN/shots/r11/mech1/$NAME/$FORM/"
BASE="${R11_BASE:-http://127.0.0.1:4930/}"
S="r11-mech1"
SLOTS="$MAIN/shots/r8/slots"
[ "$(cut -d' ' -f1 "$SLOTS/slot1/owner" 2>/dev/null)" = "r11-mech1" ] || { echo "the slot is not r11-mech1's"; exit 2; }
case "$FORM" in
  desk) CFG="$ROOT/.playwright/cli-headless.config.json" ;;
  phone) CFG="$ROOT/.playwright/cg-800-headless.config.json" ;;
  cg907) CFG="$ROOT/.playwright/cg-907-headless.config.json" ;;
  *) echo "unknown form $FORM"; exit 1 ;;
esac
mkdir -p "$OUT"
playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
# A fresh browser's first loads stall 9 to 13 s: load the origin once before anything is judged.
playwright-cli -s="$S" goto "${BASE}?debug&platform=mock" >/dev/null 2>&1
sleep 12
for JOB in "$@"; do
  IFS=: read -r M RULES TIER <<< "$JOB"
  TIER="${TIER:-high}"
  playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.__mechCfg = { base: '$BASE', out: '$OUT', tag: '$FORM', m: $M, rules: '$RULES', tier: '$TIER', ${R11_EXTRA:-} }" >/dev/null 2>&1
  timeout 600 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r11-mech1-shots.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/m$M-$RULES-$TIER.json"
  echo "$(date +%H:%M:%S) $FORM m$M $RULES $TIER $(head -c 400 "$OUT/m$M-$RULES-$TIER.json")"
done
playwright-cli -s="$S" close >/dev/null 2>&1
