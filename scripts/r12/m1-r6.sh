#!/usr/bin/env bash
# Round 12, m1 (R6, brief item 2): the captures the R6 readers read, on the merged tree (round-12 at 43bdad90).
#   starts   the title and the first five seconds after the press, six saves (R0's r12-r0-starts.js), dev server 4917
#   eleven, twenty, again, walk1, eleven-t   results to read a verdict on (R0's r12-r0-capture.js, r1's jobs), dev 4917
#   rung     a finished race's results whose Run Again names the ladder's rung (q2's R-C, m1-stills.js), release 4916
#   finish   ten finishes, some close, the HUD on (m1-close.js, b1's probe carried), dev 4917
#   finish-b the same ten with two frames more after the line, 2.6 and 2.9 s, where a close finish's words stand (q2's
#            CLOSE_WORDS_MS, 2.4 s after the card) and before any results open (3 s), dev 4917
#   rung2    rung again, after the first found the Daily on Run Again (the game's day rolled to 2026-12-15 at 07:00 local
#            while the save marked 2026-12-14's ridden), with How to Ride opened by P; to r6/rung-2/, release 4916
# Guarded as the count (m1-guard.sh). Jobs on one config ride one take of the slot (m1-guard.sh's NEXT), in batches of
# about 20 minutes: starts, walk1 and eleven; twenty, again and rung (the one job that leaves a save's init script on
# the page, so last); finish; eleven-t. The fixture saves are loaded by the URL, so a batch's jobs never share one.
#   bash scripts/r12/m1-r6.sh [job ...]
LANE=r12-m1-r6
BUDGET_S=${BUDGET_S:-10800}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-m1/scripts/r12/m1-guard.sh"
DEV=http://127.0.0.1:4917/
REL=http://127.0.0.1:4916/
SAVE10R=$(cd "$WT" && node -e "const f=require('./scripts/playtest/fixtures/mid-10.json').save; delete f.grudge.gullhaven; for (const r of f.recent) if (/^daily:/.test(r.k)) r.k='daily:$UTC'; if (!f.recent.some((r) => /^daily:/.test(r.k))) f.recent.push(Object.assign({}, f.recent[0], { k: 'daily:$UTC' })); f.daily.key='$UTC'; f.daily.last='$UTC'; process.stdout.write(JSON.stringify(f))")
cap() { # job cfg touch save from runs skills seed
  local dir="$OUT/r6/$1/"
  mkdir -p "$dir"
  local ev="warm $DEV $DEV; playwright-cli -s=\"$S\" eval \"window.__t11c = { base: '$DEV', out: '$dir', tag: '$1', tier: 'high', touch: $3, save: '$4', from: $5, runs: $6, skills: [$7], seed: $8, every: 6 }\" >/dev/null 2>&1"
  run3 r12 "r6-$1" "$2" "$dir" "$ev" "$WT/scripts/playtest/r12-r0-capture.js" 1600 "$dir/result.json"
}
JOBS="${*:-starts walk1 eleven twenty again rung finish eleven-t}"
cfgof() {
  case "$1" in
    starts|walk1|eleven|twenty|again|rung|rung2) echo cg-907-headless.config.json ;;
    finish|finish-b) echo cg-1280-headless.config.json ;;
    eleven-t) echo cg-800-headless.config.json ;;
  esac
}
read -r -a JA <<< "$JOBS"
for i in "${!JA[@]}"; do
  j="${JA[$i]}"; n="${JA[$((i + 1))]:-}"
  NEXT=""
  # (A batch ends after eleven and after rung; rung's save stays in the page.)
  case "$j" in eleven|rung|rung2) n="" ;; esac
  [ -n "$n" ] && [ "$(cfgof "$j")" = "$(cfgof "$n")" ] && NEXT="r12 $(cfgof "$n")"
  case "$j" in
    starts)
      dir="$OUT/r6/starts/"; mkdir -p "$dir"
      run3 r12 r6-starts cg-907-headless.config.json "$dir" "warm $DEV $DEV; playwright-cli -s=\"$S\" eval \"window.__r0s = { base: '$DEV', out: '$dir', saves: ['fresh', 'novice-1', 'mid-2', 'novice-5', 'mid-10', 'mid-50'], at: [0.5, 1, 1.5, 2, 3, 4, 5] }\" >/dev/null 2>&1" "$WT/scripts/playtest/r12-r0-starts.js" 900 "$dir/result.json" ;;
    rung|rung2)
      dir="$OUT/r6/$([ "$j" = rung2 ] && echo rung-2 || echo rung)/"; mkdir -p "$dir"
      run3 r12 "r6-$j" cg-907-headless.config.json "$dir" "warm $REL $DEV; playwright-cli -s=\"$S\" eval \"window.__q2s = { base: '$REL', mods: '$DEV', out: '$dir', mode: 'rung', save: \$SAVE10R, m: 6, pilot: true, skill: 0.5, results: true, details: true, howto: true, tries: 2, untilRung: true }\" >/dev/null 2>&1" "$WT/scripts/r12/m1-stills.js" 900 "$dir/result.json" ;;
    finish)
      dir="$OUT/r6/finish/"; mkdir -p "$dir"
      run3 r12 r6-finish cg-1280-headless.config.json "$dir" "warm $DEV $DEV; playwright-cli -s=\"$S\" eval \"window.__clCfg = { base: '$DEV', out: '$dir', m: 0, save: 'mid-50', rider: 3, gaps: [null, 0.2, -0.3, 0.45, -0.15, 0.8, -1.2, 1.5, -0.7, 3.0] }\" >/dev/null 2>&1" "$WT/scripts/r12/m1-close.js" 1500 "$dir/result.json" ;;
    finish-b)
      dir="$OUT/r6/finish-b/"; mkdir -p "$dir"
      run3 r12 r6-finish-b cg-1280-headless.config.json "$dir" "warm $DEV $DEV; playwright-cli -s=\"$S\" eval \"window.__clCfg = { base: '$DEV', out: '$dir', m: 0, save: 'mid-50', rider: 3, gaps: [null, 0.2, -0.3, 0.45, -0.15, 0.8, -1.2, 1.5, -0.7, 3.0], at: [0.3, 0.8, 1.4, 2.2, 2.6, 2.9] }\" >/dev/null 2>&1" "$WT/scripts/r12/m1-close.js" 1500 "$dir/result.json" ;;
    eleven) cap eleven cg-907-headless.config.json false mid-10 11 2 "0.45, 0.45" 5211 ;;
    twenty) cap twenty cg-907-headless.config.json false novice-20 21 2 "0.3, 0.3" 5221 ;;
    again) cap again cg-907-headless.config.json false mid-50 51 3 "0.5, 0.42, 0.55" 5351 ;;
    walk1) cap walk1 cg-907-headless.config.json false novice-5 6 1 "0.25" 5206 ;;
    eleven-t) cap eleven-t cg-800-headless.config.json true mid-10 11 2 "0.45, 0.45" 5211 ;;
  esac
done
say "r6 sitting done"
