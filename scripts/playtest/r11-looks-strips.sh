#!/usr/bin/env bash
# Round 11, the looks lane (notes/r11-looks.md): a jobs file of r11-looks-strip.js captures in one browser of one
# screen size, in one take of the browser slot (taken by browser-slot.sh's rules under this script's own lane name, the
# browser opened only once `who` says slot1 is that lane's, given back once it is closed). A fresh page a capture; the
# origin loaded once first (a fresh browser's first loads stall 9 to 13 s).
#   bash scripts/playtest/r11-looks-strips.sh <desk|1920> <jobs file> <log dir>
# A jobs line: <name>|{ ...r11-looks-strip.js cfg... }
SIZE="$1"; JOBS="$2"; LOGS="$3"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd -W)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
LANE="${LOOKS_LANE:-r11-looks-strip}"
S="$LANE"
case "$SIZE" in
  desk) CFG="$ROOT/.playwright/cli-headless.config.json" ;;
  1920) CFG="$ROOT/.playwright/cg-1920-headless.config.json" ;;
  *) echo "size: desk or 1920"; exit 1 ;;
esac
mkdir -p "$LOGS"
got=$(bash "$SLOT" take "$LANE") || { echo "no slot"; exit 2; }
[ "$got" = "slot1" ] || { echo "no slot ($got)"; exit 2; }
bash "$SLOT" who | grep -q "^slot1: $LANE " || { echo "slot1 is not $LANE's"; exit 2; }
echo "$(date +%H:%M:%S) took the slot"
playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
playwright-cli -s="$S" goto "http://127.0.0.1:4937/?platform=mock" >/dev/null 2>&1; sleep 14
playwright-cli -s="$S" goto "about:blank" >/dev/null 2>&1
while IFS= read -r line <&3; do
  [ -z "$line" ] && continue
  case "$line" in \#*) continue ;; esac
  name="${line%%|*}"; cfg="${line#*|}"
  playwright-cli -s="$S" eval "window.__lkCfg = $cfg" >/dev/null 2>&1
  timeout 900 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r11-looks-strip.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$LOGS/$name.json"
  echo "$(date +%H:%M:%S) $name: $(head -c 300 "$LOGS/$name.json" | tr -d '\n')"
done 3< "$JOBS"
playwright-cli -s="$S" close >/dev/null 2>&1
bash "$SLOT" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) gave the slot; all done"
