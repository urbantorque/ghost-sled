#!/usr/bin/env bash
# Round 12, the g1 lane: G6's yardstick, step 1 of 3 (notes/r12-g1.md, "G6's yardstick"). A release build of any
# commit, for g6.sh to pair against another: round-12's base (7fd57092) against a lane's head, or the merged build.
#   bash scripts/playtest/g6/g6-build.sh <commit> [root] [lane]
# It takes the heavy slot (a production build is a heavy job: notes/r12-lanes.md), copies the commit's tree (src,
# public, index.html and the configs) under the main checkout's shots folder, so the main checkout's node_modules is
# found by walking up and no junction is made, builds it with vite into <root>/dist-<sha8>, deletes the copy and gives
# the slot back. A build already there is kept, so the base is built once. Prints the build's folder. (Its source
# maps are written beside it and named by no file, `--sourcemap hidden`: the page is the same, and a heap profile
# can be put to its source, scripts/playtest/r11-perf2-alloc.mjs.)
#   root  default C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/g6 (git-ignored)
#   lane  the heavy slot's name, default r12-g6 (use your lane's, e.g. r12-main)
# (After the critics' recheck: it builds only when the take prints `heavy`, never on the take's exit code alone, which a
# take killed under Git Bash gives as 0. A TERM, INT or HUP that reaches it while it waits on its take is acted on only
# when the take returns.)
set -u
MAIN="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
C="${1:?usage: g6-build.sh <commit> [root] [lane]}"
ROOT="${2:-$MAIN/shots/r12/g6}"
LANE="${3:-r12-g6}"
SLOT="$MAIN/scripts/playtest/browser-slot.sh"
sha=$(git -C "$MAIN" rev-parse --short=8 "$C^{commit}") || { echo "no commit $C"; exit 1; }
out="$ROOT/dist-$sha"
if [ -f "$out/index.html" ]; then echo "$out"; exit 0; fi
mkdir -p "$ROOT"
src="$ROOT/src-$sha"
# (DECISIONS 456: armed before the take, so any end, a kill included, gives the heavy slot back and removes the copy. A
# give of a slot this lane does not hold does nothing.)
trap 'rm -rf "$src"; bash "$SLOT" give-heavy "$LANE" >/dev/null' EXIT
trap 'exit 143' TERM INT HUP
got=$(bash "$SLOT" take-heavy "$LANE")
[ "$got" = heavy ] || { echo "no heavy slot (the take said: $got): not building"; exit 2; }
rm -rf "$src"
mkdir -p "$src"
git -C "$MAIN" archive "$sha" src public index.html vite.config.ts tsconfig.json package.json | tar -x -C "$src" || { echo "archive failed"; exit 1; }
t0=$(date +%s)
(cd "$src" && node "$MAIN/node_modules/vite/bin/vite.js" build --outDir "$out" --emptyOutDir --sourcemap hidden --logLevel warn) > "$ROOT/build-$sha.log" 2>&1
st=$?
# (A plain copy with no junction in it: deleting it touches nothing outside.)
rm -rf "$src"
[ "$st" = 0 ] && [ -f "$out/index.html" ] || { echo "build failed: $ROOT/build-$sha.log"; exit 1; }
echo "$(date '+%Y-%m-%d %H:%M:%S') built $sha ($(git -C "$MAIN" log -1 --format=%s "$sha" | cut -c1-80)) in $(( $(date +%s) - t0 )) s" >> "$ROOT/builds.log"
echo "$out"
