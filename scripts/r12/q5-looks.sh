#!/usr/bin/env bash
# Round 12, q5: the stills and traces of q5's items (scripts/r12/q5-looks.js), guarded as the count (q5-guard.sh): the
# release on 4970 (before: the base, or AFTER_DIST's after), the dev server on 4971 (this worktree as it stands).
#   [AFTER_DIST=<dist>] bash scripts/r12/q5-looks.sh [job ...]
#   jobs: row1-before row1-dev row1-after (item 1), trace (items 2 and 3), fps (items 4 and 5), settings (item 7),
#         title-before title-dev title-mid-before title-mid-dev (item 8), results-before results-dev (item 6),
#         phone390 phone320 (the changes on a phone, fresh pages, by touch)
LANE=${LANE:-r12-q5-looks}
BUDGET_S=${BUDGET_S:-5400}
Q4_BATTERY_OK=${Q4_BATTERY_OK:-1}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-q5/scripts/r12/q5-guard.sh"
L="$OUT/looks/"
mkdir -p "$L"
MID="$MAIN/shots/r12/qa/fixtures/mid-50.json"
OLD="$MAIN/shots/r12/qa/oldsave/r11-save.json"
# (The critic's n4: the round 11 save with the Daily and Cup door's "New" in place of the Garage's.)
DAILY="$MAIN/shots/r12/q5/fixtures/r11-daily-new.json"
BT="${BADGE_TAG:-pre}"
BADGES="saves: [['$OLD', '-garage'], ['$DAILY', '-daily']]"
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
    title-before) look_job before cg-907-headless.config.json title-before 600 "base: '$R', mode: 'title', save: '$OLD', sizes: [[907, 510], [800, 450], [960, 540]]" ;;
    title-dev) look_job before cg-907-headless.config.json title-dev 600 "base: '$D', mode: 'title', save: '$OLD', sizes: [[907, 510], [800, 450], [960, 540]]" ;;
    title-mid-before) look_job before cg-907-headless.config.json title-mid-before 600 "base: '$R', mode: 'title', save: '$MID', sizes: [[907, 510]]" ;;
    title-mid-dev) look_job before cg-907-headless.config.json title-mid-dev 600 "base: '$D', mode: 'title', save: '$MID', sizes: [[907, 510]]" ;;
    title-side-before) look_job before land-844-headless.config.json title-side-before 600 "base: '$R', mode: 'title', save: '$OLD', sizes: [[844, 390]]"
      look_job before land-740-headless.config.json title-side740-before 600 "base: '$R', mode: 'title', save: '$OLD', sizes: [[740, 360]]" ;;
    title-side-after) look_job after land-844-headless.config.json title-side-after 600 "base: '$R', mode: 'title', save: '$OLD', sizes: [[844, 390]]"
      look_job after land-740-headless.config.json title-side740-after 600 "base: '$R', mode: 'title', save: '$OLD', sizes: [[740, 360]]" ;;
    title-wide-before) look_job before cg-907-headless.config.json title-wide-before 600 "base: '$R', mode: 'title', save: '$OLD', sizes: [[1000, 560], [1024, 576], [960, 540]]" ;;
    title-wide-after) look_job after cg-907-headless.config.json title-wide-after 600 "base: '$R', mode: 'title', save: '$OLD', sizes: [[1000, 560], [1024, 576], [960, 540]]" ;;
    badges) look_job after cg-907-headless.config.json badges-$BT-desk 900 "base: '$R', mode: 'title', $BADGES, sizes: [[907, 510], [800, 450], [960, 540]]"
      look_job after land-844-headless.config.json badges-$BT-844 600 "base: '$R', mode: 'title', $BADGES, sizes: [[844, 390]]"
      look_job after land-740-headless.config.json badges-$BT-740 600 "base: '$R', mode: 'title', $BADGES, sizes: [[740, 360]]"
      look_job after mobile-headless.config.json badges-$BT-390 600 "base: '$R', mode: 'title', $BADGES, sizes: [[390, 844]]" ;;
    phone390) look_job before mobile-headless.config.json phone390-results 900 "base: '$D', mode: 'results', sizes: [[390, 844]], runs: 2"
      look_job before mobile-headless.config.json phone390-title 600 "base: '$D', mode: 'title', save: '$OLD', sizes: [[390, 844]]"
      look_job before mobile-headless.config.json phone390-settings 600 "base: '$D', mode: 'settings', save: '$MID', sizes: [[390, 844]]"
      look_job before mobile-headless.config.json phone390-fps 900 "base: '$D', mode: 'fps', save: '$MID', sizes: [[390, 844]]" ;;
    phone390-fps) look_job before mobile-headless.config.json phone390-fps 900 "base: '$D', mode: 'fps', save: '$MID', sizes: [[390, 844]]" ;;
    phone320) look_job before phone320-headless.config.json phone320-results 900 "base: '$D', mode: 'results', sizes: [[320, 568]], runs: 2"
      look_job before phone320-headless.config.json phone320-title 600 "base: '$D', mode: 'title', save: '$OLD', sizes: [[320, 568]]"
      look_job before phone320-headless.config.json phone320-settings 600 "base: '$D', mode: 'settings', save: '$MID', sizes: [[320, 568]]"
      look_job before phone320-headless.config.json phone320-fps 900 "base: '$D', mode: 'fps', save: '$MID', sizes: [[320, 568]]" ;;
    results-before) look_job before cg-907-headless.config.json results-before 900 "base: '$R', mode: 'results', sizes: [[800, 450], [907, 510], [844, 390]], runs: 2" ;;
    results-probe) look_job before cg-907-headless.config.json results-probe 600 "base: '$D', mode: 'results', sizes: [[800, 450]], runs: 1" ;;
    results-mid-before) look_job before cg-907-headless.config.json results-mid-before 900 "base: '$R', mode: 'results', save: '$MID', sizes: [[800, 450], [907, 510]], runs: 2" ;;
    results-mid-dev) look_job before cg-907-headless.config.json results-mid-dev 1200 "base: '$D', mode: 'results', save: '$MID', sizes: [[800, 450], [907, 510], [844, 390], [1920, 1080]], runs: 2" ;;
    results-mid-after) look_job after cg-907-headless.config.json results-mid-after 1200 "base: '$R', mode: 'results', save: '$MID', sizes: [[800, 450], [907, 510], [844, 390], [1920, 1080]], runs: 2" ;;
    results-dev) look_job before cg-907-headless.config.json results-dev 1200 "base: '$D', mode: 'results', sizes: [[800, 450], [907, 510], [844, 390], [1920, 1080]], runs: 2" ;;
  esac
done
say "looks sitting done"
