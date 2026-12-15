#!/usr/bin/env bash
# Round 12, m1b ("nothing lost", brief item 6): the places m1 left unchecked, each a still (scripts/r12/m1b-lost.js).
#   ride    the release build (4916) by keys at 907x510, the save mid-10 put in the page, Pinecrest, the game's bot
#           riding (its module from the dev server, 4917): How to Ride from the pause menu in the first run, q2's named
#           jump on screen, Details' "Survived"; up to three runs
#   trial   the dev server (4917, `?debug&save=mid-50&trials`), 1280x720: the week's Trial chosen in the Daily and Cup
#           room, the title's Trial card, and the Trial's first 6 s
#   esc     (19:05) as ride, one run, pausing nowhere: on its results, Details opened, then the keys' way on: Escape, then
#           Space (the Race button's named key), then Details' Back clicked and Space again, each a still with the focus
# Guarded as the count (m1b-guard.sh), a take a job.
#   bash scripts/r12/m1b-lost.sh [ride] [trial] [esc]
LANE=r12-m1b-lost
BUDGET_S=${BUDGET_S:-7200}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-m1b/scripts/r12/m1b-guard.sh"
SAVE10=$(cd "$WT" && node -e "process.stdout.write(JSON.stringify(require('./scripts/playtest/fixtures/mid-10.json').save))")
for j in ${*:-ride trial}; do
  dir="$OUT/lost/$j/"; mkdir -p "$dir"
  case "$j" in
    ride)
      LSAVE="$SAVE10"
      run3 r12 "lost-ride" cg-907-headless.config.json "$dir" "playwright-cli -s=\"$S\" eval \"window.__m1bl = { base: 'http://127.0.0.1:4916/', mods: 'http://127.0.0.1:4917/', out: '$dir', mode: 'ride', save: \$LSAVE, m: 0, skill: 0.55, runs: 3, pauseAt: 22 }\" >/dev/null 2>&1" "$WT/scripts/r12/m1b-lost.js" 1200 "$dir/result.json" ;;
    trial)
      run3 r12 "lost-trial" cg-1280-headless.config.json "$dir" "playwright-cli -s=\"$S\" eval \"window.__m1bl = { base: 'http://127.0.0.1:4917/', out: '$dir', mode: 'trial', fixture: 'mid-50' }\" >/dev/null 2>&1" "$WT/scripts/r12/m1b-lost.js" 900 "$dir/result.json" ;;
    esc)
      LSAVE="$SAVE10"
      run3 r12 "lost-esc" cg-907-headless.config.json "$dir" "playwright-cli -s=\"$S\" eval \"window.__m1bl = { base: 'http://127.0.0.1:4916/', mods: 'http://127.0.0.1:4917/', out: '$dir', mode: 'ride', save: \$LSAVE, m: 0, skill: 0.55, runs: 1, pauseAt: 9999, esc: true }\" >/dev/null 2>&1" "$WT/scripts/r12/m1b-lost.js" 900 "$dir/result.json" ;;
  esac
done
say "lost sitting done"
