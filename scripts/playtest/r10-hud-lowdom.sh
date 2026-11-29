#!/usr/bin/env bash
# Round 10, the hud lane: the page's own work at Low with the CPU throttled 6x, the round's base build against this
# lane's, interleaved, a very first run on one mountain each pass (frametrace.js: the lifecycle's style, layout, paint
# and commit, and the frame callback, ms a second), then systime.js once each (the HUD's own script, ms a frame).
# Two release builds served by `vite preview` (BASE and MINE); one browser on the machine through the slot.
#   bash scripts/playtest/r10-hud-lowdom.sh [passes] [mountain]
#   BASE=http://127.0.0.1:4951/ MINE=http://127.0.0.1:4952/
# Raw JSON to the main checkout's shots/r10/hud/lowdom/.
ROOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
HERE="$(cd "$(dirname "$0")" && pwd)"
WT="$(cd "$HERE/../.." && pwd)"
BASE="${BASE:-http://127.0.0.1:4951/}"
MINE="${MINE:-http://127.0.0.1:4952/}"
PASSES="${1:-3}"
M="${2:-0}"
OUT="$ROOT/shots/r10/hud/lowdom"
mkdir -p "$OUT"
S=r10-hud-dom
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
# (R10_HELD=1: a caller already holds the slot, r10-hud-session.sh.)
[ -z "$R10_HELD" ] && { bash "$SLOT" take r10-hud-dom >/dev/null; }
echo "$(date +%H:%M:%S) took the slot"
playwright-cli -s=$S open --config="$WT/.playwright/cli-headless.config.json" >/dev/null 2>&1
# Warm both origins: a fresh browser's first loads stall 9 to 13 s.
for u in "$BASE" "$MINE"; do playwright-cli -s=$S goto "$u" >/dev/null 2>&1; sleep 10; done
ft() { # tag url pass
  playwright-cli -s=$S goto "about:blank" >/dev/null 2>&1
  playwright-cli -s=$S eval "window.__ftCfg = { base: '$2', m: $M, tier: 'low', throttle: 6, warm: 8, seconds: 15 }" >/dev/null 2>&1
  timeout 400 playwright-cli -s=$S --raw run-code --filename="$WT/scripts/playtest/frametrace.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/ft-$1-m$M-p$3.json"
  echo "$(date +%H:%M:%S) ft $1 pass $3: $(head -c 240 "$OUT/ft-$1-m$M-p$3.json")"
}
st() { # tag url
  playwright-cli -s=$S goto "about:blank" >/dev/null 2>&1
  playwright-cli -s=$S eval "window.__stCfg = { base: '$2', m: $M, tier: 'low', throttle: 6, warm: 8, seconds: 20 }" >/dev/null 2>&1
  timeout 400 playwright-cli -s=$S --raw run-code --filename="$WT/scripts/playtest/systime.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/st-$1-m$M.json"
  echo "$(date +%H:%M:%S) st $1: $(head -c 240 "$OUT/st-$1-m$M.json")"
}
for p in $(seq 1 "$PASSES"); do
  if [ $((p % 2)) = 1 ]; then ft base "$BASE" "$p"; ft mine "$MINE" "$p"; else ft mine "$MINE" "$p"; ft base "$BASE" "$p"; fi
done
st base "$BASE"
st mine "$MINE"
playwright-cli -s=$S close >/dev/null 2>&1
[ -z "$R10_HELD" ] && { bash "$SLOT" give r10-hud-dom >/dev/null; }
echo "$(date +%H:%M:%S) gave the slot back"
