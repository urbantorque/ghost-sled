#!/usr/bin/env bash
# Round 11, the qa lane: r11-qa.js (one full session on a release build: a first visit, a save at run 6 and its first
# lamplit line, a mid-50 save) per browser and size, each in a fresh headless browser of its own (the real Chrome or
# Edge, Playwright's own temporary profile), the browser slot taken for it and given back after it, the browser closed
# first (since DECISIONS 443 a take waits while any playwright Chrome or Edge is open).
#   bash scripts/playtest/r11-qa.sh <base> <out root> <mid save json> <run-6 save json> <job> [<job> ...]
# Jobs as r10-qa.sh's: <browser>-<form>[:<mountain to switch to>], browser chrome or edge, form 907 or 1920 (keys and
# mouse), 800 or 1080 (touch), land844 (chrome, 844x390 at DPR 2 by touch, an iPhone's insets 47, 47 and 21 px).
# QA_PARTS="['first']" runs a part alone; QA_EXTRA adds to window.__qa (e.g. "q: '?platform=mock&mockAds=1&debug'").
# Round 10's: scripts/playtest/r10-qa.sh.
B="$1"; OUT="$2"; SAVE="$3"; SIX="$4"; shift 4
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
SLOT="$MAIN/scripts/playtest/browser-slot.sh"
LANE="${QA_LANE:-r11-qa}"
EXTRA="${QA_EXTRA:-}"
for job in "$@"; do
  form="${job%%:*}"; to="${job#*:}"; [ "$to" = "$job" ] && to=Gullhaven
  touch=false; safe=null; parts="['first', 'six', 'mid']"
  case "$form" in *-800|*-1080) touch=true ;; *-land844) touch=true; safe="{ top: 0, right: 47, bottom: 21, left: 47 }" ;; esac
  [ -n "$QA_PARTS" ] && parts="$QA_PARTS"
  cfg="$ROOT/.playwright/qa-$form.config.json"
  [ -f "$cfg" ] || { echo "no config $cfg"; continue; }
  dir="$OUT/$form"; mkdir -p "$dir"
  s="r11-qa-$form"
  bash "$MAIN/scripts/playtest/slot-take.sh" "$LANE" 600 >/dev/null || { echo "no slot"; exit 2; }
  [ "$(cut -d' ' -f1 "$MAIN/shots/r8/slots/slot1/owner" 2>/dev/null)" = "$LANE" ] || { echo "lost the slot before opening a browser"; exit 2; }
  echo "$(date +%H:%M:%S) $form: took the slot"
  playwright-cli -s="$s" open --config="$cfg" >/dev/null 2>&1
  # A fresh browser's first loads stall 9 to 13 s: the origin loaded once before anything is judged.
  playwright-cli -s="$s" goto "${B}?platform=mock" >/dev/null 2>&1
  sleep 12
  playwright-cli -s="$s" eval "window.__qa = Object.assign({ base: '$B', out: '$dir/', tag: '$form', touch: $touch, safe: $safe, save: '$SAVE', six: '$SIX', switchTo: '$to', parts: $parts }, { $EXTRA })" >/dev/null 2>&1
  timeout 1800 playwright-cli -s="$s" --raw run-code --filename="$ROOT/scripts/playtest/r11-qa.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$dir/$form.json"
  playwright-cli -s="$s" close >/dev/null 2>&1
  bash "$SLOT" give "$LANE" >/dev/null
  echo "$(date +%H:%M:%S) $form: gave the slot back; $(head -c 160 "$dir/$form.json")"
  sleep 11
done
