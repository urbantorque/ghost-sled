#!/usr/bin/env bash
# Round 10, the low lane: a list of probes, each in a fresh headless browser taken through the one browser slot and
# given back after every HOLD of them (other lanes go between). Every probe's origins are warmed first with its own tier and
# mountain (warm.js). A jobs file holds one probe a line, `name|tool|config`:
#   tool    lowprof (low/lowprof.js), frametrace (frametrace.js), smooth (r10-smooth.js), stills (low/stills-at.js),
#           progs (low/progs.js)
#   config  the tool's config as a JS object literal (its `base` the build's origin)
#   bash scripts/playtest/low/run.sh <out-dir> <jobs-file> [warm-origins (space separated)]
# Lines starting with # are skipped. Raw JSON lands in <out-dir>/<name>.json.
OUT="$1"; JOBS="$2"; ORIGINS="${3:-http://127.0.0.1:4981/ http://127.0.0.1:4980/}"
LANE="${SLOT_LANE:-r10-low}"
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
S="r10-low"
mkdir -p "$OUT"
js_list() { local a=""; for o in $ORIGINS; do a="$a'$o',"; done; echo "[${a%,}]"; }
# The slot through browser-slot.sh take, held for HOLD probes in a row (each still its own fresh browser), then given
# back for at least 20 s. (For a while this runner polled the slot's folder every tenth of a second; after the session
# restart of 30 November the coordinator asked every lane to wait its turn through browser-slot.sh.)
SLOTS="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
SLOT_SH="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
HOLD="${HOLD:-4}"
held=0
take() {
  # (browser-slot.sh's own take, as the coordinator asked after the restart of 30 November: it waits its turn.)
  bash "$SLOT_SH" take "$LANE" >/dev/null
}
give() {
  held=$((held + 1))
  local last="$1"
  if [ "$held" -ge "$HOLD" ] || [ "$last" = last ]; then
    bash "$SLOT" give "$LANE" >/dev/null
    held=0
    [ "$last" = last ] || sleep 20
  fi
}
while IFS='|' read -r name tool cfg; do
  [ -z "$name" ] && continue
  case "$name" in \#*) continue ;; esac
  case $tool in
    lowprof) file="$HERE/lowprof.js"; var=__lpCfg ;;
    frametrace) file="$ROOT/scripts/playtest/frametrace.js"; var=__ftCfg ;;
    smooth) file="$ROOT/scripts/playtest/r10-smooth.js"; var=__smCfg ;;
    stills) file="$HERE/stills-at.js"; var=__stillsCfg ;;
    progs) file="$HERE/progs.js"; var=__pgCfg ;;
    *) echo "unknown tool $tool"; continue ;;
  esac
  # The warm's query: the probe's tier and mountain, read from its config.
  m=$(echo "$cfg" | grep -o "m: *[0-9]" | head -1 | grep -o "[0-9]")
  [ -z "$m" ] && m=$(echo "$cfg" | grep -o "m=[0-9]" | head -1 | grep -o "[0-9]")
  tier=$(echo "$cfg" | grep -o "tier: *'[a-z]*'" | head -1 | grep -o "'[a-z]*'" | tr -d "'")
  [ -z "$tier" ] || [ "$tier" = auto ] && tq="" || tq="&debug&tier=$tier"
  q="$tq${m:+&m=$m}"
  [ "$LANE" = none ] || take
  playwright-cli -s=$S open --config="$ROOT/.playwright/cli-headless.config.json" >/dev/null 2>&1
  playwright-cli -s=$S eval "window.__wmCfg = { origins: $(js_list), query: '$q' }" >/dev/null 2>&1
  w=$(cd "$ROOT" && timeout 400 playwright-cli -s=$S --raw run-code --filename="$HERE/warm.js" 2>&1 | tail -1)
  playwright-cli -s=$S eval "window.$var = Object.assign({ out: '$OUT/$name' }, $cfg)" >/dev/null 2>&1
  (cd "$ROOT" && timeout 900 playwright-cli -s=$S --raw run-code --filename="$file") > "$OUT/$name.json" 2>&1
  playwright-cli -s=$S close >/dev/null 2>&1
  [ "$LANE" = none ] || give
  echo "$(date +%H:%M:%S) $name warm $w :: $(head -c 200 "$OUT/$name.json" | tr -d '\n')"
done < "$JOBS"
[ "$LANE" = none ] || bash "$SLOT" give "$LANE" >/dev/null
