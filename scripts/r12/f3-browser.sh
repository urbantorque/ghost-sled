#!/usr/bin/env bash
# Round 12, f3 (notes/r12-f3.md, "The start with a moved gate"): the lane's one browser sitting (scripts/r12/f3-browser.js)
# on the release build served by vite preview on 4934 (started apart and stopped apart). Takes the browser slot for the
# lane, opens one headless Chrome by keys (1280x720) and then one by touch (390x844, one after the other, never two),
# closes its own session each time (never close-all), and gives the slot back. Raw output under shots/r12/f3/browser/.
#   bash scripts/r12/f3-browser.sh
set -u
ROOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
WT="$ROOT/.claude/worktrees/r12-f3"
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
OUT="$ROOT/shots/r12/f3/browser"
S=r12-f3
mkdir -p "$OUT/keys" "$OUT/touch"
cd "$WT" || exit 1
curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4934/ | grep -q 200 || { echo "no preview on 4934"; exit 2; }
SAVE=$(node -e "process.stdout.write(JSON.stringify(require('./scripts/playtest/fixtures/mid-1.json').save))")
echo "== waiting for the browser slot from $(date '+%H:%M:%S')"
bash "$SLOT" who
slot=$(bash "$SLOT" take "$S" | tail -1)
case "$slot" in slot1) ;; *) echo "no browser slot: $slot"; exit 2 ;; esac
trap 'playwright-cli -s="$S" close >/dev/null 2>&1; bash "$SLOT" give "$S"; echo "== slot given $(date +%H:%M:%S)"' EXIT
echo "== took $slot $(date '+%H:%M:%S')"
for mode in keys touch; do
  cfg=.playwright/cli-headless.config.json
  [ "$mode" = touch ] && cfg=.playwright/mobile-headless.config.json
  playwright-cli -s="$S" open --config="$cfg" >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.__f3Cfg = { base: 'http://127.0.0.1:4934/', out: '$OUT/$mode/', mode: '$mode', save: $SAVE }" >/dev/null 2>&1
  t0=$(date +%s)
  timeout 600 playwright-cli -s="$S" --raw run-code --filename=scripts/r12/f3-browser.js >"$OUT/$mode/result.json" 2>&1
  echo "== $mode: run-code exit $? in $(($(date +%s) - t0)) s"
  node scripts/r12/f3-clean.mjs "$OUT/$mode/result.json"
  head -c 400 "$OUT/$mode/result.json"
  echo
  playwright-cli -s="$S" close >/dev/null 2>&1
  sleep 10
done
