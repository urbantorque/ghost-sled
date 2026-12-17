#!/usr/bin/env bash
# Round 12, the m2b lane: each batch of notes/r12-m2b.md, by name, as it was taken. Each takes the browser slot under its
# own name (r12-m2b-<batch>) through the script it runs (g6.sh, or f4-pages.sh for the probe pages: the take's printed
# word, the machine's state and whether the owner's screensaver is playing at each page's start and end, a stop off
# mains) and gives it back at its end. Port 4926. Output under the main checkout's shots/r12/m2b/.
# The builds: the base 7fd57092 (shots/r12/g6/dist-7fd57092, g1's), m2's head 407353ce (shots/r12/g6/dist-407353ce)
# and the merged head 5f4286fa (shots/r12/m2b/builds/dist-5f4286fa: g6-build.sh 5f4286fa shots/r12/m2b/builds r12-m2b).
#   bash scripts/r12/m2b-batches.sh <batch>
#     census-<m>       which buffers the merged head sends, riding from 600 m (Lanternfall from 245 m) and held there,
#                      on mountain <m>, Low reached, 1x (scripts/r12/m2b-sends.js, mode census)
#     sends-<set>      each sender's buffers sent against not sent, held still where it acts, 1x (mode trace): the sets
#                      are written below
#     session-<m>-<r>  G6's session on mountain <m>, ABBA round <r>, base against the merged head, the finish's fixed
#                      stretch after the line kept apart (g6.js afterLine 2.5 s)
#     turns            f4's b3c turns that did not run (notes/r12-f4.md), m2's head (/a/) against the merged head (/b/)
#     close            f4's close look at the last 60 m before the 1550 m gate, the same two builds
#     sharp-<m>        b5 again: the sharp bar pinned at 0.85, Medium, 1920x1080, whole runs, base against the merged head
#     jobs             j1's check: jobsready.js at 1x and 6x with 6 s stays (the bots' worker slowed alike), merged head
#     jobsession-<m>   a session block where a kept job runs beside run 2 (g6.js keepJob), base against the merged head
# The round on the candidate c42f4959 (DECISIONS 483; shots/r12/m2b/builds/dist-c42f4959, built as 5f4286fa was):
#     cand-session-<m>-<r>  the session as session-<m>-<r>, base against the candidate, in its own folder
#     cand-sends            q4's two send mends: the merged head 5f4286fa (/a/) against the candidate (/b/), held on
#                           Pinecrest at 600 m, Low, 1x; the census held (bytes a frame) and the frame's level in 3 s
#                           blocks (everything sent against every per-frame sender held), the pages ABBA
set -u
G="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
BASE="$G/g6/dist-7fd57092"
M2HEAD="$G/g6/dist-407353ce"
HEAD="$G/m2b/builds/dist-5f4286fa"
CAND="$G/m2b/builds/dist-c42f4959"
PORT=4926
U="http://127.0.0.1:$PORT/"
cd "$ROOT" || exit 1
# (One playwright-cli session, the lane's own, for every batch: one batch runs at a time. The slot's name is the batch's.)
export G6_SESSION=r12-m2b F4_SESSION=r12-m2b M2_SESSION=r12-m2b
# No page beside a load: g6.sh and f4-pages.sh wait for a fit machine and stop rather than run a page beside a busy
# CPU (the chain takes a stopped batch again once the machine is fit).
export G6_BUSY_GO=0 F4_WAIT_FIT=1
# DECISIONS 480: a page waits while free memory is under 1.5 GB.
export M2_MIN_FREE_MB=1536
b="${1:?usage: m2b-batches.sh <batch>}"
[ -f "$HEAD/index.html" ] || { echo "no build $HEAD"; exit 1; }
sends() { # name, then the cfg's own fields as JSON without braces
  echo "$1 scripts/r12/m2b-sends.js {\"name\":\"$1\",\"base\":\"$U\",\"path\":\"b/\",$2}"
}
case "$b" in
  census-*)
    # (A comma list of mountains, all in one take: census-0,1,4,5.)
    ms="${b#census-}"
    D="$G/m2b/census"
    mkdir -p "$D"
    J="$D/pages-$ms.txt"
    IFS=',' read -r -a list <<< "$ms"
    for m in "${list[@]}"; do
      from=600
      [ "$m" = 4 ] && from=245
      sends "census-m$m-ride" "\"m\":$m,\"mode\":\"census\",\"from\":$from,\"seconds\":20,\"top\":120"
      sends "census-m$m-held" "\"m\":$m,\"mode\":\"census\",\"held\":true,\"holds\":[$from],\"seconds\":10,\"top\":120"
    done > "$J"
    F4_PAGE_S=300 bash scripts/r12/f4-pages.sh "$J" "$D" "$HEAD" "$HEAD" "r12-m2b-$b" "$PORT" ;;
  sends-*)
    set_="${b#sends-}"
    D="$G/m2b/sends-$set_"
    mkdir -p "$D"
    J="$D/pages.txt"
    # (The pages of the set, scripts/r12/m2b-sets.cjs: each holds the sled still, the states ABBA within the hold.)
    node scripts/r12/m2b-sets.cjs "$set_" "$U" > "$J" || exit 1
    F4_PAGE_S=600 bash scripts/r12/f4-pages.sh "$J" "$D" "$HEAD" "$HEAD" "r12-m2b-$b" "$PORT" ;;
  session-*)
    x="${b#session-}"
    m="${x%-*}"
    r="${x#*-}"
    G6_R0=$((r - 1)) G6_EXTRA="{ mode: 'session', afterLine: 2.5, draws: true }" G6_PAGE_S=900 \
      bash scripts/playtest/g6/g6.sh "$BASE" "$HEAD" "$G/m2b/session" "$m" 1 "r12-m2b-$b" "$PORT" ;;
  smoke-session)
    # (One head page to check g6.js's afterLine and keepJob: Pinecrest, two runs, the second timed, a short ride.)
    D="$G/m2b/smoke-session"
    mkdir -p "$D"
    J="$D/pages.txt"
    echo "keep-1 scripts/playtest/g6/g6.js {\"name\":\"keep-1\",\"base\":\"$U\",\"side\":\"b\",\"m\":0,\"mode\":\"session\",\"runs\":2,\"ride\":12,\"rideMore\":20,\"afterLine\":2.5,\"keepJob\":{\"run\":2,\"steps\":0.6,\"max\":6,\"startS\":5}}" > "$J"
    F4_PAGE_S=600 bash scripts/r12/f4-pages.sh "$J" "$D" "$HEAD" "$HEAD" "r12-m2b-$b" "$PORT" ;;
  jobsession-*)
    m="${b#jobsession-}"
    G6_EXTRA="{ mode: 'session', afterLine: 2.5, draws: true, keepJob: { run: 2, steps: 0.6, max: 6, startS: 5 } }" G6_PAGE_S=900 \
      bash scripts/playtest/g6/g6.sh "$BASE" "$HEAD" "$G/m2b/jobsession" "$m" 1 "r12-m2b-$b" "$PORT" ;;
  turns)
    # (f4's turns-4090e4bd, m2's lantern-turns2 code: 0.6 s turns, Low reached, 6x. Its ten pages not taken: the second
    # 1550 m pair and rounds 3 and 4, /a/ m2's head and /b/ the merged head (f4's mend with its sort, 2dec4d87). The 1550
    # m pages from 540 m, so the sim rides through 575 m and the 1550 m gate is dealt.)
    D="$G/m2b/turns"
    mkdir -p "$D"
    J="$D/pages.txt"
    node -e '
      const fs = require("fs"), dir = process.argv[1], U = process.argv[2];
      const setup = "const cg = window.__gs.world.charmGates; if (!cg.__m2) { const u = cg.update.bind(cg); cg.update = (...a) => { const r = u(...a); if (window.__m2hide && cg.mesh) cg.mesh.visible = false; return r; }; cg.__m2 = true; }";
      const turns = { cycles: 8, gap: 600, setup, on: "window.__m2hide = false", off: "window.__m2hide = true" };
      const done = new Set(["a-sea-1", "b-sea-1", "a-gate1550-1", "b-gate1550-1", "a-sea-2", "b-sea-2"]);
      for (let k = 1; k <= 4; k++)
        for (const [w, from, warm] of [["sea", 245, 1000], ["gate1550", 540, 22000]])
          for (const side of (k % 2 ? ["a", "b"] : ["b", "a"])) {
            const name = side + "-" + w + "-" + k;
            if (done.has(name) || fs.existsSync(dir + "/" + name + ".json")) continue;
            console.log(name + " scripts/playtest/g6/g6.js " + JSON.stringify({ name, base: U, side, m: 4, cruiseSave: true, from, warm, turns }));
          }' "$D" "$U" > "$J"
    F4_PAGE_S=300 bash scripts/r12/f4-pages.sh "$J" "$D" "$M2HEAD" "$HEAD" "r12-m2b-$b" "$PORT" ;;
  close)
    # (f4's close-4090e4bd re-aimed: held at 60, 45 and 25 m before the 1550 m gate, the sim through 575 m first; hidden,
    # shown, nothing on screen, no fragment work, the arches at order 2.5; /a/ m2's head, /b/ the merged head.)
    D="$G/m2b/close"
    mkdir -p "$D"
    J="$D/pages.txt"
    node -e '
      const U = process.argv[1];
      const alts = { novis: { vs: [["float part = aInfo.x;", "float part = aInfo.x; if (true) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }"]] }, flatfs: { fs: [["void main() {", "void main() { gl_FragColor = vec4(0.0); return;"]] } };
      const st = (name, code) => ({ name, code });
      const states = [st("hidden", "F.hide = true"), st("shown", "F.hide = false"), st("novis", "F.alt = \"novis\""), st("flatfs", "F.alt = \"flatfs\""), st("order25", "F.order = 2.5")];
      const page = (name, o) => console.log(name + " scripts/r12/f4-trace.js " + JSON.stringify(Object.assign({ name, base: U, alts, through: [575], holds: [1490, 1505, 1525], period: 8, states }, o)));
      page("b-close-6x", { path: "b/", holdMs: 25000 });
      page("a-close-6x", { path: "a/", holdMs: 25000 });
      page("b-close-1x", { path: "b/", throttle: 1, holdMs: 20000 });
      page("a-close-1x", { path: "a/", throttle: 1, holdMs: 20000 });
    ' "$U" > "$J"
    F4_PAGE_S=400 bash scripts/r12/f4-pages.sh "$J" "$D" "$M2HEAD" "$HEAD" "r12-m2b-$b" "$PORT" ;;
  sharp-*)
    m="${b#sharp-}"
    G6_EXTRA="{ tier: 'medium', w: 1920, h: 1080, throttle: 1, from: 50, warm: 3000, scaleIdx: 1, toFinish: 50 }" G6_PAGE_S=420 \
      bash scripts/playtest/g6/g6.sh "$BASE" "$HEAD" "$G/m2b/sharp-pinned" "$m" 1 "r12-m2b-$b" "$PORT" ;;
  jobs)
    D="$G/m2b/jobs"
    mkdir -p "$D"
    J="$D/pages.txt"
    u="\"base\":\"$U\",\"side\":\"b\",\"q\":\"&trials\""
    { echo "b-t1-d6-1 scripts/playtest/g1/jobsready.js {$u,\"dwell\":6,\"throttle\":1}"
      echo "b-t6-d6-1 scripts/playtest/g1/jobsready.js {$u,\"dwell\":6,\"throttle\":6}"; } > "$J"
    F4_PAGE_S=900 F4_CONF="$ROOT/scripts/r12/g1-noautoplay.json" bash scripts/r12/f4-pages.sh "$J" "$D" "$HEAD" "$HEAD" "r12-m2b-$b" "$PORT" ;;
  cand-session-*)
    [ -f "$CAND/index.html" ] || { echo "no build $CAND"; exit 1; }
    x="${b#cand-session-}"
    m="${x%-*}"
    r="${x#*-}"
    G6_R0=$((r - 1)) G6_EXTRA="{ mode: 'session', afterLine: 2.5, draws: true }" G6_PAGE_S=900 \
      bash scripts/playtest/g6/g6.sh "$BASE" "$CAND" "$G/m2b/session-c42f4959" "$m" 1 "r12-m2b-$b" "$PORT" ;;
  cand-results)
    # (The results, q4 against the head before it: 5f4286fa (a) against c42f4959 (b), Pinecrest, two ABBA rounds in one
    # take. The session's first run from the mid-50 save, at 6x from its press, timed; its results held 20 s, each
    # frame's draws and sends (bufferSubData calls and bytes, g6.js `sends`) kept.)
    [ -f "$CAND/index.html" ] || { echo "no build $CAND"; exit 1; }
    G6_EXTRA="{ mode: 'session', runs: 1, measureFrom: 1, results: 20, draws: true, sends: true }" G6_PAGE_S=600 \
      bash scripts/playtest/g6/g6.sh "$HEAD" "$CAND" "$G/m2b/results-q4" 0 2 "r12-m2b-$b" "$PORT" ;;
  cand-sends)
    [ -f "$CAND/index.html" ] || { echo "no build $CAND"; exit 1; }
    D="$G/m2b/cand-sends"
    mkdir -p "$D"
    J="$D/pages.txt"
    # (The census held 10 s, as census-0's; the level as the regime pages, scripts/r12/m2b-sets.cjs: 3 s states in a
    # plain order, raw frames kept. Its ALL is the per-frame senders by the world's own names, the same on both builds.)
    node -e '
      const U = process.argv[1];
      const ALL = ["rider.scarf", "ghosts.batch", "particles.", "trailForms.", "ghosts.trails", "ghosts.wisp", "ghosts.shadow", "ghosts.aura", "marquee.kit", "lamplit.", "lantern."];
      const st = (name, keys) => ({ name, code: keys ? "F.noUpload = " + JSON.stringify(keys) : "F.noUpload = null" });
      const page = (name, side, cfg) => console.log(name + " scripts/r12/m2b-sends.js " + JSON.stringify(Object.assign({ name, base: U, path: side + "/", m: 0 }, cfg)));
      const census = (s, k) => page(s + "-census-" + k, s, { mode: "census", held: true, holds: [600], seconds: 10, top: 120 });
      const level = (s, k) => page(s + "-level-" + k, s, { mode: "trace", holds: [600], holdMs: 75000, period: 180, skip: 0, abba: false, raw: true, states: [st("sent"), st("all", ALL)] });
      census("a", 1); census("b", 1);
      level("b", 1); level("a", 1); level("a", 2); level("b", 2);
      census("b", 2); census("a", 2);
    ' "$U" > "$J"
    F4_PAGE_S=600 bash scripts/r12/f4-pages.sh "$J" "$D" "$HEAD" "$CAND" "r12-m2b-$b" "$PORT" ;;
  *) echo "no batch $b"; exit 1 ;;
esac
