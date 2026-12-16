#!/usr/bin/env bash
# Round 12, p1 (F3): the economy priced again on the pools made on the window (DECISIONS 467: r1-bestpay.ts --ride, then
# --price, into a fresh folder). f3's guarded grid (shots/r12/f3/econ575d.sh), on this lane's worktree as committed:
# the four parts and the price, each in its own heavy hold. Each part waits for a calm machine (no live browser, ours or
# another project's; on mains; our browser slots free; 1.5 GB of memory free, the main lane's rule after the 15 December
# blue screens), then takes the heavy slot. If a browser opens while a part
# rides, the part is stopped, the slot given back, and it waits for calm again; r1-bestpay keeps every ride already
# written and skips it on the next try. Nothing may be committed on the branch while it rides: every ride carries the
# commit it was ridden on, and --price refuses a folder that mixes them.
#   bash scripts/r12/p1-econ.sh <out folder>      (log: <out folder>.log)
#   P1_CELLS=d1-alt,d0-alt P1_PARTS=2 bash scripts/r12/p1-econ.sh <out folder>
# (After the critic's read, minor 7: P1_CELLS rides only those cells, in P1_PARTS parts, four when it is not given.)
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
WT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-p1"
D="$1"
[ -n "$D" ] || { echo "usage: p1-econ.sh <out folder>"; exit 1; }
mkdir -p "$D"
L="$D.log"
say() { echo "== $* ($(date '+%F %T'))" >> "$L"; }
browsers() { powershell.exe -NoProfile -NonInteractive -Command "@(Get-CimInstance Win32_Process -Filter \"Name like '%chrom%' or Name like 'msedge%' or Name like 'headless_shell%'\" | Where-Object { (\$_.Name -like 'headless_shell*' -or \$_.CommandLine -like '*playwright_chromiumdev_profile*') -and \$_.CommandLine -notlike '*--type=*' }).Count" 2>/dev/null | tr -d '\r '; }
free_mb() { powershell.exe -NoProfile -Command '[math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024)' 2>/dev/null | tr -d '\r '; }
mains() { powershell.exe -NoProfile -Command '(Get-CimInstance Win32_Battery).BatteryStatus' 2>/dev/null | tr -d '\r '; }
calm() {
  local n=0 b m w f
  while :; do
    b=$(browsers); m=$(mains); w=$(bash "$SLOT" who 2>/dev/null); f=$(free_mb)
    case "$f" in ''|*[!0-9]*) f=0 ;; esac
    if [ "$b" = "0" ] && [ "$m" = "2" ] && [ "$f" -ge 1500 ] && echo "$w" | grep -q "^slot1: free" && echo "$w" | grep -q "^slot2: free"; then say "calm after $n looks, $f MB free"; return 0; fi
    [ $((n % 20)) -eq 0 ] && say "waiting for calm: browsers $b, battery $m, $f MB free, $(echo "$w" | grep '^slot' | tr '\n' ' ')"
    n=$((n + 1)); sleep 30
  done
}
step() { # $1 a name, $2.. r1-bestpay's arguments
  local name=$1; shift
  for t in $(seq 1 30); do
    calm
    local word; word=$(bash "$SLOT" take-heavy r12-p1 | tail -1)
    if [ "$word" != "heavy" ]; then say "$name: take failed: '$word'"; return 2; fi
    say "$name try $t: took heavy; git $(git -C "$WT" rev-parse --short=8 HEAD), src and scripts changed: $(git -C "$WT" status --porcelain -- src scripts | wc -l), browsers $(browsers), battery $(mains)"
    ( cd "$WT" && exec node --import tsx --import ./scripts/r12/f3-viteenv.mjs scripts/r12/r1-bestpay.ts "$@" --dir "$D" ) >> "$D/$name.log" 2>&1 &
    local v=$! cut=0
    local wv; wv=$(cat /proc/$v/winpid 2>/dev/null)
    while kill -0 $v 2>/dev/null; do
      if [ "$(browsers)" != "0" ]; then cut=1; taskkill //F //T //PID "$wv" > /dev/null 2>&1; break; fi
      sleep 10
    done
    wait $v; local r=$?
    bash "$SLOT" give-heavy r12-p1 > /dev/null 2>&1
    # (r12-lanes.md: two minutes after giving heavy before it is taken again.)
    if [ $cut = 1 ]; then say "$name try $t: stopped, a browser opened beside it; gave heavy"; sleep 120; continue; fi
    say "$name try $t: exit $r; gave heavy"
    sleep 120
    return $r
  done
  say "$name: thirty tries cut"; return 3
}
trap 'bash "$SLOT" give-heavy r12-p1 > /dev/null 2>&1' EXIT
P=${P1_PARTS:-4}
CELLS=()
[ -n "$P1_CELLS" ] && CELLS=(--cells "$P1_CELLS")
say "the grid from r12-p1 at $(git -C "$WT" rev-parse --short=8 HEAD) into $D; cells ${P1_CELLS:-all}, $P parts"
for i in $(seq 0 $((P - 1))); do
  step ride-$i --ride "${CELLS[@]}" --part $i/$P || exit 2
done
step price --price || exit 2
say "grid done"
