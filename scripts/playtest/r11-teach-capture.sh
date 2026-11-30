#!/usr/bin/env bash
# Round 11, teach0: runs 1 to 6 of a fresh save as a new player (r11-teach-capture.js), one job per form, in one
# headless browser on the lane's dev server (4910). Takes the machine's one browser slot (polling every half second,
# as the lane rules ask) under R11_LANE (r11-teach0 by default) and gives it back at the end.
#   scripts/playtest/r11-teach-capture.sh <out-name> <form> [<form> ...]
#   scripts/playtest/r11-teach-capture.sh cap1 keys touch
#   R11_EXTRA="runs: 1, maxRide: 30, smoke: true" scripts/playtest/r11-teach-capture.sh smoke keys   (a quick check)
# Forms: keys (907x510 at DPR 1, CrazyGames' desktop size, High), touch (800x450, CrazyGames' mobile: touch and a
# phone's user agent, Medium). Raw JSON in shots/r11/teach0/<out-name>/<form>.json, frames in .../<out-name>/<form>/.
NAME="$1"; shift
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
OUT="$MAIN/shots/r11/teach0/$NAME/"
BASE="${R11_BASE:-http://127.0.0.1:4910/}"
S="${R11_S:-r11-teach0}"
LANE="${R11_LANE:-r11-teach0}"
SLOTS="$MAIN/shots/r8/slots"
mkdir -p "$OUT"
# The slot script's take, polled every half second (its own sleeps 20 s between tries).
take() {
  local d="$SLOTS/slot1"
  while :; do
    if [ -f "$d/owner" ]; then
      [ "$(cut -d' ' -f1 "$d/owner")" = "$LANE" ] && return 0
      local since; since=$(cut -d' ' -f2 "$d/owner" 2>/dev/null || echo 0)
      [ $(( $(date +%s) - since )) -gt 5400 ] && rm -rf "$d"
    fi
    # (Taken only once the owner file reads back as ours: a give and a take crossing let this lane write into a slot
    # another lane then took, and two browsers stood open for a minute. Never open a browser without reading it back.)
    if mkdir "$d" 2>/dev/null; then
      echo "$LANE $(date +%s)" > "$d/owner" 2>/dev/null
      sleep 0.4
      [ "$(cut -d' ' -f1 "$d/owner" 2>/dev/null)" = "$LANE" ] && return 0
    fi
    sleep 0.5
  done
}
take
# (Read back once more before the browser opens.)
sleep 1
[ "$(cut -d' ' -f1 "$SLOTS/slot1/owner" 2>/dev/null)" = "$LANE" ] || { echo "$(date +%H:%M:%S) lost the slot before opening a browser"; exit 2; }
echo "$(date +%H:%M:%S) took the slot"
for FORM in "$@"; do
  case "$FORM" in
    keys) CFG="$ROOT/.playwright/cg-907-headless.config.json"; TIER=high; TOUCH=false ;;
    touch) CFG="$ROOT/.playwright/cg-800-headless.config.json"; TIER=medium; TOUCH=true ;;
    *) echo "unknown form $FORM"; continue ;;
  esac
  mkdir -p "$OUT/$FORM"
  playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
  # A fresh browser's first loads stall 9 to 13 s: load the origin once before anything is judged.
  playwright-cli -s="$S" goto "${BASE}?debug&save=fresh&tier=$TIER" >/dev/null 2>&1
  sleep 12
  playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.__t11c = { base: '$BASE', out: '$OUT', tag: '$FORM', tier: '$TIER', touch: $TOUCH, ${R11_EXTRA:-} }" >/dev/null 2>&1
  timeout 2700 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r11-teach-capture.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/$FORM.json"
  echo "$(date +%H:%M:%S) $FORM $(head -c 200 "$OUT/$FORM.json")"
  playwright-cli -s="$S" close >/dev/null 2>&1
done
# (R11_KEEP=1: a wrapper that runs several of these in one take gives the slot back itself.)
if [ -z "${R11_KEEP:-}" ]; then
  bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null
  echo "$(date +%H:%M:%S) gave the slot back"
else
  echo "$(date +%H:%M:%S) kept the slot (R11_KEEP)"
fi
