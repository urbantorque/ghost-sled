#!/usr/bin/env bash
# Round 12, the b1 lane (notes/r12-b1.md): a jobs file of captures in one headless browser, in one take of the browser
# slot (taken under the lane's name, the browser opened only once `who` says a slot is the lane's, given back once it is
# closed). The origin is loaded once first (a fresh browser's first loads stall 9 to 13 s).
#   bash scripts/r12/b1-shots.sh <jobs file> <log dir> [desk|phone]
# A jobs line: <name>|<sp|close|render|any script path>|{ ...cfg... }  (sp: r12-b1-sp.js, cfg as window.__b1Cfg;
# close: r12-b1-close.js, window.__clCfg; render: render.js, window.__renCfg).
# A line "!<command>" runs the command in the worktree between two jobs, the page first sent to about:blank and then
# left 8 s for the dev server to see the change (so a before side's src can be swapped in and back within one take:
# a before and after pair is one wait for the slot, not two). Its output goes to <log dir>/swap.log.
# A line "@desk" or "@phone" closes the lane's browser and opens it again at that size (1280 by 720, or 390 by 844 with
# touch), within the same take. (The critics' second recheck: the trap that closes the lane's own browser and gives the
# slot back is set before the take, so a sitting cut short never leaves the slot held.)
JOBS="$1"; LOGS="$2"; SIZE="${3:-desk}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd -W)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
LANE="r12-b1"
S="r12-b1"
BASE="http://127.0.0.1:4952/"
case "$SIZE" in
  desk) CFG="$ROOT/.playwright/cli-headless.config.json" ;;
  phone) CFG="$ROOT/.playwright/mobile-headless.config.json" ;;
  *) CFG="$SIZE" ;;
esac
mkdir -p "$LOGS"
curl -s -o /dev/null "$BASE" || { echo "no dev server at $BASE"; exit 1; }
bye() {
  playwright-cli -s="$S" close >/dev/null 2>&1
  bash "$SLOT" give "$LANE" >/dev/null 2>&1
  echo "$(date +%H:%M:%S) closed the lane's browser and gave the slot (trap)"
}
trap bye EXIT
got=$(bash "$SLOT" take "$LANE") || { echo "no slot"; exit 2; }
case "$got" in slot*) ;; *) echo "no slot ($got)"; exit 2 ;; esac
bash "$SLOT" who | grep -q "^$got: $LANE " || { echo "$got is not $LANE's"; exit 2; }
echo "$(date +%H:%M:%S) took $got"
playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
playwright-cli -s="$S" goto "${BASE}?platform=mock" >/dev/null 2>&1; sleep 14
playwright-cli -s="$S" goto "about:blank" >/dev/null 2>&1
while IFS= read -r line <&3; do
  [ -z "$line" ] && continue
  case "$line" in \#*) continue ;; esac
  case "$line" in
    @desk|@phone)
      if [ "$line" = "@phone" ]; then CFG="$ROOT/.playwright/mobile-headless.config.json"; else CFG="$ROOT/.playwright/cli-headless.config.json"; fi
      playwright-cli -s="$S" close >/dev/null 2>&1
      sleep 10
      playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
      playwright-cli -s="$S" goto "${BASE}?platform=mock" >/dev/null 2>&1; sleep 14
      playwright-cli -s="$S" goto "about:blank" >/dev/null 2>&1
      echo "$(date +%H:%M:%S) opened at ${line#@}"
      continue ;;
    \!*)
      playwright-cli -s="$S" goto "about:blank" >/dev/null 2>&1
      (cd "$HERE/../.." && eval "${line#!}") >> "$LOGS/swap.log" 2>&1; rc=$?
      echo "$(date +%H:%M:%S) ran: ${line#!} (exit $rc)"
      sleep 8
      continue ;;
  esac
  name="${line%%|*}"; rest="${line#*|}"; kind="${rest%%|*}"; cfg="${rest#*|}"
  case "$kind" in
    sp) file="$ROOT/scripts/playtest/r12-b1-sp.js"; var="__b1Cfg" ;;
    close) file="$ROOT/scripts/playtest/r12-b1-close.js"; var="__clCfg" ;;
    render) file="$ROOT/scripts/playtest/render.js"; var="__renCfg" ;;
    *) file="$kind"; var="__jobCfg" ;;
  esac
  playwright-cli -s="$S" eval "window.$var = $cfg" >/dev/null 2>&1
  timeout 1200 playwright-cli -s="$S" --raw run-code --filename="$file" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$LOGS/$name.json"
  echo "$(date +%H:%M:%S) $name: $(head -c 240 "$LOGS/$name.json" | tr -d '\n')"
done 3< "$JOBS"
playwright-cli -s="$S" close >/dev/null 2>&1
bash "$SLOT" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) gave the slot; all done"
