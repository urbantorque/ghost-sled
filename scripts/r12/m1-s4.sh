#!/usr/bin/env bash
# Round 12, m1 (S4, read apart: brief item 3): round 11's looks capture (notes/r11-looks.md 2, DECISIONS 437) on the
# merged tree: the plan's set pieces as motion strips (r11-course0-sp.js on a dev server of the merged tree, High,
# 1280x720, the HUD's DOM hidden, a virtual clock), every ride in one browser and one take of the slot. The plan is
# round 11's (shots/r11/looks/sp-plan.json) or, where the merged sim moved a tick, the same riders' new ticks
# (m1-s4-pool.ts and m1-s4-plan.mjs, run first in the heavy slot with no browser open).
#   bash scripts/r12/m1-s4.sh <plan.json> [redo tag]
LANE=r12-m1-s4
BUDGET_S=${BUDGET_S:-7200}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-m1/scripts/r12/m1-guard.sh"
PLAN="$1"
DIR="$OUT/s4/"
mkdir -p "$DIR/raw"
node "$WT/scripts/r12/m1-s4-batch.mjs" "$PLAN" http://127.0.0.1:4917/ "$DIR/raw/" high > "$DIR/batch.js"
# (15 December, 10:45: a second argument names a redo's result, result-<tag>.json, so the first is kept.)
run3 r12 "s4${2:+-$2}" cli-headless.config.json "$DIR" "warm http://127.0.0.1:4917/ http://127.0.0.1:4917/" "$DIR/batch.js" 2400 "$DIR/result${2:+-$2}.json"
say "s4 sitting done"
