#!/usr/bin/env bash
# Round 12, the q0 lane (brief items 3, 4 and 7): q0-count.js on the release build, one job a form, each in a fresh
# headless browser (cg-907 for keys at High, cg-800 for touch at Medium, as round 11 qa's sheet), the browser slot taken
# under its own lane name and given back once the browser is closed. The pilot's module comes from a dev server of the
# same tree on another origin (MODS), warmed with the release's origin.
#   bash scripts/r12/q0-count.sh <mode: count|stills> <out-name> <form> [<form> ...]
#   Q0_BASE (http://127.0.0.1:4910/, the release), MODS (http://127.0.0.1:4911/, a dev server of this tree),
#   Q0_EXTRA (more of the run-code's config, e.g. "maxRide: 20, runs: 1" for a smoke run),
#   Q0_OUTROOT (where the output folders go; shots/r12/q0 by default) and Q0_SESSION (the browser session's prefix;
#   r12-q0 by default), so another lane runs the count under its own folder and session name (round 12, q1)
MODE="$1"; NAME="$2"; shift 2
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
OUT="${Q0_OUTROOT:-$MAIN/shots/r12/q0}/$MODE/$NAME/"
BASE="${Q0_BASE:-http://127.0.0.1:4910/}"
MODS="${MODS:-http://127.0.0.1:4911/}"
EXTRA="${Q0_EXTRA:-}"
LANE="${Q0_LANE:-r12-q0-$MODE}"
mkdir -p "$OUT"
for FORM in "$@"; do
  case "$FORM" in
    keys) CFG="$ROOT/.playwright/cg-907-headless.config.json"; TIER=high; TOUCH=false ;;
    touch) CFG="$ROOT/.playwright/cg-800-headless.config.json"; TIER=medium; TOUCH=true ;;
    *) echo "unknown form $FORM"; continue ;;
  esac
  S="${Q0_SESSION:-r12-q0}-$MODE-$FORM"
  mkdir -p "$OUT/$FORM"
  bash "$MAIN/scripts/playtest/slot-take.sh" "$LANE" 120 >/dev/null || { echo "no slot"; exit 2; }
  [ "$(cut -d' ' -f1 "$MAIN/shots/r8/slots/slot1/owner" 2>/dev/null)" = "$LANE" ] || { echo "lost the slot before opening a browser"; exit 2; }
  echo "$(date +%H:%M:%S) $FORM: took the slot"
  playwright-cli -s="$S" open --config="$CFG" > "$OUT/$FORM-open.log" 2>&1 || { sleep 3; playwright-cli -s="$S" open --config="$CFG" >> "$OUT/$FORM-open.log" 2>&1; }
  # A fresh browser's first loads stall 9 to 13 s: the origin loaded once, and the pilot's modules fetched once.
  playwright-cli -s="$S" goto "${BASE}?platform=mock" >/dev/null 2>&1
  sleep 12
  playwright-cli -s="$S" eval "import('${MODS}src/bot/bot.ts').then(() => 'ok')" >/dev/null 2>&1
  sleep 3
  playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.__q0c = { base: '$BASE', out: '$OUT', tag: '$FORM', tier: '$TIER', touch: $TOUCH, mods: '$MODS', mode: '$MODE'${EXTRA:+, $EXTRA} }" >/dev/null 2>&1
  timeout 1500 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/r12/q0-count.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/$FORM.json"
  echo "$(date +%H:%M:%S) $FORM $(head -c 160 "$OUT/$FORM.json")"
  playwright-cli -s="$S" close >/dev/null 2>&1
  bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null
  echo "$(date +%H:%M:%S) $FORM: gave the slot back"
  sleep 11
done
