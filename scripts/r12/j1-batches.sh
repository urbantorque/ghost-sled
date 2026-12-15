#!/usr/bin/env bash
# Round 12, the j1 lane: each batch of notes/r12-j1.md's plan, by name, as it was taken. Each takes the browser slot
# under its own name (r12-j1-<batch>) through scripts/r12/m2-pages.sh (one headless browser, the take's printed word,
# the machine's state at each page's start and end), and gives it back at its end. Port 4944. Before: round-12 at
# e299a603, whose src is 407353ce's (shots/r12/g6/dist-407353ce, m2's head); after: this lane's build,
# shots/r12/j1/dist-<sha8> (scripts/playtest/g6/g6-build.sh <commit> shots/r12/j1 r12-j1, the heavy slot).
#   J1_AFTER=<dist> bash scripts/r12/j1-batches.sh <batch>
#     jobs-1          scripts/playtest/g1/jobsready.js, the mid-50 save, the Trial open, six runs: 1x (mains), 4x and 6x
#                     (the page's throttle and the bots' worker slowed alike), 3 s and 6 s stays, after and before
#                     interleaved; read by scripts/r12/j1-jobsum.cjs. Taken on 1d51c7c7, the half by steps, into
#                     shots/r12/j1/jobs.
#     time-1, time-2  the same on 3a0b6c63, the half by time at the rate since a job's first word, into
#                     shots/r12/j1/jobs-time: every case after, and before where the machine's load may move it (1x, and
#                     4x with 6 s stays). (time-2 was stopped before it took the slot: the rate was then read anew.)
#     half-1, half-2  the same cases on 9b9bc8de and after, the rate over the later half of the steps told, into
#                     shots/r12/j1/jobs-half; half-2 the second pages of 1x and 4x with their before pages, then the
#                     beside pages and the stills (as beside-look), in one take
#     beside-look     a bot job beside a run (scripts/playtest/g6/g6.js jobBeside, m2's b7b): Pinecrest from 600 m, Low
#                     reached at 6x and Medium at 1x, two pages each; then scripts/r12/j1-look.js, the stills by keys on
#                     mains (1x) and at 6x; after only, into shots/r12/j1/beside and shots/r12/j1/look
set -u
G="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
BEFORE="$G/g6/dist-407353ce"
AFTER="${J1_AFTER:?set J1_AFTER to the build of this lane}"
PORT=4944
cd "$ROOT" || exit 1
b="${1:?usage: j1-batches.sh <batch>}"
u="\"base\":\"http://127.0.0.1:$PORT/\",\"q\":\"&trials\""
page() { echo "$1-t$2-d$3-$4 scripts/playtest/g1/jobsready.js {$u,\"side\":\"$1\",\"dwell\":$3,\"throttle\":$2}"; }
beside() {
  for k in 1 2; do
    echo "beside-low6-$k scripts/playtest/g6/g6.js {\"name\":\"beside-low6-$k\",\"base\":\"http://127.0.0.1:$PORT/\",\"side\":\"b\",\"m\":0,\"from\":600,\"warm\":8000,\"jobBeside\":{\"cycles\":3,\"gap\":4000}}"
    echo "beside-med1-$k scripts/playtest/g6/g6.js {\"name\":\"beside-med1-$k\",\"base\":\"http://127.0.0.1:$PORT/\",\"side\":\"b\",\"m\":0,\"tier\":\"medium\",\"throttle\":1,\"from\":600,\"warm\":5000,\"jobBeside\":{\"cycles\":3,\"gap\":4000}}"
  done
}
look() {
  mkdir -p "$G/j1/look"
  echo "look-t1 scripts/r12/j1-look.js {\"base\":\"http://127.0.0.1:$PORT/\",\"side\":\"b\",\"throttle\":1,\"out\":\"$G/j1/look\"}"
  echo "look-t6 scripts/r12/j1-look.js {\"base\":\"http://127.0.0.1:$PORT/\",\"side\":\"b\",\"throttle\":6,\"out\":\"$G/j1/look\"}"
}
case "$b" in
  jobs-1|time-1|time-2|half-1|half-2)
    case "$b" in jobs-*) D="$G/j1/jobs" ;; time-*) D="$G/j1/jobs-time" ;; *) D="$G/j1/jobs-half" ;; esac
    mkdir -p "$D"
    J="$D/pages-$b.txt"
    case "$b" in
      jobs-1) { page b 1 3 1; page a 1 3 1; page b 6 6 1; page a 6 6 1; page b 4 6 1; page a 4 6 1; } > "$J" ;;
      time-1|half-1) { page b 1 3 1; page a 1 3 1; page b 4 6 1; page b 6 6 1; page b 4 3 1; page b 6 3 1; page b 1 6 1; } > "$J" ;;
      half-2) { page b 1 3 2; page a 1 3 2; page b 4 6 2; page a 4 6 2; beside; look; } > "$J" ;;
      time-2) { page b 1 3 2; page a 1 3 2; page b 4 6 2; page a 4 6 2; page b 6 6 2; page b 1 6 2; page a 1 6 2; } > "$J" ;;
    esac
    M2_PAGE_S=900 M2_CONF="$ROOT/scripts/r12/g1-noautoplay.json" bash scripts/r12/m2-pages.sh "$J" "$D" "$BEFORE" "$AFTER" "r12-j1-$b" "$PORT" ;;
  beside-look)
    mkdir -p "$G/j1/beside"
    J="$G/j1/beside/pages.txt"
    { beside; look; } > "$J"
    M2_PAGE_S=900 M2_CONF="$ROOT/scripts/r12/g1-noautoplay.json" bash scripts/r12/m2-pages.sh "$J" "$G/j1/beside" "$AFTER" "$AFTER" r12-j1-beside-look "$PORT" ;;
  *) echo "no batch $b"; exit 1 ;;
esac
