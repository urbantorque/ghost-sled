#!/usr/bin/env bash
# Round 12, the sitting (milestone 6, notes/r12-briefs/sit.md, notes/r12-sit.md): round 11 (main) against round 12's
# candidate on release builds served by vite preview, every "Frames to spare" bar of the brief's section 2 and the rows
# of round 11's performance table. r11-sit.sh brought to round 12, under DECISIONS 480 (one lane, one browser) and the
# main lane's stall rule (DECISIONS 487: a stalled machine reads as a slow build).
#   bash scripts/r12/sit.sh build                      both builds, in the heavy slot with the browser slot held
#   bash scripts/r12/sit.sh <part> [<part> ...]        serve both and run the parts, in order
# Parts (each probe on one build and then the other, which goes first swapping probe by probe; a fresh browser a probe):
#   room       the picked tier at 1280x720, the scaler pinned at 1, a returning player's full snow, 600 to 1200 m at 30
#              m/s (from 390 m, 7 s warm, 20 s kept), the GPU's frame by the game's own query: g6.js' cruise, all eight
#   session    the no-hitch bar: a first visit, five runs (Ride, Run Again twice, home and the Daily, Run Again), each
#              ridden 20 s, carried to the line, its results held 6 s: r11-matrix.js' memory kind as g1's G3 ran it, twice
#   garbage    run 5 warmed: Medium, Pinecrest, the mid-50 save, four runs of 20 s, then a sampling heap profile (every
#              8 KB, the collected included) over the fifth run's 20 s: r11-matrix.js' alloc kind as g1 ran it, twice
#   load, load2   sit-smooth.js' load: Ride at 4x (five rounds), at 1x (three), the phone at 4x (three); pass 1 and 2
#   low, low2     sit-smooth.js' ride at 6x on the Low a player reaches, 45 s, all eight; pass 1 and 2
#   switch     Pinecrest to the Old Run, Gullhaven and Gablefall, Ember to Sakura (the mid-50 save)
#   modes      the Daily, a Trial, a Long Night leg and three Run Agains, desk and phone (r11-sit.sh's jobs)
#   three      three minutes from a first run, the picked tier, desk and phone (THREE_TIERS for more)
#   sixty      60 fps on all eight at SIXTY_TIERS (medium: the picked tier)
#   hz         60, 144 and 165 Hz, round 12 only (r10-smooth's hz and hzreal)
#   memory     MEM_RUNS (40) runs in one session
# Each probe: the machine asked first (sit-state.ps1: mains, 1.5 GB free, no live Playwright browser; waits up to 30
# minutes, then the part stops with 9); the slot taken and its printed word checked; the browser opened, the probe run,
# the browser closed, the slot given back; the machine asked again; then sit-stall.mjs. A stalled try is taken once
# more; a second stall stops the part with 8 (the brief's "unfit": 30 minutes of work with no browser). A probe whose
# <name>.ok exists is skipped, so a part stopped can be started again. Ableton Live's CPU over each probe is logged, and
# a probe beside it is labelled so in its .ok.
set -u
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
R11="${R11:-$MAIN/.claude/worktrees/r12-qa-r11}"
R12="${R12:-$ROOT}"
OUT="${OUT:-$MAIN/shots/r12/sit}"
FX="$OUT/fixtures"
SLOT="$MAIN/scripts/playtest/browser-slot.sh"
LANE="${SLOT_LANE:-r12-sit}"
S="$LANE"
P11=4960; P12=4961
B11="http://127.0.0.1:$P11/"; B12="http://127.0.0.1:$P12/"
DESK="$MAIN/.playwright/cli-headless.config.json"
PHONE="$MAIN/.playwright/mobile-headless.config.json"
UNVSYNC="$MAIN/.playwright/cli-headless-unvsync.config.json"
NCPU=$(nproc 2>/dev/null || echo 8)
mkdir -p "$OUT"
LOG="$OUT/sit.log"
say() { echo "$(date '+%m-%d %H:%M:%S') $*" | tee -a "$LOG"; }
STATE_PS="$(cygpath -w "$HERE/sit-state.ps1")"
state() { powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$STATE_PS" -MaxBrowsers "${1:-0}" 2>/dev/null | tr -d '\r'; }
ablcpu() { echo "$1" | sed -nE 's/.*cpu-s ([0-9.]+).*/\1/p'; }
# (HELD: a browser of this lane's is open, under a slot it took; SLOTHELD: the slot is held; HEAVY: the heavy slot is.)
HELD=0; SLOTHELD=0; HEAVY=0
SERVERS=""
cleanup() {
  [ "$HELD" = 1 ] && playwright-cli -s="$S" close >/dev/null 2>&1
  [ "$HEAVY" = 1 ] && bash "$SLOT" give-heavy "$LANE" >/dev/null
  [ "$SLOTHELD" = 1 ] && bash "$SLOT" give "$LANE" >/dev/null
  for p in $SERVERS; do
    w=$(cat "/proc/$p/winpid" 2>/dev/null)
    [ -n "$w" ] && taskkill //PID "$w" //T //F >/dev/null 2>&1
    kill "$p" 2>/dev/null
  done
  [ -n "$SERVERS" ] && say "servers stopped"
}
trap cleanup EXIT
trap 'exit 143' TERM INT HUP

if [ "${1:-}" = build ]; then
  st=$(state 0); say "build: $st"
  got=$(bash "$SLOT" take "$LANE"); [[ "$got" == slot* ]] || { say "no browser slot ($got)"; exit 3; }
  SLOTHELD=1
  # (The heavy take waits while any lane holds the browser slot, this lane's too: so the slot is given back for the
  # take and taken again at once, no browser open in between; the builds run with both held, as r11-sit.sh ran them.)
  bash "$SLOT" give "$LANE" >/dev/null; SLOTHELD=0
  h=$(bash "$SLOT" take-heavy "$LANE"); [[ "$h" == heavy ]] || { say "no heavy slot ($h)"; exit 3; }
  HEAVY=1
  say "heavy taken; round 11 at $(git -C "$R11" rev-parse --short HEAD), round 12 at $(git -C "$R12" rev-parse --short HEAD)"
  (cd "$R11" && npx vite build --outDir "$OUT/dist-r11" --emptyOutDir) > "$OUT/build-r11.log" 2>&1; say "r11 build exit $?"
  (cd "$R12" && npx vite build --outDir "$OUT/dist-r12" --emptyOutDir) > "$OUT/build-r12.log" 2>&1; say "r12 build exit $?"
  bash "$SLOT" give-heavy "$LANE" >/dev/null; HEAVY=0
  say "heavy slot given back; $(state 0)"
  exit 0
fi

# Served from each checkout (its own vite config).
(cd "$R11" && exec npx vite preview --outDir "$OUT/dist-r11" --port $P11 --strictPort --host 127.0.0.1) > "$OUT/serve-r11.log" 2>&1 &
SERVERS="$!"
(cd "$R12" && exec npx vite preview --outDir "$OUT/dist-r12" --port $P12 --strictPort --host 127.0.0.1) > "$OUT/serve-r12.log" 2>&1 &
SERVERS="$SERVERS $!"
for port in $P11 $P12; do
  ok=0
  for i in $(seq 1 60); do curl -sf "http://127.0.0.1:$port/" >/dev/null && { ok=1; break; }; sleep 1; done
  [ "$ok" = 1 ] || { say "the server on $port did not come up"; exit 1; }
done
say "served: round 11 on $P11, round 12 on $P12"

# A fit machine, or 30 minutes of waiting and the part stops (9).
fit_wait() {
  local t0=$SECONDS st
  while :; do
    st=$(state 0)
    case "$st" in fit*) return 0 ;; esac
    [ $((SECONDS - t0)) -ge 1800 ] && { say "unfit for 30 minutes: $st"; return 1; }
    say "waiting for a fit machine: $st"
    sleep 30
  done
}
# probe <r11|r12> <dir> <name> <smooth|g6|mx> <desk|phone|unvsync> <cfg, a JS object literal> [limit s]
probe() {
  local b=$1 dir=$2 name=$3 runner=$4 conf=$5 cfg=$6 lim=${7:-900} base file conff pre post a0 a1 t0 t1 v try b64 lab
  base=$B11; [ "$b" = r12 ] && base=$B12
  case $conf in desk) conff=$DESK ;; phone) conff=$PHONE ;; unvsync) conff=$UNVSYNC ;; esac
  mkdir -p "$dir"; file="$dir/$name.json"
  [ -f "$dir/$name.ok" ] && { say "skip $b $name: done"; return 0; }
  [ -f "$OUT/STOP" ] && { say "STOP file: stopping"; exit 0; }
  for try in 1 2; do
    fit_wait || return 9
    pre=$(state 0); a0=$(ablcpu "$pre"); t0=$(date +%s)
    got=$(bash "$SLOT" take "$LANE")
    [[ "$got" == slot* ]] || { say "no browser slot ($got): stopping"; return 3; }
    SLOTHELD=1; HELD=1
    playwright-cli -s="$S" open --config="$conff" >/dev/null 2>&1
    if [ "$runner" != smooth ]; then
      # (A fresh browser's first loads wait 9 to 13 s: the origin loaded once before anything is timed. The smooth
      # probe warms itself.)
      playwright-cli -s="$S" goto "${base}?platform=mock" >/dev/null 2>&1
      sleep 12
      playwright-cli -s="$S" goto "about:blank" >/dev/null 2>&1
    fi
    b64=$(node -e "process.stdout.write(Buffer.from(JSON.stringify(Object.assign({ base: process.argv[1], out: process.argv[2], name: process.argv[3] }, eval('(' + process.argv[4] + ')')))).toString('base64'))" "$base" "$dir/$name" "$name" "$cfg")
    playwright-cli -s="$S" eval "window.__smCfg = window.__g6Cfg = window.__mxCfg = JSON.parse(atob('$b64'))" >/dev/null 2>&1
    case $runner in
      smooth) rf=scripts/r12/sit-smooth.js ;;
      g6) rf=scripts/playtest/g6/g6.js ;;
      mx) rf=scripts/playtest/r11-matrix.js ;;
    esac
    (cd "$ROOT" && timeout "$lim" playwright-cli -s="$S" --raw run-code --filename="$rf") > "$file" 2>&1
    local rc=$?
    playwright-cli -s="$S" close >/dev/null 2>&1
    HELD=0
    bash "$SLOT" give "$LANE" >/dev/null; SLOTHELD=0
    t1=$(date +%s)
    post=$(state 0); a1=$(ablcpu "$post")
    v=$(node "$HERE/sit-stall.mjs" "$file")
    [ "$rc" = 124 ] && v="stalled | killed at its $lim s limit | $v"
    lab=""
    if [ -n "$a0$a1" ]; then
      lab=" | BESIDE ABLETON LIVE: its cpu over the probe $(node -e "const a=+process.argv[1]||0,b=+process.argv[2]||0,s=+process.argv[3],n=+process.argv[4];console.log((100*(b-a)/Math.max(1,s)/n).toFixed(1)+'% of the machine')" "${a0:-0}" "${a1:-0}" $((t1 - t0)) "$NCPU")"
    fi
    case "$pre $post" in *PLAYING*) lab="$lab | BESIDE THE SCREENSAVER" ;; esac
    say "$b $name try $try ($((t1 - t0)) s) | $v$lab"
    echo "$b $name try $try | $(date '+%F %T') | $((t1 - t0)) s | before: $pre | after: $post$lab" >> "$OUT/state.log"
    case "$v" in
      ok*) echo "$v$lab | before: $pre | after: $post" > "$dir/$name.ok"; return 0 ;;
      unreadable*) [ "$try" = 2 ] && { say "$name unreadable twice: going on without it"; return 0; } ;;
      *) mv "$file" "$dir/$name.stall$try.json" ;;
    esac
    sleep 2
  done
  say "$name stalled twice: the machine is unfit for timed work"
  return 8
}
# The build that goes first swaps probe by probe across the whole sitting (K is kept in OUT, so batches carry it on).
K=$(cat "$OUT/k" 2>/dev/null || echo 0)
# (After batch 1: round 11's Gablefall room page stalled twice while round 12's pages either side of it ran clean, and
# the 30 minutes were waited. A stall that repeats on one build while the other build's try beside it, in the same pair,
# runs clean is that build's own, not the machine's (the memory of round 8's sittings: "only a stall that repeats on one
# build and not the other is the game's"). So a pair stops the part (8) only when both builds stall twice; a build that
# stalls twice beside a clean one keeps its second try as its figure, labelled, and the sitting goes on.)
pair() { # <dir-r11> <dir-r12> <name> <runner> <conf> <cfg> [limit]
  local order rc stalled="" clean=""
  if [ $((K % 2)) = 0 ]; then order="r11 r12"; else order="r12 r11"; fi
  K=$((K + 1)); echo "$K" > "$OUT/k"
  for b in $order; do
    local d=$1; [ "$b" = r12 ] && d=$2
    probe "$b" "$d" "$3" "$4" "$5" "$6" "${7:-900}"
    rc=$?
    case $rc in
      0) clean="$clean $b" ;;
      8) stalled="$stalled $b" ;;
      *) return $rc ;;
    esac
  done
  if [ -n "$stalled" ]; then
    [ -z "$clean" ] && { say "$3 stalled twice on both builds: the machine is unfit"; return 8; }
    for b in $stalled; do
      local d=$1; [ "$b" = r12 ] && d=$2
      cp "$d/$3.stall2.json" "$d/$3.json"
      echo "STALLED TWICE, the build's own (the other build clean beside it) | $(node "$HERE/sit-stall.mjs" "$d/$3.json")" > "$d/$3.ok"
      say "$b $3 stalled twice beside a clean$clean: the build's own; its second try kept, labelled; going on"
    done
  fi
  return 0
}
FX50="$FX/mid-50.json"; FX100="$FX/mid-100.json"
TIMERS="['showResults','runAgain','startRun','ride','selectMountain','showMountain','refreshTitle','world.setCourse','world.beginRun','ghosts.holdJobs','audio.unlock','generateDaily','generateCup','generateTrial','world.stageDress.setCourse','world.warm','world.render','audio.prepare','audio.buildCore','audio.earlyContext']"
run_part() {
  local part=$1 m t k
  say "part $part: $(state 0)"
  case $part in
    room)
      for m in 0 1 2 3 4 5 6 7; do
        pair "$OUT/room/r11" "$OUT/room/r12" "m$m" g6 desk "{ mode: 'cruise', flat: true, side: 'a', tier: '', m: $m, throttle: 1, from: 390, speed: 30, warm: 7000, seconds: 20, fullSnow: true }" 300 || return $?
      done ;;
    session)
      for k in 1 2; do
        pair "$OUT/session/r11" "$OUT/session/r12" "s$k" mx desk "{ kind: 'memory', fresh: true, plan: ['first', 'again', 'again', 'daily', 'again'], gc: false, resultsHold: 6000, seconds: 20, timers: $TIMERS, timerMin: 2 }" 900 || return $?
      done ;;
    garbage)
      for k in 1 2; do
        pair "$OUT/garbage/r11" "$OUT/garbage/r12" "alloc$k" mx desk "{ kind: 'alloc', tier: 'medium', q: '&m=0', saveFile: '$FX50', warmFirst: true, warmRuns: 4, warmSeconds: 20, allocTop: 400, sampling: 8192, seconds: 20 }" 900 || return $?
      done ;;
    load|load2)
      local sfx=""; [ "$part" = load2 ] && sfx="-2"
      pair "$OUT/r11$sfx" "$OUT/r12$sfx" load-4x smooth desk "{ mode: 'load', throttle: 4, rounds: 5 }" 900 || return $?
      pair "$OUT/r11$sfx" "$OUT/r12$sfx" load-1x smooth desk "{ mode: 'load', throttle: 1, rounds: 3 }" 900 || return $?
      pair "$OUT/r11$sfx" "$OUT/r12$sfx" load-4x-phone smooth phone "{ mode: 'load', throttle: 4, rounds: 3 }" 900 || return $? ;;
    low|low2)
      local sfx=""; [ "$part" = low2 ] && sfx="-2"
      for m in ${MOUNTAINS:-0 1 2 3 4 5 6 7}; do
        pair "$OUT/r11$sfx" "$OUT/r12$sfx" "low6x-m$m" smooth desk "{ mode: 'ride', tier: 'auto', reached: true, throttle: 6, extra: '&debug&m=$m', seconds: 45, pops: false, trace: false }" 600 || return $?
      done ;;
    switch)
      for t in oldrun gullhaven gablefall; do
        pair "$OUT/r11" "$OUT/r12" "switch-pinecrest-$t" smooth desk "{ mode: 'ride', saveFile: '$FX50', from: 'pinecrest', to: '$t', seconds: 60, trace: false }" 600 || return $?
      done
      pair "$OUT/r11" "$OUT/r12" switch-ember-sakura smooth desk "{ mode: 'ride', saveFile: '$FX50', from: 'ember', to: 'sakura', seconds: 60, trace: false }" 600 || return $? ;;
    modes)
      for c in desk phone; do
        pair "$OUT/r11-modes/$c" "$OUT/r12-modes/$c" daily mx $c "{ kind: 'ride', saveFile: '$FX50', q: '&debug', pre: \"g.selectMountain('daily'); return g.mountain.id\", look: 2000, seconds: 25 }" 600 || return $?
        pair "$OUT/r11-modes/$c" "$OUT/r12-modes/$c" trial mx $c "{ kind: 'ride', saveFile: '$FX100', q: '&debug', waitFor: 'window.__gs.trialReady', pre: \"g.selectMountain('trial'); return g.mountain.id + ' ' + g.trialPick\", look: 2000, seconds: 25 }" 600 || return $?
        pair "$OUT/r11-modes/$c" "$OUT/r12-modes/$c" night mx $c "{ kind: 'night', saveFile: '$FX50', q: '&debug&night&legs=3', pre: 'return g.newNight()', look: 2000, seconds: 18 }" 600 || return $?
        pair "$OUT/r11-modes/$c" "$OUT/r12-modes/$c" again mx $c "{ kind: 'memory', saveFile: '$FX50', q: '&debug&m=0', look: 2000, seconds: 12, plan: ['again', 'again', 'again'] }" 600 || return $?
      done ;;
    three)
      for t in ${THREE_TIERS:-auto}; do
        pair "$OUT/r11" "$OUT/r12" "three-desk-$t" smooth desk "{ mode: 'ride', tier: '$t', minutes: 3, trace: false }" 900 || return $?
        pair "$OUT/r11" "$OUT/r12" "three-phone-$t" smooth phone "{ mode: 'ride', tier: '$t', minutes: 3, trace: false }" 900 || return $?
      done ;;
    sixty)
      for m in ${MOUNTAINS:-0 1 2 3 4 5 6 7}; do
        for t in ${SIXTY_TIERS:-medium}; do
          pair "$OUT/r11" "$OUT/r12" "sixty-$t-m$m" smooth desk "{ mode: 'ride', tier: '$t', extra: '&m=$m', seconds: 45, pops: false, trace: false }" 600 || return $?
        done
      done ;;
    hz)
      probe r12 "$OUT/r12" hz-m0 smooth desk "{ mode: 'hz', tier: 'medium', m: 0, demo: 0 }" 900 || return $?
      probe r12 "$OUT/r12" hz-m7 smooth desk "{ mode: 'hz', tier: 'medium', m: 7, demo: 0 }" 900 || return $?
      for r in 60 144 165; do probe r12 "$OUT/r12" "hzreal-$r" smooth unvsync "{ mode: 'hzreal', hz: [$r], tier: 'medium', seconds: 20 }" 600 || return $?; done ;;
    memory)
      pair "$OUT/r11" "$OUT/r12" memory smooth desk "{ mode: 'memory', saveFile: '$FX50', from: 'pinecrest', runs: ${MEM_RUNS:-40}, seconds: 20, switchEvery: 7 }" 3600 || return $? ;;
    *) say "unknown part $part"; return 1 ;;
  esac
  say "part $part done"
}
for part in "$@"; do
  run_part "$part"
  rc=$?
  [ "$rc" = 0 ] || { say "part $part stopped ($rc)"; exit "$rc"; }
done
say "batch done: $*"
