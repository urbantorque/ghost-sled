#!/usr/bin/env bash
# Round 10, the smooth2 lane: one sitting, its parts in order, each taking the browser slot under its own name and
# giving it back: the compile lab (a lab dir's jobs.json), a build's title programs (progs.sh, its browser
# part), cold first visits interleaved, base against this lane (cold.sh), and switches the same way.
#   bash scripts/playtest/smooth/sitting2.sh <abs out dir> "<parts>"
# Parts: lab (shots/r10/smooth2/lab) progs:<name>=<url> ride:<rounds> switch:<rounds> warmride:<rounds> phone:<rounds>
# warn (warn-probe.js on this lane's build: tier changes and runs, the console's warnings)
OUT="$1"; PARTS="$2"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
FX="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/perf/fixtures/mid-50.json"
# (MINE: this lane's build on another port, for a sitting beside one still running on 4910.)
MINE="${MINE:-http://127.0.0.1:4910/}"
B="base=http://127.0.0.1:4911/ mine=$MINE"
mkdir -p "$OUT"
for part in $PARTS; do
  kind=${part%%:*}; arg=${part#*:}
  case $kind in
    lab) bash "$HERE/lab.sh" "C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/smooth2/lab" ;;
    progs) bash "$HERE/progs.sh" "$OUT/progs" "$arg" medium 9999 ;;
    ride) bash "$HERE/cold.sh" "$OUT/cold" "$arg" "$B" ride "ride: 'asap', seconds: 10" ;;
    warmride) bash "$HERE/cold.sh" "$OUT/cold" "$arg" "$B" warmride "ride: 'asap', seconds: 10" warm ;;
    phone) bash "$HERE/cold.sh" "$OUT/cold" "$arg" "$B" phone "ride: 'asap', seconds: 10" "" phone ;;
    warn) bash "$HERE/run1.sh" warn .playwright/cli-headless.config.json scripts/playtest/smooth/warn-probe.js "window.__warnCfg = { base: '$MINE', defer: false }|$OUT/warn-mine.json" ;;
    switch) bash "$HERE/cold.sh" "$OUT/cold" "$arg" "$B" switch "to: ['gablefall','oldrun'], save: '$FX', from: 'pinecrest'" ;;
  esac
done
echo "$(date +%H:%M:%S) sitting done"
