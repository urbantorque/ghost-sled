#!/usr/bin/env bash
# Round 12, R0 (the run's arc): the last browser work in one hold of the slot, because each take waited 20 to 40
# minutes behind four lanes and another project's browser. In turn, one browser at a time:
#   1. runs 1 and 2 of a fresh save on keys at 907x510 (r12-r0-capture.js, `first`), run 2 held on Pinecrest;
#   2. the prototypes' stills from it (r12-r0-stills.mjs), and the phone's list (the desk's moments at 800x450);
#   3. Today and R0 for every moment on the desk (r12-r0-proto.js, cg-907-headless, the same browser);
#   4. the same on a phone held sideways (cg-800-headless, a browser of its own).
# Then the slot is given back. Output as the separate scripts give it (shots/r12/r0/first*, proto*).
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
OUT="$MAIN/shots/r12/r0/"
BASE="${R0_BASE:-http://127.0.0.1:4940/}"
LANE="r12-r0-final"
S="r12-r0-final"
mkdir -p "${OUT}first" "${OUT}proto/keys" "${OUT}proto/touch"
items() {
  node -e "
const fs = require('fs');
const list = JSON.parse(fs.readFileSync('$ROOT/prototypes/r12/lists/$1-r0.json', 'utf8'));
console.log(JSON.stringify(list.map((m) => { const st = JSON.parse(fs.readFileSync('$ROOT/prototypes/r12/stills/' + m.s + '.json', 'utf8')); return { s: m.s, vw: m.vw ?? st.vw, vh: m.vh ?? st.vh }; })));
"
}
bash "$MAIN/scripts/playtest/browser-slot.sh" take "$LANE" >/dev/null || { echo "no slot"; exit 2; }
echo "$(date +%H:%M:%S) took the slot"
playwright-cli -s="$S" open --config="$ROOT/.playwright/cg-907-headless.config.json" >/dev/null 2>&1
playwright-cli -s="$S" goto "${BASE}?debug&save=fresh&tier=high" >/dev/null 2>&1
sleep 12
playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
playwright-cli -s="$S" eval "window.__t11c = { base: '$BASE', out: '$OUT', tag: 'first', tier: 'high', touch: false, save: 'fresh', from: 1, runs: 2, skills: [0.25, 0.2], seed: 5101, every: 1.5, pine: true }" >/dev/null 2>&1
timeout 900 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r12-r0-capture.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "${OUT}first.json"
echo "$(date +%H:%M:%S) first $(head -c 120 "${OUT}first.json")"
node "$ROOT/scripts/playtest/r12-r0-stills.mjs" "${OUT}first.json" keys > "${OUT}first-stills.txt" 2>&1
node -e "
const fs = require('fs');
const keys = JSON.parse(fs.readFileSync('$ROOT/prototypes/r12/lists/keys-r0.json', 'utf8'));
fs.writeFileSync('$ROOT/prototypes/r12/lists/touch-r0.json', JSON.stringify(keys.map((m) => ({ ...m, vw: 800, vh: 450, why: m.why + ' (the desk still, laid out at 800x450)' })), null, 1));
"
playwright-cli -s="$S" goto "${BASE}prototypes/r12/index.html" >/dev/null 2>&1
playwright-cli -s="$S" eval "window.__r0p = { base: '$BASE', out: '${OUT}proto/keys/', form: 'keys', items: $(items keys) }" >/dev/null 2>&1
timeout 600 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r12-r0-proto.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "${OUT}proto-keys.json"
echo "$(date +%H:%M:%S) proto keys $(head -c 120 "${OUT}proto-keys.json")"
playwright-cli -s="$S" close >/dev/null 2>&1
sleep 10
playwright-cli -s="$S" open --config="$ROOT/.playwright/cg-800-headless.config.json" >/dev/null 2>&1
playwright-cli -s="$S" goto "${BASE}prototypes/r12/index.html" >/dev/null 2>&1
sleep 12
playwright-cli -s="$S" eval "window.__r0p = { base: '$BASE', out: '${OUT}proto/touch/', form: 'touch', items: $(items touch) }" >/dev/null 2>&1
timeout 600 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r12-r0-proto.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "${OUT}proto-touch.json"
echo "$(date +%H:%M:%S) proto touch $(head -c 120 "${OUT}proto-touch.json")"
playwright-cli -s="$S" close >/dev/null 2>&1
bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null && echo "$(date +%H:%M:%S) gave the slot back"
