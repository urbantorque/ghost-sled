#!/usr/bin/env bash
# Round 11, mech0: the storyboards as PNGs (mech-boards-m.js) in the browser slot, polled for every half second, given
# back as soon as the browser closes.
SLOT="C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh"
DIR="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/mech0/slots"
HERE="C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r11-mech0"
until [ ! -d "C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots/slot1" ] && timeout 5 bash "$SLOT" take r11-mech0-shots >/dev/null; do sleep 0.5; done
cd "$HERE" || exit 1
playwright-cli -s=r11-mech0 open --config=.playwright/cli-headless.config.json >/dev/null 2>&1
timeout 300 playwright-cli -s=r11-mech0 --raw run-code --filename=scripts/r11/mech-boards-m.js 2>&1 | grep -v '^[╔║╚]' | grep -v '^$' | tail -5
playwright-cli -s=r11-mech0 close >/dev/null 2>&1
bash "$SLOT" give r11-mech0-shots
echo boards-done
