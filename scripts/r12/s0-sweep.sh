#!/usr/bin/env bash
# Round 12, milestone 0, the s0 lane: the odds sweep in the heavy slot, one process at a time, the slot given back
# between batches so the other lanes get their turn (notes/r12-lanes.md).
#   bash scripts/r12/s0-sweep.sh <seeds> [<tune>]
# Batch 1: the lab's pilots (novice, mid, expert, first). Batch 2: the bot at 0.15, 0.45 and 0.8. Each writes its own
# JSON under the main checkout's shots/r12/s0/; s0-digest.mjs reads them together.
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
OUT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/s0"
cd "$(dirname "$0")/../.." || exit 1
seeds="${1:-40}"
tune="$2"
tag="${tune:+-$tune}"
targ=()
[ -n "$tune" ] && targ=(--tune "$tune")
state() { powershell.exe -NoProfile -NonInteractive -Command "\$b=Get-CimInstance Win32_Battery|Select-Object -First 1; \$c=(Get-CimInstance Win32_Processor|Measure-Object -Property LoadPercentage -Average).Average; 'battery '+\$b.EstimatedChargeRemaining+'% status '+\$b.BatteryStatus+' cpu '+\$c+'%'" 2>/dev/null | tr -d '\r'; }
for batch in lab bots; do
  if [ "$batch" = lab ]; then pilots=novice,mid,expert,first; else pilots=bot15,bot45,bot80; fi
  bash "$SLOT" take-heavy r12-s0 || exit 2
  echo "== $batch $(date +%H:%M:%S) $(state) $(bash "$SLOT" who | tr '\n' ' ')"
  npx tsx scripts/r12/s0-odds.ts --seeds "$seeds" --pilots "$pilots" "${targ[@]}" --out "$OUT/odds-$batch$tag.json"
  echo "== $batch done $(date +%H:%M:%S) $(state)"
  bash "$SLOT" give-heavy r12-s0
  if [ "$batch" = lab ]; then sleep 20; fi
done
