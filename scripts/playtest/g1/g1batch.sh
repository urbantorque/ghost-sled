#!/usr/bin/env bash
# Round 12, the g1 lane (a copy of g0batch.sh under its own session and slot names): a jobs file of g0probe.js scenarios in one headless browser, taken through the browser slot
# under a lane name of its own and given back when it closes (notes/r12-lanes.md). Each job's figure is marked with the
# machine's state as it starts (state.sh).
#   scripts/playtest/g0/g0batch.sh <base> <out-dir> <jobs-file> [lane]
# A jobs line is `name|{ ...g0probe.js cfg... }` (blank lines and lines starting with # are skipped).
# (After the critics' recheck: it goes on only when the take prints the slot it took (`slot1`), never on the take's exit
# code alone, which a take killed under Git Bash gives as 0; and it closes its browser session only after a take it won,
# so a script stopped before its take touches no browser. A TERM, INT or HUP that reaches it while it waits on its take
# is acted on only when the take returns: bash runs a trap after the command it is waiting on.)
B="$1"; OUT="$2"; JOBS="$3"; LANE="${4:-r12-g1-shots}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
CONF="C:/Users/roger/OneDrive/Desktop/Ghost Sled/.playwright/cli-headless.config.json"
S=r12-g1
mkdir -p "$OUT"
log() { echo "$(date +%H:%M:%S) $*" | tee -a "$OUT/batch.log"; }
others() { powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$(cygpath -w "$HERE/others.ps1")" 2>/dev/null | tr -dc '0-9'; }
# (DECISIONS 456: the give is armed before the take, so any end gives the slot back, a syntax error or a kill included:
# a signal ends the script through the EXIT trap. A give of a slot this lane does not hold does nothing.)
HELD=0
closeall() {
  [ "$HELD" = 1 ] && playwright-cli -s="$S" close >/dev/null 2>&1
  bash "$SLOT" give "$LANE" >/dev/null
  log "browser closed, slot given back"
}
trap closeall EXIT
trap 'exit 143' TERM INT HUP
log "waiting for the browser slot as $LANE"
# (A take can race a heavy take in the same second, as at 04:21 on 9 December: look again after it, and with the heavy
# slot held, give the browser slot back and wait again.)
while :; do
  got=$(bash "$SLOT" take "$LANE")
  [[ "$got" == slot* ]] || { log "no slot (the take said: $got): stopping"; exit 3; }
  HELD=1
  sleep 3
  [ -f "C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots/heavy/owner" ] || break
  bash "$SLOT" give "$LANE" >/dev/null
  HELD=0
  log "raced a heavy take: slot given back"
  sleep 20
done
log "slot taken"
playwright-cli -s="$S" open --config="$CONF" >/dev/null 2>&1
# (A fresh browser's first loads wait 9 to 13 s: the origin warmed before anything is timed.)
playwright-cli -s="$S" goto "${B}?platform=mock" >/dev/null 2>&1
sleep 15
playwright-cli -s="$S" goto "about:blank" >/dev/null 2>&1
while IFS= read -r line; do
  [ -z "$line" ] && continue
  case "$line" in \#*) continue ;; esac
  [ -f "$OUT/STOP" ] && { log "STOP file: stopping"; break; }
  name="${line%%|*}"; cfg="${line#*|}"
  # (Another page on the GPU inflates the GPU's time by query: wait up to WAIT_OTHERS s, 120 by default, for no other
  # Playwright browser on the machine, and say whether one was there at the job's start and at its end.)
  w0=$(date +%s)
  while [ "$(others)" != 0 ] && [ $(( $(date +%s) - w0 )) -lt "${WAIT_OTHERS:-120}" ]; do sleep 3; done
  st=$(bash "$ROOT/scripts/playtest/g0/state.sh")
  echo "$name | start | waited $(( $(date +%s) - w0 )) s for other browsers | $st" >> "$OUT/state.log"
  # (The job's settings go over as base64 JSON: its code's quotes never meet the shell's.)
  b64=$(node -e "process.stdout.write(Buffer.from(JSON.stringify(Object.assign({ base: process.argv[2], name: process.argv[3] }, eval('(' + process.argv[1] + ')')))).toString('base64'))" "$cfg" "$B" "$name")
  [ -z "$b64" ] && { log "$name: unreadable settings"; continue; }
  playwright-cli -s="$S" eval "window.__g0Cfg = JSON.parse(atob('$b64'))" >/dev/null 2>&1
  (cd "$ROOT" && timeout 600 playwright-cli -s="$S" --raw run-code --filename=scripts/playtest/g0/g0probe.js) > "$OUT/$name.json" 2>&1
  echo "$name | end | other browsers $(others) | $(bash "$ROOT/scripts/playtest/g0/state.sh")" >> "$OUT/state.log"
  log "$name $(node "$ROOT/scripts/playtest/g0/brief.cjs" "$OUT/$name.json" 2>&1 | cut -c1-300)"
done < "$JOBS"
