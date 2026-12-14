#!/usr/bin/env bash
# Round 12, m1 (brief item 4 and the wave B addendum): every mountain's first charm gate from run 2 on the merged release
# build (scripts/r12/m1-gates.js), the save mid-1 put in the page before every load (so each ride is run 2):
#   keys at 1280x720 and touch at 390x844 (q2's forms for the row's lead), touch at 320x568 (the small phone);
#   then Lanternfall's 575 m gate with the boost's tip unlearned and a cell lit by the script at 400 m (the gate tip's
#   tick, and which tip stood if the boost's came near it), by keys and by touch.
# And f3's stills not yet taken (scripts/r12/m1-f3.js, the sled carried by the probe): a showdown's marker over the
# Cloud Sea on Lanternfall's upper course (its start injected at 420 m, the marker at 720 m), on High and on Low; a roof
# rider carried along Gablefall's roof line (mid-5, as f3's).
# Jobs that share a config and a save ride one take of the browser slot (m1-guard.sh's NEXT; an init script stays on the
# page, so a batch never mixes saves), given back after the batch (m2 times frames beside this lane).
LANE=r12-m1-gates
BUDGET_S=${BUDGET_S:-10800}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-m1/scripts/r12/m1-guard.sh"
SAVE1=$(cd "$WT" && node -e "process.stdout.write(JSON.stringify(require('./scripts/playtest/fixtures/mid-1.json').save))")
SAVE1D=$(cd "$WT" && node -e "const f=require('./scripts/playtest/fixtures/mid-1.json').save; delete f.hints.dash; if (f.hintsSeen) delete f.hintsSeen.dash; process.stdout.write(JSON.stringify(f))")
gjob() { # name cfg save extra
  local name="$1" cfg="$2" dir="$OUT/gates/$1/"
  EXTRA="$4"
  GSAVE="$3"
  mkdir -p "$dir"
  run3 r12 "$name" "$cfg" "$dir" "playwright-cli -s=\"$S\" eval \"window.__m1g = { base: 'http://127.0.0.1:4916/', out: '$dir', tag: '$name', save: \$GSAVE, \$EXTRA }\" >/dev/null 2>&1" "$WT/scripts/r12/m1-gates.js" 1200 "$dir/result.json"
}
SAVE5=$(cd "$WT" && node -e "process.stdout.write(JSON.stringify(require('./scripts/playtest/fixtures/mid-5.json').save))")
fjob() { # name save extra
  local name="$1" dir="$OUT/f3/$1/"
  EXTRA="$3"
  GSAVE="$2"
  mkdir -p "$dir"
  run3 r12 "$name" cg-1280-headless.config.json "$dir" "playwright-cli -s=\"$S\" eval \"window.__m1f = { base: 'http://127.0.0.1:4916/', out: '$dir', tag: '$name', save: \$GSAVE, \$EXTRA }\" >/dev/null 2>&1" "$WT/scripts/r12/m1-f3.js" 600 "$dir/result.json"
}
ALL="ms: [1, 2, 3, 4, 5, 7, 0, 6]"
JOBS="${*:-keys showdown showdown-low roof tip-keys touch390 tip-touch touch320}"
jk() { # a job's config and save
  case "$1" in
    keys|keys-a|showdown|showdown-low) echo "cg-1280-headless.config.json SAVE1" ;;
    roof) echo "cg-1280-headless.config.json SAVE5" ;;
    tip-keys) echo "cg-1280-headless.config.json SAVE1D" ;;
    touch390) echo "mobile-headless.config.json SAVE1" ;;
    tip-touch) echo "mobile-headless.config.json SAVE1D" ;;
    touch320) echo "phone320-headless.config.json SAVE1" ;;
  esac
}
read -r -a JA <<< "$JOBS"
for i in "${!JA[@]}"; do
  j="${JA[$i]}"; n="${JA[$((i + 1))]:-}"
  NEXT=""
  [ -n "$n" ] && [ "$(jk "$j")" = "$(jk "$n")" ] && NEXT="r12 $(jk "$n" | cut -d' ' -f1)"
  case "$j" in
    keys) gjob keys cg-1280-headless.config.json "$SAVE1" "$ALL, mode: 'start'" ;;
    # (15 December, 05:20: Frostfang, Ember, Sakura and Lanternfall again by keys: in the first sitting's keys job they met
    # servers a heavy job's cleanup had stopped.)
    keys-a) gjob keys-a cg-1280-headless.config.json "$SAVE1" "ms: [1, 2, 3, 4], mode: 'start'" ;;
    touch390) gjob touch390 mobile-headless.config.json "$SAVE1" "$ALL, mode: 'start', touch: true" ;;
    touch320) gjob touch320 phone320-headless.config.json "$SAVE1" "$ALL, mode: 'start', touch: true" ;;
    tip-keys) gjob tip-keys cg-1280-headless.config.json "$SAVE1D" "ms: [4], mode: 'tip575'" ;;
    tip-touch) gjob tip-touch mobile-headless.config.json "$SAVE1D" "ms: [4], mode: 'tip575', touch: true" ;;
    showdown) fjob showdown "$SAVE1" "mode: 'showdown', tier: 'high'" ;;
    showdown-low) fjob showdown-low "$SAVE1" "mode: 'showdown', tier: 'low'" ;;
    roof) fjob roof "$SAVE5" "mode: 'roof', tier: 'high'" ;;
  esac
done
say "gates sitting done"
