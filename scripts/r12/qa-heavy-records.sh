#!/usr/bin/env bash
# Round 12, the qa lane (item 3): the records' replays in one hold of the heavy slot, with no browser open. Each list
# through round 11's tree (6cf26432, .claude/worktrees/r12-qa-r11) and the candidate's (this worktree), by each tree's
# own sim (qa-records.ts): the bundled pools (405 riders), the fixtures' bests and grudges, and what qa-oldsave.cjs
# wrote (round 11's bests and grudges, the new best, the live snapshots), where it has run. The take's printed word is
# checked; the slot is given back on exit.
#   bash scripts/r12/qa-heavy-records.sh
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
SLOT="$MAIN/scripts/playtest/browser-slot.sh"
WT="$MAIN/.claude/worktrees/r12-qa"
R11="$MAIN/.claude/worktrees/r12-qa-r11"
OUT="$MAIN/shots/r12/qa/records"
OLD="$MAIN/shots/r12/qa/oldsave"
LANE=r12-qa
mkdir -p "$OUT"
say() { echo "$(date +%H:%M:%S) $*"; }
HV=0
givehv() { [ "$HV" = 1 ] && bash "$SLOT" give-heavy "$LANE" >/dev/null 2>&1 && say "gave the heavy slot back"; HV=0; }
trap 'givehv' EXIT
w=$(bash "$SLOT" take-heavy "$LANE" | tail -1)
[ "$w" = heavy ] || { say "no heavy slot: $w"; exit 2; }
HV=1
say "took the heavy slot"
rep() { # name, tree tag, tree, list
  local t; t=$(date +%s)
  ( cd "$WT" && timeout 1200 npx tsx scripts/r12/qa-records.ts "$3" "$4" "$OUT/$1-$2.json" )
  say "$1 on $2: exit $? in $(($(date +%s) - t)) s"
}
for tree in r11 r12; do
  T="$WT"; [ "$tree" = r11 ] && T="$R11"
  # (8c04eb90: each tree's own bundled pools, and round 11's pools as the candidate keeps them, tests/fixtures/pools-r11.)
  rep pools "$tree" "$T" pools
  rep poolsr11 "$tree" "$T" "pools=$WT/tests/fixtures/pools-r11"
  rep fixtures "$tree" "$T" "$OUT/fixtures.json"
  [ -f "$OLD/records.json" ] && rep oldsave "$tree" "$T" "$OLD/records.json"
  [ -f "$OLD/snaps.json" ] && rep snaps "$tree" "$T" "$OLD/snaps.json"
done
givehv
say "records done"
