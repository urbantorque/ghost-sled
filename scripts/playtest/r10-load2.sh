#!/usr/bin/env bash
# Round 10, the load2 lane (notes/r10-load2.md): jobs in one headless browser, the machine's one browser slot taken once
# as r10-load2 for all of them and given back at the end. Output to the main checkout's shots/r10/load2/<kind>/.
#   scripts/playtest/r10-load2.sh <job> [<job> ...]
#     smoke                      r10-load-smoke.js on dist/r10-load2 (a first visit, then a mid-50 save on each mountain)
#     click:<name>=<cfg>         r10-click.js with window.__ckCfg = <cfg>
#     bars:<name>=<cfg>          r10-load.js with window.__ldCfg = <cfg>
#     phone                      every job after it in the phone's headless config (a new browser in the same slot)
#     truth                      last: r9-truth.sh desk on the dev server at 4921, as the load lane ran it (the titles
#                                fresh and mid-50, every sheet, the first results, Run Again four times); it takes the
#                                same slot, re-entrant, and gives it back at its end
# The release builds are served by one `vite preview --outDir dist --port 4920` from this worktree.
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
OUT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/load2"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
S="r10-load2"
LANE="r10-load2"
# (The slot taken its own way, an atomic mkdir and the owner line written at once, asked for every half second: a take
# that polls every 20 s loses every give to a lane that polls faster (DECISIONS 425), and browser-slot.sh's take can exit
# on reading an owner file another lane has just made and not yet written. A slot held over 90 minutes is the slot
# script's to clear. No browser opens until the directory is ours.)
SLOTS="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
until mkdir "$SLOTS/slot1" 2>/dev/null; do sleep 0.5; done
echo "$LANE $(date +%s)" > "$SLOTS/slot1/owner"
echo "$(date +%H:%M:%S) took the slot"
CFG="$ROOT/.playwright/cli-headless.config.json"
playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
run() {
  local file="$1" var="$2" cfg="$3" out="$4"
  mkdir -p "$(dirname "$out")"
  playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
  playwright-cli -s="$S" eval "window.$var = $cfg" >/dev/null 2>&1
  timeout 3600 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/$file" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$out"
  echo "$(date +%H:%M:%S) $out $(head -c 300 "$out" | tr '\n' ' ')"
}
TRUTH=""
for job in "$@"; do
  case "$job" in
    smoke)
      # (The smoke puts its save straight into the page's storage: the fixture's own save, not the fixture file, which
      # wraps it with its meta for the dev server's ?save=.)
      node -e "const fs=require('fs');fs.writeFileSync(process.argv[2],JSON.stringify(JSON.parse(fs.readFileSync(process.argv[1],'utf8')).save))" "$ROOT/scripts/playtest/fixtures/mid-50.json" "$OUT/smoke/mid-50-save.json"
      run r10-load-smoke.js __skCfg "{ base: 'http://127.0.0.1:4920/r10-load2/', out: '$OUT/smoke/load2', save: '$OUT/smoke/mid-50-save.json' }" "$OUT/smoke/smoke.json" ;;
    click:*) j="${job#click:}"; run r10-click.js __ckCfg "${j#*=}" "$OUT/click/${j%%=*}.json" ;;
    bars:*) j="${job#bars:}"; run r10-load.js __ldCfg "${j#*=}" "$OUT/bars/${j%%=*}.json" ;;
    phone)
      playwright-cli -s="$S" close >/dev/null 2>&1
      playwright-cli -s="$S" open --config="$ROOT/.playwright/mobile-headless.config.json" >/dev/null 2>&1 ;;
    truth) TRUTH=1 ;;
  esac
done
playwright-cli -s="$S" close >/dev/null 2>&1
if [ -n "$TRUTH" ]; then
  R9_OUT="$OUT/truth/" R9_BASE='http://127.0.0.1:4921/' R9_S="$S" R9_LANE="$LANE" bash "$ROOT/scripts/playtest/r9-truth.sh" desk \
    titles="{ part: 'titles', stages: ['fresh', 'mid-50'] }" sheets="{ part: 'sheets', stages: ['mid-50'] }" \
    results="{ part: 'results', scenario: 'first' }" again="{ part: 'again', n: 4 }"
fi
bash "$SLOT" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) gave the slot back"
