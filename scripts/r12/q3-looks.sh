#!/usr/bin/env bash
# Round 12, q3: the stills of q3's fixes on this worktree's release build (4918), guarded as m1's (q3-guard.sh):
#   gates-320, gates-390: the first charm gate from run 2 (the save mid-1) on Ember and Lanternfall, by touch on the small
#     and the tall phone (m1-gates.js mode 'start'): Slipstream's tag on a phone, and Lanternfall's row against the chip
#     m1 saw over its middle tag at 320x568 (item 5);
#   gates-keys: the same two by keys at 1280x720;
#   sheet-keys, sheet-touch: round 11 qa's sheet capture (r11-qa-sheet.js, as m1's sheet) for runs 1 and 2 only, the same
#     seeds, so its frames meet the moments m1's sheet found (the paid figures, the race words, the boost's tip).
#   [GSUF=-2] bash scripts/r12/q3-looks.sh [job ...]   (default: gates-320 gates-390 gates-keys sheet-keys sheet-touch;
#   the gates' stills in gates$GSUF: -2 after the critic's read of c7be3f03 was mended)
LANE=r12-q3-looks
BUDGET_S=${BUDGET_S:-10800}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-q3/scripts/r12/q3-guard.sh"
SAVE1=$(cd "$WT" && node -e "process.stdout.write(JSON.stringify(require('./scripts/playtest/fixtures/mid-1.json').save))")
gjob() { # name cfg extra
  local name="$1" cfg="$2" dir="$OUT/gates${GSUF:-}/$1/"
  EXTRA="$3"
  GSAVE="$SAVE1"
  mkdir -p "$dir"
  run3 r12 "$name" "$cfg" "$dir" "playwright-cli -s=\"$S\" eval \"window.__m1g = { base: 'http://127.0.0.1:4918/', out: '$dir', tag: '$name', save: \$GSAVE, \$EXTRA }\" >/dev/null 2>&1" "$WT/scripts/r12/m1-gates.js" 900 "$dir/result.json"
}
sjob() { # form
  local form="$1" cfg tier touch dir="$OUT/sheet/"
  case "$form" in
    keys) cfg=cg-907-headless.config.json; tier=high; touch=false ;;
    touch) cfg=cg-800-headless.config.json; tier=medium; touch=true ;;
  esac
  mkdir -p "$dir/$form"
  run3 r12 "sheet-$form" "$cfg" "$dir" "warm http://127.0.0.1:4918/ http://127.0.0.1:4919/; playwright-cli -s=\"$S\" eval \"window.__t11c = { base: 'http://127.0.0.1:4918/', out: '$dir', tag: '$form', tier: '$tier', touch: $touch, mods: 'http://127.0.0.1:4919/', chaos2: 863172, pine: true, pineAt: [1, 5], runs: 2 }\" >/dev/null 2>&1" "$WT/scripts/playtest/r11-qa-sheet.js" 1500 "$dir/$form.json"
}
for j in ${*:-gates-320 gates-390 gates-keys sheet-keys sheet-touch}; do
  case "$j" in
    gates-320) gjob gates-320 phone320-headless.config.json "ms: [2, 4], mode: 'start', touch: true" ;;
    gates-390) gjob gates-390 mobile-headless.config.json "ms: [2, 4], mode: 'start', touch: true" ;;
    gates-keys) gjob gates-keys cg-1280-headless.config.json "ms: [2, 4], mode: 'start'" ;;
    sheet-keys) sjob keys ;;
    sheet-touch) sjob touch ;;
  esac
done
say "looks sitting done"
