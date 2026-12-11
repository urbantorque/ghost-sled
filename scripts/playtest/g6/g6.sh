#!/usr/bin/env bash
# Round 12, the g1 lane: G6's yardstick, step 2 of 3 (notes/r12-g1.md, "G6's yardstick"). Pages of two release builds
# in turn, in one headless browser taken through the browser slot, each page g6.js: a first visit at the Low a player
# reaches, the CPU throttled 6x, a frame's script and GPU over the same stretch of run. The order is ABBA on each
# mountain, round after round, so the machine's drift falls on both sides alike. g6-digest.mjs reads the folder.
#   bash scripts/playtest/g6/g6.sh <dist-a> <dist-b> <out-dir> [mountains] [rounds] [lane] [port]
#     dist-a, dist-b  two builds from g6-build.sh (a: the base, b: the commit measured)
#     mountains       a comma list of indexes into the title's order (0 Pinecrest, 1 Frostfang, 2 Ember Ridge, 3 Sakura,
#                     4 Lanternfall, 5 the Old Run, 6 Gullhaven, 7 Gablefall), default 0,1,5
#     rounds          ABBA rounds a mountain, default 2 (four pages a side over two rounds)
#     lane            the browser slot's name, default r12-g6-shots; the browser session is r12-g6
#     port            the server's, default 4922 (the g1 lane's; take your lane's own)
#   G6_EXTRA='{ tier: "forced", seconds: 20 }' adds g6.js settings to every page.
#   G6_PAGE_S=<s>: a page's time limit (300, or 1,200 for `mode: 'session'`).
#   G6_FLAT=1: no server of its own; both sides are the page already served at the port (a dev server, or one build),
#   told apart by G6_EXTRA's tierA/tierB or qa/qb (dist-a and dist-b are then only names).
# Every page's state as it starts and ends goes to <out>/state.log (the slots, the CPU, the battery, other browsers).
set -u
A="${1:?usage: g6.sh <dist-a> <dist-b> <out-dir> [mountains] [rounds] [lane] [port]}"
B="${2:?}"
OUT="${3:?}"
MS="${4:-0,1,5}"
ROUNDS="${5:-2}"
LANE="${6:-r12-g6-shots}"
PORT="${7:-4922}"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
SLOT="$MAIN/scripts/playtest/browser-slot.sh"
CONF="$MAIN/.playwright/cli-headless.config.json"
S="${G6_SESSION:-r12-g6}"
BASE="http://127.0.0.1:$PORT/"
mkdir -p "$OUT"
log() { echo "$(date +%H:%M:%S) $*" | tee -a "$OUT/batch.log"; }
FLAT="${G6_FLAT:-0}"
# (A page's limit: 300 s holds a cruise or a whole run at 30 m/s; a session, its title and three runs at 6x, takes
# longer, so it gets 1,200. G6_PAGE_S overrides both.)
PAGE_S=300
[[ "${G6_EXTRA:-}" == *session* ]] && PAGE_S=1200
PAGE_S="${G6_PAGE_S:-$PAGE_S}"
SERVER=""
# (DECISIONS 456: armed before the server and the take, so any end, a kill included, closes the browser, gives the slot
# back and stops the server. A give of a slot this lane does not hold does nothing.)
done_() {
  playwright-cli -s="$S" close >/dev/null 2>&1
  bash "$SLOT" give "$LANE" >/dev/null
  [ -n "$SERVER" ] && kill "$SERVER" 2>/dev/null
  log "browser closed, slot given back, server stopped"
}
trap done_ EXIT
trap 'exit 143' TERM INT HUP
if [ "$FLAT" != 1 ]; then
  node "$HERE/g6-serve.mjs" "$PORT" "$A" "$B" > "$OUT/serve.log" 2>&1 &
  SERVER=$!
  sleep 1
  kill -0 "$SERVER" 2>/dev/null || { log "the server did not start (port $PORT taken?)"; exit 1; }
fi
log "waiting for the browser slot as $LANE"
bash "$SLOT" take "$LANE" >/dev/null
st=$?
if [ "$st" != 0 ]; then
  log "no browser slot (exit $st): stopping"
  exit 3
fi
log "slot taken"
state() { bash "$MAIN/scripts/playtest/g0/state.sh" 2>/dev/null || date '+%F %T'; }
playwright-cli -s="$S" open --config="$CONF" >/dev/null 2>&1
# (A fresh browser's first loads wait 9 to 13 s: both builds warmed before anything is timed.)
for side in a b; do
  if [ "$FLAT" = 1 ]; then w="${BASE}?platform=mock"; else w="${BASE}${side}/?platform=mock"; fi
  playwright-cli -s="$S" goto "$w" >/dev/null 2>&1
  sleep 12
done
playwright-cli -s="$S" goto "about:blank" >/dev/null 2>&1
run_page() {
  local name="$1" side="$2" m="$3"
  [ -f "$OUT/STOP" ] && { log "STOP file: stopping"; exit 0; }
  echo "$name | start | $(state)" >> "$OUT/state.log"
  local b64
  b64=$(node -e "process.stdout.write(Buffer.from(JSON.stringify(Object.assign({ base: process.argv[1], name: process.argv[2], side: process.argv[3], m: Number(process.argv[4]), flat: process.env.G6_FLAT === '1' }, eval('(' + (process.env.G6_EXTRA || '{}') + ')')))).toString('base64'))" "$BASE" "$name" "$side" "$m")
  playwright-cli -s="$S" eval "window.__g6Cfg = JSON.parse(atob('$b64'))" >/dev/null 2>&1
  (cd "$ROOT" && timeout "$PAGE_S" playwright-cli -s="$S" --raw run-code --filename=scripts/playtest/g6/g6.js) > "$OUT/$name.json" 2>&1
  local st=$?
  [ "$st" = 124 ] && log "$name: killed at its $PAGE_S s limit (G6_PAGE_S)"
  echo "$name | end | $(state)" >> "$OUT/state.log"
  log "$name $(node -e "try { const t = require('fs').readFileSync(process.argv[1], 'utf8'); const i = t.indexOf('{\"'); const k = t.indexOf('\"{'); const j = k >= 0 && (i < 0 || k < i) ? JSON.parse(JSON.parse(t.slice(k, t.lastIndexOf('\"') + 1))) : JSON.parse(t.slice(i, t.lastIndexOf('}') + 1)); console.log(j.meta.tier, j.meta.mountain, 'script', j.script1x && j.script1x.p50, 'gpu', j.gpu && j.gpu.p50, 'fps', j.fps, 'errors', j.errors.length); } catch (e) { console.log('unreadable'); }" "$OUT/$name.json")"
}
IFS=',' read -r -a list <<< "$MS"
for r in $(seq 1 "$ROUNDS"); do
  for m in "${list[@]}"; do
    run_page "m$m-r$r-1a" a "$m"
    run_page "m$m-r$r-2b" b "$m"
    run_page "m$m-r$r-3b" b "$m"
    run_page "m$m-r$r-4a" a "$m"
  done
done
log "done: node scripts/playtest/g6/g6-digest.mjs $OUT"
