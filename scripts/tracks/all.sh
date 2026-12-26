#!/bin/sh
# The lab on every mountain, four at a time (about a minute). sh scripts/tracks/all.sh [times|free|both]
for pair in pinecrest,lanternfall frostfang,ember sakura,oldrun gullhaven,gablefall; do npx tsx scripts/tracks/lab.ts $pair ${1:-both} 3 & done 2>&1 | grep -v "^$\|^rules" | sort
wait
