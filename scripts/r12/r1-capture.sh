#!/usr/bin/env bash
# Round 12, the r1 lane: real runs from the save fixtures for the readers and the blind pairs (R6), on R0's capture
# scripts as merged (scripts/playtest/r12-r0-starts.js and r12-r0-capture.js), on this lane's build (4942) or the
# round-12 base served from shots/r12/r1/base (4943). One browser, headless, under its own slot name: it takes the
# browser slot (waiting as long as it takes), warms the origin (a fresh browser's first loads stall 9 to 13 s), runs the
# job, closes its own session and gives the slot back.
#   scripts/r12/r1-capture.sh <build: mine|base> <size: 907|800|1280> <job>...   (the jobs in one take of the slot)
#   Run it from a copy (cp it to shots/r12/r1/tools/run-<n>.sh first) and stop it by killing the copy's bash and its
#   take (browser-slot.sh take r12-r1-...) together: a take left waiting takes the slot later with no one to give it.
#     starts   the title before the press, and the first seconds: fresh, novice-1, mid-2, novice-5, mid-10, mid-50
#     walk     runs 6 to 10 from novice-5, ridden by the game's bot at a new player's skill
#     fifty    run 51 from mid-50, at a middling skill
#     eleven   runs 11 and 12 from mid-10 (past level 7: Call your rival)
#     again    runs 51 to 53 from mid-50 (every mountain open, so Run Again stays: verdicts against the last run)
#     twenty   runs 21 and 22 from novice-20
#     open     run 6 from novice-5, the save set one ghost short of the next mountain and its last run here quicker
#              than the run can be (shots/r12/r1/tools/open-pre.js), so a real run is slower and opens a mountain;
#     opensoft the same with ?r12open=soft (the dev switch's other wording)
#     call     after eleven (a rematch next, which a call replaces; after fifty a duel is next, and no call is offered): Details, a rider's Race pressed (tap on 800t), stopped by Enter, called again, Escape
#     open2    runs 6 and 7 from novice-5: run 1 well, every mountain counted open; then one ghost short of The Old Run
#              and run 2 ridden worse, so a real run is slower than the last and opens a mountain (open2-pre*.js);
#     open2soft the same with ?r12open=soft
#     open3, open3soft  the same, run 1 at skill 0.9 and run 2 at 0.03
# Raw JSON in shots/r12/r1/cap/<build>-<size>/<job>.json, frames beside it.
BUILD="$1"
SIZE="$2"
shift 2
JOBS="$*"
ROOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-r1"
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
case "$BUILD" in
  mine) BASE="http://127.0.0.1:4942/" ;;
  base) BASE="http://127.0.0.1:4943/" ;;
  *) echo "build: mine or base"; exit 1 ;;
esac
TOUCH=false
case "$SIZE" in
  907) CFG="$ROOT/.playwright/cg-907-headless.config.json" ;;
  800t) CFG="$MAIN/shots/r12/r1/tools/touch-800-headless.config.json"; TOUCH=true ;;
  800) CFG="$ROOT/.playwright/cg-800-headless.config.json" ;;
  1280) CFG="$MAIN/shots/r12/r1/tools/cg-1280-headless.config.json" ;;
  *) echo "size: 907, 800, 800t (touch) or 1280"; exit 1 ;;
esac
OUT="$MAIN/shots/r12/r1/cap/$BUILD-$SIZE/"
S="r12-r1-cap"
LANE="r12-r1-$BUILD-$SIZE"
mkdir -p "$OUT"
# (9 Dec, the main lane: a capture that died after its take held the slot 67 minutes and blocked every lane. The give
# is an EXIT trap set before the take, so any end gives it back; a signal ends the script through it. Run a copy made
# for the run, never this file: bash reads a script as it goes, and an edit under a waiting take is what killed it.)
give_back() {
  playwright-cli -s="$S" close >/dev/null 2>&1
  bash "$MAIN/scripts/playtest/browser-slot.sh" give "$LANE" >/dev/null 2>&1 && echo "$(date +%H:%M:%S) gave the slot back"
}
trap give_back EXIT
trap 'exit 143' TERM INT HUP
bash "$MAIN/scripts/playtest/browser-slot.sh" take "$LANE" >/dev/null || { echo "no slot"; exit 2; }
echo "$(date +%H:%M:%S) took the slot"
playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
playwright-cli -s="$S" goto "${BASE}?debug&save=fresh&tier=high" >/dev/null 2>&1
sleep 12
playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
for JOB in $JOBS; do
mkdir -p "$OUT$JOB"
# (Each job starts on a blank page, but `call`, which presses on the results the job before it left open: 11 Dec, a
# blank after `fifty` left it no game to press.)
[ "$JOB" = call ] || playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
case "$JOB" in
  starts)
    playwright-cli -s="$S" eval "window.__r0s = { base: '$BASE', out: '$OUT$JOB/', saves: ['fresh', 'novice-1', 'mid-2', 'novice-5', 'mid-10', 'mid-50'], at: [1, 3] }" >/dev/null 2>&1
    timeout 900 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r12-r0-starts.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT$JOB.json" ;;
  walk)
    playwright-cli -s="$S" eval "window.__t11c = { base: '$BASE', out: '$OUT', tag: '$JOB', tier: 'high', touch: false, save: 'novice-5', from: 6, runs: 5, skills: [0.25, 0.25, 0.3, 0.3, 0.3], seed: 5206, every: 6 }" >/dev/null 2>&1
    timeout 1700 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r12-r0-capture.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT$JOB.json" ;;
  fifty)
    playwright-cli -s="$S" eval "window.__t11c = { base: '$BASE', out: '$OUT', tag: '$JOB', tier: 'high', touch: $TOUCH, save: 'mid-50', from: 51, runs: 1, skills: [0.5], seed: 5251, every: 6 }" >/dev/null 2>&1
    timeout 700 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r12-r0-capture.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT$JOB.json" ;;
  eleven)
    playwright-cli -s="$S" eval "window.__t11c = { base: '$BASE', out: '$OUT', tag: '$JOB', tier: 'high', touch: $TOUCH, save: 'mid-10', from: 11, runs: 2, skills: [0.45, 0.45], seed: 5211, every: 6 }" >/dev/null 2>&1
    timeout 1000 playwright-cli -s="$S" --raw run-code --filename="$ROOT/scripts/playtest/r12-r0-capture.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT$JOB.json" ;;
  call)
    # (After a job that leaves its results open: Call your rival pressed for real, then stopped by keys.)
    playwright-cli -s="$S" eval "window.__r1call = { out: '$OUT$JOB/', touch: $TOUCH }" >/dev/null 2>&1
    timeout 120 playwright-cli -s="$S" --raw run-code --filename="$MAIN/shots/r12/r1/tools/call.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT$JOB.json" ;;
  again)
    playwright-cli -s="$S" eval "window.__t11c = { base: '$BASE', out: '$OUT', tag: '$JOB', tier: 'high', touch: false, save: 'mid-50', from: 51, runs: 3, skills: [0.5, 0.42, 0.55], seed: 5351, every: 6 }" >/dev/null 2>&1
    timeout 1500 playwright-cli -s="$S" --raw run-code --filename="$MAIN/shots/r12/r1/tools/capture-pre.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT$JOB.json" ;;
  twenty)
    playwright-cli -s="$S" eval "window.__t11c = { base: '$BASE', out: '$OUT', tag: '$JOB', tier: 'high', touch: false, save: 'novice-20', from: 21, runs: 2, skills: [0.3, 0.3], seed: 5221, every: 6 }" >/dev/null 2>&1
    timeout 1000 playwright-cli -s="$S" --raw run-code --filename="$MAIN/shots/r12/r1/tools/capture-pre.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT$JOB.json" ;;
  open2|open2soft|open3|open3soft)
    # (open3: run 1 at 0.9 and run 2 at 0.03, as the live clock makes a run's time vary by 10 s: 11 Dec, open2's run 2
    # at 0.12 came in 2.3 s quicker than run 1 at 0.55, a best, not a slower run.)
    Q=""; case "$JOB" in *soft) Q="&r12open=soft" ;; esac
    SK="0.55, 0.12"; case "$JOB" in open3*) SK="0.9, 0.03" ;; esac
    PRE=$(node "$MAIN/shots/r12/r1/tools/pre-json.cjs" "$MAIN/shots/r12/r1/tools/open2-pre.js")
    PRE2=$(node "$MAIN/shots/r12/r1/tools/pre-json.cjs" "$MAIN/shots/r12/r1/tools/open2-pre2.js")
    playwright-cli -s="$S" eval 'window.__t11c = { base: "'"$BASE"'", out: "'"$OUT"'", tag: "'"$JOB"'", tier: "high", touch: false, save: "novice-5", from: 6, runs: 2, skills: ['"$SK"'], seed: 5406, every: 6, q: "'"$Q"'", pre: '"$PRE"', pre2: '"$PRE2"' }' >/dev/null 2>&1
    timeout 1100 playwright-cli -s="$S" --raw run-code --filename="$MAIN/shots/r12/r1/tools/capture-pre.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT$JOB.json" ;;
  open|opensoft)
    Q=""; [ "$JOB" = opensoft ] && Q="&r12open=soft"
    PRE=$(node "$MAIN/shots/r12/r1/tools/pre-json.cjs" "$MAIN/shots/r12/r1/tools/open-pre.js")
    playwright-cli -s="$S" eval 'window.__t11c = { base: "'"$BASE"'", out: "'"$OUT"'", tag: "'"$JOB"'", tier: "high", touch: false, save: "novice-5", from: 6, runs: 1, skills: [0.12], seed: 5306, every: 6, q: "'"$Q"'", pre: '"$PRE"' }' >/dev/null 2>&1
    timeout 700 playwright-cli -s="$S" --raw run-code --filename="$MAIN/shots/r12/r1/tools/capture-pre.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT$JOB.json" ;;
  *) echo "unknown job $JOB" ;;
esac
echo "$(date +%H:%M:%S) $JOB $(head -c 200 "$OUT$JOB.json")"
done
