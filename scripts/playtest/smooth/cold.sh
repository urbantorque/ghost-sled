#!/usr/bin/env bash
# Round 10, the smooth2 lane: first visits on builds side by side, interleaved (the order turns each round), each in a
# fresh headless browser (cold-headless.config.json: an in-memory profile and no GPU disk cache, so no program is
# cached), through cold-probe.js. With `warm`, the same browser loads the page once first (the same probe, its output
# kept apart) and the second load is the one kept: a returning visit's program cache. Takes the browser slot as
# r10-smooth2-cold for the whole sitting and gives it back.
#   bash scripts/playtest/smooth/cold.sh <abs out dir> <rounds> "<name=url ...>" <label> "<cfg fields>" [warm] [phone]
#   bash scripts/playtest/smooth/cold.sh C:/.../cold 2 "base=http://127.0.0.1:4911/ mine=http://127.0.0.1:4910/" ride "ride: 'asap'"
OUT="$1"; N="$2"; BUILDS="$3"; LABEL="$4"; CFG="$5"; WARM="${6:-}"; PHONE="${7:-}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
SL="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
LANE=r10-smooth2-cold
CONF="$ROOT/.playwright/cold-headless.config.json"
[ "$PHONE" = phone ] && CONF="$ROOT/.playwright/cold-mobile-headless.config.json"
mkdir -p "$OUT"
mine() { [ "$(cut -d' ' -f1 "$SL/slot1/owner" 2>/dev/null)" = $LANE ] || [ "$(cut -d' ' -f1 "$SL/slot2/owner" 2>/dev/null)" = $LANE ]; }
# (HOLD=1: a caller holds the browser slot already, sitting.sh: no take here, and no give.)
# (The take only when the slot is free, polled each half second: browser-slot.sh's own take waits 20 s between tries,
# and lost to the lanes that poll faster for two hours.)
for i in $(seq 1 14400); do
  [ "$HOLD" = 1 ] && break
  mine && break
  [ -d "$SL/slot1" ] || bash "$SLOT" take $LANE >/dev/null
  mine && break
  sleep 0.5
done
echo "$(date +%H:%M:%S) took the slot"
S=r10-smooth2-cold
for i in $(seq 1 "$N"); do
  list=$BUILDS
  [ $((i % 2)) = 0 ] && list=$(echo $BUILDS | tr ' ' '\n' | tac | tr '\n' ' ')
  for b in $list; do
    name=${b%%=*}; url=${b#*=}
    # (The machine's load just before each visit: the lanes share it, and a cold compile is CPU.)
    load=$(powershell -NoProfile -Command "(Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average" 2>/dev/null | tr -dc '0-9')
    playwright-cli -s=$S open --config="$CONF" >/dev/null 2>&1
    playwright-cli -s=$S goto about:blank >/dev/null 2>&1
    if [ "$WARM" = warm ]; then
      playwright-cli -s=$S eval "window.__coldCfg = { base: '$url', $CFG }" >/dev/null 2>&1
      (cd "$ROOT" && timeout 600 playwright-cli -s=$S --raw run-code --filename=scripts/playtest/smooth/cold-probe.js) > "$OUT/$name-$LABEL-$i.prime.json" 2>&1
      playwright-cli -s=$S goto about:blank >/dev/null 2>&1
    fi
    playwright-cli -s=$S eval "window.__coldCfg = { base: '$url', $CFG }" >/dev/null 2>&1
    (cd "$ROOT" && timeout 600 playwright-cli -s=$S --raw run-code --filename=scripts/playtest/smooth/cold-probe.js) > "$OUT/$name-$LABEL-$i.json" 2>&1
    playwright-cli -s=$S close >/dev/null 2>&1
    echo "$(date +%H:%M:%S) $name $LABEL $i load $load% $(node "$HERE/cold-sum.cjs" "$OUT/$name-$LABEL-$i.json")"
  done
done
[ "$HOLD" = 1 ] || bash "$SLOT" give $LANE >/dev/null
echo "$(date +%H:%M:%S) gave the slot"
