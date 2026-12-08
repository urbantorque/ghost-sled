#!/usr/bin/env bash
# Round 12, milestone 0, the s0 lane: one job in the heavy slot (notes/r12-lanes.md), the machine's state logged before
# and after it, and the slot given back at once.
#   bash scripts/r12/s0-heavy.sh <log file> <command> [args...]
# The command runs from the worktree's root; its output goes to the log, after a line naming what else held a slot.
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
cd "$(dirname "$0")/../.." || exit 1
log="$1"
shift
state() { powershell.exe -NoProfile -NonInteractive -Command "\$b=Get-CimInstance Win32_Battery|Select-Object -First 1; \$c=(Get-CimInstance Win32_Processor|Measure-Object -Property LoadPercentage -Average).Average; 'battery '+\$b.EstimatedChargeRemaining+'% status '+\$b.BatteryStatus+' cpu '+\$c+'%'" 2>/dev/null | tr -d '\r'; }
bash "$SLOT" take-heavy r12-s0 || exit 2
{
  echo "== $* :: $(date +%H:%M:%S) $(state) $(bash "$SLOT" who | tr '\n' ' ')"
  "$@" 2>&1
  echo "== done $(date +%H:%M:%S) $(state)"
} >> "$log"
bash "$SLOT" give-heavy r12-s0
