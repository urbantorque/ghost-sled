#!/usr/bin/env bash
# Round 10, the smooth lane: the Smooth bars (r10-smooth.sh) on two release builds side by side, interleaved probe by
# probe, under one hold of the browser slot (taken as r10-smooth, given back at the end). Builds served by vite preview:
# the round's base on BASE, this lane's on MINE.
#   bash scripts/playtest/smooth/sitting.sh <base url> <mine url> <abs out dir> "<probe list>"
# A probe list names r10-smooth.sh parts with their subsets, e.g. "three:auto three-phone:auto switch memory";
# each runs on the base and then on mine (a trailing '+' runs it on mine alone: "three:high+").
BASEURL="$1"; MINE="$2"; OUT="$3"; LIST="$4"
HERE="$(cd "$(dirname "$0")" && pwd)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
SL="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
# (Round 10, the smooth2 lane: its own slot name, and the heavy slot held for the sitting too, taken after the browser slot.)
LANE=${LANE:-r10-smooth2-bars}
for i in $(seq 1 7200); do
  if [ ! -d "$SL/slot1" ]; then bash "$SLOT" take $LANE >/dev/null; [ "$(cut -d' ' -f1 "$SL/slot1/owner" 2>/dev/null)" = $LANE ] && break; fi
  [ "$(cut -d' ' -f1 "$SL/slot1/owner" 2>/dev/null)" = $LANE ] && break
  sleep 0.5
done
# (The heavy slot once the browser slot is ours: held while waiting for the browser it kept every other lane's builds
# and suites waiting 40 minutes.)
bash "$SLOT" take-heavy $LANE >/dev/null
echo "$(date +%H:%M:%S) took the slot"
mkdir -p "$OUT/base" "$OUT/mine"
one() { # build-url out part subset-env
  local url=$1 dir=$2 part=$3 env=$4
  (eval "export SLOT_LANE=none $env"; bash "$HERE/../r10-smooth.sh" "$url" "$dir" "$part") | grep -v '^#\|^|\|^$' | tail -3
}
FX="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/perf/fixtures/mid-50.json"
for p in $LIST; do
  # (Round 10, the smooth2 lane: cold:<rounds> and coldswitch:<rounds>, first visits through cold.sh under this hold.)
  case $p in
    cold:*) HOLD=1 bash "$HERE/cold.sh" "$OUT/cold" "${p#cold:}" "base=$BASEURL mine=$MINE" ride "ride: 'asap', seconds: 10" | grep -v -E "═|║|╔|╚"; continue ;;
    warmcold:*) HOLD=1 bash "$HERE/cold.sh" "$OUT/cold" "${p#warmcold:}" "base=$BASEURL mine=$MINE" warmride "ride: 'asap', seconds: 10" warm | grep -v -E "═|║|╔|╚"; continue ;;
  esac
  only=""; case $p in *+) only=mine; p=${p%+} ;; esac
  part=${p%%:*}; sub=${p#*:}; [ "$sub" = "$p" ] && sub=""
  env=""
  case $part in
    three) env="THREE_DESK='$sub' THREE_PHONE=''" ;;
    three-phone) part=three; env="THREE_DESK='' THREE_PHONE='$sub'" ;;
  esac
  [ "$only" = mine ] || one "$BASEURL" "$OUT/base" "$part" "$env"
  one "$MINE" "$OUT/mine" "$part" "$env"
done
bash "$SLOT" give $LANE >/dev/null
bash "$SLOT" give-heavy $LANE >/dev/null
echo "$(date +%H:%M:%S) done"
for d in base mine; do node "$HERE/../r10-smooth-bars.mjs" "$OUT/$d" > "$OUT/$d/bars.md" 2>&1; done
