#!/usr/bin/env bash
# Round 12, the sitting (notes/r12-sit.md): wait for a machine fit to start the sitting's chain ("run it when free").
#   bash scripts/r12/sit-wait.sh "<cap, as date -d reads it>"      e.g. "2026-12-19 10:30"
# Reads sit-state.ps1 every 5 minutes, and exits 0 when two readings in a row, 5 minutes apart, read "fit" (on mains,
# 1.5 GB free, no live Playwright browser) with no Ableton Live process. sit-state.ps1 only labels Ableton Live, but on
# 17 December every timed take beside it stalled, so the sitting does not start beside it (ableton-mcp and
# AbletonAudioCpl alone do not count; none of the owner's processes is touched). Exits 5 on an event 41, 1001 or 6008
# in the System log since the wait began, 7 when the cap passes first.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
OUT="${OUT:-$MAIN/shots/r12/sit}"
LOG="$OUT/sit.log"
CAP_AT="$1"
CAP=$(date -d "$CAP_AT" +%s) || exit 2
STATE_PS="$(cygpath -w "$HERE/sit-state.ps1")"
say() { echo "$(date '+%m-%d %H:%M:%S') wait: $*" | tee -a "$LOG"; }
T0=$(date '+%Y-%m-%dT%H:%M:%S')
syslog() {
  powershell.exe -NoProfile -NonInteractive -Command "\$e = @(Get-WinEvent -FilterHashtable @{LogName='System'; Id=41,1001,6008; StartTime=[datetime]'$T0'} -ErrorAction SilentlyContinue); if (\$e.Count) { (\$e | ForEach-Object { \$_.TimeCreated.ToString('HH:mm:ss') + ' ' + \$_.Id }) -join ', ' } else { 'none' }" 2>/dev/null | tr -d '\r'
}
say "begins (the cap $CAP_AT): two readings 5 minutes apart, fit with no Ableton Live"
n=0
while :; do
  ev=$(syslog)
  [ "$ev" != none ] && { say "the System log's 41, 1001 and 6008 since $T0: $ev: stopping"; exit 5; }
  [ "$(date +%s)" -ge "$CAP" ] && { say "the cap $CAP_AT has passed: stopping"; exit 7; }
  st=$(powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$STATE_PS" 2>/dev/null | tr -d '\r')
  if [ "${st%% *}" = fit ] && [[ "$st" == *"no Ableton Live"* ]]; then n=$((n + 1)); else n=0; fi
  say "$n | $st"
  [ "$n" -ge 2 ] && { say "fit twice, 5 minutes apart, with no Ableton Live: starting"; exit 0; }
  sleep 300
done
