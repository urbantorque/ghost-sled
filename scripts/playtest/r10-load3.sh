#!/usr/bin/env bash
# Round 10, the load3 lane (notes/r10-load3.md): jobs in headless browsers, one at a time, the machine's one browser slot
# taken once as r10-load3 for all of them and given back at the end. Each job opens a fresh browser and closes it, so no
# job's figures ride on another's. Output to the main checkout's shots/r10/load3/<kind>/.
#   scripts/playtest/r10-load3.sh <job> [<job> ...]
#     bars:<name>=<cfg>           r10-load.js with window.__ldCfg = <cfg>      -> bars/<name>.json
#     click:<name>=<cfg>          r10-click.js with window.__ckCfg = <cfg>     -> click/<name>.json
#     switch:<name>=<cfg>         r10-load3-switch.js (a switch's veil, timed) -> switch/<name>.json
#     pieces:<name>=<cfg>         r10-load3-pieces.js (the run's pieces in before the title is drawn?) -> pieces/<name>.json
#     boot:<name>=<cfg>           r10-load3-boot.js (a first visit before its first frame) -> boot/<name>.json
#     smooth:<name>=<cfg>         r10-smooth.js with window.__smCfg = <cfg>    -> smooth/<name>.json
#     smoke:<name>=<base url>     r10-load-smoke.js on that build (a first visit, then a mid-50 save on each mountain)
#     stills:<name>=<base url>    stills.js on each of the eight (High, z 200 and 800, Ride at 15 s) -> stills/<name>/
#     phone                       every job after it in the phone's headless config
#     truth:<port>                last: r9-truth.sh desk on the dev server at <port> (the titles fresh and mid-50, every
#                                 sheet, the first results, Run Again four times); it takes the same slot, re-entrant
# The release builds are served by one `vite preview --outDir dist/sit --port 4926` from this worktree.
# (Run it from a copy, as R10_ROOT=<worktree> bash <copy>, to edit this file while a take waits: bash reads a script as
# it goes.)
ROOT="${R10_ROOT:-$(cd "$(dirname "$0")/../.." && pwd -W)}"
OUT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/load3"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
S="r10-load3"
LANE="r10-load3"
# (The slot taken as load2 took it, an atomic mkdir and the owner line written at once, asked for every half second
# (DECISIONS 427). No browser opens until the directory is ours.)
SLOTS="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
until mkdir "$SLOTS/slot1" 2>/dev/null; do sleep 0.5; done
echo "$LANE $(date +%s)" > "$SLOTS/slot1/owner"
echo "$(date +%H:%M:%S) took the slot"
# (A timing sitting is a heavy job too (notes/r10-lanes.md): with bars or clicks to take, the heavy slot is held as well,
# so no lane's suite or build runs under the figures.)
HEAVY=""
case " $* " in *" bars:"*|*" click:"*|*" switch:"*|*" smooth:"*|*" boot:"*) HEAVY=1 ;; esac
if [ -n "$HEAVY" ]; then bash "$SLOT" take-heavy "$LANE" >/dev/null; echo "$(date +%H:%M:%S) took the heavy slot"; fi
CFG="$ROOT/.playwright/cli-headless.config.json"
# The machine's state beside each job's figures: on mains or battery (BatteryStatus 1 is discharging), and the CPU's load.
machine() {
  mkdir -p "$OUT"
  echo "$(date +%H:%M:%S) $1 $(powershell.exe -NoProfile -Command "\$b=(Get-CimInstance Win32_Battery).BatteryStatus; \$l=(Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average; \"battery=\$b cpu=\$l%\"" 2>/dev/null | tr -d '\r')" >> "$OUT/machine.log"
}
open_browser() {
  playwright-cli -s="$S" close >/dev/null 2>&1
  playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
}
run() {
  local file="$1" var="$2" cfg="$3" out="$4"
  mkdir -p "$(dirname "$out")"
  open_browser
  machine "before $(basename "$out")"
  playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.$var = $cfg" >/dev/null 2>&1
  timeout 3600 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/$file" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$out"
  machine "after $(basename "$out")"
  echo "$(date +%H:%M:%S) $out $(head -c 300 "$out" | tr '\n' ' ')"
}
TRUTH=""
for job in "$@"; do
  # (The heavy slot goes back before the first job that times nothing (smoke, stills, the pieces' order), so put the
  # timing jobs first.)
  case "$job" in
    bars:*|click:*|switch:*|smooth:*|boot:*) ;;
    *) if [ -n "$HEAVY" ]; then bash "$SLOT" give-heavy "$LANE" >/dev/null; HEAVY=""; echo "$(date +%H:%M:%S) gave the heavy slot back"; fi ;;
  esac
  case "$job" in
    bars:*) j="${job#bars:}"; run r10-load.js __ldCfg "${j#*=}" "$OUT/bars/${j%%=*}.json" ;;
    click:*) j="${job#click:}"; run r10-click.js __ckCfg "${j#*=}" "$OUT/click/${j%%=*}.json" ;;
    switch:*) j="${job#switch:}"; run r10-load3-switch.js __swCfg "${j#*=}" "$OUT/switch/${j%%=*}.json" ;;
    pieces:*) j="${job#pieces:}"; run r10-load3-pieces.js __pcCfg "${j#*=}" "$OUT/pieces/${j%%=*}.json" ;;
    boot:*) j="${job#boot:}"; run r10-load3-boot.js __btCfg "${j#*=}" "$OUT/boot/${j%%=*}.json" ;;
    smooth:*) j="${job#smooth:}"; run r10-smooth.js __smCfg "${j#*=}" "$OUT/smooth/${j%%=*}.json" ;;
    smoke:*)
      j="${job#smoke:}"; name="${j%%=*}"; url="${j#*=}"
      # (The fixture's own save, not the fixture file, which wraps it with its meta for the dev server's ?save=.)
      mkdir -p "$OUT/smoke"
      node -e "const fs=require('fs');fs.writeFileSync(process.argv[2],JSON.stringify(JSON.parse(fs.readFileSync(process.argv[1],'utf8')).save))" "$ROOT/scripts/playtest/fixtures/mid-50.json" "$OUT/smoke/mid-50-save.json"
      run r10-load-smoke.js __skCfg "{ base: '$url', out: '$OUT/smoke/$name', save: '$OUT/smoke/mid-50-save.json' }" "$OUT/smoke/$name.json" ;;
    stills:*)
      # stills.js (a pool rider replayed on a virtual clock, Ride at the same page time on both builds) on each of the
      # eight, High, a fresh browser each: frames in stills/<name>/.
      j="${job#stills:}"; name="${j%%=*}"; url="${j#*=}"
      mkdir -p "$OUT/stills/$name"
      for m in 0 1 2 3 4 5 6 7; do
        run stills.js __stillsCfg "{ base: '$url', out: '$OUT/stills/$name/', tier: 'high', m: $m, demo: 0, zs: [200, 800], at: 15 }" "$OUT/stills/$name/m$m.json"
      done ;;
    phone) CFG="$ROOT/.playwright/mobile-headless.config.json" ;;
    truth:*) TRUTH="${job#truth:}" ;;
  esac
done
playwright-cli -s="$S" close >/dev/null 2>&1
if [ -n "$TRUTH" ]; then
  R9_OUT="$OUT/truth/" R9_BASE="http://127.0.0.1:$TRUTH/" R9_S="$S" R9_LANE="$LANE" bash "$ROOT/scripts/playtest/r9-truth.sh" desk \
    titles="{ part: 'titles', stages: ['fresh', 'mid-50'] }" sheets="{ part: 'sheets', stages: ['mid-50'] }" \
    results="{ part: 'results', scenario: 'first' }" again="{ part: 'again', n: 4 }"
fi
[ -n "$HEAVY" ] && bash "$SLOT" give-heavy "$LANE" >/dev/null
bash "$SLOT" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) gave the slot back"
