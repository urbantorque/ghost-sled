#!/usr/bin/env bash
# Round 12, f3 (notes/r12-f3.md, "The first gate's place", the critics' p1, p3, p5): the lane's sight sitting
# (scripts/r12/f3-sightcam.js) on the release build served by vite preview on 4934 (started apart and stopped apart).
# Takes the browser slot for the lane and, for each job in turn, opens one headless Chrome (keys 1280x720 or touch
# 390x844, one after the other, never two), rides it, closes its own session (never close-all), and at the end gives
# the slot back. Raw output under shots/r12/f3/sightcam/<job>/.
#   JOBS="keys575 keys110" bash scripts/r12/f3-sightcam.sh
# The jobs: name, input, fixture save, query, and the rest of the options (f3-sightcam.js's header). keys575 and
# touch575 need a build with FIRST_GATE_Z.lanternfall at 575 (charms.ts): ridden on 13 December from one built at the
# lane's working state before that entry came out; on a build without it they ride the gate at 110 m.
set -u
ROOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
WT="$ROOT/.claude/worktrees/r12-f3"
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
OUT="$ROOT/shots/r12/f3/sightcam"
S=r12-f3
cd "$WT" || exit 1
curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4934/ | grep -q 200 || { echo "no preview on 4934"; exit 2; }
job() {
  case "$1" in
    keys575) echo "keys|mid-1|?debug&m=4|order: true" ;;
    keys110) echo "keys|mid-1|?debug&m=4&firstrun|order: true" ;;
    touch575) echo "touch|mid-1|?debug&m=4|order: true" ;;
    gable6) echo "keys|mid-5|?debug&m=7|marks: [['street-in', 1560], ['street', 1600], ['roof', 1712]]" ;;
    oldrun6) echo "keys|mid-5|?debug&m=5|marks: [['glaze-in', 2240], ['glaze', 2275], ['glaze-mid', 2292]]" ;;
    *) echo "" ;;
  esac
}
echo "== waiting for the browser slot from $(date '+%H:%M:%S')"
bash "$SLOT" who
slot=$(bash "$SLOT" take "$S" | tail -1)
case "$slot" in slot1) ;; *) echo "no browser slot: $slot"; exit 2 ;; esac
trap 'playwright-cli -s="$S" close >/dev/null 2>&1; bash "$SLOT" give "$S"; echo "== slot given $(date +%H:%M:%S)"' EXIT
echo "== took $slot $(date '+%H:%M:%S')"
for name in ${JOBS:-keys575}; do
  spec=$(job "$name")
  [ -z "$spec" ] && { echo "== no job $name"; continue; }
  IFS='|' read -r input fixture query rest <<<"$spec"
  mkdir -p "$OUT/$name"
  cfg=.playwright/cli-headless.config.json
  [ "$input" = touch ] && cfg=.playwright/mobile-headless.config.json
  SAVE=$(node -e "process.stdout.write(JSON.stringify(require('./scripts/playtest/fixtures/$fixture.json').save))")
  playwright-cli -s="$S" open --config="$cfg" >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.__f3Cfg = { base: 'http://127.0.0.1:4934/', out: '$OUT/$name/', mode: '$name', input: '$input', query: '$query', save: $SAVE, $rest }" >/dev/null 2>&1
  t0=$(date +%s)
  timeout 600 playwright-cli -s="$S" --raw run-code --filename=scripts/r12/f3-sightcam.js >"$OUT/$name/result.json" 2>&1
  echo "== $name: run-code exit $? in $(($(date +%s) - t0)) s"
  node scripts/r12/f3-clean.mjs "$OUT/$name/result.json"
  head -c 300 "$OUT/$name/result.json"
  echo
  playwright-cli -s="$S" close >/dev/null 2>&1
  sleep 10
done
