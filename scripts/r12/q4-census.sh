#!/usr/bin/env bash
# Round 12, q4 (item 8): m2b's census (scripts/r12/m2b-sends.js, mode census) of what is sent each frame, and q4's GPU
# readback (scripts/r12/q4-gpu.mjs's code in the same pages), on the base (before: 4956 serves dist-fcb19577) and on
# this branch (after: AFTER_DIST), guarded as the count (scripts/r12/q4-guard.sh). Times nothing: Q4_BATTERY_OK=1 lets
# it run off mains. Pinecrest (m 0) and Ember Peak (m 2): held at 600 m for 10 s, and riding 20 s from 600 m.
#   AFTER_DIST=<dist> [Q4_BATTERY_OK=1] bash scripts/r12/q4-census.sh [census] [gpu]
LANE=${LANE:-r12-q4-census}
BUDGET_S=${BUDGET_S:-3600}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-q4/scripts/r12/q4-guard.sh"
C="$OUT/census/"
mkdir -p "$C"
CFG=cg-1280-headless.config.json
GPU=$(cd "$WT" && node -e "
const l = require('child_process').execSync('node scripts/r12/q4-gpu.mjs 4956').toString().trim().split('\n')[0];
const c = JSON.parse(l.slice(l.indexOf('{')));
process.stdout.write(JSON.stringify({ init: c.init, setup: c.setup }));")
page() { # side name gpu(0|1) fields-as-JSON-without-braces
  local side="$1" name="$2" g="$3" b64
  b64=$(node -e "
const f = JSON.parse('{' + process.argv[1] + '}');
const g = process.argv[2] === '1' ? JSON.parse(process.argv[3]) : {};
const c = Object.assign({ name: process.argv[4], base: 'http://127.0.0.1:4956/', path: '', mode: 'census', top: 120 }, f, g);
process.stdout.write(Buffer.from(JSON.stringify(c)).toString('base64'));" "$4" "$g" "$GPU" "$name")
  run3 "$side" "$name" "$CFG" "$C" "playwright-cli -s=\"$S\" eval \"window.__m2Cfg = JSON.parse(atob('$b64'))\" >/dev/null 2>&1" "$WT/scripts/r12/m2b-sends.js" 400 "$C/$name.json"
}
for j in ${*:-census gpu}; do
  for side in before after; do
    case "$j" in
      census)
        NEXT="$side $CFG" page "$side" "census-$side-m0-held" 0 '"m":0,"held":true,"holds":[600],"seconds":10'
        NEXT="$side $CFG" page "$side" "census-$side-m0-ride" 0 '"m":0,"from":600,"seconds":20'
        NEXT="$side $CFG" page "$side" "census-$side-m2-held" 0 '"m":2,"held":true,"holds":[600],"seconds":10'
        NEXT="" page "$side" "census-$side-m2-ride" 0 '"m":2,"from":600,"seconds":20' ;;
      gpu)
        NEXT="$side $CFG" page "$side" "gpu-$side-m0-held" 1 '"m":0,"held":true,"holds":[600],"seconds":12,"top":20'
        NEXT="$side $CFG" page "$side" "gpu-$side-m0-ride" 1 '"m":0,"from":600,"seconds":25,"top":20'
        NEXT="" page "$side" "gpu-$side-m2-ride" 1 '"m":2,"from":600,"seconds":25,"top":20' ;;
    esac
  done
done
say "census sitting done"
