#!/usr/bin/env bash
# Round 11, teach1: "How to ride" from the pause card and Settings, on a desk (907x510), a phone held sideways
# (800x450, touch) and a phone held upright (390x844, touch), in one headless browser through the shared slot.
#   scripts/playtest/r11-teach1-look.sh <out-name> [desk] [touch] [phone]
NAME="$1"; shift
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
OUT="$MAIN/shots/r11/teach1/$NAME/"
BASE="${R11_BASE:-http://127.0.0.1:4910/}"
S="${R11_S:-r11-teach1}"
LANE="${R11_LANE:-r11-teach1}"
mkdir -p "$OUT"
# (The shared take tries every 20 s and other lanes won every turn: it is asked every half second, as the lane rules
# ask, each ask cut off once its first try is done. It still reads its owner back and waits 15 s after a give.)
if [ -z "${R11_HELD:-}" ]; then
# (Watched every half second; the shared take is asked only once the slot stands empty, and given its first try whole.)
until [ "$(cut -d" " -f1 "$MAIN/shots/r8/slots/slot1/owner" 2>/dev/null)" = "$LANE" ] || { [ ! -d "$MAIN/shots/r8/slots/slot1" ] && timeout 20 bash "$MAIN/scripts/playtest/browser-slot.sh" take "$LANE" >/dev/null 2>&1; }; do sleep 0.5; done
[ "$(cut -d" " -f1 "$MAIN/shots/r8/slots/slot1/owner" 2>/dev/null)" = "$LANE" ] || { echo "lost the slot before opening a browser"; exit 2; }
fi
echo "$(date +%H:%M:%S) took the slot"
for FORM in "$@"; do
  case "$FORM" in
    desk) CFG="$ROOT/.playwright/cg-907-headless.config.json"; TOUCH=false ;;
    touch) CFG="$ROOT/.playwright/cg-800-headless.config.json"; TOUCH=true ;;
    phone) CFG="$ROOT/.playwright/mobile-headless.config.json"; TOUCH=true ;;
    *) continue ;;
  esac
  playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
  playwright-cli -s="$S" goto "${BASE}?debug&save=mid-5&tier=medium" >/dev/null 2>&1
  sleep 12
  playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.__t11l = { base: '$BASE', out: '$OUT', tag: '$FORM', touch: $TOUCH, ${R11_EXTRA:-} }" >/dev/null 2>&1
  timeout 600 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r11-teach1-look.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/$FORM.json"
  echo "$(date +%H:%M:%S) $FORM $(head -c 300 "$OUT/$FORM.json")"
  playwright-cli -s="$S" close >/dev/null 2>&1
done
# (R11_HELD: a batch that took the slot gives it back itself.)
[ -z "${R11_HELD:-}" ] && bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null && echo "$(date +%H:%M:%S) gave the slot back"
