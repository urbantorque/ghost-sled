#!/usr/bin/env bash
# Round 11, clear5: clear4's lens probe under this lane's name and folder.
# Round 11, clear4: the opening-shot probe (r11-clear4-lens.js) in one headless browser on this lane's server, keys form
# (907 x 510, High), under the browser slot (R11_HELD: a batch holds it). Raw JSON and frames in shots/r11/clear5/<name>/.
#   scripts/playtest/r11-clear5-lens.sh <name>
NAME="${1:-lens}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
OUT="$MAIN/shots/r11/clear5/$NAME/"
BASE="${R11_BASE:-http://127.0.0.1:4913/}"
S="${R11_S:-r11-clear5}"
LANE="${R11_LANE:-r11-clear5-lens}"
mkdir -p "$OUT"
if [ -z "${R11_HELD:-}" ]; then
  bash "$MAIN/scripts/playtest/slot-take.sh" "$LANE" 240 >/dev/null
  [ "$(cut -d" " -f1 "$MAIN/shots/r8/slots/slot1/owner" 2>/dev/null)" = "$LANE" ] || { echo "lost the slot before opening a browser"; exit 2; }
fi
echo "$(date +%H:%M:%S) took the slot"
playwright-cli -s="$S" open --config="$ROOT/.playwright/cg-907-headless.config.json" >/dev/null 2>&1
playwright-cli -s="$S" goto "${BASE}?debug&save=fresh&tier=high" >/dev/null 2>&1
sleep 12
playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
playwright-cli -s="$S" eval "window.__lens = { base: '$BASE', out: '$OUT', tag: 'keys', tier: 'high' }" >/dev/null 2>&1
timeout 600 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r11-clear5-lens.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/keys.json"
echo "$(date +%H:%M:%S) $(head -c 300 "$OUT/keys.json")"
playwright-cli -s="$S" close >/dev/null 2>&1
[ -z "${R11_HELD:-}" ] && bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null && echo "$(date +%H:%M:%S) gave the slot back"
