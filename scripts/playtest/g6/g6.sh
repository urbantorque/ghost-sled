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
#     lane            the browser slot's name, default r12-g6-shots; the browser session takes the lane's name too
#     port            the server's, default 4922 (the g1 lane's; take your lane's own)
#   G6_SESSION=<name>: the browser session, the lane's name by default (until the recheck every lane's was r12-g6, and a
#   second g6.sh's exit could close the first one's live browser).
#   G6_EXTRA='{ tier: "forced", seconds: 20 }' adds g6.js settings to every page.
#   G6_PAGE_S=<s>: a page's time limit (300, or 1,200 for `mode: 'session'`).
#   G6_FLAT=1: no server of its own; both sides are the page already served at the port (a dev server, or one build),
#   told apart by G6_EXTRA's tierA/tierB or qa/qb (dist-a and dist-b are then only names).
#   G6_R0=<n>: the rounds are numbered from n + 1 (default 0), so a second batch into the same folder adds blocks.
#   G6_GUARD=0: no machine guard (round 12, the m2 lane). By default, before each page scripts/r12/m2-guard.ps1 asks
#   the machine: on battery, Dota 2 or a second live Playwright browser wait up to G6_GUARD_S s (300) and then stop the
#   batch (exit 4); a CPU over G6_MAXCPU % (50) waits up to 120 s, then the page runs and its state line says so.
#   G6_BUSY_GO=0 (round 12, the m2b lane): a busy CPU is waited on as the others are, up to G6_GUARD_S s, and then
#   stops the batch; no page runs beside a load.
# Every page's state as it starts and ends goes to <out>/state.log (the slots, the CPU, the battery, other browsers).
# (After the critics' recheck: it goes on only when the take prints the slot it took (`slot1`), never on the take's exit
# code alone, which a take killed under Git Bash gives as 0; and it closes its browser session only after a take it won,
# so a script that stops before its take (its port taken, no slot) touches no browser. A TERM, INT or HUP that reaches it
# while it waits on its take is acted on only when the take returns: bash runs a trap after the command it waits on.)
set -u
A="${1:?usage: g6.sh <dist-a> <dist-b> <out-dir> [mountains] [rounds] [lane] [port]}"
B="${2:?}"
OUT="${3:?}"
MS="${4:-0,1,5}"
R0="${G6_R0:-0}"
ROUNDS="${5:-2}"
LANE="${6:-r12-g6-shots}"
PORT="${7:-4922}"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
SLOT="$MAIN/scripts/playtest/browser-slot.sh"
CONF="$MAIN/.playwright/cli-headless.config.json"
S="${G6_SESSION:-$LANE}"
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
HELD=0
done_() {
  [ "$HELD" = 1 ] && playwright-cli -s="$S" close >/dev/null 2>&1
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
got=$(bash "$SLOT" take "$LANE")
if [[ "$got" != slot* ]]; then
  log "no browser slot (the take said: $got): stopping"
  exit 3
fi
HELD=1
log "slot taken ($got)"
state() { bash "$MAIN/scripts/playtest/g0/state.sh" 2>/dev/null || date '+%F %T'; }
# (Round 12, the m2b lane: whether the owner's screensaver, a video on the GPU, is playing, on every state line.)
saver() { powershell.exe -NoProfile -NonInteractive -Command "if (@(Get-CimInstance Win32_Process -Filter \"Name like '%.scr'\").Count) { 'screensaver playing' } else { 'no screensaver' }" 2>/dev/null | tr -d '\r'; }
GUARD_PS="$(cygpath -w "$ROOT/scripts/r12/m2-guard.ps1" 2>/dev/null)"
guard() { [ -f "$ROOT/scripts/r12/m2-guard.ps1" ] || { echo "ok | no guard script"; return; }; powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$GUARD_PS" -MaxBrowsers 1 -MaxCpu "${G6_MAXCPU:-50}" 2>/dev/null | tr -d '\r'; }
# (Round 12, the m2 lane: a page waits for a fit machine. GW holds the last word, for the page's state line.)
GW=""
guard_wait() {
  [ "${G6_GUARD:-1}" = 0 ] && { GW="unguarded"; return 0; }
  local t0=$SECONDS lim="${G6_GUARD_S:-300}"
  while :; do
    GW=$(guard)
    case "$GW" in
      ok*) return 0 ;;
      "cpu "*)
        [ "${G6_BUSY_GO:-1}" = 1 ] && [ $((SECONDS - t0)) -ge 120 ] && { GW="BUSY $GW"; log "going on beside a busy CPU: $GW"; return 0; }
        [ $((SECONDS - t0)) -ge "$lim" ] && { log "the machine is not fit: $GW: stopping"; return 1; } ;;
      *) [ $((SECONDS - t0)) -ge "$lim" ] && { log "the machine is not fit: $GW: stopping"; return 1; } ;;
    esac
    log "waiting for a fit machine: $GW"
    sleep 20
  done
}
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
  guard_wait || exit 4
  echo "$name | start | $(state) | guard: $GW | $(saver)" >> "$OUT/state.log"
  local b64
  b64=$(node -e "process.stdout.write(Buffer.from(JSON.stringify(Object.assign({ base: process.argv[1], name: process.argv[2], side: process.argv[3], m: Number(process.argv[4]), flat: process.env.G6_FLAT === '1' }, eval('(' + (process.env.G6_EXTRA || '{}') + ')')))).toString('base64'))" "$BASE" "$name" "$side" "$m")
  playwright-cli -s="$S" eval "window.__g6Cfg = JSON.parse(atob('$b64'))" >/dev/null 2>&1
  (cd "$ROOT" && timeout "$PAGE_S" playwright-cli -s="$S" --raw run-code --filename=scripts/playtest/g6/g6.js) > "$OUT/$name.json" 2>&1
  local st=$?
  [ "$st" = 124 ] && log "$name: killed at its $PAGE_S s limit (G6_PAGE_S)"
  echo "$name | end | $(state) | guard: $(guard) | $(saver)" >> "$OUT/state.log"
  log "$name $(node -e "try { const t = require('fs').readFileSync(process.argv[1], 'utf8'); const i = t.indexOf('{\"'); const k = t.indexOf('\"{'); const j = k >= 0 && (i < 0 || k < i) ? JSON.parse(JSON.parse(t.slice(k, t.lastIndexOf('\"') + 1))) : JSON.parse(t.slice(i, t.lastIndexOf('}') + 1)); console.log(j.meta.tier, j.meta.mountain, 'script', j.script1x && j.script1x.p50, 'gpu', j.gpu && j.gpu.p50, 'fps', j.fps, 'errors', j.errors.length); } catch (e) { console.log('unreadable'); }" "$OUT/$name.json")"
}
IFS=',' read -r -a list <<< "$MS"
for r in $(seq $((R0 + 1)) $((R0 + ROUNDS))); do
  for m in "${list[@]}"; do
    run_page "m$m-r$r-1a" a "$m"
    run_page "m$m-r$r-2b" b "$m"
    run_page "m$m-r$r-3b" b "$m"
    run_page "m$m-r$r-4a" a "$m"
  done
done
log "done: node scripts/playtest/g6/g6-digest.mjs $OUT"
