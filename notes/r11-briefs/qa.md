You are the `qa` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js): milestone 5's QA and D5, on the whole round merged. **The game passes CrazyGames' QA as
they run it, round 11 reads as one family that beats round 10, and every save and record from round 10 still plays.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-qa` on branch `r11-qa`,
ports 4935 (round 11) and 4936 (round 10), cut from `round-11` with every lane merged (the main lane names the commit
when it starts you; DECISIONS 434 to the last). Round 10 is `main`. Read `notes/r11-lanes.md` first (all of it; its
machine rules are hard limits), then DECISIONS 433 to the last, the brief `prompts/round-11-learn-by-riding.md`
sections 2, 6 and 7 and milestone 5, `notes/r10-qa.md` (round 10's run of this lane: its method, scripts and what it
found), and ART.md 1, 10, 13b, 14 and 15. Round 10's capture tools are yours: `scripts/playtest/r10-qa.sh`, `r10-qa.js`,
`r10-qa-digest.mjs`, `r10-qa-stills.sh`, `r10-sizes.*`, `stills.js`, and the `.playwright/cg-*`, `land-*`, `mobile-*`
and `qa-*` headless configs. Each lane's notes for round 11 (`notes/r11-*.md`) say what changed.

## Yours

Everything on the release build (`vite build` in the heavy slot, then `vite preview`), unless it says the dev server.

1. **QA as CrazyGames runs it,** as round 10's lane did:
   - Chrome, and Edge (Playwright's `msedge` channel).
   - Each iframe size at DPR 1: 907x510 and 1920x1080 by keys and mouse; 800x450 and 1080x607 by touch.
   - At each, a full session: a first visit (fresh save) through three runs back to back; a switch to a new mountain
     and a ride (a mid-50 save); a save at run 6 meeting its first lamplit line; a gift taken; the results with Details
     and Watch Your Run; a room, the garage, settings, pause, How to Ride and photo mode; Backspace closing each; the
     ad offer on the mock platform.
   - No console error or warning anywhere. A first visit's console with nothing touching the page before the press.
   - The SDK's calls in order (loading, gameplay start and stop, happy time, the ads), as round 10's lane listed them.
2. **A full session on a phone emulated in landscape:** `land-844` with the iPhone insets, by touch, from a first visit
   through three runs, a room, the garage and How to Ride.
3. **Old saves and records.** A round 10 save (made on `main`) opens on round 11 with its bests, grudges, medals and
   settings; its personal best's ghost and a Daily's field replay as they did; a record made on round 11 (bit 28 set)
   replays to the same finish. Name anything that changed.
4. **144 and 165 Hz** by the virtual clock (as `notes/r10-perf.md` 5 did): the same inputs finish in the same time at 60,
   144 and 165 Hz, and nothing in the picture, the HUD (the lantern's motes, the tips, the cards) or the set pieces'
   sounds runs at a different speed in a way a player would see or hear. Name what does.
5. **D5, the family test.** A fresh critic (opus, extra effort) reads every screen and the HUD at 907x510 and 800x450
   as one family (type, colour roles, pills, panels, icons, motion; the new pieces above all: the lantern's motes and
   the combo's cell, the first-time cards and tips, the arches' tags, How to Ride, the line's card and chip) and names
   what does not belong.
6. **D5, the blind pairs.** High stills of every mountain and HUD frames of runs 1 to 3, round 10 (`main`) against
   round 11 at an equal page time, judged by a fresh critic never told which side is which. The bar: round 10 picked
   in at most 1 of 3.
7. **D5, the new-player sheet again** on the release build: runs 1 to 6 by keys and by touch with teach1's method,
   two fresh critics a form and two fresh markers (`notes/r11-sheet.md`; the bar 9 of 10 on both forms), and the
   new-player critic on the first five minutes, two fresh readings (the bar a mean of 8). Use clear5's method
   (`notes/r11-clear5.md` sections 0, 3 and 4, its scripts `scripts/playtest/r11-clear5-*`): run 2's content held to
   one chaos seed and pilot, and run 6 on a mountain with a lamplit line on both forms (clear5's touch run 6 rode The
   Old Run and lost Q10 to the route). These are the round's last readings (DECISIONS 443): one reading each, no
   fixes between, and the critics' worst lists go to round 12 as they stand.
8. **The web-design-guidelines skill** over every screen file this round changed (`git diff --name-only main round-11
   -- src/ui`): the sweep across the lanes.
9. **The release build once with `?debug`**, to read three's shader logs: no shader error or warning.
10. **The results' first half second, traced** (DECISIONS 442). smooth4 found the card's making at 43 to 69 ms and then
    a frame of 100 to 217 ms with no script in it, with or without stickers. Take a DevTools performance trace of the
    results' first second on the release build (907x510, High and Low, a run with stickers and one without) and name
    what fills that frame. If it is the card's paint (a filter, a backdrop blur, a shadow, an image decode), fix it
    there, with a blind pair if the look changes. If it is not, write it up for round 12 with the trace.
11. **The sound's device opened before a gesture** (DECISIONS 442). The AudioContext is now made under the boot veil,
    before any press. In real Chrome and real Edge (the installed browsers, not Playwright's Chromium): a first visit's
    console with nothing touching the page before the press (Playwright's `evaluate` and `waitForFunction` count as a
    gesture, so read the console from the CDP log only), and the first press's sound recorded and heard to start on
    the press. Name any autoplay warning, and fix it if it is a console warning CrazyGames would see.
12. **The stickers' worker in the release build** (`src/workers/thumb.worker.ts`, `photoshoot.ts encodeThumbOff`). The
    worker's chunk is emitted, and it loads under the release's base path (as served on gh-pages and in CrazyGames'
    iframe). The album's stickers are written by it. With `Worker` or `OffscreenCanvas` removed by an init script,
    the page's own encoder writes the same stickers and the console stays clean.

13. **The Spirit Train's card in a blind pair** (DECISIONS 443). clear5's card waited for the train and went up with
    the rider in the air (its pair went 3 of 3 to clear4's); the main lane made it wait for the rider on the snow too,
    and dropped it once the whole train is out of reach. Judge it in motion, as a strip, against clear4's (`dc5b50eb`),
    three fresh critics with `scripts/playtest/blind-pairs.mjs`. If clear4's is picked by 2 of 3, say so: the card
    goes back to clear4's timing at your merge. Read the let-go finale, "Spirit Train went by", in the same strip.

Keep your scratch files under `shots/r11/qa/`, never the session's scratchpad: other lanes write there too. Run the
full suite in the heavy slot before any reading or pair counts (three of clear5's commits failed `deckscreens`
unseen).

**Fix what you find when the fix is small and plainly right** (a CSS rule, a guard, a missing word), each in its own
commit with a before and after frame. Anything larger, and anything that changes what a screen shows or when, goes in
your notes for the main lane with your recommendation.

**Not yours:** the speed bars (the main lane's quiet sitting follows you on the same machine, so leave it quiet when
you are done); the words beyond a fault; anything under `src/sim`, `src/bot` or `src/data/ghosts`; `npm run release`
and publishing.

## Deliver

Commits on `r11-qa`, and `notes/r11-qa.md` with: the matrix (browser by size by screen: what failed); the console; the
SDK's calls; the old saves and records; the Hz check; the family test, the blind pairs and the sheet with the critics'
words; the guidelines sweep; each fix with its hunk; and what needs a person (Safari: WebKit is not installed here
and needs the owner's word to download; a real phone; a low-end device; CrazyGames' QA tool; a human ear on the new
sounds). The full suite green in the heavy slot if you changed code. Stop your servers and close your browser. Your
final message: what failed and was fixed, what is still open, the D5 scores against their bars, and what the main
lane must decide (each with your recommendation).
