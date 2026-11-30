You are the `qa` lane of round 10 of Ghost Sled: milestone 3's D5 and milestone 4's QA, on the whole round merged.
**The game passes CrazyGames' QA as they run it, and round 10 reads as one family that beats round 9.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-qa` on branch `r10-qa`,
ports 4935 (round 10) and 4936 (round 9), cut from `round-10` at c2511b8, with every lane merged (DECISIONS 409 to 428).
Round 9 is `main`. Read `notes/r10-lanes.md` first (its build-lane rules hold), then DECISIONS 413 and 419 to 428, then
the brief `prompts/round-10-ready-for-crazygames.md` sections 2 and 4 (D5, milestone 4) and ART.md 1 and 10. The
lanes' capture tools are yours to use: `scripts/playtest/r10-sizes.sh` and `r10-sizes.js` (every screen at a size),
`r10-play.sh` and `r10-play-bars.mjs`, `stills.js` (stills at an equal page time, its `at` option), `r9-truth.js`, and
the `.playwright/cg-*`, `land-*` and `mobile-*` headless configs.

## Yours

Everything on the release build (`vite build`, then `vite preview`), unless it says the dev server.

1. **QA as CrazyGames runs it:**
   - Chrome, and Edge (Playwright's `msedge` channel; it is installed).
   - Each iframe size at DPR 1: 907x510 and 1920x1080 by keys and mouse; 800x450 and 1080x607 by touch.
   - At each, a full session:
     - a first visit (fresh save);
     - three runs back to back;
     - a switch to a new mountain and a ride (a mid-50 save);
     - the results with Details and Watch Your Run;
     - a room, the garage, settings, pause and photo mode;
     - Backspace closing each;
     - the ad offer on the mock platform.
   - No console error or warning anywhere.
2. **A full session on a phone emulated in landscape:** `land-844` with the iPhone insets, by touch, from a first visit
   through three runs, a room and the garage.
3. **144 and 165 Hz.** No real display is here. Use the virtual clock as `notes/r10-perf.md` 5 did: the same inputs
   finish in the same time at 60, 144 and 165 Hz (the sim is fixed-step), and nothing in the picture or the HUD runs
   at a different speed in a way a player would see. Name what does.
4. **D5, the family test.** A fresh critic (opus, extra effort) reads every screen and the HUD at 907x510 and 800x450
   as one family (type, colour roles, pills, panels, icons, motion) and names what does not belong.
5. **D5, the blind pairs.** High stills of every mountain, round 9 (`main`) against round 10, at an equal page time,
   judged by a fresh critic who is never told which side is which. The bar: round 9 picked in at most 1 of 3.
6. **The web-design-guidelines skill** over every screen file this round changed (`git diff --name-only main round-10
   -- src/ui`). The lanes each checked their own; this is the sweep across them.
7. **The release build once with `?debug`**, to read three's shader logs (DECISIONS 424): no shader error or warning.

**Fix what you find when the fix is small and plainly right**, a CSS rule, a guard or a missing word, each in its own
commit, with a before and after frame. Anything larger, and anything that changes what a screen shows or when, goes in
your notes for the main lane.

**Not yours:**
- the speed bars (the main lane's quiet sitting follows you on the same machine, so leave it quiet when you are done);
- the words beyond a fault;
- anything under `src/sim`, `src/bot` or `src/data/ghosts`;
- `npm run release` and publishing.

## The slot

The browser slot and the heavy slot are shared with the main lane. One browser at a time, with `browser-slot.sh take`
and `give`; poll every half second. Never two browsers of your own. Never run `playwright-cli close-all`. Stop your
servers and daemons when you stop.

## Deliver

Commits on `r10-qa`, and `notes/r10-qa.md` with:
- the matrix (browser by size by screen: what failed);
- the console;
- the Hz check;
- the family test and the blind pairs, with the critics' words;
- the guidelines sweep;
- each fix with its hunk;
- what needs a person (Safari: WebKit is not installed here and needs the owner's word to download; a real phone; a
  low-end device; CrazyGames' QA tool).
Run the full suite green in the heavy slot if you changed code. Then your final message.
