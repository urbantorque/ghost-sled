#!/usr/bin/env bash
# Round 11, the main lane's quiet sitting (prompts/round-11-learn-by-riding.md milestone 5, section 2's "Smooth
# everywhere"): round 10 (main) against round 11 on release builds served by vite preview, each part on one build and
# then the other (which goes first swaps part by part), a fresh browser per probe through the browser slot.
#   scripts/playtest/r11-sit.sh <r10-src> <r11-src> <out> [parts...]
# <r10-src> and <r11-src> are checkouts of main and round-11 with node_modules. Each is built (`vite build`, the
# release's build) into <out>/dist-r10 and <out>/dist-r11 in the heavy slot, the browser slot held with no browser
# open, and served by `vite preview` on 4951 and 4950. BUILD=0 serves what is there.
# Parts (all when none is named), in this order:
#   load, three, switch, low, sixty, hz, memory   r10-smooth.sh's (hz on round 11 only: round 10's clock was proven at
#                                                  60, 144 and 165 Hz, DECISIONS 429); memory is forty runs (MEM_RUNS)
#   modes    r11-matrix.sh: the Daily, a Trial, a Long Night leg and three Run Agains, desk and phone, the game's tier
#   load2, low2   a second pass of load and low ("in every pass")
# Mains power, the machine held awake, nothing else running (notes/r11-lanes.md). Each part's start is logged with the
# battery's state and the CPU's load, so a part begun on a busy machine can be named.
set -u
R10="$1"; R11="$2"; OUT="$3"; shift 3
PARTS="${*:-load three switch low sixty hz memory modes load2 low2}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
LANE="${SLOT_LANE:-r11-sit}"
FX11="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf0/fixtures"
mkdir -p "$OUT"
LOG="$OUT/sit.log"
say() { echo "$(date +%H:%M:%S) $*" | tee -a "$LOG"; }
state() {
  powershell -NoProfile -Command "\$b = Get-CimInstance Win32_Battery; \$c = (Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average; 'battery status ' + \$b.BatteryStatus + ' charge ' + \$b.EstimatedChargeRemaining + '% cpu ' + [int]\$c" 2>/dev/null | tr -d '\r'
}

if [ "${BUILD:-1}" = 1 ]; then
  bash "$SLOT" take "$LANE" >/dev/null
  bash "$SLOT" take-heavy "$LANE" >/dev/null
  say "heavy taken; round 10 at $(git -C "$R10" rev-parse --short HEAD), round 11 at $(git -C "$R11" rev-parse --short HEAD)"
  (cd "$R10" && npx vite build --outDir "$OUT/dist-r10" --emptyOutDir) > "$OUT/build-r10.log" 2>&1; say "r10 build exit $?"
  (cd "$R11" && npx vite build --outDir "$OUT/dist-r11" --emptyOutDir) > "$OUT/build-r11.log" 2>&1; say "r11 build exit $?"
  bash "$SLOT" give-heavy "$LANE" >/dev/null
  bash "$SLOT" give "$LANE" >/dev/null
  say "slots given back"
fi

# Served from each checkout (its own vite config), stopped by their Windows process trees at the end.
(cd "$R11" && exec npx vite preview --outDir "$OUT/dist-r11" --port 4950 --strictPort --host 127.0.0.1) > "$OUT/serve-r11.log" 2>&1 &
P11=$!
(cd "$R10" && exec npx vite preview --outDir "$OUT/dist-r10" --port 4951 --strictPort --host 127.0.0.1) > "$OUT/serve-r10.log" 2>&1 &
P10=$!
stop() {
  for p in $P11 $P10; do
    w=$(cat "/proc/$p/winpid" 2>/dev/null)
    [ -n "$w" ] && taskkill //PID "$w" //T //F >/dev/null 2>&1
    kill "$p" 2>/dev/null
  done
  say "servers stopped"
}
trap stop EXIT
for port in 4950 4951; do
  for i in $(seq 1 60); do curl -sf "http://127.0.0.1:$port/" >/dev/null && break; sleep 1; done
done
B11=http://127.0.0.1:4950/; B10=http://127.0.0.1:4951/
say "served; $(state)"

modes() { # base out-dir config
  local b=$1 o=$2 conf=$3
  mkdir -p "$o"
  cat > "$o/jobs.txt" <<EOF
daily|{ base: '$b', kind: 'ride', saveFile: '$FX11/mid-50.json', q: '&debug', pre: "g.selectMountain('daily'); return g.mountain.id", look: 2000, seconds: 25 }
trial|{ base: '$b', kind: 'ride', saveFile: '$FX11/mid-100.json', q: '&debug', waitFor: 'window.__gs.trialReady', pre: "g.selectMountain('trial'); return g.mountain.id + ' ' + g.trialPick", look: 2000, seconds: 25 }
night|{ base: '$b', kind: 'night', saveFile: '$FX11/mid-50.json', q: '&debug&night&legs=3', pre: "return g.newNight()", look: 2000, seconds: 18 }
again|{ base: '$b', kind: 'memory', saveFile: '$FX11/mid-50.json', q: '&debug&m=0', look: 2000, seconds: 12, plan: ['again', 'again', 'again'] }
EOF
  # (The shared take first: its 10 s after any give and its check for an open playwright browser. r11-matrix.sh's own
  # take is then this lane's, re-entrant, and it gives the slot back as it closes.)
  bash "$SLOT" take "$LANE" >/dev/null
  FRESH=1 bash "$HERE/r11-matrix.sh" "$b" "$o" "$conf" "$o/jobs.txt" "$LANE" >> "$o/run.log" 2>&1
}

n=0
for part in $PARTS; do
  if [ $(( n % 2 )) = 0 ]; then order="r11 r10"; else order="r10 r11"; fi
  n=$(( n + 1 ))
  for b in $order; do
    [ "$part" = hz ] && [ "$b" = r10 ] && continue
    base=$B11; [ "$b" = r10 ] && base=$B10
    say "start $b: $part ($(state))"
    case $part in
      modes)
        modes "$base" "$OUT/$b-modes/desk" desk
        modes "$base" "$OUT/$b-modes/phone" phone ;;
      load2|low2)
        SLOT_LANE="$LANE" bash "$HERE/r10-smooth.sh" "$base" "$OUT/$b-2" "${part%2}" > "$OUT/$b-2-${part}.run.log" 2>&1 ;;
      *)
        SLOT_LANE="$LANE" MEM_RUNS="${MEM_RUNS:-40}" bash "$HERE/r10-smooth.sh" "$base" "$OUT/$b" "$part" > "$OUT/$b-$part.run.log" 2>&1 ;;
    esac
    say "end $b: $part"
  done
done

for b in r11 r10; do
  [ -d "$OUT/$b" ] && node "$HERE/r10-smooth-bars.mjs" "$OUT/$b" > "$OUT/$b-bars.md" 2>&1
  [ -d "$OUT/$b-2" ] && node "$HERE/r10-smooth-bars.mjs" "$OUT/$b-2" > "$OUT/$b-2-bars.md" 2>&1
  for c in desk phone; do
    ls "$OUT/$b-modes/$c/"*.json >/dev/null 2>&1 && node "$HERE/r11-perf2-matrix.mjs" "$OUT/$b-modes/$c/"*.json > "$OUT/$b-modes-$c.md" 2>&1
  done
done
say "done"
