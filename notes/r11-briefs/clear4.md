You are the `clear4` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is the last point of the first five minutes, after clear3: **the new-player
critic at 8 of 10 or more, with the sheet at 9 on both forms.** clear3 took it from 6 to 7 in four readings, and its
fourth reading named where the last point is. That is your list.

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-clear4` on branch
`r11-clear4`, cut from `round-11` with clear3 merged (the main lane names the commit when it starts you). Read
`notes/r11-lanes.md` first (all of it; its machine rules are hard limits: one browser on the machine through the slot,
shared with the smooth3 lane while it runs, so batch; no heavy job while any browser is open; CRLF, so edit with the
Edit tool or node, never `sed -i`; the trailer; output under `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/clear4/`;
your port 4913). Then DECISIONS 437 to 439, `notes/r11-clear3.md` (all of it: sections 3, 5 and 6 are your list, and its
capture, board, critic and sheet method under `scripts/playtest/r11-clear3-*` and `shots/r11/clear3/` are yours to
reuse), `notes/r11-first2.md` section 5, `notes/r11-sheet.md`, ART.md 10, and the brief
`prompts/round-11-learn-by-riding.md` (section 2).

## What you own

clear3's files (the deck's words under `src/ui/deck/`, `src/ui/results.ts`, `beatsui.ts`, `hud.ts`, `notices.ts` and its
CSS, `src/game/hints.ts`, `teach.ts`, `reached.ts`, `ladder.ts`'s hooks, `src/render/archtags.ts`), and now also
`src/ui/deck/title.ts` and `missions.ts` (words only), `src/game/charmcopy.ts` and the gist rule in
`tests/r8play.test.ts`, the callout line's step-back in `fx.ts`, and `src/render/camera.ts`'s run opening shot from run
2 on. Shared (your own lines only, each hunk listed): `director.ts`, `race.ts`, `beats.ts`, `app.ts`, `ui.ts`,
`contract.ts`. The smooth3 lane may still be working in `app.ts`'s `startRun`, `newNight`, `ride` and the switch,
`world.ts`'s warm and `beginRun`, `landmarks.ts` and the sound's core: stay off those lines. It is fixing the stale
first frame and the last results over a run's first frame; the opening shot is yours. **The sim is closed:** no ride,
record, ghost, charm or mission rule changes. Words, order, timing and what is shown may change.

## The items, worst first (clear3's fourth reading and its decisions 10 to 17, as DECISIONS 439 calls them)

1. **The lantern's job before its first save.** Both fourth-reading critics' worst: the lantern comes onto the HUD with
   no word on what it is for. "Lantern lit / Gold lights fill it" says how it fills, not why. The first save is only a
   callout, and its card comes on the second crash. "Wipeout: lantern empty" shows while a cell is part gold. Nothing
   says a boost spends a save. The lantern's card says its job first ("Lantern lit / It takes a crash for you"). What
   fills it is left to the lights' tip and the combo's card. The save's card comes on the first save, even when
   another card is up. The words for "empty" match what the cell shows.
2. **The crash pile-up** (run 1, 34 to 40 s). Three crashes in about 5 s say about nine lines in 6 s. A combo banked by a
   save says no "Combo +" line, then "Combo +120" for a later, smaller combo, so the crash looked to eat the points.
   "After that, you're out" does not say out of what. A burst of crashes says fewer lines, worst news kept: a banked
   combo says its points, and the falls card says what "out" means. The HUD keeps its four things.
3. **Run 2's first 4 s.** The lens flies in low from the title's shot among the ghosts' glow as the first gate comes up
   110 m out, and the rider is a speck while the tags come up. The arches' tags are read in about a second. "boosts, no
   saves" was read two opposite ways, and "refill after boosts" does not say what refills. The lens is settled behind
   the rider before a run's first gate is in reach, judged in motion. The gists read one way. (smooth3 clears the last
   results before the run's first frame.)
4. **The race's end and its first seconds.** "Reach the banner first" names a banner the player never sees: the first
   race ends at a gold ring between green beams, the second at orange pillars. Six new things come in 1.3 s at 15 to
   17 s of run 1 (the race card, two "passed you", the place to 4th, the lantern's first showing, the combo tip). The tip
   names what the player will see at the race's end. The six are spaced so no two lessons or cards share a second.
5. **Words and numbers that do not match.**
   - The title's "Overtake ghosts to open new mountains" becomes "Beat ghosts to open new mountains".
   - "Land 2 jumps perfectly" reads "Land 2 good landings" until run 3, the run the HUD first says "Perfect landing".
   - "Level N" on run 2's results says what fills it ("Level 3, from your runs") the first time it shows.
   - "2,161 to your best score" beside a win.
   - "+150" beside "x2 900 points".
   - The score still counting after the finish card.
   - Gablefall and a charm opened only in Details.
6. **Smaller, as the readings allow:**
   - A pass line hushes the arches' tags in the last half-second before the arches: the line waits while the tags are
     up, or the tags hold their row.
   - A rider passing you is not stepped back into the callout line after a line cuts it short. Your own pass may be.
   - A stage card's ghost line: the name in its kind's colour, the gap in the card's ahead or behind tone.
   - Guardian Wisp's gist says "first crash each stage". A gist may run to four words. The offers line's width check
     retires with the line, which has had no caller since the arch tags.
   - "Survived X" just after a crash at X. "Stay in their wake" while 1st. "Don't fall" on a calm stretch.

## The proof

Capture runs 1 to 6 by keys and by touch on your branch with clear3's method and pilot.

- **The new-player critic:** a fresh one per reading (opus, extra effort), given only the captures, ART.md 10 and
  clear3's question (`shots/r11/clear3/critic/first5-question.md`). The bar is 8 of 10: two fresh critics a reading,
  mean 8 or more.
- **The sheet** (`notes/r11-sheet.md`): two fresh readers a form, each marked by two fresh markers. The bar is 9 of 10 or
  more on both forms (touch stood at 8.9).
- **Blind pairs** for each HUD, card or results frame you change, against round-11's at the same moment: the old frame
  picked in at most 1 of 3.

Fix worst first and read again. Stop when the bars are met or after three readings, whichever is first. If a bar stays
short, say what stands in the way and whose system it is.

## Deliver

- Commits on `r11-clear4`, green at each: tsc, the decknames and plain tests, and the tests you touched. Run the full
  suite in the heavy slot, with no browser open, before your last commit.
- `notes/r11-clear4.md` with:
  - each fault and its fix;
  - each hunk in a shared file;
  - the critics' scores with their frames;
  - ART.md 10 text for the main lane;
  - what is still short.
- Stop your server and close your browser at the end.
- Your final message:
  - the critic's mean against 8;
  - the sheet by form;
  - the blind pairs;
  - what the main lane must decide, each with your recommendation.
