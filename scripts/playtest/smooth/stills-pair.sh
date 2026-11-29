#!/usr/bin/env bash
# Round 10, the smooth lane: stills (stills.js: a pool rider replayed on a virtual clock, the same tick on any build
# with the same sim) of a few metres on chosen mountains and tiers, on two builds, and each pair's difference
# (ffmpeg's PSNR, inf where the two are the same to the bit). For a change meant to leave the picture as it was. Takes
# the browser slot as r10-smooth for its run and gives it back.
#   bash scripts/playtest/smooth/stills-pair.sh <base url> <mine url> <abs out> "<tier:m ...>" "<zs json>"
#   bash scripts/playtest/smooth/stills-pair.sh http://127.0.0.1:4911/ http://127.0.0.1:4910/ C:/.../pairs "high:0 high:5 high:7 low:0" "[300,1200,2400]"
BASEURL="$1"; MINE="$2"; OUT="$3"; LIST="$4"; ZS="${5:-[300,1200,2400]}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
SL="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
FF="$ROOT/node_modules/ffmpeg-static/ffmpeg.exe"
LANE=r10-smooth2-stills
# (Round 10, the smooth2 lane: AT, seconds, rides at that page time on both builds: stills.js at.)
for i in $(seq 1 7200); do
  if [ ! -d "$SL/slot1" ]; then bash "$SLOT" take $LANE >/dev/null; [ "$(cut -d' ' -f1 "$SL/slot1/owner" 2>/dev/null)" = $LANE ] && break; fi
  [ "$(cut -d' ' -f1 "$SL/slot1/owner" 2>/dev/null)" = $LANE ] && break
  sleep 0.5
done
echo "$(date +%H:%M:%S) took the slot"
S=$LANE
for tm in $LIST; do
  t=${tm%%:*}; m=${tm#*:}
  for side in base mine; do
    url=$BASEURL; [ $side = mine ] && url=$MINE
    dir="$OUT/$side/$t"; mkdir -p "$dir"
    playwright-cli -s=$S open --config="$ROOT/.playwright/cli-headless.config.json" >/dev/null 2>&1
    playwright-cli -s=$S goto "$url" >/dev/null 2>&1
    playwright-cli -s=$S eval "window.__stillsCfg = { base: '$url', out: '$dir/', tier: '$t', m: $m, demo: 0, zs: $ZS, at: ${AT:-0} }" >/dev/null 2>&1
    (cd "$ROOT" && timeout 420 playwright-cli -s=$S --raw run-code --filename=scripts/playtest/stills.js) > "$dir-m$m.json" 2>&1
    playwright-cli -s=$S close >/dev/null 2>&1
    echo "$(date +%H:%M:%S) $side $t m$m $(ls "$dir" | grep -c "^m$m-")"
  done
done
bash "$SLOT" give $LANE >/dev/null
echo "$(date +%H:%M:%S) gave the slot"
for f in "$OUT"/base/*/*.png; do
  rel=${f#"$OUT/base/"}; g="$OUT/mine/$rel"
  [ -f "$g" ] || { echo "$rel: no pair"; continue; }
  psnr=$("$FF" -hide_banner -i "$f" -i "$g" -lavfi psnr -f null - 2>&1 | grep -o 'average:[^ ]*' | head -1)
  echo "$rel $psnr"
done
