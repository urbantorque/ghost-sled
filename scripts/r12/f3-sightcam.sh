#!/usr/bin/env bash
# Round 12, f3 (notes/r12-f3.md, "The first gate's place", the critics' p1, p3, p5): the lane's sight sitting
# (scripts/r12/f3-sightcam.js) on the release build served by vite preview on 4934 (started apart and stopped apart).
# Takes the browser slot for the lane and, for each job in turn, opens one headless Chrome (keys 1280x720 or touch
# 390x844, one after the other, never two), rides it, closes its own session (never close-all), and at the end gives
# the slot back. Raw output under shots/r12/f3/sightcam/<job>/.
#   JOBS="keys575 keys110" bash scripts/r12/f3-sightcam.sh
# The jobs: name, input, fixture save, query, and the rest of the options (f3-sightcam.js's header). keys575 and
# touch575 ride 575 m on a build with FIRST_GATE_Z.lanternfall at 575 (charms.ts; 902242f2 on). The follow-up's jobs
# (the arches drawn over the Cloud Sea, e1486c7f) ride the game as built, with no draw-order probe: f-keys575,
# f-touch575 and f-keys110 at 2.5, 2 and 1 s out; f-lip575 over the brow and the dive's lip, where the sheet lies
# behind the arches and then under the lens; f-keys1550 Lanternfall's second gate past the dive; f-gull110 Gullhaven's
# first gate under the beacon's smoke (a see-through layer drawn after the arches); f-gable6 the roof line's card.
# The critics' recheck2 jobs (g-): g-keys575 and g-touch575 at 3, 2 and 1 s out, read before each screenshot (e5);
# g-pack110-low and -high Lanternfall's start pack at its 110 m gate on Low and on High (d4); g-street6 a rider steered
# onto Gablefall's street line (its card, its chip, the roof line passed under: d1, e6); g-roof6 a rider steered along a
# bot's ride on the roofs (f3-cardlab.ts ride 1: no street card, the roof line's four seconds out: d1). The roof path is
# shots/r12/f3/order/gable-paths.json's r1 from 1,000 m.
set -u
ROOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
WT="$ROOT/.claude/worktrees/r12-f3"
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
OUT="$ROOT/shots/r12/f3/sightcam"
# (LANE: the slot's lane and the session's name, one of its own for each sitting.)
S=${LANE:-r12-f3}
cd "$WT" || exit 1
curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4934/ | grep -q 200 || { echo "no preview on 4934"; exit 2; }
job() {
  case "$1" in
    keys575) echo "keys|mid-1|?debug&m=4|order: true" ;;
    keys110) echo "keys|mid-1|?debug&m=4&firstrun|order: true" ;;
    touch575) echo "touch|mid-1|?debug&m=4|order: true" ;;
    gable6) echo "keys|mid-5|?debug&m=7|marks: [['street-in', 1560], ['street', 1600], ['roof', 1712]]" ;;
    oldrun6) echo "keys|mid-5|?debug&m=5|marks: [['glaze-in', 2240], ['glaze', 2275], ['glaze-mid', 2292]]" ;;
    f-keys575) echo "keys|mid-1|?debug&m=4|outs: [2.5, 2, 1]" ;;
    f-touch575) echo "touch|mid-1|?debug&m=4|outs: [2.5, 2, 1]" ;;
    f-keys110) echo "keys|mid-1|?debug&m=4&firstrun|outs: [2.5, 2, 1]" ;;
    f-lip575) echo "keys|mid-1|?debug&m=4|marks: [['brow', 540], ['past', 590], ['lip', 615], ['dive', 645]]" ;;
    f-keys1550) echo "keys|mid-1|?debug&m=4|gate: 1, outs: [2.5, 2, 1]" ;;
    f-gull110) echo "keys|mid-1|?debug&m=6|outs: [2.5, 2, 1]" ;;
    f-gable6) echo "keys|mid-5|?debug&m=7|marks: [['roofcard', 1555], ['street-in', 1580], ['street', 1610], ['roof', 1700]]" ;;
    g-keys575) echo "keys|mid-1|?debug&m=4|outs: [3, 2, 1]" ;;
    g-touch575) echo "touch|mid-1|?debug&m=4|outs: [3, 2, 1]" ;;
    g-pack110-low) echo "keys|mid-1|?debug&m=4&firstrun&tier=low|outs: [2, 1]" ;;
    g-pack110-high) echo "keys|mid-1|?debug&m=4&firstrun&tier=high|outs: [2, 1]" ;;
    g-street6) echo "keys|mid-5|?debug&m=7|pilot: 'street', marks: [['streetcard', 1456], ['chip', 1612], ['chip2', 1632], ['past', 1652], ['roofline', 1712]]" ;;
    g-street6b) echo "keys|mid-5|?debug&m=7|pilot: 'street', marks: [['streetcard', 1456], ['chip', 1606], ['chip2', 1621], ['past', 1652], ['roofline', 1712]]" ;;
    g-roof6) echo "keys|mid-5|?debug&m=7|pilot: 'path', pathZ0: 1000, path: $(node -e "process.stdout.write(JSON.stringify(require('$ROOT/shots/r12/f3/order/gable-paths.json').r1.xs.slice(500, 866)))"), marks: [['streetcard', 1456], ['roofcard', 1572], ['overstreet', 1600], ['roofline', 1712], ['roofchip', 1735]]" ;;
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
