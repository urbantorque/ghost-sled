#!/usr/bin/env bash
# Round 12, the g0 lane: what else is running as a figure is taken (DECISIONS 451: every timed figure marked with it).
# One line: the time, the slots held, the whole machine's CPU over 2 s, the battery (charge, on mains or not), the live
# Playwright browsers on the machine (each counted by its own process, as the slot counts them), the playwright-cli
# daemons' sessions, and the node processes.
HERE="$(cd "$(dirname "$0")" && pwd)"
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
who=$(bash "$SLOT" who 2>/dev/null | tr '\n' ';' | sed 's/;$//')
ps=$(powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$(cygpath -w "$HERE/state.ps1")" 2>/dev/null | tr -d '\r')
echo "$(date '+%Y-%m-%d %H:%M:%S') | slots: $who | $ps"
