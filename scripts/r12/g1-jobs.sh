#!/usr/bin/env bash
# Round 12, the g1 lane: the bots' fields after short results stays (notes/r12-g1.md, "G3: the bots' fields after short
# stays", batches 10b and 14), two release builds ABBA, for the re-time on a merged build. Each page is
# scripts/playtest/g1/jobsready.js: the mid-50 save, its title, Ride, then six runs carried to the line, each results
# held 3 or 6 s before Run Again, with the Trial open (`&trials`). It reads the first frame each of the App's dailyReady,
# cupReady and trialReady, every worker made and ended, and the kept worker's heap. About 20 minutes. Then:
#   node scripts/r12/g1-jobsum.cjs <out>/jobs      (each field's arrival, the workers, the heaps)
#   node scripts/r12/g1-jobsread.cjs <out>/jobs    (each job's post and reply or end, the title's Daily against Ride, run 2)
#   bash scripts/r12/g1-jobs.sh <dist-a> <dist-b> <out-dir> [lane] [port]
#     dist-a, dist-b  two builds from scripts/playtest/g6/g6-build.sh (a: the base, b: the commit measured)
#     lane            the browser slot's name and the browser session's, default r12-g1-jobs (take your lane's own)
#     port            the server's, default 4922 (the g1 lane's; take your lane's own)
# Take timings on mains with the heavy slot free: every page's machine state (the slots, the CPU, the battery, other
# browsers, Dota 2) goes to <out>/state.log, and a page whose state shows any of them is no measure.
# It runs this checkout's jobsready.js and g6-serve.mjs. It takes the browser slot through browser-slot.sh, which waits
# while the heavy slot is held or any Playwright browser is open, and looks again 3 s after: with the heavy slot taken in
# that second it gives the slot back and waits again. It goes on only when the take prints the slot it took (`slot1`),
# never on the take's exit code alone, which a take killed under Git Bash gives as 0; and it closes its browser session
# only after a take it won, so a script that stops before its take touches no browser. A TERM, INT or HUP that reaches it
# while it waits on its take is acted on only when the take returns: bash runs a trap after the command it waits on.
set -u
A="${1:?usage: g1-jobs.sh <dist-a> <dist-b> <out-dir> [lane] [port]}"
B="${2:?}"
OUT="${3:?}"
LANE="${4:-r12-g1-jobs}"
PORT="${5:-4922}"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
SLOT="$MAIN/scripts/playtest/browser-slot.sh"
# (No autoplay flag: the sound waits for a gesture, though the probe's own evaluate calls count as one.)
CONF="$HERE/g1-noautoplay.json"
S="$LANE"
BASE="http://127.0.0.1:$PORT/"
mkdir -p "$OUT/jobs"
log() { echo "$(date +%H:%M:%S) $*" | tee -a "$OUT/batch.log"; }
state() { bash "$ROOT/scripts/playtest/g0/state.sh" 2>/dev/null || date '+%F %T'; }
gpuheavy() { powershell.exe -NoProfile -NonInteractive -Command "(Get-Process dota2 -ErrorAction SilentlyContinue | Measure-Object).Count" 2>/dev/null | tr -dc '0-9'; }
SERVER=""
HELD=0
# (Armed before the server and the take: any end, a kill included, gives the slot back and stops the server; a give of
# a slot this lane does not hold does nothing.)
done_() {
  [ "$HELD" = 1 ] && playwright-cli -s="$S" close </dev/null >/dev/null 2>&1
  bash "$SLOT" give "$LANE" >/dev/null
  [ -n "$SERVER" ] && kill "$SERVER" 2>/dev/null
  log "browser closed, slot given back, server stopped"
}
trap done_ EXIT
trap 'exit 143' TERM INT HUP
cd "$ROOT" || exit 1
node scripts/playtest/g6/g6-serve.mjs "$PORT" "$A" "$B" > "$OUT/serve.log" 2>&1 &
SERVER=$!
sleep 1
kill -0 "$SERVER" 2>/dev/null || { log "the server did not start (port $PORT taken?)"; exit 1; }
log "serving a=$A b=$B on $PORT; waiting for the browser slot as $LANE"
while :; do
  got=$(bash "$SLOT" take "$LANE")
  [[ "$got" == slot* ]] || { log "no browser slot (the take said: $got): stopping"; exit 3; }
  HELD=1
  sleep 3
  [ -f "$MAIN/shots/r8/slots/heavy/owner" ] || break
  bash "$SLOT" give "$LANE" >/dev/null
  HELD=0
  log "raced a heavy take: slot given back"
  sleep 20
done
log "slot taken ($got)"
playwright-cli -s="$S" open --config="$CONF" </dev/null >/dev/null 2>&1
# (A fresh browser's first loads wait 9 to 13 s: both builds warmed before anything is timed.)
for side in a b; do playwright-cli -s="$S" goto "${BASE}$side/?platform=mock" </dev/null >/dev/null 2>&1; sleep 12; done
playwright-cli -s="$S" goto "about:blank" </dev/null >/dev/null 2>&1
for dw in 3 6; do
  for k in 1a 2b 3b 4a; do
    [ -f "$OUT/STOP" ] && { log "STOP file: stopping"; exit 0; }
    side="${k:1:1}"
    echo "jobs-d$dw-$k | start | dota2 $(gpuheavy) | $(state)" >> "$OUT/state.log"
    playwright-cli -s="$S" eval "window.__jrCfg = { base: '$BASE', side: '$side', dwell: $dw, q: '&trials' }" </dev/null >/dev/null 2>&1
    timeout 600 playwright-cli -s="$S" --raw run-code --filename=scripts/playtest/g1/jobsready.js </dev/null > "$OUT/jobs/jobs-d$dw-$k.json" 2>&1
    echo "jobs-d$dw-$k | end | dota2 $(gpuheavy) | $(state)" >> "$OUT/state.log"
    log "jobs d$dw $k"
  done
done
log "pages done: node scripts/r12/g1-jobsum.cjs $OUT/jobs"
