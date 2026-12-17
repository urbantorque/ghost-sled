#!/usr/bin/env bash
# Round 12, the qa lane: qa-session.js (one full session on a release build: a first visit, a save at run 6, a mid-50
# save on Lanternfall, and `?fps`'s report card) per browser and size, each in a fresh headless browser of its own (the
# real Chrome or Edge, Playwright's own temporary profile, the qa-* configs without the autoplay switch), under the
# lane's own playwright-cli session (-s=r12-qa). The browser slot is taken for each session and given back after it,
# the browser closed first; the take's printed word is checked, not its exit code. Round 11's: scripts/playtest/r11-qa.sh.
#   bash scripts/r12/qa-session.sh <base> <out root> <mid save json> <run-6 save json> <job> [<job> ...]
# Jobs: <browser>-<form>[:<mountain to switch to>], browser chrome or edge, form 907 or 1920 (keys and mouse), 800 or
# 1080 (touch), land844 (chrome, 844x390 at DPR 2 by touch, an iPhone's insets 47, 47 and 21 px).
# QA_PARTS="['first']" runs parts alone; QA_EXTRA adds to window.__qa (e.g. "q: '?platform=mock&mockAds=1&debug'").
B="$1"; OUT="$2"; SAVE="$3"; SIX="$4"; shift 4
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
SLOT="$MAIN/scripts/playtest/browser-slot.sh"
LANE="${QA_LANE:-r12-qa}"
S=r12-qa
EXTRA="${QA_EXTRA:-}"
HELD=0
finish() {
  if [ "$HELD" = 1 ]; then
    playwright-cli -s="$S" close >/dev/null 2>&1
    bash "$SLOT" give "$LANE" >/dev/null
    echo "$(date +%H:%M:%S) gave the slot back on exit"
  fi
}
trap finish EXIT
for job in "$@"; do
  form="${job%%:*}"; to="${job#*:}"; [ "$to" = "$job" ] && to=Lanternfall
  # (8c04eb90: the title reel's Gablefall shot in every session; the stair of tags upright at 390 and 320 on the phone.)
  touch=false; safe=null; parts="['first', 'six', 'mid', 'fps', 'reel']"
  case "$form" in *-800|*-1080) touch=true ;; *-land844) touch=true; safe="{ top: 0, right: 47, bottom: 21, left: 47 }"; parts="['first', 'six', 'mid', 'fps', 'reel', 'stair']" ;; esac
  [ -n "$QA_PARTS" ] && parts="$QA_PARTS"
  cfg="$ROOT/.playwright/qa-$form.config.json"
  [ -f "$cfg" ] || { echo "no config $cfg"; continue; }
  dir="$OUT/$form"; mkdir -p "$dir"
  w=$(bash "$MAIN/scripts/playtest/slot-take.sh" "$LANE" 600 | tail -1)
  [ "$w" = slot1 ] || { echo "$(date +%H:%M:%S) no slot: $w"; exit 2; }
  [ "$(cut -d' ' -f1 "$MAIN/shots/r8/slots/slot1/owner" 2>/dev/null)" = "$LANE" ] || { echo "lost the slot before opening a browser"; exit 2; }
  HELD=1
  echo "$(date +%H:%M:%S) $form: took the slot"
  playwright-cli -s="$S" open --config="$cfg" >/dev/null 2>&1
  # A fresh browser's first loads stall 9 to 13 s: the origin loaded once before anything is judged.
  playwright-cli -s="$S" goto "${B}?platform=mock" >/dev/null 2>&1
  sleep 12
  playwright-cli -s="$S" eval "window.__qa = Object.assign({ base: '$B', out: '$dir/', tag: '$form', touch: $touch, safe: $safe, save: '$SAVE', six: '$SIX', switchTo: '$to', parts: $parts }, { $EXTRA })" >/dev/null 2>&1
  timeout 1800 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/r12/qa-session.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$dir/$form.json"
  playwright-cli -s="$S" close >/dev/null 2>&1
  bash "$SLOT" give "$LANE" >/dev/null
  HELD=0
  echo "$(date +%H:%M:%S) $form: gave the slot back; $(head -c 160 "$dir/$form.json")"
  sleep 11
done
