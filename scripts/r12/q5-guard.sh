# Round 12, the q5 lane: q4's guarded sitting (scripts/r12/q4-guard.sh, itself m1b's, scripts/r12/m1b-guard.sh) with q5's
# worktree, ports (4970 the release, 4971 the dev server), session r12-q5 and output (shots/r12/q5). Two sides: `before`
# (round-12 at 3cd1620f, the base, built by g6-build.sh into shots/r12/q5/builds/dist-3cd1620f) and `after` (this
# branch's head, built the same way into AFTER_DIST). The dev server on 4971 is this worktree (the pilot's module only,
# for runs 1 to 3). Switching sides stops both servers and starts the other side's. Set LANE (the slot's name for this
# sitting) and BUDGET_S before sourcing; the caller lists its jobs after. (q4's and m1b's words follow.)
# - Before every take: four calm looks 15 s apart (no headless shell or automation browser of anyone's, mains, no Dota
#   2, the heavy slot free); the take's printed word checked, never its exit code; after the open, exactly one browser
#   (ours); while the job runs, a look every 4 s, and the job is void and stopped if another browser opens or the power
#   changes. The slot is given back after every job, so m2 and the others get their turn.
set -u
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
WT="$MAIN/.claude/worktrees/r12-q5"
OUT="$MAIN/shots/r12/q5"
BEFORE_DIST="$OUT/builds/dist-3cd1620f"
AFTER_DIST="${AFTER_DIST:-}"
LOG="$OUT/logs"
SLOT="$MAIN/scripts/playtest/browser-slot.sh"
LOOK="$WT/scripts/r12/m1-look.ps1"
CFGS="$WT/.playwright"
S=r12-q5
LANE=${LANE:-r12-q5-guard}
T0=$(date +%s)
DEADLINE=$((T0 + ${BUDGET_S:-7200}))
mkdir -p "$LOG"
say() { echo "$(date +%H:%M:%S) $*"; }
stop_port() { for pid in $(netstat -ano | grep -E "127\.0\.0\.1:$1 .*LISTENING" | awk '{print $NF}' | sort -u); do taskkill //PID "$pid" //T //F >/dev/null 2>&1 && echo "stopped $1 ($pid)"; done; }
wait_port() { for i in $(seq 1 120); do curl -s -o /dev/null "http://127.0.0.1:$1/" && return 0; sleep 1; done; say "port $1 never came up"; return 1; }
HELD=0
SERVERS=""
# (20:49, the main lane: at 20:03 this guard died on "fork: retry: Resource temporarily unavailable" right after
# lost-trial, and the slot stayed held 46 min. The give is now tried until the slot no longer names this lane, up to
# twelve times 5 s apart, on every give and on any exit; HUP, INT and TERM run the same cleanup.)
give_slot() {
  local i
  for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
    bash "$SLOT" give "$LANE" >/dev/null 2>&1
    bash "$SLOT" who 2>/dev/null | grep -q "^slot[12]: $LANE " || return 0
    sleep 5 2>/dev/null
  done
  say "could not give the slot back after twelve tries"
  return 1
}
cleanup() {
  playwright-cli -s="$S" close >/dev/null 2>&1
  [ "$HELD" = 1 ] && give_slot
  stop_port 4970; stop_port 4971
  say "cleaned up"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM
# One look: HS BAT DOTA CPU TOPS AUTOS
look() {
  local l
  l=$(powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$LOOK" 2>/dev/null | tr -d '\r')
  HS=""; BAT=""; DOTA=""; CPU=""; TOPS=""; AUTOS=""
  read -r HS BAT DOTA CPU TOPS AUTOS <<< "$l"
  TOPS=${TOPS#top:}; AUTOS=${AUTOS#auto:}
}
why_busy() {
  local r=""
  [ -n "${HS:-}" ] || { echo " the look failed"; return; }
  [ "$HS" = 0 ] || r="$r headless_shell=$HS"
  [ -z "${TOPS:-}" ] || r="$r browsers=$TOPS"
  [ -z "${AUTOS:-}" ] || r="$r automation=$AUTOS"
  [ "${BAT:-x}" = 2 ] || r="$r battery=$BAT"
  [ "${DOTA:-x}" = 0 ] || r="$r dota2=$DOTA"
  bash "$SLOT" who 2>/dev/null | grep -q '^heavy: free' || r="$r heavy=$(bash "$SLOT" who 2>/dev/null | grep '^heavy' | head -2 | tr '\n' ' ')"
  echo "$r"
}
wait_calm() {
  local n=0 last="" r
  while :; do
    look; r=$(why_busy)
    if [ -z "$r" ]; then n=$((n + 1)); [ $n -ge 4 ] && { say "calm: four looks (cpu $CPU)"; return 0; }
    else
      n=0
      [ "$r" != "$last" ] && say "busy:$r (cpu $CPU)"
      last="$r"
      [ "$(date +%s)" -gt "$DEADLINE" ] && { say "past the budget, still busy:$r"; return 1; }
    fi
    sleep 15
  done
}
servers() { # side: before or after
  [ "$SERVERS" = "$1" ] && return 0
  stop_port 4970; stop_port 4971
  local tree="$WT" dir="$BEFORE_DIST"
  [ "$1" = after ] && dir="$AFTER_DIST"
  [ -f "$dir/index.html" ] || { say "no build for $1 ($dir)"; return 1; }
  ( cd "$tree" && npx vite --port 4971 --host 127.0.0.1 --strictPort > "$LOG/dev4971-$1.log" 2>&1 ) &
  wait_port 4971 || return 1
  ( cd "$tree" && npx vite preview --outDir "$dir" --port 4970 --host 127.0.0.1 --strictPort > "$LOG/preview4970-$1.log" 2>&1 ) &
  wait_port 4970 || return 1
  SERVERS="$1"
  say "servers up for $1: 4970 ($dir, built $(stat -c %y "$dir/index.html" | cut -c1-19)), 4971 (dev, $(git -C "$tree" rev-parse --short HEAD))"
}
GIVEUP=0
# (17 December, 10:28: the laptop came off mains for good during the after count. DECISIONS 480 asks mains for a timed
# take; a still, a census of bytes or a GPU readback times nothing, so with Q4_BATTERY_OK=1 the battery is no reason to
# wait or to void. The count is never run so: it waits for mains, as the before count had.)
bat_ok() { [ "${BAT:-x}" = 2 ] || [ "${Q4_BATTERY_OK:-0}" = 1 ]; }
# Before a take (15 December, 02:07: four calm looks before the take starved this lane while m2 took the slot by turns
# within the minute): the machine's own state only (mains, no Dota 2, the heavy slot free), and no browser while the
# browser slot is free (a browser with the slot free is another project's). The take itself waits while any playwright
# browser is open and keeps the lanes' turns (browser-slot.sh); after it, the look must show no browser at all, for up
# to five minutes while the slot is held, or the slot is given back and the try is void.
# (17 December, DECISIONS 480, after three bugchecks on 15 December: one lane at a time; before each take free memory
# is read and the take waits while it is under 1.5 GB; and if the machine is not free (memory, another browser, the
# battery, the heavy slot) for 20 minutes running, the sitting stops so the lane can hand back what it has.)
free_mb() { powershell.exe -NoProfile -Command "[int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024)" 2>/dev/null | tr -d '\r'; }
wait_take() {
  local last="" r since=""
  while :; do
    look; r=""
    MEM=$(free_mb)
    case "$MEM" in ''|*[!0-9]*) r=" memory unread" ;; *) [ "$MEM" -ge 1536 ] || r=" memory=${MEM} MB" ;; esac
    [ -n "${HS:-}" ] || r=" the look failed"
    bat_ok || r="$r battery=$BAT"
    [ "${DOTA:-x}" = 0 ] || r="$r dota2=$DOTA"
    bash "$SLOT" who 2>/dev/null | grep -q '^heavy: free' || r="$r heavy held"
    if bash "$SLOT" who 2>/dev/null | grep -q '^slot1: free'; then
      [ "${HS:-0}" = 0 ] || r="$r headless_shell=$HS (slot free)"
      [ -z "${TOPS:-}" ] || r="$r browsers=$TOPS (slot free)"
    fi
    [ -z "$r" ] && return 0
    [ "$r" != "$last" ] && say "waiting:$r (cpu $CPU, free ${MEM} MB)"
    last="$r"
    [ -n "$since" ] || since=$(date +%s)
    [ $(( $(date +%s) - since )) -ge 1200 ] && { say "not free for 20 minutes running:$r: stopping"; return 1; }
    [ "$(date +%s)" -gt "$DEADLINE" ] && { say "past the budget, still waiting:$r"; return 1; }
    sleep 15
  done
}
# A guarded try: wait for the machine, take, check again, open, run the job's run-code watched. Sets VOID.
# try <side> <name> <cfg> <outdir> <evalcmd> <script> <timeout> <result>
# A batch (15 December, 03:05, m2 holding the slot 20 min a turn): a caller sets NEXT="<side> <cfg>" before a job when
# the job after it rides the same servers and config and puts no other save in the page (an init script stays on the
# page, and Playwright leaves their order undefined), and the browser and the slot are kept for it. A void, or a next
# job that differs, gives the slot back as before. A batch is kept under about 25 minutes.
OPEN=""; MINE=""
try() {
  local side="$1" name="$2" cfg="$3" dir="$4" ev="$5" scr="$6" tmo="$7" res="$8" w k mine=""
  VOID=0
  if [ "$HELD" = 1 ] && [ "$OPEN" = "$side $cfg" ] && [ -n "${MINE:-}" ]; then
    look
    if [ "$TOPS" = "$MINE" ] && [ -z "$AUTOS" ] && bat_ok && [ "$DOTA" = 0 ]; then
      say "$name: kept slot1 and the browser from the job before (cpu $CPU, battery $BAT)"
      mine="$MINE"
    else
      say "$name: the kept browser is not alone (browsers $TOPS, automation '$AUTOS', battery $BAT): gave it back"
      give "$name"
    fi
  elif [ "$HELD" = 1 ]; then
    give "$name (the batch before)"
  fi
  if [ -z "$mine" ]; then
  wait_take || { GIVEUP=1; return 1; }
  servers "$side" || { GIVEUP=1; return 1; }
  w=$(bash "$SLOT" take "$LANE" | tail -1)
  case "$w" in slot1) HELD=1 ;; *) say "$name: no browser slot: $w"; VOID=1; return 1 ;; esac
  for k in $(seq 1 20); do
    look
    [ "$HS" = 0 ] && [ -z "$TOPS" ] && [ -z "$AUTOS" ] && bat_ok && [ "$DOTA" = 0 ] && break
    [ "$k" = 20 ] && { say "$name: took $w, but after 5 min a browser is still up or the power is off (headless_shell=$HS browsers=$TOPS battery=$BAT): gave it back"; VOID=1; give "$name"; return 1; }
    sleep 15
  done
  say "$name: took $w (cpu $CPU, battery $BAT, free $(free_mb) MB, headless_shell $HS, other browsers none)"
  playwright-cli -s="$S" open --config="$CFGS/$cfg" > "$dir/open.log" 2>&1 || { sleep 3; playwright-cli -s="$S" open --config="$CFGS/$cfg" >> "$dir/open.log" 2>&1; }
  look
  mine="$TOPS"
  if [ -z "$mine" ] || [ "${mine#*,}" != "$mine" ] || [ -n "$AUTOS" ]; then say "$name: after the open the browsers are '$mine' (automation '$AUTOS'): void"; VOID=1; give "$name"; return 1; fi
  MINE="$mine"; OPEN="$side $cfg"
  fi
  eval "$ev"
  local t0; t0=$(date +%s)
  ( timeout "$tmo" playwright-cli -s="$S" --raw run-code --filename="$scr" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$res" ) &
  local rp=$! wv
  wv=$(cat /proc/$rp/winpid 2>/dev/null)
  while kill -0 $rp 2>/dev/null; do
    sleep 4
    kill -0 $rp 2>/dev/null || break
    look
    [ -z "$HS" ] && continue
    # (17 December: a look with no "top:" field, its "auto:" read as a browser, voided four pages; such a look is skipped.)
    case "$TOPS" in *auto:*) continue ;; esac
    local t other=""
    for t in ${TOPS//,/ }; do [ "$t" = "$mine" ] || other="$other $t"; done
    if [ -n "$other" ] || [ -n "$AUTOS" ] || ! bat_ok || [ "$DOTA" != 0 ]; then
      say "$name: another browser or the power changed (browsers$other, automation '$AUTOS', battery $BAT, dota2 $DOTA): void, stopped"
      VOID=1
      playwright-cli -s="$S" close >/dev/null 2>&1
      [ -n "$wv" ] && taskkill //F //T //PID "$wv" >/dev/null 2>&1
      break
    fi
  done
  wait $rp 2>/dev/null
  say "$name: done in $(($(date +%s) - t0)) s$([ $VOID = 1 ] && echo ' (void)'): $(head -c 140 "$res")"
  if [ $VOID = 0 ] && [ -n "${NEXT:-}" ] && [ "$NEXT" = "$side $cfg" ]; then say "$name: keeping the slot and the browser for the next job"
  else give "$name"; fi
  [ $VOID = 0 ]
}
give() {
  playwright-cli -s="$S" close >/dev/null 2>&1
  give_slot && HELD=0; OPEN=""; MINE=""
  say "$1: gave the slot back"
  sleep 11
}
run3() { # side name cfg dir ev scr tmo res
  local k
  for k in 1 2 3; do
    [ $GIVEUP = 1 ] && return 1
    [ "$(date +%s)" -gt "$DEADLINE" ] && { say "$2: past the budget, not begun"; GIVEUP=1; return 1; }
    try "$@" && return 0
    say "$2: try $k void"
  done
  say "$2: three tries void"
  return 1
}
# The warm-up every count-style job does before its run-code: the release's origin loaded once and the pilot's module
# fetched once (a fresh browser's first loads stall 9 to 13 s).
warm() { # base mods
  playwright-cli -s="$S" goto "$1?platform=mock" >/dev/null 2>&1
  sleep 12
  playwright-cli -s="$S" eval "import('$2src/bot/bot.ts').then(() => 'ok')" >/dev/null 2>&1
  sleep 3
  playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
}
UTC=$(date -u +%Y-%m-%d)
say "q5 sitting $LANE: r12-q5 at $(git -C "$WT" rev-parse --short HEAD); the game's day (UTC) $UTC, local $(date +%Y-%m-%d)"
