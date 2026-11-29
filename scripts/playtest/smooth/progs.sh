#!/usr/bin/env bash
# Round 10, the smooth2 lane: every program a build's title makes, as ANGLE translated it (lab-programs.js, a fresh
# browser with privileged extensions), for builds side by side; then each one's pixel shader made whole and timed by
# the D3D compiler outside the browser (fxc.ps1, one pinned core, the heavy slot), the programs over `min` KB of HLSL.
# Takes the browser slot as r10-smooth2-progs for the browser part.
#   bash scripts/playtest/smooth/progs.sh <abs out dir> "<name=url ...>" [tier] [min KB]
OUT="$1"; BUILDS="$2"; TIER="${3:-medium}"; MIN="${4:-8}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
SL="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
LANE=r10-smooth2-progs
mine() { [ "$(cut -d' ' -f1 "$SL/slot1/owner" 2>/dev/null)" = $LANE ] || [ "$(cut -d' ' -f1 "$SL/slot2/owner" 2>/dev/null)" = $LANE ]; }
mkdir -p "$OUT"
for i in $(seq 1 7200); do
  mine && break
  bash "$SLOT" take $LANE >/dev/null; mine && break
  sleep 0.5
done
echo "$(date +%H:%M:%S) took the slot"
S=r10-smooth2-progs
for b in $BUILDS; do
  name=${b%%=*}; url=${b#*=}
  playwright-cli -s=$S open --config="$ROOT/.playwright/smooth-lab.config.json" >/dev/null 2>&1
  playwright-cli -s=$S goto about:blank >/dev/null 2>&1
  playwright-cli -s=$S eval "window.__lab = { base: '$url', tier: '$TIER', wait: 40000 }" >/dev/null 2>&1
  (cd "$ROOT" && timeout 600 playwright-cli -s=$S --raw run-code --filename=scripts/playtest/smooth/lab-programs.js) > "$OUT/$name.programs.json" 2>&1
  playwright-cli -s=$S close >/dev/null 2>&1
  echo "$(date +%H:%M:%S) $name $(wc -c < "$OUT/$name.programs.json") bytes"
done
bash "$SLOT" give $LANE >/dev/null
echo "$(date +%H:%M:%S) gave the slot"
for b in $BUILDS; do
  name=${b%%=*}
  node "$HERE/lab-programs-split.mjs" "$OUT/$name.programs.json" "$OUT/$name"
done
bash "$SLOT" take-heavy r10-smooth2 >/dev/null
for b in $BUILDS; do
  name=${b%%=*}
  node -e "
    const a = JSON.parse(require('fs').readFileSync(process.argv[1] + '/index.json', 'utf8'));
    for (const p of a) if (p.ps && p.fsHlsl > Number(process.argv[2]) * 1024) console.log(p.ps);
  " "$OUT/$name" "$MIN" | while read -r f; do
    powershell -NoProfile -ExecutionPolicy Bypass -File "$HERE/fxc.ps1" -File "$f" 2>&1 | tr -d '\r' | head -1
  done > "$OUT/$name.fxc.txt"
  echo "$(date +%H:%M:%S) $name fxc: $(grep -o 'cpu=[0-9]*' "$OUT/$name.fxc.txt" | cut -d= -f2 | awk '{s+=$1} END {print s}') ms over $(wc -l < "$OUT/$name.fxc.txt") programs"
done
bash "$SLOT" give-heavy r10-smooth2 >/dev/null
