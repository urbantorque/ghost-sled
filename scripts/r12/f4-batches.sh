#!/usr/bin/env bash
# Round 12, the f4 lane: each batch of notes/r12-f4.md, by name, as it was taken. Each takes the browser slot as
# r12-f4 through f4-pages.sh and gives it back at its end. Port 4936. Output under the main checkout's shots/r12/f4/.
#   bash scripts/r12/f4-batches.sh <batch>
#     trace1   the head's release build (407353ce, m2's head): the 575 m arch at three held metres (245, 125 and 45 m
#              before it), its draw's candidates each turned on its own against hidden and shown (f4-trace.js), at 6x;
#              the first page again at 1x; and the 1550 m arch, with no sea, at 450, 300 and 150 m before it
#     trace2   the dev server (this checkout): g0's spans and each draw timed on its own, hidden against shown, 6x and 1x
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
  trace2)
    mkdir -p "$G/f4/trace2"
    J="$G/f4/trace2/pages.txt"
    {
      page dev-6x "\"path\":\"\",\"holds\":[330,450],\"period\":8,\"holdMs\":20000,\"spans\":true,\"draws\":true,\"turnMs\":1500,\"turns\":3,\"states\":[$H,$SH]"
      page dev-1x "\"path\":\"\",\"throttle\":1,\"holds\":[330,450],\"period\":8,\"holdMs\":15000,\"spans\":true,\"draws\":true,\"turnMs\":1000,\"turns\":3,\"states\":[$H,$SH]"
    } > "$J"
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
