#!/usr/bin/env bash
# Round 12, R0 (the run's arc): the prototypes' frames again, Today and R0 for every moment, on the desk and then on a
# phone held sideways, in one hold of the slot, with a short look between passes. After each pass the script waits up to
# 5 minutes for shots/r12/r0/look-go: "again" shoots the same form once more (after a fix to the stage or its sheet),
# anything else, or no answer, goes on. At most two shots of each form, so the hold stays in minutes.
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
OUT="$MAIN/shots/r12/r0"
BASE="${R0_BASE:-http://127.0.0.1:4940/}"
LANE="r12-r0-look"
S="r12-r0-look"
GO="$OUT/look-go"
items() {
  node -e "
const fs = require('fs');
const list = JSON.parse(fs.readFileSync('$ROOT/prototypes/r12/lists/$1-r0.json', 'utf8'));
console.log(JSON.stringify(list.map((m) => { const st = JSON.parse(fs.readFileSync('$ROOT/prototypes/r12/stills/' + m.s + '.json', 'utf8')); return { s: m.s, vw: m.vw ?? st.vw, vh: m.vh ?? st.vh }; })));
"
}
shoot() {
  playwright-cli -s="$S" goto "${BASE}prototypes/r12/index.html" >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.__r0p = { base: '$BASE', out: '$OUT/proto/$1/', form: '$1', items: $(items "$1") }" >/dev/null 2>&1
  timeout 600 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r12-r0-proto.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/proto-$1.json"
  echo "$(date +%H:%M:%S) proto $1 $(head -c 100 "$OUT/proto-$1.json")"
}
look() {
  rm -f "$GO"
  for _ in $(seq 1 60); do [ -f "$GO" ] && break; sleep 5; done
  local a; a="$(cat "$GO" 2>/dev/null)"; rm -f "$GO"
  [ "$a" = again ]
}
form() {
  playwright-cli -s="$S" open --config="$ROOT/.playwright/$2-headless.config.json" >/dev/null 2>&1
  playwright-cli -s="$S" goto "${BASE}prototypes/r12/index.html" >/dev/null 2>&1
  sleep 12
  shoot "$1"
  look && shoot "$1"
  playwright-cli -s="$S" close >/dev/null 2>&1
}
mkdir -p "$OUT/proto/keys" "$OUT/proto/touch"
bash "$MAIN/scripts/playtest/browser-slot.sh" take "$LANE" >/dev/null || { echo "no slot"; exit 2; }
echo "$(date +%H:%M:%S) took the slot ($LANE)"
form keys cg-907
sleep 10
form touch cg-800
bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null && echo "$(date +%H:%M:%S) gave the slot back ($LANE)"
