#!/usr/bin/env bash
# Round 12, the f4 lane: a list of probe pages in one headless browser, taken through the browser slot (notes/r12-f4.md).
# m2-pages.sh's way (scripts/r12/m2-pages.sh), with the lane's own port and session, the dev server as a source, and a
# stop when the laptop is off mains. Each line of the jobs file is a page:
#   <name> <run-code script, from this checkout's root> <cfg as one JSON line, read into window.__m2Cfg>
#   bash scripts/r12/f4-pages.sh <jobs-file> <out-dir> <dist-a|dev> [dist-b] [lane] [port]
#     dist-a, dist-b  release builds served by g6-serve.mjs on the port as /a/ and /b/, warmed before the first page;
#                     `dev`: this checkout's dev server on the port instead (g0's probe is there), warmed once
#     lane            the browser slot's name and the session's, default r12-f4
#     port            default 4936 (the f4 lane's)
# It goes on only on the word the take prints (`slot1`, `slot2`), closes its session only after a take it won, gives the
# slot back and stops its server on any end. Before each page: scripts/r12/m2-guard.ps1 (mains, browsers, the CPU) and
# whether the owner's screensaver is playing, into <out>/state.log; off mains it stops. (Round 12, the m2b lane:
# F4_WAIT_FIT=1 waits for the guard's `ok` before each page, up to F4_GUARD_S s (600), and then stops (exit 5), so no
# page runs beside a load or a second browser; by default an unfit page runs and is marked.)
set -u
JOBS="${1:?usage: f4-pages.sh <jobs-file> <out-dir> <dist-a|dev> [dist-b] [lane] [port]}"
OUT="${2:?}"
A="${3:?}"
B="${4:-$A}"
LANE="${5:-r12-f4}"
PORT="${6:-4936}"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
SLOT="$MAIN/scripts/playtest/browser-slot.sh"
CONF="${F4_CONF:-$MAIN/.playwright/cli-headless.config.json}"
S="${F4_SESSION:-$LANE}"
mkdir -p "$OUT"
log() { echo "$(date +%H:%M:%S) $*" | tee -a "$OUT/batch.log"; }
state() { bash "$MAIN/scripts/playtest/g0/state.sh" 2>/dev/null || date '+%F %T'; }
guard() { powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$(cygpath -w "$ROOT/scripts/r12/m2-guard.ps1")" -MaxBrowsers 1 -MaxCpu 50 2>/dev/null | tr -d '\r'; }
saver() { powershell.exe -NoProfile -NonInteractive -Command "if (@(Get-CimInstance Win32_Process -Filter \"Name like '%.scr'\").Count) { 'screensaver playing' } else { 'no screensaver' }" 2>/dev/null | tr -d '\r'; }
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
g=$(guard)
case "$g" in *battery*) log "off mains ($g): not starting"; exit 4 ;; esac
if [ "$A" = dev ]; then
  node node_modules/vite/bin/vite.js --port "$PORT" --host 127.0.0.1 --strictPort > "$OUT/serve.log" 2>&1 &
  SERVER=$!
  for _ in $(seq 1 60); do curl -s -o /dev/null "http://127.0.0.1:$PORT/" && break; sleep 1; done
else
  node scripts/playtest/g6/g6-serve.mjs "$PORT" "$A" "$B" > "$OUT/serve.log" 2>&1 &
  SERVER=$!
  sleep 1
fi
kill -0 "$SERVER" 2>/dev/null || { log "the server did not start (port $PORT taken?)"; exit 1; }
log "waiting for the browser slot as $LANE"
got=$(bash "$SLOT" take "$LANE")
[[ "$got" == slot* ]] || { log "no browser slot (the take said: $got): stopping"; exit 3; }
HELD=1
log "slot taken ($got); $(saver)"
playwright-cli -s="$S" open --config="$CONF" </dev/null >/dev/null 2>&1
if [ "$A" = dev ]; then
  playwright-cli -s="$S" goto "http://127.0.0.1:$PORT/?platform=mock" </dev/null >/dev/null 2>&1
  sleep 25
else
  for side in a b; do playwright-cli -s="$S" goto "http://127.0.0.1:$PORT/$side/?platform=mock" </dev/null >/dev/null 2>&1; sleep 12; done
fi
playwright-cli -s="$S" goto "about:blank" </dev/null >/dev/null 2>&1
while read -r name script cfg; do
  [ -z "${name:-}" ] && continue
  case "$name" in \#*) continue ;; esac
  [ -f "$OUT/STOP" ] && { log "STOP file: stopping"; exit 0; }
  g=$(guard)
  if [ "${F4_WAIT_FIT:-0}" = 1 ]; then
    t0=$SECONDS
    until [[ "$g" == ok* ]]; do
      [ $((SECONDS - t0)) -ge "${F4_GUARD_S:-600}" ] && { log "$name: the machine is not fit ($g): stopping"; exit 5; }
      log "$name: waiting for a fit machine ($g)"
      sleep 20
      g=$(guard)
    done
  fi
  case "$g" in *battery*) log "$name: off mains ($g): stopping"; exit 4 ;; ok*) ;; *) log "$name: the machine is not fit ($g): page marked" ;; esac
  echo "$name | start | $(state) | guard: $g | $(saver)" >> "$OUT/state.log"
  b64=$(node -e "process.stdout.write(Buffer.from(process.argv[1]).toString('base64'))" "$cfg")
  playwright-cli -s="$S" eval "window.__m2Cfg = JSON.parse(atob('$b64'))" </dev/null >/dev/null 2>&1
  timeout "${F4_PAGE_S:-600}" playwright-cli -s="$S" --raw run-code --filename="$script" </dev/null > "$OUT/$name.json" 2>&1
  echo "$name | end | $(state) | guard: $(guard) | $(saver)" >> "$OUT/state.log"
  log "$name done ($(wc -c < "$OUT/$name.json") bytes)"
done < "$JOBS"
log "pages done"
