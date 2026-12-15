#!/usr/bin/env bash
# Round 12, the m2 lane: a short list of probe pages in one headless browser, taken through the browser slot
# (notes/r12-m2.md, "How each batch is taken"). For the probes that are not g6.sh's or g1-jobs.sh's: the worker
# throttle probe, the coast read's cost in the page. Each line of the jobs file is a page:
#   <name> <run-code script, from this checkout's root> <cfg as one JSON line, read into window.__m2Cfg>
#   bash scripts/r12/m2-pages.sh <jobs-file> <out-dir> [dist-a] [dist-b] [lane] [port]
#     dist-a, dist-b  builds served by g6-serve.mjs on the port as /a/ and /b/, warmed before the first page ('-' for
#                     none: the probes then route their own pages)
#     lane            the browser slot's name and the session's, default r12-m2-pages
#     port            default 4926 (the m2 lane's)
# Like g6.sh: it goes on only on the word the take prints (`slot1`, `slot2`), closes its session only after a take it
# won, gives the slot back and stops its server on any end, and asks scripts/r12/m2-guard.ps1 before each page (the
# word goes in <out>/state.log beside the slots, the CPU and the battery).
set -u
JOBS="${1:?usage: m2-pages.sh <jobs-file> <out-dir> [dist-a] [dist-b] [lane] [port]}"
OUT="${2:?}"
A="${3:--}"
B="${4:--}"
LANE="${5:-r12-m2-pages}"
PORT="${6:-4926}"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
SLOT="$MAIN/scripts/playtest/browser-slot.sh"
CONF="${M2_CONF:-$MAIN/.playwright/cli-headless.config.json}"
S="${M2_SESSION:-$LANE}"
mkdir -p "$OUT"
log() { echo "$(date +%H:%M:%S) $*" | tee -a "$OUT/batch.log"; }
state() { bash "$MAIN/scripts/playtest/g0/state.sh" 2>/dev/null || date '+%F %T'; }
guard() { powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$(cygpath -w "$ROOT/scripts/r12/m2-guard.ps1")" -MaxBrowsers 1 -MaxCpu 50 2>/dev/null | tr -d '\r'; }
SERVER=""
HELD=0
done_() {
  [ "$HELD" = 1 ] && playwright-cli -s="$S" close </dev/null >/dev/null 2>&1
  bash "$SLOT" give "$LANE" >/dev/null
  [ -n "$SERVER" ] && kill "$SERVER" 2>/dev/null
  log "browser closed, slot given back, server stopped"
}
trap done_ EXIT
trap 'exit 143' TERM INT HUP
cd "$ROOT" || exit 1
if [ "$A" != - ]; then
  node scripts/playtest/g6/g6-serve.mjs "$PORT" "$A" "$B" > "$OUT/serve.log" 2>&1 &
  SERVER=$!
  sleep 1
  kill -0 "$SERVER" 2>/dev/null || { log "the server did not start (port $PORT taken?)"; exit 1; }
fi
log "waiting for the browser slot as $LANE"
got=$(bash "$SLOT" take "$LANE")
[[ "$got" == slot* ]] || { log "no browser slot (the take said: $got): stopping"; exit 3; }
HELD=1
log "slot taken ($got)"
playwright-cli -s="$S" open --config="$CONF" </dev/null >/dev/null 2>&1
if [ "$A" != - ]; then
  for side in a b; do playwright-cli -s="$S" goto "http://127.0.0.1:$PORT/$side/?platform=mock" </dev/null >/dev/null 2>&1; sleep 12; done
fi
playwright-cli -s="$S" goto "about:blank" </dev/null >/dev/null 2>&1
while read -r name script cfg; do
  [ -z "${name:-}" ] && continue
  case "$name" in \#*) continue ;; esac
  [ -f "$OUT/STOP" ] && { log "STOP file: stopping"; exit 0; }
  g=$(guard)
  case "$g" in ok*) ;; *) log "$name: the machine is not fit ($g): page marked" ;; esac
  echo "$name | start | $(state) | guard: $g" >> "$OUT/state.log"
  b64=$(node -e "process.stdout.write(Buffer.from(process.argv[1]).toString('base64'))" "$cfg")
  playwright-cli -s="$S" eval "window.__m2Cfg = JSON.parse(atob('$b64'))" </dev/null >/dev/null 2>&1
  timeout "${M2_PAGE_S:-600}" playwright-cli -s="$S" --raw run-code --filename="$script" </dev/null > "$OUT/$name.json" 2>&1
  echo "$name | end | $(state) | guard: $(guard)" >> "$OUT/state.log"
  log "$name done ($(wc -c < "$OUT/$name.json") bytes)"
done < "$JOBS"
log "pages done"
