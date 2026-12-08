#!/usr/bin/env bash
# Round 12, R0 (the run's arc): one browser batch for the walk, on this lane's dev server (4940), headless at 907x510 by
# keys (cg-907-headless), under its own slot name. It takes the browser slot (waiting as long as it takes), opens one
# browser, warms the origin (a fresh browser's first loads stall 9 to 13 s), runs the job, closes the browser and gives
# the slot back.
#   scripts/playtest/r12-r0-capture.sh starts            titles and first seconds: fresh, novice-1, mid-2, novice-5, mid-50
#   scripts/playtest/r12-r0-capture.sh walk              runs 6 to 10 from novice-5, ridden by the bot at a new player's skill
#   scripts/playtest/r12-r0-capture.sh fifty             run 51 from mid-50, ridden by the bot at a middling skill
# Raw JSON in shots/r12/r0/<job>.json, frames in shots/r12/r0/<job>/.
JOB="$1"
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
OUT="$MAIN/shots/r12/r0/"
BASE="${R0_BASE:-http://127.0.0.1:4940/}"
S="r12-r0-shots"
LANE="r12-r0-shots"
CFG="$ROOT/.playwright/cg-907-headless.config.json"
mkdir -p "$OUT$JOB"
bash "$MAIN/scripts/playtest/browser-slot.sh" take "$LANE" >/dev/null || { echo "no slot"; exit 2; }
echo "$(date +%H:%M:%S) took the slot"
playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
playwright-cli -s="$S" goto "${BASE}?debug&save=fresh&tier=high" >/dev/null 2>&1
sleep 12
playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
case "$JOB" in
  starts)
    playwright-cli -s="$S" eval "window.__r0s = { base: '$BASE', out: '$OUT$JOB/', saves: ['fresh', 'novice-1', 'mid-2', 'novice-5', 'mid-50'] }" >/dev/null 2>&1
    timeout 900 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r12-r0-starts.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT$JOB.json" ;;
  walk)
    playwright-cli -s="$S" eval "window.__t11c = { base: '$BASE', out: '$OUT', tag: '$JOB', tier: 'high', touch: false, save: 'novice-5', from: 6, runs: 5, skills: [0.25, 0.25, 0.3, 0.3, 0.3], seed: 5206, every: 1.5 }" >/dev/null 2>&1
    timeout 1500 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r12-r0-capture.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT$JOB.json" ;;
  fifty)
    playwright-cli -s="$S" eval "window.__t11c = { base: '$BASE', out: '$OUT', tag: '$JOB', tier: 'high', touch: false, save: 'mid-50', from: 51, runs: 1, skills: [0.5], seed: 5251, every: 1.5 }" >/dev/null 2>&1
    timeout 600 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r12-r0-capture.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT$JOB.json" ;;
  *) echo "unknown job $JOB" ;;
esac
echo "$(date +%H:%M:%S) $JOB $(head -c 160 "$OUT$JOB.json")"
playwright-cli -s="$S" close >/dev/null 2>&1
bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null && echo "$(date +%H:%M:%S) gave the slot back"
