#!/usr/bin/env bash
# Round 12, m1b (Q6a's last two packets): Lanternfall's first charm gate at 575 m from run 2, unheld, on round-12 merged
# (f7c12c07's release build on 4916), as m1 took it (m1-gates.sh's `keys-a` and `touch390`, scripts/r12/m1-gates.js mode
# 'start'): the save mid-1 put in the page before the load, so the ride is the save's run 2, the sled riding straight
# with no hand; by keys at 1280x720 and by touch at 390x844. Guarded as the count (m1b-guard.sh), a take a job.
#   bash scripts/r12/m1b-gates.sh [lf-keys] [lf-touch]
LANE=r12-m1b-gates
BUDGET_S=${BUDGET_S:-7200}
source "C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-m1b/scripts/r12/m1b-guard.sh"
SAVE1=$(cd "$WT" && node -e "process.stdout.write(JSON.stringify(require('./scripts/playtest/fixtures/mid-1.json').save))")
gjob() { # name cfg extra
  local name="$1" cfg="$2" dir="$OUT/gates/$1/"
  EXTRA="$3"
  GSAVE="$SAVE1"
  mkdir -p "$dir"
  run3 r12 "$name" "$cfg" "$dir" "playwright-cli -s=\"$S\" eval \"window.__m1g = { base: 'http://127.0.0.1:4916/', out: '$dir', tag: '$name', save: \$GSAVE, \$EXTRA }\" >/dev/null 2>&1" "$WT/scripts/r12/m1-gates.js" 900 "$dir/result.json"
}
for j in ${*:-lf-keys lf-touch}; do
  case "$j" in
    lf-keys) gjob lf-keys cg-1280-headless.config.json "ms: [4], mode: 'start'" ;;
    lf-touch) gjob lf-touch mobile-headless.config.json "ms: [4], mode: 'start', touch: true" ;;
  esac
done
say "gates sitting done"
