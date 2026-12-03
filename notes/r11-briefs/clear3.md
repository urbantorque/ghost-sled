You are the `clear3` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is wave C's first five minutes, after first2: **nothing a new player reads in
their first five minutes contradicts the run or names a thing they cannot see or were never told, and prove it: the
new-player critic at 8 of 10 or more with the sheet held at 9.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-clear3` on branch
`r11-clear3`, cut from `round-11` with wave B merged (the main lane names the commit when it starts you). Read
`notes/r11-lanes.md` first (all of it; its machine rules are hard limits: one browser on the machine through the slot,
shared with the smooth3 lane, so batch; no heavy job while any browser is open; CRLF, so edit with the Edit tool or
node, never `sed -i`; the trailer; output under `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/clear3/`; your
port 4912). Then DECISIONS 436 and 437, `notes/r11-first2.md` (all of it: sections 5, 7 and 9 are your list, and its
capture, pilot, critic and sheet method under `scripts/playtest/r11-first2-*` are yours to reuse), `notes/r11-teach1.md`
sections 7 to 10, `notes/r11-course2.md` (the set pieces' words and tells), `notes/r11-sheet.md`, ART.md 10, and the
brief `prompts/round-11-learn-by-riding.md` (section 2).

## What you own

The deck's words (`src/ui/deck/`: `results.ts`, `details.ts`, `names.ts`, `pieces.ts`, `hud.ts`, `hint.ts`, `mech.ts`),
`src/ui/results.ts`, `src/ui/beatsui.ts`, `src/ui/hud.ts`, `src/ui/notices.ts` and its CSS, `src/game/hints.ts`,
`src/game/teach.ts`, `src/game/reached.ts`, `src/game/ladder.ts`'s hooks (`goldHook`, `rungHook`, `decidedLine`), the
Run Again goal, `src/render/archtags.ts`'s words and legibility, and the run 1 and 2 camera's timing against the first
lesson. Shared (your own lines only, each hunk listed): `director.ts`, `race.ts`, `beats.ts`, `app.ts`, `ui.ts`,
`contract.ts`. The smooth3 lane works in `app.ts`'s start and the boot, `landmarks.ts` and the sound's core: stay off
those lines. **The sim is closed** (436, 437): no ride, record, ghost or charm rule changes. A charm's words may change;
what it does may not.

## The items, worst first (the last critics' five worst, and first2's section 5)

1. **The results never contradict the run.** "Ride a little faster for gold in stage 1" after a 1st place by 20 s, beside
   Details' "0.1 s from gold in stage 3"; "Level 3 / Daily contracts / Three goals each day" before any level has been
   met; "You overtook 5 ghosts" beside "5th of 6"; "Frostfang" on run 1's results and "Frostfang Glacier" on run 2's; a
   stage card's gap ("8.2 s ahead") and Details' ("9.0 s faster") differing; the HUD's last score 12,000 to 17,000 short
   of the results' (the finish's points never said); Details' "Your Run" empty on run 2. The gold names its stage as the
   run's card said it and agrees with Details, or waits until a stage's gold has been shown; a level and contracts wait
   for a level met; "overtook" counts only ghosts still behind at the finish; one name for a mountain; one gap; the
   finish says its points.
2. **The lantern's two jobs in order.** On run 1 the boost's tip waits for two lit cells (spend one, keep one), so the
   game's own advice never spends the only save; the combo's card reads "Moves fill your lantern" (437).
3. **The charms read as different things.** "falls are free" (Second Wind) beside the lantern taking a crash and "a free
   hit" (Guardian Wisp) read as one thing; Comet's Tail's trade is never said ("long boosts"; its books say the lantern
   never saves you while it is held). Its gist says the trade, and a wipeout with a cell lit under it says why. The
   arches' tags (16 characters) are legible for as long as the gate is ahead, and a rider's tag never covers them.
4. **No style word before its time.** Drift, Cleared, Near miss, Slingshot, In a ghost's wake, Clean landing beside Good
   landing: a callout whose move has not been taught on the save says what was done in plain words or waits (`reached.ts`).
   One landing ladder. The fall limit ("2 falls left") is taught where it is first said.
5. **Run 2's set pieces read** (course2's pieces, their words yours now): an order names a thing the player can see when
   it is said ("Outrun the falling bridge", "Catch both cars" with neither in sight wait for their tell); an outcome says
   what it means for the player ("The ropeway got home"); plain words for Serac, the ropeway and "thread the paired
   gates"; "Gate 0 of 7" and the Ice Cavern's count back to "1 of 7" after a miss read as counts; a stage card is named
   for its stage, not its set piece.
6. **The race's own data as the HUD says it** (`race.ts`, the director, the pools, the tags): "You took the lead" said
   as the place goes 1st, never while already 1st; "passed you" only of a rider the player can see; the pill and the tag
   beside a rider name the same ghost; a tag never shows a trick in place of a name, nor sits on the player's own hat;
   the grudge's "BEAT YOU" only on a rider who did; the pointer chips never read as "behind" for a rider ahead. The ghosts'
   runs are data and stay as they are.
7. **A stage card never under the lantern** at 907 px: the notices band kept clear of the top-right block (its width
   measured into a CSS variable, as `--band-h` is), the card's second line wrapping.
8. **The first lesson with the rider in sight.** Both runs open high over the start with the rider a speck while "Steer"
   is up. The first lesson waits for the lens to settle on the rider, or run 1's opening shot is short; judged in motion.

## The proof

Capture runs 1 to 6 by keys and by touch on your branch with first2's method and pilot. The new-player critic (a fresh
one per reading, opus, extra effort, given only the captures, ART.md 10 and the neutral question first2 used) scores the
first five minutes: the bar is 8 of 10, read by two fresh critics, mean 8 or more. The sheet (`notes/r11-sheet.md`) by two
fresh critics a form, marked by two fresh markers: 9 of 10 or more on both forms. Blind pairs for each HUD, card or
results frame you change, against round-11's at the same moment: the old picked in at most 1 of 3. Fix worst first and
read again. If a bar stays short, say what stands in the way and whose system it is. Stop when the bar is met or after
four readings, whichever is first.

## Deliver

Commits on `r11-clear3` (green at each: tsc, the decknames and plain tests and the tests you touched; the full suite in
the heavy slot, with no browser open, before your last); `notes/r11-clear3.md` with each fault and its fix, each hunk in a
shared file, the critics' scores with their frames, ART.md 10 text for the main lane, and what is still short. Stop your
server and close your browser at the end. Your final message: the critic's mean against 8, the sheet by form, the blind
pairs, and what the main lane must decide (each with your recommendation).
