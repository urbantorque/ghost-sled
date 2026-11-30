#!/usr/bin/env bash
# Round 11, teach0: shoot the prototype pages of a list (r11-teach-protoshots.js), keys at 907x510 and touch at 800x450,
# in one headless browser at a time on the lane's dev server (4910), the slot taken (polled every half second) and
# given back at the end.
#   scripts/playtest/r11-teach-protoshots.sh <out-name> keys=<list> touch=<list>
#   scripts/playtest/r11-teach-protoshots.sh proto1 keys=prototypes/r11/lists/keys.json touch=prototypes/r11/lists/touch.json
# Frames in shots/r11/teach0/<out-name>/<form>/, the words in .../<out-name>/<form>.json.
NAME="$1"; shift
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
OUT="$MAIN/shots/r11/teach0/$NAME/"
BASE="${R11_BASE:-http://127.0.0.1:4910/}"
S="${R11_S:-r11-teach0}"
LANE="${R11_LANE:-r11-teach0}"
SLOTS="$MAIN/shots/r8/slots"
mkdir -p "$OUT"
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
for job in "$@"; do
  FORM="${job%%=*}"; LIST="${job#*=}"
  case "$FORM" in
    keys) CFG="$ROOT/.playwright/cg-907-headless.config.json" ;;
    touch) CFG="$ROOT/.playwright/cg-800-headless.config.json" ;;
    *) echo "unknown form $FORM"; continue ;;
  esac
  mkdir -p "$OUT/$FORM"
  playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
  playwright-cli -s="$S" goto "${BASE}prototypes/r11/index.html" >/dev/null 2>&1
  sleep 8
  playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.__t11p = { base: '$BASE', list: '$LIST', out: '$OUT$FORM/', ${R11_EXTRA:-} }" >/dev/null 2>&1
  timeout 1200 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r11-teach-protoshots.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/$FORM.json"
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
