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
#     turns-<sha8>  b3c again (m2's lantern-turns2: notes/r12-m2.md, "b3c"), on a build of this lane's and on m2's head,
#              the pages of the two builds in turn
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
  turns-*)
    sha="${b#turns-}"
    MINE="$G/f4/builds/dist-$sha"
    [ -f "$MINE/index.html" ] || { echo "no build $MINE"; exit 1; }
    mkdir -p "$G/f4/$b"
    J="$G/f4/$b/pages.txt"
    # (m2's lantern-turns2 as it was taken, its turns' code the same: /a/ m2's head, /b/ this lane's, in turn.)
    node -e '
      const setup = "const cg = window.__gs.world.charmGates; if (!cg.__m2) { const u = cg.update.bind(cg); cg.update = (...a) => { const r = u(...a); if (window.__m2hide && cg.mesh) cg.mesh.visible = false; return r; }; cg.__m2 = true; }";
      const turns = { cycles: 8, gap: 600, setup, on: "window.__m2hide = false", off: "window.__m2hide = true" };
      for (let k = 1; k <= 4; k++)
        for (const [w, from, warm] of [["sea", 245, 1000], ["gate1550", 1000, 4000]])
          for (const side of (k % 2 ? ["a", "b"] : ["b", "a"])) {
            const name = side + "-" + w + "-" + k;
            console.log(name + " scripts/playtest/g6/g6.js " + JSON.stringify({ name, base: "http://127.0.0.1:4936/", side, m: 4, cruiseSave: true, from, warm, turns }));
          }' > "$J"
    bash scripts/r12/f4-pages.sh "$J" "$G/f4/$b" "$HEAD" "$MINE" r12-f4 4936 ;;
  *) echo "no batch $b"; exit 1 ;;
esac
