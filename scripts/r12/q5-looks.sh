#!/usr/bin/env bash
# Round 12, q5: the stills and traces of q5's items (scripts/r12/q5-looks.js), guarded as the count (q5-guard.sh): the
# release on 4970 (before: the base, or AFTER_DIST's after), the dev server on 4971 (this worktree as it stands).
#   [AFTER_DIST=<dist>] bash scripts/r12/q5-looks.sh [job ...]
#   jobs: row1-before row1-dev row1-after (item 1), trace (items 2 and 3), fps (items 4 and 5), settings (item 7),
#         title (item 8), results-before results-dev (item 6), phones (390x844 and 320x568, fresh pages)
LANE=${LANE:-r12-q5-looks}
BUDGET_S=${BUDGET_S:-5400}
Q4_BATTERY_OK=${Q4_BATTERY_OK:-1}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-q5/scripts/r12/q5-guard.sh"
L="$OUT/looks/"
mkdir -p "$L"
MID="$MAIN/shots/r12/qa/fixtures/mid-50.json"
OLD="$MAIN/shots/r12/qa/oldsave/r11-save.json"
look_job() { # side cfg tag timeout fields-without-braces
  local side="$1" cfg="$2" tag="$3" tmo="$4"
  QF="$5"
  mkdir -p "$L$tag/"
  run3 "$side" "$tag" "$cfg" "$L$tag/" "playwright-cli -s=\"$S\" eval \"window.__q5l = { out: '$L$tag/', tag: '$tag', \$QF }\" >/dev/null 2>&1" "$WT/scripts/r12/q5-looks.js" "$tmo" "$L$tag/$tag.json"
}
R=http://127.0.0.1:4970/
D=http://127.0.0.1:4971/
SIZES="[[907, 510], [800, 450], [1080, 607], [1920, 1080], [844, 390]]"
for j in ${*:-row1-before row1-dev}; do
  case "$j" in
    row1-before) look_job before cg-907-headless.config.json row1-before 900 "base: '$R', mode: 'row1', sizes: $SIZES" ;;
    row1-dev) look_job before cg-907-headless.config.json row1-dev 1200 "base: '$D', mode: 'row1', sizes: $SIZES" ;;
    row1-after) look_job after cg-907-headless.config.json row1-after 900 "base: '$R', mode: 'row1', sizes: $SIZES" ;;
    trace) look_job before cg-907-headless.config.json trace 1500 "base: '$D', mode: 'trace', sizes: [[907, 510]], passes: 2" ;;
    fps) look_job before cg-907-headless.config.json fps 1500 "base: '$D', mode: 'fps', save: '$MID', sizes: [[1920, 1080], [1080, 607], [844, 390], [907, 510], [800, 450]]" ;;
    settings) look_job before cg-907-headless.config.json settings 600 "base: '$D', mode: 'settings', save: '$MID', sizes: [[907, 510]]" ;;
    title) look_job before cg-907-headless.config.json title 600 "base: '$D', mode: 'title', save: '$OLD', sizes: [[907, 510], [800, 450]]" ;;
    results-before) look_job before cg-907-headless.config.json results-before 900 "base: '$R', mode: 'results', sizes: [[800, 450], [907, 510], [844, 390]], runs: 2" ;;
    results-dev) look_job before cg-907-headless.config.json results-dev 1200 "base: '$D', mode: 'results', sizes: [[800, 450], [907, 510], [844, 390], [1920, 1080]], runs: 2" ;;
  esac
done
say "looks sitting done"
