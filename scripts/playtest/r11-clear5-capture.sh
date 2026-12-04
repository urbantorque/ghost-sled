#!/usr/bin/env bash
# Round 11, clear5: clear4's capture on this lane's server (4913) and folder (shots/r11/clear5/), its slot under r11-clear5,
# its pilot this lane's copy (r11-clear5-capture.js: run 2 held fixed by R11_EXTRA="chaos2: N, snapIn: '/shots/...json'").
# Round 11, clear4: clear3's capture on this lane's server (4913) and folder (shots/r11/clear4/), its slot under r11-clear4.
# Round 11, clear3: first2's capture on this lane's server (4912) and folder (shots/r11/clear3/), its slot under r11-clear3,
# its pilot this lane's copy (r11-clear3-capture.js).
# Round 11, first2: teach1's capture on this lane's server (4911) and folder (shots/r11/first2/), its slot under r11-first2.
# Round 11, teach1 (T5): runs 1 to 6 of a fresh save as a new player, on the built teaching map, by the teach0 capture
# (r11-teach-capture.js: the game's own bot at a new player's skill, what it has not been told held back), one job per
# form, in one headless browser on the lane's dev server (4910). The browser slot is the shared script's (it reads its
# owner back, and a lane that just gave it waits 15 s), taken under R11_LANE and given back as soon as the browser is
# closed.
#   scripts/playtest/r11-teach1-capture.sh <out-name> <form> [<form> ...]
#   R11_EXTRA="runs: 1, maxRide: 60" scripts/playtest/r11-teach1-capture.sh smoke keys   (a quick look)
# Forms: keys (907x510 at DPR 1, CrazyGames' desktop size, High), touch (800x450, a phone held sideways: touch and a
# phone's user agent, Medium), phone (390x844 upright, touch, Medium). Raw JSON in
# shots/r11/teach1/<out-name>/<form>.json, frames in .../<out-name>/<form>/.
NAME="$1"; shift
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
OUT="$MAIN/shots/r11/clear5/$NAME/"
BASE="${R11_BASE:-http://127.0.0.1:4913/}"
S="${R11_S:-r11-clear5}"
LANE="${R11_LANE:-r11-clear5}"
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
    keys) CFG="$ROOT/.playwright/cg-907-headless.config.json"; TIER=high; TOUCH=false ;;
    touch) CFG="$ROOT/.playwright/cg-800-headless.config.json"; TIER=medium; TOUCH=true ;;
    phone) CFG="$ROOT/.playwright/mobile-headless.config.json"; TIER=medium; TOUCH=true ;;
    *) echo "unknown form $FORM"; continue ;;
  esac
  mkdir -p "$OUT/$FORM"
  playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
  # A fresh browser's first loads stall 9 to 13 s: load the origin once before anything is judged.
  playwright-cli -s="$S" goto "${BASE}?debug&save=fresh&tier=$TIER" >/dev/null 2>&1
  sleep 12
  playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.__t11c = { base: '$BASE', out: '$OUT', tag: '$FORM', tier: '$TIER', touch: $TOUCH, ${R11_EXTRA:-} }" >/dev/null 2>&1
  timeout 2700 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r11-clear5-capture.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/$FORM.json"
  echo "$(date +%H:%M:%S) $FORM $(head -c 200 "$OUT/$FORM.json")"
  playwright-cli -s="$S" close >/dev/null 2>&1
done
# (R11_HELD: a batch that took the slot gives it back itself.)
[ -z "${R11_HELD:-}" ] && bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null && echo "$(date +%H:%M:%S) gave the slot back"
