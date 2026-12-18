#!/usr/bin/env bash
# Round 12, the sitting (notes/r12-sit.md): sit.sh's batches one after another, the System log read after each.
#   bash scripts/r12/sit-chain.sh <deadline HH:MM> "<parts of batch 1>" "<parts of batch 2>" ...
# After each batch: events 41, 1001 and 6008 in the System log since the chain began end the chain (exit 5); a batch
# that stopped (sit.sh's 8 or 9: the machine unfit) ends it with that code, for the lane to wait 30 minutes and start the
# rest again (a probe already done is skipped). No batch starts after the deadline (the brief's four hours): exit 6
# when batches were left at it, 0 when every batch ran.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="${OUT:-C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/sit}"
DEADLINE="$1"; shift
LOG="$OUT/sit.log"
say() { echo "$(date '+%m-%d %H:%M:%S') chain: $*" | tee -a "$LOG"; }
T0=$(date '+%Y-%m-%dT%H:%M:%S')
syslog() {
  powershell.exe -NoProfile -NonInteractive -Command "\$e = @(Get-WinEvent -FilterHashtable @{LogName='System'; Id=41,1001,6008; StartTime=[datetime]'$T0'} -ErrorAction SilentlyContinue); if (\$e.Count) { (\$e | ForEach-Object { \$_.TimeCreated.ToString('HH:mm:ss') + ' ' + \$_.Id }) -join ', ' } else { 'none' }" 2>/dev/null | tr -d '\r'
}
# The deadline as a clock time: today's, or tomorrow's when it is already past (a chain begun at 23:40 for 03:10).
DL=$(date -d "$DEADLINE" +%s)
[ "$DL" -le "$(date +%s)" ] && DL=$(date -d "tomorrow $DEADLINE" +%s)
for batch in "$@"; do
  [ "$(date +%s)" -ge "$DL" ] && { say "the deadline $DEADLINE has passed: not starting \"$batch\""; exit 6; }
  say "batch \"$batch\" begins"
  # shellcheck disable=SC2086
  bash "$HERE/sit.sh" $batch
  rc=$?
  ev=$(syslog)
  say "batch \"$batch\" ended ($rc); the System log's 41, 1001 and 6008 since $T0: $ev"
  [ "$ev" != none ] && { say "an event in the System log: stopping"; exit 5; }
  [ "$rc" = 0 ] || { say "the batch stopped ($rc): stopping"; exit "$rc"; }
  sleep 30
done
say "done"
