#!/usr/bin/env bash
# Round 12, R0 (the run's arc): the touch batch for the prototypes' 800x450 stills, as r12-r0-capture.sh does the keys
# batches (one browser, its own slot name, the origin warmed, closed and the slot given back). Four runs from mid-2 on a
# touch screen held sideways (cg-800-headless), ridden by the bot below a new player's skill, so the runs land in the
# pack (where a finish can be close) and under the best (a worse run's verdict). A duel's rider is the goal of the first.
# With `first`: runs 1 and 2 from a fresh save on keys at 907x510 (cg-907-headless): the first run's start, and a
# second run on Pinecrest again (`pine`: if run 1 opens a mountain, Home, then Ride), so its verdict has a last run to
# be held to.
# Raw JSON in shots/r12/r0/<job>.json (touch or first), frames in shots/r12/r0/<job>/.
JOB="${1:-touch}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
OUT="$MAIN/shots/r12/r0/"
BASE="${R0_BASE:-http://127.0.0.1:4940/}"
S="r12-r0-$JOB"
LANE="r12-r0-$JOB"
CFG="$ROOT/.playwright/cg-800-headless.config.json"
[ "$JOB" = first ] && CFG="$ROOT/.playwright/cg-907-headless.config.json"
mkdir -p "${OUT}$JOB"
bash "$MAIN/scripts/playtest/browser-slot.sh" take "$LANE" >/dev/null || { echo "no slot"; exit 2; }
echo "$(date +%H:%M:%S) took the slot"
playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
playwright-cli -s="$S" goto "${BASE}?debug&save=fresh&tier=high" >/dev/null 2>&1
sleep 12
playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
if [ "$JOB" = first ]; then
  playwright-cli -s="$S" eval "window.__t11c = { base: '$BASE', out: '$OUT', tag: 'first', tier: 'high', touch: false, save: 'fresh', from: 1, runs: 2, skills: [0.25, 0.2], seed: 5101, every: 1.5, pine: true }" >/dev/null 2>&1
else
  playwright-cli -s="$S" eval "window.__t11c = { base: '$BASE', out: '$OUT', tag: 'touch', tier: 'high', touch: true, save: 'mid-2', from: 3, runs: 4, skills: [0.12, 0.12, 0.15, 0.15], seed: 5303, every: 1.5 }" >/dev/null 2>&1
fi
timeout 1500 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r12-r0-capture.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "${OUT}$JOB.json"
echo "$(date +%H:%M:%S) $JOB $(head -c 160 "${OUT}$JOB.json")"
playwright-cli -s="$S" close >/dev/null 2>&1
bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null && echo "$(date +%H:%M:%S) gave the slot back"
