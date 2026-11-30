#!/usr/bin/env bash
# Round 10, the sizes lane: one hold of the machine's browser slot (browser-slot.sh, as r10-sizes) for a batch of
# captures at many sizes, one browser at a time, on the lane's dev server (4990). Steps are separated by "::"; each is a
# form, then its jobs. A job is <script>:<name>="<config object literal>", the script `play` (the play lane's
# r10-play.js, read by r10-play-bars.mjs) or `sizes` (this lane's r10-sizes.js).
#   bash scripts/playtest/r10-sizes.sh <out folder> cg907 sizes:mid50="{ part: 'screens', stage: 'mid-50' }" \
#     play:first="{ part: 'first', runs: 2 }" :: cg800 ...
# Raw JSON goes to <out>/raw/<form>-<name>.json, frames beside it in <out>. Forms (DPR 1 but the phone): cg907 907x510,
# cg821 821x462 and cg1920 1920x1080 (CrazyGames' desktop sizes, keys and mouse), cg800 800x450 (its mobile: touch, a
# phone's user agent), cg1080 1080x607 (its tablet: touch), desk 1280x720 and phone 390x844 at DPR 2 (ours), land844 844x390 and land740
# 740x360 at DPR 2 (a phone held sideways: an iPhone, its insets given by the job's `safe`, and an Android). The touch
# forms ride at Medium, the rest at High.
OUT="$1"; shift
ROOT="$(cd "$(dirname "$0")/../.." && pwd -W)"
BASE="${SZ_BASE:-http://127.0.0.1:4990/}"
mkdir -p "$OUT/raw"
S=r10-sizes
LANE="${SZ_LANE:-r10-sizes}"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
bash "$SLOT" take "$LANE" >/dev/null || { echo "no slot"; exit 2; }
echo "$(date +%H:%M:%S) took the slot"
runform() {
  local FORM="$1"; shift
  local TIER=high TOUCH=false CFG
  case "$FORM" in
    cg907) CFG="$ROOT/.playwright/cg-907-headless.config.json" ;;
    cg821) CFG="$ROOT/.playwright/cg-821-headless.config.json" ;;
    cg1920) CFG="$ROOT/.playwright/cg-1920-headless.config.json" ;;
    cg800) CFG="$ROOT/.playwright/cg-800-headless.config.json"; TIER=medium; TOUCH=true ;;
    cg1080) CFG="$ROOT/.playwright/cg-1080-headless.config.json"; TIER=medium; TOUCH=true ;;
    desk) CFG="$ROOT/.playwright/cli-headless.config.json" ;;
    phone) CFG="$ROOT/.playwright/mobile-headless.config.json"; TIER=medium; TOUCH=true ;;
    land844) CFG="$ROOT/.playwright/land-844-headless.config.json"; TIER=medium; TOUCH=true ;;
    land740) CFG="$ROOT/.playwright/land-740-headless.config.json"; TIER=medium; TOUCH=true ;;
    *) echo "unknown form $FORM"; return ;;
  esac
  echo "$(date +%H:%M:%S) $FORM: open"
  playwright-cli -s="$S" open --config="$CFG" >/dev/null 2>&1
  # A fresh browser's first loads stall 9 to 13 s: load the origin once before anything is judged.
  playwright-cli -s="$S" goto "${BASE}?debug&save=fresh&tier=$TIER" >/dev/null 2>&1
  sleep 12
  for job in "$@"; do
    local kind="${job%%:*}" rest="${job#*:}"
    local name="${rest%%=*}" obj="${rest#*=}"
    local file var
    case "$kind" in
      play) file="$ROOT/scripts/playtest/r10-play.js"; var="__p10" ;;
      sizes) file="$ROOT/scripts/playtest/r10-sizes.js"; var="__sz" ;;
      *) echo "unknown script $kind"; continue ;;
    esac
    playwright-cli -s="$S" goto about:blank >/dev/null 2>&1
    playwright-cli -s="$S" eval "window.$var = Object.assign({ base: '$BASE', out: '$OUT/', tag: '$FORM', tier: '$TIER', touch: $TOUCH }, $obj)" >/dev/null 2>&1
    timeout 1500 playwright-cli -s="$S" --raw run-code --filename="$file" 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' > "$OUT/raw/$FORM-$name.json"
    echo "$(date +%H:%M:%S) $FORM $name $(head -c 140 "$OUT/raw/$FORM-$name.json")"
  done
  playwright-cli -s="$S" close >/dev/null 2>&1
}
step=()
for a in "$@"; do
  if [ "$a" = "::" ]; then [ ${#step[@]} -gt 0 ] && runform "${step[@]}"; step=(); else step+=("$a"); fi
done
[ ${#step[@]} -gt 0 ] && runform "${step[@]}"
bash "$SLOT" give "$LANE" >/dev/null
echo "$(date +%H:%M:%S) gave the slot back"
