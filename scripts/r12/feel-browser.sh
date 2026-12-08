#!/usr/bin/env bash
# Round 12, milestone 0, the F0 lane's one browser session (scripts/r12/feel-browser.js): the browser slot taken for the
# lane, the feel build's dev server already up on 4930 (started apart, and stopped apart), one headless Chrome, the
# script, the session closed and the slot given back. Raw output under shots/r12/f0/browser/.
#   bash scripts/r12/feel-browser.sh [seconds of sim time a ride] [guard: the save guard alone, to result-guard.json]
set -u
ROOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
WT="$ROOT/.claude/worktrees/r12-f0"
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
OUT="$ROOT/shots/r12/f0/browser"
S=r12-f0
SECS="${1:-20}"
ONLY="${2:-}"
RES="$OUT/result${ONLY:+-$ONLY}.json"
mkdir -p "$OUT"
cd "$WT" || exit 1
curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4930/ | grep -q 200 || { echo "no dev server on 4930"; exit 2; }
echo "== waiting for the browser slot from $(date '+%H:%M:%S')"
bash "$SLOT" who
slot=$(bash "$SLOT" take "$S") || { echo "no browser slot: $slot"; exit 2; }
trap 'playwright-cli -s="$S" close >/dev/null 2>&1; bash "$SLOT" give "$S"; echo "== slot given $(date +%H:%M:%S)"' EXIT
echo "== took $slot $(date '+%H:%M:%S')"
playwright-cli -s="$S" open --config=.playwright/cli-headless.config.json >/dev/null 2>&1
playwright-cli -s="$S" eval "window.__fbCfg = { base: 'http://127.0.0.1:4930/', out: '$OUT/', seconds: $SECS, only: '$ONLY' }" >/dev/null 2>&1
t0=$(date +%s)
timeout 1500 playwright-cli -s="$S" --raw run-code --filename=scripts/r12/feel-browser.js >"$RES" 2>&1
echo "== run-code exit $? in $(($(date +%s) - t0)) s"
head -c 400 "$RES"
echo
