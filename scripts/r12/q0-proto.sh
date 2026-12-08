#!/usr/bin/env bash
# Round 12, the q0 lane (brief items 7 and 8): the prototype pages shot as frames in one take of the browser slot.
# The jobs are a JSON list ({ s, v, arch, file, w, h }) under prototypes/r12/stills/, served by this tree's dev server.
#   bash scripts/r12/q0-proto.sh <jobs.json under prototypes/r12/stills/> <out dir>
JOBS="$1"; OUT="$2"
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
MODS="${MODS:-http://127.0.0.1:4911/}"
LANE="${Q0_LANE:-r12-q0-proto}"
S="r12-q0-proto"
mkdir -p "$OUT"
bash "$MAIN/scripts/playtest/slot-take.sh" "$LANE" 120 >/dev/null || { echo "no slot"; exit 2; }
[ "$(cut -d' ' -f1 "$MAIN/shots/r8/slots/slot1/owner" 2>/dev/null)" = "$LANE" ] || { echo "lost the slot before opening a browser"; exit 2; }
echo "$(date +%H:%M:%S) took the slot"
playwright-cli -s="$S" open --config="$ROOT/.playwright/cg-907-headless.config.json" > "$OUT/open.log" 2>&1 || { sleep 3; playwright-cli -s="$S" open --config="$ROOT/.playwright/cg-907-headless.config.json" >> "$OUT/open.log" 2>&1; }
playwright-cli -s="$S" goto "${MODS}prototypes/r12/stage.html" >/dev/null 2>&1
sleep 8
playwright-cli -s="$S" eval "window.__q0p = { base: '$MODS', out: '${OUT%/}/', jobsUrl: '${MODS}prototypes/r12/stills/$JOBS' }" >/dev/null 2>&1
timeout 900 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/r12/q0-proto-shots.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/shots.json"
echo "$(date +%H:%M:%S) $(head -c 300 "$OUT/shots.json")"
playwright-cli -s="$S" close >/dev/null 2>&1
bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) gave the slot back"
