#!/usr/bin/env bash
# Round 10, the qa lane: r10-qa.js (one full session on a release build) per browser and size, each in a fresh headless
# browser of its own, the browser slot taken for it (polled every 0.3 s, slot-take.sh) and given back after it.
#   bash scripts/playtest/r10-qa.sh <base> <out root> <save json> <job> [<job> ...]
# A job is <browser>-<form>[:<mountain to switch to>]: browser chrome or edge, form 907 or 1920 (keys and mouse, DPR 1),
# 800 or 1080 (touch, DPR 1, a phone's or a tablet's user agent), land844 (chrome only: 844x390 at DPR 2 by touch, an
# iPhone held sideways, its insets 47, 47 and 21 px through Chrome's own override). The configs are
# .playwright/qa-<browser>-<form>.config.json; they leave out the autoplay switch the lanes' configs carry, so the sound
# waits for a real press as on CrazyGames. Frames and <job>.json go to <out root>/<job>/.
B="$1"; OUT="$2"; SAVE="$3"; shift 3
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
TAKE="$ROOT/scripts/playtest/slot-take.sh"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
LANE="${QA_LANE:-r10-qa}"
EXTRA="${QA_EXTRA:-}"
for job in "$@"; do
  form="${job%%:*}"; to="${job#*:}"; [ "$to" = "$job" ] && to=Gullhaven
  touch=false; safe=null; parts="['first', 'mid']"
  case "$form" in *-800|*-1080) touch=true ;; *-land844) touch=true; safe="{ top: 0, right: 47, bottom: 21, left: 47 }" ;; esac
  [ -n "$QA_PARTS" ] && parts="$QA_PARTS"
  cfg="$ROOT/.playwright/qa-$form.config.json"
  [ -f "$cfg" ] || { echo "no config $cfg"; continue; }
  dir="$OUT/$form"; mkdir -p "$dir"
  s="r10-qa-$form-$(date +%H%M%S)"
  bash "$TAKE" "$LANE" 600 >/dev/null || { echo "no slot"; exit 2; }
  echo "$(date +%H:%M:%S) $form: took the slot"
  playwright-cli -s="$s" open --config="$cfg" >/dev/null 2>&1
  # A fresh browser's first loads stall 9 to 13 s: the origin loaded once before anything is judged.
  playwright-cli -s="$s" goto "${B}?platform=mock" >/dev/null 2>&1
  sleep 12
  playwright-cli -s="$s" eval "window.__qa = Object.assign({ base: '$B', out: '$dir/', tag: '$form', touch: $touch, safe: $safe, save: '$SAVE', switchTo: '$to', parts: $parts }, { $EXTRA })" >/dev/null 2>&1
  timeout 1500 playwright-cli -s="$s" --raw run-code --filename="$ROOT/scripts/playtest/r10-qa.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$dir/$form.json"
  playwright-cli -s="$s" close >/dev/null 2>&1
  bash "$SLOT" give "$LANE" >/dev/null
  # (A beat before the next take, so a lane waiting on the slot gets its turn.)
  sleep 3
  echo "$(date +%H:%M:%S) $form: gave the slot back; $(head -c 160 "$dir/$form.json")"
done
