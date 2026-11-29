#!/usr/bin/env bash
# Round 10, the low lane: Low stills of builds side by side at an equal page time, for blind pairs. stills-at.js (the
# smooth2 lane's stills.js with `at`): the page on a virtual clock from its first script, held until the world's warm
# is done, then on to `at` seconds of page time, then Ride, and a pool rider replayed as the player on exact 1/60 s
# steps to each metre. Both builds start their run at the same page time, so the lens's sway and the field's labels
# stand at the same phase. One browser for every still, taken through the slot and given back at the end.
#   bash scripts/playtest/low/stills.sh <abs out dir> "<name=url[@reorder] ...>" "<m>:<z,z,z> ..." [at seconds] [extra url params]
# Frames land in <out>/<name>/low/m<M>-z<Z>.png (blind-pairs.mjs reads the tier folder), the JSON beside them.
OUT="$1"; BUILDS="$2"; JOBS="$3"; AT="${4:-20}"; EXTRA="${5:-}"
LANE="${SLOT_LANE:-r10-low-shots}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
SLOTS="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
S=r10-low-shots
take() {
  local d="$SLOTS/slot1" o t
  while :; do
    # (Builtins only while the slot is held: reading the owner line and testing the folder spawn nothing, so the loop
    # notices a give within the sleep's tenth of a second. A slot held past 90 minutes is stale, as browser-slot.sh has it.)
    if [ -d "$d" ]; then
      o=''; t=0
      [ -f "$d/owner" ] && read -r o t < "$d/owner"
      [ "$o" = "$LANE" ] && return 0
      if [ -n "$t" ] && [ "$t" -gt 0 ] && [ $(( EPOCHSECONDS - t )) -gt 5400 ]; then rm -rf "$d"; fi
    fi
    if [ ! -d "$d" ] && mkdir "$d" 2>/dev/null; then echo "$LANE $EPOCHSECONDS" > "$d/owner"; return 0; fi
    sleep 0.1
  done
}
give() { [ "$(cut -d' ' -f1 "$SLOTS/slot1/owner" 2>/dev/null)" = "$LANE" ] && rm -rf "$SLOTS/slot1"; }
take
echo "$(date +%H:%M:%S) took the slot"
playwright-cli -s=$S open --config="$ROOT/.playwright/cli-headless.config.json" >/dev/null 2>&1
# Warm each origin on Low (a fresh browser's first loads stall, and its program cache is cold).
for b in $BUILDS; do
  url=${b#*=}; url=${url%%@*}
  playwright-cli -s=$S eval "window.__wmCfg = { origins: ['$url'], query: '&debug&tier=low' }" >/dev/null 2>&1
  (cd "$ROOT" && timeout 400 playwright-cli -s=$S --raw run-code --filename="$HERE/warm.js") >/dev/null 2>&1
done
for job in $JOBS; do
  M="${job%%:*}"; ZS="${job#*:}"
  for b in $BUILDS; do
    name=${b%%=*}; url=${b#*=}; ro=""
    case "$url" in *@*) ro=${url#*@}; url=${url%%@*} ;; esac
    mkdir -p "$OUT/$name/low"
    playwright-cli -s=$S goto about:blank >/dev/null 2>&1
    playwright-cli -s=$S eval "window.__stillsCfg = { base: '$url', out: '$OUT/$name/low/', tier: 'low', m: $M, demo: 0, zs: [$ZS], at: $AT, extra: '$EXTRA', reorder: '$ro', seed: ${SEED:-7} }" >/dev/null 2>&1
    (cd "$ROOT" && timeout 420 playwright-cli -s=$S --raw run-code --filename="$HERE/stills-at.js") 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/$name/m$M.json"
    echo "$(date +%H:%M:%S) $name m$M $(head -c 240 "$OUT/$name/m$M.json" | tr -d '\n')"
  done
done
playwright-cli -s=$S close >/dev/null 2>&1
give
echo "$(date +%H:%M:%S) gave the slot back"
