You are the `first2` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is wave B's first five minutes: **make a new player's first five minutes read as
one clear lesson, with nothing contradicting itself and nothing asked before it is taught, and prove it: the
new-player critic at 8 of 10 or more with the sheet held at 9.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-first2` on branch
`r11-first2`, cut from `round-11`. Read `notes/r11-lanes.md` first (all of it: the build lanes' section and wave B's
lines above all; one browser on the machine through the slot, shared by three lanes, so batch; the heavy slot for
builds and suites; CRLF, so edit with the Edit tool or node, never `sed -i`; the trailer; output under
`C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/first2/`; your port 4911). Then DECISIONS 435 and 436,
`notes/r11-teach1.md` (all; sections 7, 9 and 10 are where your list comes from, and its T5 method and scripts are
yours to reuse), `notes/r11-teach0.md` section 7 (the map), `notes/r11-mech1.md` sections 2, 6 and 7 (the line's and
the gift's words and moments), `notes/r11-sheet.md`, ART.md 10, and the brief `prompts/round-11-learn-by-riding.md`
(section 2 "Learn it by riding").

## What you own

The deck's words (`src/ui/deck/`: `hud.ts`, `names.ts`, `hint.ts`, `details.ts`, `mech.ts`, the marquee and set piece
words wherever they live), `src/ui/hud.ts`, `src/ui/beatsui.ts`, `src/ui/hint.ts`, `src/game/hints.ts`,
`src/game/reached.ts`, the mood's reveal (say which file), and which set pieces and asks run 1 and 2 meet (the
schedule's gating, not the set pieces' look). Shared (your own lines only): `director.ts`, `beats.ts`, `app.ts`,
`ui.ts`. The course2 lane owns the set pieces' look, the camera and the tells' objects; the perf2 lane may touch hot
paths in your files with small listed hunks. The sim is closed (436): nothing here changes a ride.

## The items, worst first

1. **The race's words never contradict.** On the merged tree a still of run 1 at 0:22 shows "Juno Vale beat you" with
   Juno 13 m ahead and the race still on: the showdown's loss (`director.ts` ~2023, `beatsui.ts` ~380) says the race's
   own words. A showdown, a duel, a pass and the finish each get their own words, so "beat you" and "You beat {name}"
   are said only of the finish. Check every race word against every outcome, across modes.
2. **"Light stolen" gone:** the gift still scores as the old steal style (`names.ts` 442, `director.ts` ~1093). A gift
   reads only as mech1's gift ("Light from {name}"); find every place the steal's style line can still show.
3. **A ward and a wipeout two seconds apart** read as the lantern lying. Make the second fall say why (the lantern is
   spent), in words and in the lantern's own picture, without new HUD things. If you judge a short grace after a ward
   (a sim change) to be the real fix, write it up with the evidence; do not build it.
4. **Run 2's start uncrowded:** the mood's reveal waits until the first gate has been ridden; a race card and the first
   gate never share the first five seconds.
5. **Nothing asked before it is taught:** "Perfect landings in a row" (`names.ts` 244, and every other set piece ask
   on runs 1 and 2) says it in words run 1 has taught, or that piece waits until run 3. List each of run 1's and run
   2's set pieces with its ask and what the player has been taught by then. Tell the course2 lane (through your
   notes, for the main lane) which of run 1's pieces need a tell before the card.
6. **The combo card says "Moves fill it too"** (436), so the lantern's card and the combo's read as two sources.
7. **Long Stride on run 1:** capture a new player's run with it (teach1's pilot) and say whether it fights the
   crouch lesson; if it does, run 1's arches offer Owl's Breath alone (teach1's 9.4).
8. **The line on run 6 and the gift in the proof:** the first lamplit line and the first gift as a new player meets
   them, in the captures and the sheet's reading.

## The proof

Capture runs 1 to 6 by keys and by touch on your branch with teach1's method and pilot. The new-player critic (a
fresh one per reading, opus, extra effort, given only the captures, ART.md 10 and teach1's neutral question) scores
the first five minutes: the bar is 8 of 10, read by two fresh critics, mean 8 or more. The sheet
(`notes/r11-sheet.md`) by two fresh critics a form, marked by two fresh markers: 9 of 10 or more on both forms. Blind
pairs for each HUD or card frame you change, against round-11's at the same moment: the old picked in at most 1 of 3.
Fix worst first and read again; if a bar stays short, say what stands in the way and whose system it is.

## Deliver

Commits on `r11-first2` (green at each: tsc, the decknames and plain tests and the tests you touched; the full suite
in the heavy slot before your last); `notes/r11-first2.md` with each fault and its fix, each hunk in a shared file,
run 1's and 2's set pieces and their asks, the critics' scores with their frames, ART.md 10 text for the main lane,
and what is still short. Stop your server and close your browser at the end. Your final message: the critic's mean
against 8, the sheet by form, the blind pairs, and what the main lane must decide (each with your recommendation).
