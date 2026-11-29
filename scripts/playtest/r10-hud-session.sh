#!/usr/bin/env bash
# Round 10, the hud lane: one hold of the machine's browser slot (browser-slot.sh, as r10-hud-session) for a batch of
# this lane's captures, run one after another with R10_HELD=1 so none of them gives the slot back early:
#   frames  r10-hud-frames.sh <forms> <name> <sets...>      (the HUD's moments at fixed ticks)
#   play    r10-hud-play.sh <forms> <name> <jobs...>        (the play lane's sampler, for r10-play-bars.mjs)
#   lowdom  r10-hud-lowdom.sh [passes] [mountain]           (the page's work at Low 6x, base against this lane)
# Steps are separated by "::".
#   bash scripts/playtest/r10-hud-session.sh frames desk,phone look2 first near :: play cg907,cg800 play first="{ part: 'first', runs: 2 }" :: lowdom 3 0
ROOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
HERE="$(cd "$(dirname "$0")" && pwd)"
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
bash "$SLOT" take r10-hud-session >/dev/null
echo "$(date +%H:%M:%S) took the slot"
export R10_HELD=1
step=()
runstep() {
  [ ${#step[@]} -eq 0 ] && return
  local kind="${step[0]}"
  echo "$(date +%H:%M:%S) step: ${step[*]}"
  case "$kind" in
    frames) bash "$HERE/r10-hud-frames.sh" "${step[@]:1}" ;;
    play) bash "$HERE/r10-hud-play.sh" "${step[@]:1}" ;;
    lowdom) bash "$HERE/r10-hud-lowdom.sh" "${step[@]:1}" ;;
    *) echo "unknown step $kind" ;;
  esac
  step=()
}
for a in "$@"; do
  if [ "$a" = "::" ]; then runstep; else step+=("$a"); fi
done
runstep
bash "$SLOT" give r10-hud-session >/dev/null
echo "$(date +%H:%M:%S) gave the slot back"
