#!/usr/bin/env bash
# Round 12, the f4 lane: each batch of notes/r12-f4.md, by name, as it was taken. Each takes the browser slot as
# r12-f4 through f4-pages.sh and gives it back at its end. Port 4936. Output under the main checkout's shots/r12/f4/.
#   bash scripts/r12/f4-batches.sh <batch>
#     trace1   the head's release build (407353ce, m2's head): the 575 m arch at three held metres (245, 125 and 45 m
#              before it), its draw's candidates each turned on its own against hidden and shown (f4-trace.js), at 6x;
#              the first page again at 1x; and the 1550 m arch, with no sea, at 450, 300 and 150 m before it
#     trace1b  trace1's last four pages again (it stopped off mains): the cut and a busy wait, 1x, the 1550 m page, the tags
#     trace2   the dev server (this checkout): the arches' draw taken apart at 1x (nothing on screen, no fragment work,
#              no tubes, no medallions, no veils), then g0's spans and each draw timed on its own, hidden against shown
#     trace2b  the arches drawn with their instanced buffers not sent again, and with nothing on screen but every one read
#     mend-dev the mend on the dev server: hidden against shown at 575 m and at 1550 m (ridden through 575 m first)
#     trace3   the 1550 m arches as they stand (ridden through 575 m first) on m2's head: superseded by mend-<sha8>
#     mend-<sha8>  the mend's release build against m2's head, held at 575 m and 1550 m, 6x and 1x
#     turns-<sha8>  b3c again (m2's lantern-turns2: notes/r12-m2.md, "b3c"), on a build of this lane's and on m2's head,
#              the pages of the two builds in turn; run again, it takes only the pages not yet in its folder
#     close-<sha8>  the last 60 m before the 1550 m gate held still on both builds (ridden through 575 m first): hidden,
#              shown, nothing on screen, no fragment work, at 6x and 1x
set -u
G="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
HEAD="$G/g6/dist-407353ce"
cd "$ROOT" || exit 1
b="${1:?usage: f4-batches.sh <batch>}"
page() { # name, then the cfg's own fields as JSON without braces
  echo "$1 scripts/r12/f4-trace.js {\"name\":\"$1\",\"base\":\"http://127.0.0.1:4936/\",$2}"
}
H='{"name":"hidden","code":"F.hide = true"}'
SH='{"name":"shown","code":"F.hide = false"}'
case "$b" in
  trace1)
    mkdir -p "$G/f4/trace1"
    J="$G/f4/trace1/pages.txt"
    {
      page order "\"path\":\"b/\",\"period\":8,\"holdMs\":30000,\"states\":[$H,$SH,{\"name\":\"order2\",\"code\":\"F.order = 2\"},{\"name\":\"onepass\",\"code\":\"F.single = true\"}]"
      page sheet "\"path\":\"b/\",\"period\":8,\"holdMs\":30000,\"states\":[$H,$SH,{\"name\":\"nosheet-hidden\",\"code\":\"F.noSheet = true; F.hide = true\"},{\"name\":\"nosheet-shown\",\"code\":\"F.noSheet = true\"}]"
      page cut "\"path\":\"b/\",\"period\":8,\"holdMs\":30000,\"states\":[$H,$SH,{\"name\":\"nocut\",\"code\":\"F.alt = true\"},{\"name\":\"burn1\",\"code\":\"F.burn = 1\"}]"
      page tags "\"path\":\"b/\",\"period\":8,\"holdMs\":30000,\"states\":[$H,$SH,{\"name\":\"notags\",\"code\":\"F.noTags = true\"},{\"name\":\"sheet1pass\",\"code\":\"F.sheetSingle = true\"}]"
      page order-1x "\"path\":\"b/\",\"throttle\":1,\"period\":8,\"holdMs\":20000,\"states\":[$H,$SH,{\"name\":\"order2\",\"code\":\"F.order = 2\"},{\"name\":\"onepass\",\"code\":\"F.single = true\"}]"
      page gate1550 "\"path\":\"b/\",\"holds\":[1100,1250,1400],\"holdWarm\":6000,\"period\":8,\"holdMs\":30000,\"states\":[$H,$SH,{\"name\":\"onepass\",\"code\":\"F.single = true\"},{\"name\":\"burn1\",\"code\":\"F.burn = 1\"}]"
    } > "$J"
    bash scripts/r12/f4-pages.sh "$J" "$G/f4/trace1" "$HEAD" "$HEAD" r12-f4 4936 ;;
  trace1b)
    # (trace1 stopped off mains after its first two pages, 10:05: the rest, the busy wait and 1x first.)
    mkdir -p "$G/f4/trace1b"
    J="$G/f4/trace1b/pages.txt"
    {
      page cut "\"path\":\"b/\",\"period\":8,\"holdMs\":30000,\"states\":[$H,$SH,{\"name\":\"nocut\",\"code\":\"F.alt = true\"},{\"name\":\"burn1\",\"code\":\"F.burn = 1\"}]"
      page onex "\"path\":\"b/\",\"throttle\":1,\"period\":8,\"holdMs\":20000,\"states\":[$H,$SH,{\"name\":\"onepass\",\"code\":\"F.single = true\"},{\"name\":\"burn1\",\"code\":\"F.burn = 1\"}]"
      page gate1550 "\"path\":\"b/\",\"holds\":[1100,1250,1400],\"holdWarm\":6000,\"period\":8,\"holdMs\":30000,\"states\":[$H,$SH,{\"name\":\"onepass\",\"code\":\"F.single = true\"},{\"name\":\"burn1\",\"code\":\"F.burn = 1\"}]"
      page tags "\"path\":\"b/\",\"period\":8,\"holdMs\":30000,\"states\":[$H,$SH,{\"name\":\"notags\",\"code\":\"F.noTags = true\"},{\"name\":\"sheet1pass\",\"code\":\"F.sheetSingle = true\"}]"
    } > "$J"
    bash scripts/r12/f4-pages.sh "$J" "$G/f4/trace1b" "$HEAD" "$HEAD" r12-f4 4936 ;;
  trace2)
    mkdir -p "$G/f4/trace2"
    J="$G/f4/trace2/pages.txt"
    # (After trace1b: the arches cost the same with the sheet hidden, and at 1x, where a busy wait at their place does not
    # show. So their own draw is timed, and each of its parts taken out on its own: the tubes, the medallions, the veils,
    # all of it (every vertex thrown out of the clip volume), and the fragment shader's work (a shader that writes
    # nothing at once).)
    node -e '
      const cull = (cond) => [["float part = aInfo.x;", "float part = aInfo.x; if (" + cond + ") { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }"]];
      const alts = { novis: { vs: cull("true") }, notubes: { vs: cull("part < 0.5") }, nomedals: { vs: cull("part > 0.5 && part < 1.5") }, noveils: { vs: cull("part > 1.5") }, flatfs: { fs: [["void main() {", "void main() { gl_FragColor = vec4(0.0); return;"]] } };
      const st = (name, code) => ({ name, code });
      const H = st("hidden", "F.hide = true"), S = st("shown", "F.hide = false");
      const alt = (n) => st(n, "F.alt = \"" + n + "\"");
      const page = (name, o) => console.log(name + " scripts/r12/f4-trace.js " + JSON.stringify(Object.assign({ name, base: "http://127.0.0.1:4936/", path: "", alts }, o)));
      page("parts-a-1x", { throttle: 1, holds: [330, 530], period: 8, holdMs: 30000, states: [H, S, alt("novis"), alt("flatfs")] });
      page("parts-b-1x", { throttle: 1, holds: [330, 530], period: 8, holdMs: 30000, states: [H, S, alt("notubes"), alt("nomedals"), alt("noveils")] });
      page("draws-1x", { throttle: 1, holds: [330, 530], period: 8, holdMs: 15000, spans: true, draws: true, turnMs: 1000, turns: 3, states: [H, S] });
      page("draws-6x", { throttle: 6, holds: [330, 530], period: 8, holdMs: 20000, spans: true, draws: true, turnMs: 1500, turns: 3, states: [H, S] });
    ' > "$J"
    bash scripts/r12/f4-pages.sh "$J" "$G/f4/trace2" dev dev r12-f4 4936 ;;
  trace2b)
    # (After trace2's parts: with nothing on screen the arches cost nothing, without their fragment work or without any
    # one part they cost the same. But with nothing on screen the vertex shader reads no instance attribute either, so
    # the four instanced buffers are not bound. Here: nothing on screen with every instance attribute still read, and
    # the arches drawn as the game draws them with their instanced buffers not sent again (held still, their data is
    # the same every frame). 1x and 6x.)
    mkdir -p "$G/f4/trace2b"
    J="$G/f4/trace2b/pages.txt"
    node -e '
      const read = "aInst.x + aInst.y + aInst.z + aInst.w + aState.x + aState.y + aState.z + aState.w + aTint.x + instanceMatrix[3][0] + instanceMatrix[3][2] > -1e30";
      const cull = (cond) => [["float part = aInfo.x;", "float part = aInfo.x; if (" + cond + ") { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }"]];
      const alts = { novis: { vs: cull("true") }, novisread: { vs: cull(read) } };
      const st = (name, code) => ({ name, code });
      const H = st("hidden", "F.hide = true"), S = st("shown", "F.hide = false");
      const page = (name, o) => console.log(name + " scripts/r12/f4-trace.js " + JSON.stringify(Object.assign({ name, base: "http://127.0.0.1:4936/", path: "", alts }, o)));
      const states = [H, S, st("novis", "F.alt = \"novis\""), st("novisread", "F.alt = \"novisread\""), st("noupload", "F.noUpload = true")];
      page("upload-1x", { throttle: 1, holds: [330, 450, 530], period: 8, holdMs: 25000, states });
      page("upload-6x", { throttle: 6, holds: [330, 450, 530], period: 8, holdMs: 25000, states });
    ' > "$J"
    bash scripts/r12/f4-pages.sh "$J" "$G/f4/trace2b" dev dev r12-f4 4936 ;;
  mend-dev)
    # (The mend on the dev server, this checkout: the arches' per-instance data as uniform arrays, nothing sent. Hidden
    # against shown at 575 m's three metres and at 1550 m's, the sim riding through 575 m first, 1x and 6x.)
    mkdir -p "$G/f4/mend-dev"
    J="$G/f4/mend-dev/pages.txt"
    {
      page sea-1x "\"path\":\"\",\"throttle\":1,\"period\":8,\"holdMs\":20000,\"states\":[$H,$SH]"
      page sea-6x "\"path\":\"\",\"period\":8,\"holdMs\":25000,\"states\":[$H,$SH]"
      page gate1550-1x "\"path\":\"\",\"throttle\":1,\"through\":[575],\"holds\":[1305,1425,1505],\"period\":8,\"holdMs\":20000,\"states\":[$H,$SH]"
    } > "$J"
    bash scripts/r12/f4-pages.sh "$J" "$G/f4/mend-dev" dev dev r12-f4 4936 ;;
  trace3)
    # (The 1550 m arch drawn: trace1b's page and b3c's set the sled past 575 m between two ticks, so the 575 m gate was
    # never crossed, the 1550 m gate's offers were never dealt and nothing stood there. Here the sim rides through 575 m
    # first. Hidden against shown 245, 125 and 45 m before the gate, as at 575 m (330, 450 and 530 m), 1x and 6x, on the
    # head's release build.)
    mkdir -p "$G/f4/trace3"
    J="$G/f4/trace3/pages.txt"
    {
      page gate1550-1x "\"path\":\"b/\",\"throttle\":1,\"through\":[575],\"holds\":[1305,1425,1505],\"holdWarm\":4000,\"period\":8,\"holdMs\":20000,\"states\":[$H,$SH]"
      page gate1550-6x "\"path\":\"b/\",\"through\":[575],\"holds\":[1305,1425,1505],\"holdWarm\":4000,\"period\":8,\"holdMs\":30000,\"states\":[$H,$SH]"
    } > "$J"
    bash scripts/r12/f4-pages.sh "$J" "$G/f4/trace3" "$HEAD" "$HEAD" r12-f4 4936 ;;
  mend-*)
    # (The mend against m2's head, both release builds: /a/ m2's head, /b/ this lane's at <sha8>. Hidden against shown
    # at 575 m's three metres (twice a build, in turn: a b b a), and at 1550 m's with the sim riding through 575 m
    # first (trace3's page) at 6x; then 575 m at 1x.)
    sha="${b#mend-}"
    MINE="$G/f4/builds/dist-$sha"
    [ -f "$MINE/index.html" ] || { echo "no build $MINE"; exit 1; }
    mkdir -p "$G/f4/$b"
    J="$G/f4/$b/pages.txt"
    S6="\"period\":8,\"holdMs\":25000,\"states\":[$H,$SH]"
    {
      page a-sea-6x-1 "\"path\":\"a/\",$S6"
      page b-sea-6x-1 "\"path\":\"b/\",$S6"
      page a-gate1550-6x "\"path\":\"a/\",\"through\":[575],\"holds\":[1305,1425,1505],$S6"
      page b-gate1550-6x "\"path\":\"b/\",\"through\":[575],\"holds\":[1305,1425,1505],$S6"
      page b-sea-6x-2 "\"path\":\"b/\",$S6"
      page a-sea-6x-2 "\"path\":\"a/\",$S6"
      page a-sea-1x "\"path\":\"a/\",\"throttle\":1,\"period\":8,\"holdMs\":20000,\"states\":[$H,$SH]"
      page b-sea-1x "\"path\":\"b/\",\"throttle\":1,\"period\":8,\"holdMs\":20000,\"states\":[$H,$SH]"
    } > "$J"
    bash scripts/r12/f4-pages.sh "$J" "$G/f4/$b" "$HEAD" "$MINE" r12-f4 4936 ;;
  turns-*)
    sha="${b#turns-}"
    MINE="$G/f4/builds/dist-$sha"
    [ -f "$MINE/index.html" ] || { echo "no build $MINE"; exit 1; }
    mkdir -p "$G/f4/$b"
    J="$G/f4/$b/pages.txt"
    # (m2's lantern-turns2, its turns' code the same: /a/ m2's head, /b/ this lane's, in turn. But the 1550 m pages start
    # at 540 m, not 1000, and ride through the 575 m gate: from 1000 m that gate is never crossed, the 1550 m gate is never
    # dealt and no arch stands there (trace3). 22 s warm brings the turns to about where b3c's were. A page whose output
    # is already in the folder is not taken again: the first run stopped off mains after seven pages, 13:42.)
    node -e '
      const fs = require("fs"), dir = process.argv[1];
      const setup = "const cg = window.__gs.world.charmGates; if (!cg.__m2) { const u = cg.update.bind(cg); cg.update = (...a) => { const r = u(...a); if (window.__m2hide && cg.mesh) cg.mesh.visible = false; return r; }; cg.__m2 = true; }";
      const turns = { cycles: 8, gap: 600, setup, on: "window.__m2hide = false", off: "window.__m2hide = true" };
      for (let k = 1; k <= 4; k++)
        for (const [w, from, warm] of [["sea", 245, 1000], ["gate1550", 540, 22000]])
          for (const side of (k % 2 ? ["a", "b"] : ["b", "a"])) {
            const name = side + "-" + w + "-" + k;
            if (fs.existsSync(dir + "/" + name + ".json")) continue;
            console.log(name + " scripts/playtest/g6/g6.js " + JSON.stringify({ name, base: "http://127.0.0.1:4936/", side, m: 4, cruiseSave: true, from, warm, turns }));
          }' "$G/f4/$b" > "$J.next"
    [ -s "$J" ] && [ ! -s "$G/f4/$b/pages-1.txt" ] && cp "$J" "$G/f4/$b/pages-1.txt"
    mv "$J.next" "$J"
    bash scripts/r12/f4-pages.sh "$J" "$G/f4/$b" "$HEAD" "$MINE" r12-f4 4936 ;;
  close-*)
    # (After mend-<sha8>: the mend's 1550 m arches read +0.62 ± 0.41 at 6x 45 m before their gate, where m2's head read
    # about as much, and the GPU's spread there is wide on both builds. Held at 60, 45 and 25 m before the gate on both,
    # hidden and shown, nothing on screen (every vertex thrown out) and no fragment work, to say whether it is the arches'
    # pixels, close and large on screen, or nothing of theirs.)
    sha="${b#close-}"
    MINE="$G/f4/builds/dist-$sha"
    [ -f "$MINE/index.html" ] || { echo "no build $MINE"; exit 1; }
    mkdir -p "$G/f4/$b"
    J="$G/f4/$b/pages.txt"
    node -e '
      const alts = { novis: { vs: [["float part = aInfo.x;", "float part = aInfo.x; if (true) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }"]] }, flatfs: { fs: [["void main() {", "void main() { gl_FragColor = vec4(0.0); return;"]] } };
      const st = (name, code) => ({ name, code });
      const states = [st("hidden", "F.hide = true"), st("shown", "F.hide = false"), st("novis", "F.alt = \"novis\""), st("flatfs", "F.alt = \"flatfs\""), st("order25", "F.order = 2.5")];
      const page = (name, o) => console.log(name + " scripts/r12/f4-trace.js " + JSON.stringify(Object.assign({ name, base: "http://127.0.0.1:4936/", alts, through: [575], holds: [1490, 1505, 1525], period: 8, states }, o)));
      page("b-close-6x", { path: "b/", holdMs: 25000 });
      page("a-close-6x", { path: "a/", holdMs: 25000 });
      page("b-close-1x", { path: "b/", throttle: 1, holdMs: 20000 });
    ' > "$J"
    bash scripts/r12/f4-pages.sh "$J" "$G/f4/$b" "$HEAD" "$MINE" r12-f4 4936 ;;
  *) echo "no batch $b"; exit 1 ;;
esac
