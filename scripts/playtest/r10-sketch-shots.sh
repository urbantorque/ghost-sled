#!/usr/bin/env bash
# Round 10, the sketch lane: shoots every prototype state at every size (r10-sketch-shots.js), desk then phone, in one
# slot take. The dev server on 4950 must be up. Output under the main checkout's shots/r10/sketch/pages<suffix>/.
#   bash scripts/playtest/r10-sketch-shots.sh [suffix] [only-substring...]
ROOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled"
HERE="$(cd "$(dirname "$0")" && pwd)"
WT="$(cd "$HERE/../.." && pwd)"
SUF="${1:-}"; shift
ONLY="null"; [ $# -gt 0 ] && ONLY="[$(printf "'%s'," "$@")]"
OUT="$ROOT/shots/r10/sketch/pages$SUF/"
mkdir -p "$OUT"
S=r10-sketch
SLOT="$ROOT/scripts/playtest/browser-slot.sh"
bash "$SLOT" take r10-sketch-pages
for form in land tall; do
  cfg=cli-headless.config.json; [ $form = tall ] && cfg=mobile-headless.config.json
  playwright-cli -s=$S open --config="$WT/.playwright/$cfg" >/dev/null 2>&1
  playwright-cli -s=$S goto "http://127.0.0.1:4950/prototypes/r10/index.html" >/dev/null 2>&1
  sleep 4
  playwright-cli -s=$S eval "window.__shCfg = { form: '$form', out: '$OUT', only: $ONLY }" >/dev/null 2>&1
  timeout 900 playwright-cli -s=$S --raw run-code --filename="$WT/scripts/playtest/r10-sketch-shots.js" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/$form.json"
  echo "$form: $(head -c 200 "$OUT/$form.json")"
  playwright-cli -s=$S close >/dev/null 2>&1
done
bash "$SLOT" give r10-sketch-pages
echo done
