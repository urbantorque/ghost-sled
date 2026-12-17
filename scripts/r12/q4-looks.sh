#!/usr/bin/env bash
# Round 12, q4: the stills of q4's changes (scripts/r12/q4-looks.js; the gate's row by m1-gates.js), guarded as the count
# (scripts/r12/q4-guard.sh): the release on 4956 (before: the base, after: AFTER_DIST), the dev server on 4957 (this
# worktree, for the overlay harness). Jobs that share a side and a config ride one take (NEXT).
#   AFTER_DIST=<dist> bash scripts/r12/q4-looks.sh [job ...]
#   jobs: held (item 8, both sides), details (item 1, desk and 390), room (item 1, the title's room, desk), lines (item 7,
#         desk, 390, 320),
#         gates (item 5, Lanternfall's first gate at 390x844, 320x568 and 844x390, by touch)
LANE=${LANE:-r12-q4-looks}
BUDGET_S=${BUDGET_S:-5400}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-q4/scripts/r12/q4-guard.sh"
L="$OUT/looks/"
mkdir -p "$L"
SAVE1=$(cd "$WT" && node -e "process.stdout.write(JSON.stringify(require('./scripts/playtest/fixtures/mid-1.json').save))")
look_job() { # side cfg tag fields-without-braces
  local side="$1" cfg="$2" tag="$3"
  QF="$4"
  run3 "$side" "$tag" "$cfg" "$L" "playwright-cli -s=\"$S\" eval \"window.__q4l = { out: '$L', tag: '$tag', \$QF }\" >/dev/null 2>&1" "$WT/scripts/r12/q4-looks.js" 400 "$L/$tag.json"
}
gate_job() { # tag cfg
  local tag="$1" cfg="$2" dir="$OUT/looks/gates/$1/"
  mkdir -p "$dir"
  GSAVE="$SAVE1"
  run3 after "$tag" "$cfg" "$dir" "playwright-cli -s=\"$S\" eval \"window.__m1g = { base: 'http://127.0.0.1:4956/', out: '$dir', tag: '$tag', save: \$GSAVE, ms: [4], mode: 'start', touch: true }\" >/dev/null 2>&1" "$WT/scripts/r12/m1-gates.js" 900 "$dir/result.json"
}
R=http://127.0.0.1:4956/
D=http://127.0.0.1:4957/
for j in ${*:-held details lines gates}; do
  case "$j" in
    held)
      NEXT="before cg-1280-headless.config.json" look_job before cg-1280-headless.config.json held-a-m0 "base: '$R', mode: 'held', m: 0, z: 600"
      NEXT="" look_job before cg-1280-headless.config.json held-a-m2 "base: '$R', mode: 'held', m: 2, z: 600"
      NEXT="after cg-1280-headless.config.json" look_job after cg-1280-headless.config.json held-b-m0 "base: '$R', mode: 'held', m: 0, z: 600"
      NEXT="" look_job after cg-1280-headless.config.json held-b-m2 "base: '$R', mode: 'held', m: 2, z: 600" ;;
    details)
      NEXT="after cg-1280-headless.config.json" look_job after cg-1280-headless.config.json details-desk "base: '$D', mode: 'details', scenario: 'results-finish'"
      NEXT="" look_job after cg-1280-headless.config.json room-desk "base: '$D', mode: 'room', scenario: 'title-ladder'"
      NEXT="" look_job after mobile-headless.config.json details-390 "base: '$D', mode: 'details', scenario: 'results-finish', touch: true" ;;
    lines)
      NEXT="" look_job after cg-1280-headless.config.json lines-desk "base: '$D', mode: 'line'"
      NEXT="" look_job after mobile-headless.config.json lines-390 "base: '$D', mode: 'line'"
      NEXT="" look_job after phone320-headless.config.json lines-320 "base: '$D', mode: 'line'" ;;
    gates)
      NEXT="" gate_job lf-390 mobile-headless.config.json
      NEXT="" gate_job lf-320 phone320-headless.config.json
      NEXT="" gate_job lf-844 land-844-headless.config.json ;;
  esac
done
say "looks sitting done"
