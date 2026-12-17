#!/usr/bin/env bash
# Round 12, p1: one heavy batch. Takes the heavy slot (checking the printed word, not the exit code), runs each line of
# the list $1 in this lane's worktree, one after the other, logs to $2, and gives the slot back on any exit.
#   bash scripts/r12/p1-heavy.sh <list> <log>
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
WT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-p1"
list="$1"; log="$2"
[ -f "$list" ] || { echo "no list $list"; exit 1; }
echo "== batch $(basename "$list") wants heavy at $(date '+%F %T %z'); $(bash "$SLOT" who | tr '\n' ';')" >> "$log"
# (After the 15 December blue screens, the main lane's rule: before each heavy job, at least 1.5 GB of memory free and no
# other project's browser open; the take itself waits for any live browser. Each look that waits is logged.)
browsers() { powershell.exe -NoProfile -NonInteractive -Command "@(Get-CimInstance Win32_Process -Filter \"Name like '%chrom%' or Name like 'msedge%' or Name like 'headless_shell%'\" | Where-Object { (\$_.Name -like 'headless_shell*' -or \$_.CommandLine -like '*playwright_chromiumdev_profile*') -and \$_.CommandLine -notlike '*--type=*' }).Count" 2>/dev/null | tr -d '\r '; }
free_mb() { powershell.exe -NoProfile -Command '[math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024)' 2>/dev/null | tr -d '\r '; }
while :; do
  mb=$(free_mb); br=$(browsers)
  case "$mb" in ''|*[!0-9]*) mb=0 ;; esac
  [ "$mb" -ge 1500 ] && [ "$br" = "0" ] && break
  echo "== waiting at $(date +%T): $mb MB free (1500 wanted), $br Playwright or headless browsers open (none wanted)" >> "$log"
  sleep 60
done
word=$(bash "$SLOT" take-heavy r12-p1 | tail -1)
if [ "$word" != "heavy" ]; then echo "== take failed: '$word' at $(date +%T)" >> "$log"; exit 2; fi
trap 'bash "$SLOT" give-heavy r12-p1 >/dev/null 2>&1; echo "== gave heavy at $(date +%T)" >> "$log"' EXIT
power=$(powershell.exe -NoProfile -Command '(Get-CimInstance Win32_Battery).BatteryStatus' 2>/dev/null | tr -d '\r')
echo "== took heavy at $(date +%T); $(free_mb) MB free; git $(git -C "$WT" rev-parse --short=8 HEAD), dirty files $(git -C "$WT" status --porcelain | wc -l); battery status $power (2 = mains)" >> "$log"
while IFS= read -r cmd; do
  [ -z "$cmd" ] && continue
  case "$cmd" in \#*) continue ;; esac
  echo "== $(date +%T) $cmd" >> "$log"
  ( cd "$WT" && eval "$cmd" ) >> "$log" 2>&1
  echo "== exit $? at $(date +%T)" >> "$log"
done < "$list"
