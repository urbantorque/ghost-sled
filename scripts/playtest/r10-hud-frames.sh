#!/usr/bin/env bash
# Round 10, the hud lane: the HUD's moments at the same ticks on any server, for looking and for blind pairs against the
# sketch lane's frames of today's game (shots/r10/sketch/frames/*-today.jpg). Runs the sketch lane's
# r10-sketch-frames.js (a pool rider replayed as the player on a virtual clock, so a mark is the same tick on any build)
# with its base and output moved. One browser on the machine through the slot (notes/r10-lanes.md).
#   bash scripts/playtest/r10-hud-frames.sh <form[,form...]> <out-folder-name> <set>... [BASE=http://127.0.0.1:4950/]
# Forms: desk, phone, cg800, cg907, cg1080, cg1920 (a comma list runs them one after another in one hold of the slot).
# Sets: first (marks at 3, 4, 12, 13, 25 s of a first ride on Pinecrest), firstall (every second to 30 s), second (a run-2
# ride, demo 9999, for the lantern's arrival), mid50 (a run-50 ride on Ember: quiet, a combo, a carve at 38 s, late), near (the last
# 300 m on Pinecrest).
ROOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
HERE="$(cd "$(dirname "$0")" && pwd)"
WT="$(cd "$HERE/../.." && pwd)"
BASE="${BASE:-http://127.0.0.1:4950/}"
forms="$1"; name="$2"; shift 2
OUT="$ROOT/shots/r10/hud/$name/"
mkdir -p "$OUT"
S=r10-hud

SLOT="$ROOT/scripts/playtest/browser-slot.sh"
# (R10_HELD=1: a caller already holds the slot, r10-hud-session.sh.)
[ -z "$R10_HELD" ] && { bash "$SLOT" take r10-hud-shots >/dev/null; }
echo "$(date +%H:%M:%S) took the slot ($forms)"
run() { # name cfg-object
  playwright-cli -s=$S goto "about:blank" >/dev/null 2>&1
  playwright-cli -s=$S eval "window.__skCfg = Object.assign({ base: '$BASE', out: '$OUT' }, $2)" >/dev/null 2>&1
  timeout 900 playwright-cli -s=$S --raw run-code --filename="$WT/scripts/playtest/r10-sketch-frames.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/$1.json"
  echo "$(date +%H:%M:%S) $1: $(head -c 200 "$OUT/$1.json")"
}
secs() { local a="" i; for i in $(seq 0 "$1"); do a="$a{ name: 's$(printf %02d "$i")', t: $i.$( [ "$i" = 0 ] && echo 3 || echo 0) },"; done; echo "$a"; }
for form in ${forms//,/ }; do
case "$form" in
  desk) CFG="$WT/.playwright/cli-headless.config.json" ;;
  phone) CFG="$WT/.playwright/mobile-headless.config.json" ;;
  cg800) CFG="$WT/.playwright/cg-800-headless.config.json" ;;
  cg907) CFG="$WT/.playwright/cg-907-headless.config.json" ;;
  cg1080) CFG="$WT/.playwright/cg-1080-headless.config.json" ;;
  cg1920) CFG="$WT/.playwright/cg-1920-headless.config.json" ;;
  *) echo "unknown form $form"; exit 1 ;;
esac
playwright-cli -s=$S open --config="$CFG" >/dev/null 2>&1
# Warm the origin: a fresh browser's first loads stall 9 to 13 s (memory: fresh-browser-load-stall).
playwright-cli -s=$S goto "$BASE" >/dev/null 2>&1
sleep 12
for set in "$@"; do
  case "$set" in
    first) run "$form-ride-first" "{ part: 'ride', field: true, tag: '$form', m: 0, demo: 9999, marks: [{ name: 's03', t: 3 }, { name: 's04', t: 4 }, { name: 's12', t: 12 }, { name: 's13', t: 13 }, { name: 's14', t: 14.5 }, { name: 's25', t: 25 }] }" ;;
    firstall) run "$form-ride-firstall" "{ part: 'ride', field: true, tag: '$form', m: 0, demo: 9999, marks: [$(secs 30)] }" ;;
    second) run "$form-ride-second" "{ part: 'ride', field: true, tag: '$form-r2', save: 'mid-1', m: 0, demo: 9999, marks: [{ name: 's06', t: 6 }, { name: 's13', t: 13 }, { name: 's20', t: 20 }] }" ;;
    mid50) run "$form-ride-mid50" "{ part: 'ride', field: true, tag: '$form-m50', save: 'mid-50', m: 2, demo: 12, marks: [{ name: 'quiet', t: 8 }, { name: 'combo', t: 14, until: 'combo', mult: 2, max: 20 }, { name: 'carve', t: 38.02 }, { name: 'late', t: 44 }] }" ;;
    near) run "$form-ride-near" "{ part: 'ride', field: true, tag: '$form-pc', m: 0, demo: 3, marks: [{ name: 'near', fromFinish: 300 }, { name: 'final', fromFinish: 120 }] }" ;;
    *) echo "unknown set $set" ;;
  esac
done
playwright-cli -s=$S close >/dev/null 2>&1
done
[ -z "$R10_HELD" ] && { bash "$SLOT" give r10-hud-shots >/dev/null; }
echo "$(date +%H:%M:%S) gave the slot back"
