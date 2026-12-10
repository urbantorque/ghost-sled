#!/usr/bin/env bash
# Round 12, f2 (notes/r12-f2.md): the lane's one browser session (scripts/r12/f2-browser.js). The dev server on 4932 is
# started apart and stopped apart; this takes the browser slot for the lane, opens one headless Chrome, runs the script,
# closes its own session (never close-all) and gives the slot back. Raw output under shots/r12/f2/browser/.
#   bash scripts/r12/f2-browser.sh [seconds the bot rides run 2]
set -u
ROOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
WT="$ROOT/.claude/worktrees/r12-f2"
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
OUT="$ROOT/shots/r12/f2/browser"
S=r12-f2
SECS="${1:-170}"
mkdir -p "$OUT"
cd "$WT" || exit 1
curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4932/ | grep -q 200 || { echo "no dev server on 4932"; exit 2; }
echo "== waiting for the browser slot from $(date '+%H:%M:%S')"
bash "$SLOT" who
slot=$(bash "$SLOT" take "$S") || { echo "no browser slot: $slot"; exit 2; }
trap 'playwright-cli -s="$S" close >/dev/null 2>&1; bash "$SLOT" give "$S"; echo "== slot given $(date +%H:%M:%S)"' EXIT
echo "== took $slot $(date '+%H:%M:%S')"
playwright-cli -s="$S" open --config=.playwright/cli-headless.config.json >/dev/null 2>&1
playwright-cli -s="$S" eval "window.__f2Cfg = { base: 'http://127.0.0.1:4932/', out: '$OUT/', secs: $SECS }" >/dev/null 2>&1
t0=$(date +%s)
timeout 1500 playwright-cli -s="$S" --raw run-code --filename=scripts/r12/f2-browser.js >"$OUT/result.json" 2>&1
echo "== run-code exit $? in $(($(date +%s) - t0)) s"
head -c 600 "$OUT/result.json"
echo
