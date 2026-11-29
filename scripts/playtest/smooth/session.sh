#!/usr/bin/env bash
# Round 10, the smooth lane: one sitting of the lane's probes on a server (the dev server for cause-finding), each in a
# fresh browser (a cold program cache, as a first visit), under the browser slot as r10-smooth, given back at the end.
#   bash scripts/playtest/smooth/session.sh <base url> <abs out dir> [parts...]
# Parts: lab (the compile lab's jobs.json), boot (a cold first load, quick=0 and quick=1), programs (every program's
# HLSL for fxc.ps1), switch (Pinecrest to Gablefall and to the Old Run, r10-smooth.js), objects (leaks and run
# programs), waits (every wait on the driver through a cold boot, a switch and a run's start), resume (a tab switch and an
# ad mid-run), tier (tier changes on the title, the settings' way), tierwaits (the same through the waits probe), runstart.
B="$1"; OUT="$2"; shift 2
PARTS="${*:-lab boot programs switch objects resume}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
LAB="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/smooth/lab"
FX="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/perf/fixtures/mid-50.json"
mkdir -p "$OUT"
bash "$SLOT" take r10-smooth >/dev/null
S=r10-smooth
run() { # name config script cfg-js
  local name=$1 conf=$2 script=$3 cfg=$4
  playwright-cli -s=$S open --config="$conf" >/dev/null 2>&1
  playwright-cli -s=$S goto "${B}?platform=mock" >/dev/null 2>&1
  [ -n "$cfg" ] && playwright-cli -s=$S eval "$cfg" >/dev/null 2>&1
  (cd "$ROOT" && timeout 900 playwright-cli -s=$S --raw run-code --filename="$script") > "$OUT/$name.json" 2>&1
  playwright-cli -s=$S close >/dev/null 2>&1
  echo "$(date +%H:%M:%S) $name $(grep -m1 '^"' "$OUT/$name.json" | head -c 200)"
}
LABCFG="$ROOT/.playwright/smooth-lab.config.json"
DESK="$ROOT/.playwright/cli-headless.config.json"
for part in $PARTS; do
  case $part in
    lab) run lab "$LABCFG" scripts/playtest/smooth/lab-time.js "window.__labCfg = { base: '$B' }" ;;
    boot)
      for q in 0 1; do run "boot-quick$q" "$DESK" scripts/playtest/smooth/boot-probe.js "window.__bootCfg = { base: '$B', q: '&debug&quick=$q&tier=medium', seconds: 30 }"; done ;;
    programs) run programs "$LABCFG" scripts/playtest/smooth/lab-programs.js "window.__lab = { base: '$B', tier: 'medium', wait: 12000 }" ;;
    switch)
      for to in gablefall oldrun; do run "switch-$to" "$DESK" scripts/playtest/r10-smooth.js "window.__smCfg = { base: '$B', out: '$OUT/switch-$to', mode: 'ride', saveFile: '$FX', from: 'pinecrest', to: '$to', seconds: 20, trace: false }"; done ;;
    objects) run objects "$DESK" scripts/playtest/smooth/probe-objects.js "window.__probeCfg = { base: '$B', runs: 4, seconds: 15 }" ;;
    resume) run resume "$DESK" scripts/playtest/smooth/resume-probe.js "window.__resumeCfg = { base: '$B', q: '&debug&tier=medium' }" ;;
    waits)
      for to in gablefall oldrun; do run "waits-$to" "$DESK" scripts/playtest/smooth/waits-probe.js "window.__waitsCfg = { base: '$B', to: '$to' }"; done ;;
    runstart) run runstart "$DESK" scripts/playtest/smooth/waits-probe.js "window.__waitsCfg = { base: '$B', to: null, hold: 3, after: 2, run: 8 }" ;;
    tier) run tier "$DESK" scripts/playtest/smooth/boot-probe.js "window.__bootCfg = { base: '$B', q: '&debug&tier=medium', seconds: 60, tiers: ['low', 'high', 'medium'] }" ;;
    tierwaits) run tierwaits "$DESK" scripts/playtest/smooth/waits-probe.js "window.__waitsCfg = { base: '$B', q: '&debug&tier=medium', to: null, hold: 2, after: 2, run: 3, tiers: ['low', 'high', 'medium'] }" ;;
  esac
done
bash "$SLOT" give r10-smooth >/dev/null
echo "$(date +%H:%M:%S) done"
