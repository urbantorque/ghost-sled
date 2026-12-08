#!/usr/bin/env bash
# Round 12, R0 (the run's arc): the prototypes' frames, Today and R0 for each moment, under the browser slot.
#   scripts/playtest/r12-r0-proto.sh keys     the keys stills at 907x510 (cg-907-headless, a desk)
#   scripts/playtest/r12-r0-proto.sh touch    lists/touch-r0.json at 800x450 (cg-800-headless, a phone held sideways);
#                                             a moment may give its own size (vw, vh), as the keys stills laid out
#                                             again at 800x450 do
# Frames and their words in shots/r12/r0/proto/<form>/ and shots/r12/r0/proto-<form>.json.
# R0_ONLY=<pattern> shoots only the moments whose still name matches it (a part pass, after a still's words were
# written again), its words to shots/r12/r0/proto-<form>-part.json.
FORM="${1:-keys}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
OUT="$MAIN/shots/r12/r0/proto/$FORM/"
BASE="${R0_BASE:-http://127.0.0.1:4940/}"
S="r12-r0-proto"
LANE="r12-r0-proto-$FORM"
JSON="$MAIN/shots/r12/r0/proto-$FORM${R0_ONLY:+-part}.json"
CFG="$ROOT/.playwright/cg-907-headless.config.json"
[ "$FORM" = touch ] && CFG="$ROOT/.playwright/cg-800-headless.config.json"
mkdir -p "$OUT"
ITEMS="$(node -e "
const fs = require('fs');
const only = new RegExp('${R0_ONLY:-.}');
const list = JSON.parse(fs.readFileSync('$ROOT/prototypes/r12/lists/$FORM-r0.json', 'utf8')).filter((m) => only.test(m.s));
console.log(JSON.stringify(list.map((m) => { const st = JSON.parse(fs.readFileSync('$ROOT/prototypes/r12/stills/' + m.s + '.json', 'utf8')); return { s: m.s, vw: m.vw ?? st.vw, vh: m.vh ?? st.vh }; })));
")"
bash "$MAIN/scripts/playtest/browser-slot.sh" take "$LANE" >/dev/null || { echo "no slot"; exit 2; }
echo "$(date +%H:%M:%S) took the slot"
playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
playwright-cli -s="$S" goto "${BASE}prototypes/r12/index.html" >/dev/null 2>&1
sleep 12
playwright-cli -s="$S" eval "window.__r0p = { base: '$BASE', out: '$OUT', form: '$FORM', items: $ITEMS }" >/dev/null 2>&1
timeout 600 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r12-r0-proto.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$JSON"
echo "$(date +%H:%M:%S) proto $FORM $(head -c 160 "$JSON")"
playwright-cli -s="$S" close >/dev/null 2>&1
bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null && echo "$(date +%H:%M:%S) gave the slot back"
