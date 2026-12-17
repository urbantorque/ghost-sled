# Round 12, the sitting: round 11 against round 12 on release builds

The brief is `notes/r12-briefs/sit.md`; the rules are `notes/r12-lanes.md`. This note is written as the lane goes. Raw
output is under the main checkout's `shots/r12/sit/` (git-ignored): `sit.log` (every probe's try and its verdict),
`state.log` (the machine before and after every probe), and a folder a part.

**The builds.** Both are `vite build` (the release's build) of a clean tree, built in the heavy slot on 17 December at
23:10, served by `vite preview` from their own checkouts:
- **round 11**, `main` at `6cf26432` (the worktree `r12-qa-r11`, read only): `shots/r12/sit/dist-r11`, port 4960;
- **round 12**, the candidate `84ce6fa4` (DECISIONS 487; this branch's `55fe233e` is it with nothing else merged in):
  `shots/r12/sit/dist-r12`, port 4961.

Every figure below is round 11 at `6cf26432` against round 12 at `84ce6fa4`.

## What changed for a player

Nothing. This lane changes scripts and notes only.

## How the sitting is taken

`scripts/r12/sit.sh` is `r11-sit.sh` brought to round 12:
- **Interleaved.** Each probe runs on one build and then the other. Which goes first swaps probe by probe (across the
  whole sitting), not part by part: the machine's drift falls on both alike.
- **A fresh browser a probe**, headless, through `scripts/playtest/browser-slot.sh` as `r12-sit`, going on only on the
  word the take prints. 10 s at least between a give and the next take (the slot's own rule). Every probe warms its
  origin before anything is timed.
- **The machine, before and after every probe** (`scripts/r12/sit-state.ps1`): on mains, 1.5 GB free or more, and no
  live Playwright browser, or it waits (30 minutes unfit stops the part). Each line has the battery, the CPU over 2 s,
  free memory, the busiest processes, whether the owner's OLED Care screensaver (`*.scr`) is running, and whether the
  owner's Ableton Live is running, with its CPU over the probe. A probe beside either is labelled so. Nothing of the
  owner's is stopped.
- **A stall check on every try** (`scripts/r12/sit-stall.mjs`, the main lane's rule after DECISIONS 487): a frame gap
  over 1 s, or the page's clock more than 5% past the sim's, marks the try stalled. Read as: the frames' time past the
  app's 100 ms clamp (`app.ts` feeds the sim at most 100 ms a frame), over 5% of the frames' time; a gap whose frame
  was spent in WebGL's program waits is the game's own and is named, not counted. A ride's first 5 s are left out, as
  round 11's readers leave them out of Low and the 60 fps rows (its quiet sitting's Low pages had up to 700 ms there).
  On round 11's quiet sitting's Low pages the check reads 0.0 to 0.5% past the clamp and no gap. A stalled try is taken
  once more; a second stall stops the part, and timed work waits 30 minutes.
- **Held awake** by the session's keep-awake hold. After each batch the System log is read for events 41, 1001 and 6008.
- **Fixtures** (`scripts/r12/sit-fixture.ts`): the mid-50 and mid-100 saves moved to the day they were made, by round
  11's own devsave, so both builds read a save a round 11 player has.

## Measured

### Room at 1280x720 (batch 1, 17 December 23:11 to 23:35)

`g6.js`' cruise on each build, a fresh browser a page: the tier the page picks (Medium on both, at 1280x720, the canvas
1280x720 with no MSAA), the scaler pinned at 1, a first visit's run 1 with a returning player's full snow put in, the
sled held on the safe line at 30 m/s from 390 m, 7 s to warm, then 20 s kept (600 to 1200 m); the GPU's whole frame by
the game's own query, as the scaler reads it. This is G0's stretch, as `g1` took the bar (its batch 2), on release builds.
On mains at every page, the CPU 1 to 29% at the pages' starts and ends, 4.6 to 5.9 GB free, no screensaver, no Ableton
Live, this lane's browser alone.

| GPU frame, ms (median / p95) | round 11 | round 12 | B − A (median) |
|---|---|---|---|
| Pinecrest | 12.78 / 14.47 | 13.09 / 14.81 | +0.31 |
| Frostfang | 12.70 / 14.70 | 12.48 / 14.72 | −0.22 |
| Ember Ridge | 12.64 / 14.42 | 12.49 / 14.15 | −0.15 |
| Sakura | 11.87 / 14.22 | 11.54 / 13.86 | −0.33 |
| Lanternfall | 9.06 / 13.22 | 8.40 / 13.04 | −0.66 |
| the Old Run | 10.79 / 14.40 | 10.45 / 13.34 | −0.34 |
| Gullhaven | 9.78 / 14.89 (second try) | 9.18 / 13.15 | −0.60 |
| Gablefall | 8.50 and 7.94 (both tries stalled) | 8.51 / 12.70 | about 0 |

- **The room bar is met on round 12: eight of eight at 13.5 ms or less**, the highest Pinecrest at 13.09 (0.41 under).
- **Round 11 meets it too, on this page, tonight**: seven of seven clean pages under 13.5, and Gablefall's two stalled
  tries read 8.50 and 7.94 at the median. This is not the 15 to 17 ms the brief's section 1 quotes for round 11
  (`notes/r11-perf.md` 1b), nor `g1`'s 16.8 to 18.8 for round 11's draw order on the dev server (batch 2, beside 68 to
  98% CPU of other lanes). Two things differ from both: release builds, and a quiet machine. Round 12 is lower than
  round 11 on seven of eight by 0.15 to 0.66 ms; Pinecrest is 0.31 higher. One page a build a mountain: within a
  page's spread, not a measured difference.
- **Round 11 stalls on Gullhaven and Gablefall in this probe; round 12 does not.** Three of round 11's four tries on
  the two mountains failed the check: 6 to 53 frames over 50 ms, the longest 365 to 1,038 ms, and the sled 12 to 21%
  short of its 600 m. All four had GPU frames of 379 to 846 ms inside the kept window (by the game's own query, so the
  GPU's own time). Gullhaven's second try passed the check (one 650 ms frame, the sled 4% short) and is the one used. Round 12's pages on the same mountains, taken between them (23:29 and
  23:31), have no GPU frame over 17 ms. The CPU was 5 to 22%. Not explained here (what the GPU waits on would need a
  GPU trace); likely the game's (one build, repeated, the other build clean minutes either side).
- **The stall rule stopped the batch here** (round 11's Gablefall stalled twice, 23:34). The main lane's rule says the
  machine is then unfit for 30 minutes: timed work waited from 23:35 to 00:05, though the stall looks like round 11's
  own. Round 11's Gablefall room page is taken again at the end of the sitting.

## What is still short

## What this does not show

## For the main lane

## Shared-file hunks

None. New files only: `scripts/r12/sit.sh`, `sit-smooth.js`, `sit-stall.mjs`, `sit-state.ps1`, `sit-fixture.ts`,
`sit-digest.mjs`.
