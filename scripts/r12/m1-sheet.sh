#!/usr/bin/env bash
# Round 12, m1 (Q6's sheet and the new-player critic, brief item 1): round 11 qa's sheet capture (scripts/playtest/
# r11-qa-sheet.js, clear5's: a first visit, runs 1 to 6 by the game's bot at a new player's skill, run 2's chaos held,
# Home and Pinecrest's Ride after runs 1 and 5) on the merged release build, keys at 907x510 (High) and touch at 800x450
# (Medium), the pilot's module from a dev server of the same tree. Guarded as the count (m1-guard.sh), a take a form.
#   bash scripts/r12/m1-sheet.sh [keys] [touch]
LANE=r12-m1-sheet
BUDGET_S=${BUDGET_S:-10800}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-m1/scripts/r12/m1-guard.sh"
DIR="$OUT/sheet/"
for form in ${*:-keys touch}; do
  case "$form" in
    keys) cfg=cg-907-headless.config.json; tier=high; touch=false ;;
    touch) cfg=cg-800-headless.config.json; tier=medium; touch=true ;;
  esac
  mkdir -p "$DIR/$form"
  ev="warm http://127.0.0.1:4916/ http://127.0.0.1:4917/; playwright-cli -s=\"$S\" eval \"window.__t11c = { base: 'http://127.0.0.1:4916/', out: '$DIR', tag: '$form', tier: '$tier', touch: $touch, mods: 'http://127.0.0.1:4917/', chaos2: 863172, pine: true, pineAt: [1, 5] }\" >/dev/null 2>&1"
  run3 r12 "sheet-$form" "$cfg" "$DIR" "$ev" "$WT/scripts/playtest/r11-qa-sheet.js" 2700 "$DIR/$form.json"
done
say "sheet sitting done"
