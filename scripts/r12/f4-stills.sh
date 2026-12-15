#!/usr/bin/env bash
# Round 12, the f4 lane (notes/r12-f4.md, "The stills"): f3's sight sitting (scripts/r12/f3-sightcam.js, its second
# recheck's g-keys575 and g-touch575: the mid-1 save's run 2, Lanternfall's first gate at 575 m, stills at 3, 2 and 1 s
# out and past the arches) on a release build of this lane's served by vite preview on PORT (started apart, stopped
# apart), on each tier, and over the brow and the dive's lip (f3's f-lip575), where the sheet lies behind the arches,
# then under the lens. Takes the browser slot for the lane, opens one headless Chrome per job (keys 1280x720 or touch
# 390x844, one after the other, never two), closes its own session (never close-all), and at the end gives the slot
# back. Raw output under the main checkout's shots/r12/f4/stills/<job>/.
#   JOBS="low-keys575 low-touch575" PORT=4937 bash scripts/r12/f4-stills.sh
set -u
ROOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
HERE="$(cd "$(dirname "$0")" && pwd)"
WT="$(cd "$HERE/../.." && pwd)"
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
OUT="${OUT:-$ROOT/shots/r12/f4/stills}"
PORT="${PORT:-4937}"
S=${LANE:-r12-f4}
cd "$WT" || exit 1
curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/" | grep -q 200 || { echo "no preview on $PORT"; exit 2; }
job() {
  case "$1" in
    low-keys575) echo "keys|mid-1|?debug&m=4&tier=low|outs: [3, 2, 1]" ;;
    low-touch575) echo "touch|mid-1|?debug&m=4&tier=low|outs: [3, 2, 1]" ;;
    medium-keys575) echo "keys|mid-1|?debug&m=4&tier=medium|outs: [3, 2, 1]" ;;
    medium-touch575) echo "touch|mid-1|?debug&m=4&tier=medium|outs: [3, 2, 1]" ;;
    high-keys575) echo "keys|mid-1|?debug&m=4&tier=high|outs: [3, 2, 1]" ;;
    high-touch575) echo "touch|mid-1|?debug&m=4&tier=high|outs: [3, 2, 1]" ;;
    low-lip575) echo "keys|mid-1|?debug&m=4&tier=low|marks: [['brow', 540], ['past', 590], ['lip', 615], ['dive', 645]]" ;;
    high-lip575) echo "keys|mid-1|?debug&m=4&tier=high|marks: [['brow', 540], ['past', 590], ['lip', 615], ['dive', 645]]" ;;
    # (The critic's f1: the first gate at 110 m on Pinecrest and Gablefall at Low, where the arches sort against the
    # halos, rings and smoke of the same order by where they stand.)
    low-keys-pine) echo "keys|mid-1|?debug&m=0&tier=low|outs: [3, 2, 1]" ;;
    low-keys-gable) echo "keys|mid-1|?debug&m=7&tier=low|outs: [3, 2, 1]" ;;
    *) echo "" ;;
  esac
}
saver() { powershell.exe -NoProfile -NonInteractive -Command "if (@(Get-CimInstance Win32_Process -Filter \"Name like '%.scr'\").Count) { 'screensaver playing' } else { 'no screensaver' }" 2>/dev/null | tr -d '\r'; }
echo "== waiting for the browser slot from $(date '+%H:%M:%S')"
bash "$SLOT" who
slot=$(bash "$SLOT" take "$S" | tail -1)
case "$slot" in slot1|slot2) ;; *) echo "no browser slot: $slot"; exit 2 ;; esac
trap 'playwright-cli -s="$S" close >/dev/null 2>&1; bash "$SLOT" give "$S"; echo "== slot given $(date +%H:%M:%S)"' EXIT
echo "== took $slot $(date '+%H:%M:%S'); $(saver)"
for name in ${JOBS:-low-keys575}; do
  spec=$(job "$name")
  [ -z "$spec" ] && { echo "== no job $name"; continue; }
  IFS='|' read -r input fixture query rest <<<"$spec"
  mkdir -p "$OUT/$name"
  cfg=$ROOT/.playwright/cli-headless.config.json
  [ "$input" = touch ] && cfg=$ROOT/.playwright/mobile-headless.config.json
  SAVE=$(node -e "process.stdout.write(JSON.stringify(require('./scripts/playtest/fixtures/$fixture.json').save))")
  playwright-cli -s="$S" open --config="$cfg" >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.__f3Cfg = { base: 'http://127.0.0.1:$PORT/', out: '$OUT/$name/', mode: '$name', input: '$input', query: '$query', save: $SAVE, $rest }" >/dev/null 2>&1
  t0=$(date +%s)
  timeout 600 playwright-cli -s="$S" --raw run-code --filename=scripts/r12/f3-sightcam.js >"$OUT/$name/result.json" 2>&1
  echo "== $name: run-code exit $? in $(($(date +%s) - t0)) s"
  node scripts/r12/f3-clean.mjs "$OUT/$name/result.json"
  head -c 300 "$OUT/$name/result.json"
  echo
  playwright-cli -s="$S" close >/dev/null 2>&1
  sleep 10
done
