#!/usr/bin/env bash
# Round 12, the m2 lane: each batch of notes/r12-m2.md's plan, by name, as it was taken. Each takes the browser slot
# under its own name (r12-m2-<batch>) through the script it runs, and gives it back at its end. Port 4926.
#   bash scripts/r12/m2-batches.sh <batch>
#     cruise1, cruise2   G6's cruise, base against head, all eight, one ABBA round each (rounds 1 and 2)
#     lantern            Lanternfall's gate stretch on a returning save, before wave B's last merges against head
#     lantern2           the approach to Lanternfall's 1550 m gate, both builds, the coast read acting on the head
#     lantern-turns      the head's arches shown and hidden in turn against the Cloud Sea
#     session-<m>        G6's session on mountain <m> (0 Pinecrest, 1 Frostfang, 5 the Old Run), one ABBA round;
#                        session2-<m> its second round
#     sharp-pinned-<m>   the sharp bar at 1920x1080 on Medium, whole runs, pinned at 0.85, base against head
#     sharp-free-<m>     the same with the scaler free
#     smoke2             one jobs page with the worker slowed, one page with a job beside a run
#     jobs-a, jobs-b     the jobs on a throttled CPU (head only), and a job beside a run
set -u
G="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
BASE="$G/g6/dist-7fd57092"
HEAD="$G/g6/dist-407353ce"
PRE="$G/g6/dist-1bca99f0"
cd "$ROOT" || exit 1
b="${1:?usage: m2-batches.sh <batch>}"
case "$b" in
  cruise1) bash scripts/playtest/g6/g6.sh "$BASE" "$HEAD" "$G/m2/cruise" 0,1,2,3,4,5,6,7 1 r12-m2-cruise1 4926 ;;
  cruise2) G6_R0=1 bash scripts/playtest/g6/g6.sh "$BASE" "$HEAD" "$G/m2/cruise" 0,1,2,3,4,5,6,7 1 r12-m2-cruise2 4926 ;;
  lantern)
    G6_EXTRA="{ cruiseSave: true, from: 200, warm: 3000, seconds: 14, hooks: ['charmGates.update', 'archTags.draw'], coastBench: { gz: 575 } }" \
      bash scripts/playtest/g6/g6.sh "$PRE" "$HEAD" "$G/m2/lantern" 4 4 r12-m2-lantern 4926 ;;
  lantern2)
    # (The approach to the 1550 m gate, which both builds have: the coast read acts on the head from 1310 m.)
    G6_EXTRA="{ cruiseSave: true, from: 1250, warm: 2000, seconds: 8, hooks: ['charmGates.update', 'archTags.draw'], coastBench: { gz: 1550 } }" \
      bash scripts/playtest/g6/g6.sh "$PRE" "$HEAD" "$G/m2/lantern2" 4 4 r12-m2-lantern2 4926 ;;
  lantern-turns)
    # (The head alone: its arches shown and hidden in turn, 1.5 s each, where they stand against the Cloud Sea.)
    mkdir -p "$G/m2/lantern-turns"
    J="$G/m2/lantern-turns/pages.txt"
    node -e '
      const setup = "const cg = window.__gs.world.charmGates; if (!cg.__m2) { const u = cg.update.bind(cg); cg.update = (...a) => { const r = u(...a); if (window.__m2hide && cg.mesh) cg.mesh.visible = false; return r; }; cg.__m2 = true; }";
      for (let k = 1; k <= 4; k++) {
        const name = "arches-" + k;
        const cfg = { name, base: "http://127.0.0.1:4926/", side: "b", m: 4, cruiseSave: true, from: 245, warm: 1000, turns: { cycles: 4, gap: 1500, setup, on: "window.__m2hide = false", off: "window.__m2hide = true" } };
        console.log(name + " scripts/playtest/g6/g6.js " + JSON.stringify(cfg));
      }' > "$J"
    bash scripts/r12/m2-pages.sh "$J" "$G/m2/lantern-turns" "$HEAD" "$HEAD" r12-m2-lantern-turns 4926 ;;
  lantern-turns2)
    # (The head alone, its arches shown and hidden in shorter turns (0.6 s, sixteen a page), so each state rides the
    # same metres: four pages against the Cloud Sea (from 245 m), four on the approach to the 1550 m gate (from 1000 m,
    # 4 s warm), where no sea stands.)
    mkdir -p "$G/m2/lantern-turns2"
    J="$G/m2/lantern-turns2/pages.txt"
    node -e '
      const setup = "const cg = window.__gs.world.charmGates; if (!cg.__m2) { const u = cg.update.bind(cg); cg.update = (...a) => { const r = u(...a); if (window.__m2hide && cg.mesh) cg.mesh.visible = false; return r; }; cg.__m2 = true; }";
      const turns = { cycles: 8, gap: 600, setup, on: "window.__m2hide = false", off: "window.__m2hide = true" };
      for (let k = 1; k <= 4; k++)
        for (const [w, from, warm] of [["sea", 245, 1000], ["gate1550", 1000, 4000]]) {
          const name = w + "-" + k;
          console.log(name + " scripts/playtest/g6/g6.js " + JSON.stringify({ name, base: "http://127.0.0.1:4926/", side: "b", m: 4, cruiseSave: true, from, warm, turns }));
        }' > "$J"
    bash scripts/r12/m2-pages.sh "$J" "$G/m2/lantern-turns2" "$HEAD" "$HEAD" r12-m2-lantern-turns2 4926 ;;
  session-*) m="${b#session-}"; G6_EXTRA="{ mode: 'session' }" G6_PAGE_S=900 bash scripts/playtest/g6/g6.sh "$BASE" "$HEAD" "$G/m2/session" "$m" 1 "r12-m2-session-$m" 4926 ;;
  session2-*) m="${b#session2-}"; G6_R0=1 G6_EXTRA="{ mode: 'session' }" G6_PAGE_S=900 bash scripts/playtest/g6/g6.sh "$BASE" "$HEAD" "$G/m2/session" "$m" 1 "r12-m2-session2-$m" 4926 ;;
  sharp-pinned-*) m="${b#sharp-pinned-}"
    G6_EXTRA="{ tier: 'medium', w: 1920, h: 1080, throttle: 1, from: 50, warm: 3000, scaleIdx: 1, toFinish: 50 }" G6_PAGE_S=420 \
      bash scripts/playtest/g6/g6.sh "$BASE" "$HEAD" "$G/m2/sharp-pinned" "$m" 1 "r12-m2-sharp-p$m" 4926 ;;
  sharp-free-*) m="${b#sharp-free-}"
    G6_EXTRA="{ tier: 'medium', w: 1920, h: 1080, throttle: 1, from: 50, warm: 3000, scaler: 'free', toFinish: 50 }" G6_PAGE_S=420 \
      bash scripts/playtest/g6/g6.sh "$BASE" "$HEAD" "$G/m2/sharp-free" "$m" 1 "r12-m2-sharp-f$m" 4926 ;;
  smoke2)
    # (The worker slowed with the throttle, at 6x; and a job beside a run, at Low 6x: one page each.)
    mkdir -p "$G/m2/smoke2"
    J="$G/m2/smoke2/pages.txt"
    { echo "jobs-t6-d3-1 scripts/playtest/g1/jobsready.js {\"base\":\"http://127.0.0.1:4926/\",\"side\":\"b\",\"q\":\"&trials\",\"dwell\":3,\"throttle\":6}"
      echo "beside-low6-0 scripts/playtest/g6/g6.js {\"name\":\"beside-low6-0\",\"base\":\"http://127.0.0.1:4926/\",\"side\":\"b\",\"m\":0,\"from\":600,\"warm\":8000,\"jobBeside\":{\"cycles\":2,\"gap\":4000}}"; } > "$J"
    M2_CONF="$ROOT/scripts/r12/g1-noautoplay.json" bash scripts/r12/m2-pages.sh "$J" "$G/m2/smoke2" "$HEAD" "$HEAD" r12-m2-smoke2 4926 ;;
  jobs-a|jobs-b)
    mkdir -p "$G/m2/$b"
    J="$G/m2/$b/pages.txt"
    u='"base":"http://127.0.0.1:4926/","side":"b","q":"&trials"'
    if [ "$b" = jobs-a ]; then
      # (4x and 6x in turn, each with a 3 s and a 6 s stay; then 1x with a 3 s stay.)
      { for k in 1 2; do for t in 4 6; do for d in 3 6; do echo "jobs-t$t-d$d-$k scripts/playtest/g1/jobsready.js {$u,\"dwell\":$d,\"throttle\":$t}"; done; done; done
        for k in 1 2; do echo "jobs-t1-d3-$k scripts/playtest/g1/jobsready.js {$u,\"dwell\":3,\"throttle\":1}"; done; } > "$J"
    else
      # (A job beside a run: the Low a player reaches at 6x as G6's cruise, and Medium at 1x, Pinecrest, two pages each.)
      { for k in 1 2; do
          echo "beside-low6-$k scripts/playtest/g6/g6.js {\"name\":\"beside-low6-$k\",\"base\":\"http://127.0.0.1:4926/\",\"side\":\"b\",\"m\":0,\"from\":600,\"warm\":8000,\"jobBeside\":{\"cycles\":3,\"gap\":4000}}"
          echo "beside-med1-$k scripts/playtest/g6/g6.js {\"name\":\"beside-med1-$k\",\"base\":\"http://127.0.0.1:4926/\",\"side\":\"b\",\"m\":0,\"tier\":\"medium\",\"throttle\":1,\"from\":600,\"warm\":5000,\"jobBeside\":{\"cycles\":3,\"gap\":4000}}"
        done; } > "$J"
    fi
    M2_CONF="$ROOT/scripts/r12/g1-noautoplay.json" bash scripts/r12/m2-pages.sh "$J" "$G/m2/$b" "$HEAD" "$HEAD" "r12-m2-$b" 4926 ;;
  *) echo "no batch $b"; exit 1 ;;
esac
