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
  once more. From `38901be3` a part stops only when both builds stall twice in one pair; a build that stalls twice
  beside a clean try of the other keeps its second try, labelled. A stopped part waits for a fit machine.
- **Held awake** by the session's keep-awake hold. After each batch the System log is read for events 41, 1001 and 6008.
- **Fixtures** (`scripts/r12/sit-fixture.ts`): the mid-50 and mid-100 saves moved to the day they were made, by round
  11's own devsave, so both builds read a save a round 11 player has.

## Measured

### Room at 1280x720 (batch 1, 17 December 23:11 to 23:35)

`g6.js`' cruise on each build, a fresh browser a page: the tier the page picks (Medium on both, at 1280x720, the canvas
1280x720 with no MSAA), the scaler pinned at 1, a first visit's run 1 with a returning player's full snow put in, the
sled held on the safe line at 30 m/s from 390 m, 7 s to warm, then 20 s kept (600 to 1200 m); the GPU's whole frame by
the game's own query, as the scaler reads it. This is G0's stretch, as `g1` took the bar (its batch 2), on release
builds.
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
| Gablefall | 12.73 / 15.00 (18 December, alone; 17 December's two tries stalled at 8.50 and 7.94) | 8.51 / 12.70 | not a pair |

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
  GPU's own time). Gullhaven's second try passed the check (one 650 ms frame, the sled 4% short) and is the one used.
  Round 12's pages on the same mountains, taken between them (23:29 and 23:31), have no GPU frame over 17 ms. The
  CPU was 5 to 22%. Not explained here (what the GPU waits on would need a GPU trace); likely the game's (one build,
  repeated, the other build clean minutes either side).
- **The stall rule stopped the batch here** (round 11's Gablefall stalled twice, 23:34). The main lane's rule says the
  machine is then unfit for 30 minutes: timed work waited from 23:35 to 00:05, though the stall looks like round 11's
  own. Round 11's Gablefall room page was taken again on 18 December at 23:31, alone, and ran clean (the next bullet).
- **Round 11's Gablefall, retaken** (the main lane, 18 December 23:31 to 23:32, `sit.sh room` with every other page
  skipped as done): clean on its first try, 12.73 / 15.00 ms, 1,199 frames, the longest 33.3 ms, 59.9 frames a second;
  on mains, the CPU 9 to 11%, 5.6 GB free, no screensaver, no Ableton Live, no other browser, before and after; no event
  41, 1001 or 6008 in the System log from 22:00. So round 11 meets the room bar on all eight mountains, as round 12
  does. It is not a pair with round 12's Gablefall (8.51, a day earlier, the last page of 17 December's session): GPU
  levels a day apart are not compared, so that row's B − A is not read.

### The script before the title (no browser: each build's `index.html`)

The entry and its modulepreloads, as round 10 counted it (DECISIONS 446): **round 11 2,510.4 KiB over 20 files, round
12 2,592.5 KiB over 21** (+82.1 KiB). Round 11's figure is DECISIONS 447's to the tenth, so the count is the same one.

### The machine after batch 1

- 23:35 to 00:05: timed work paused, as the stall rule asks (above).
- **Between 23:35 and 23:55 the laptop went off mains** (`Win32_Battery` status 1, `BatteryStatus.PowerOnline` false,
  100% falling to 97% by 00:12). Every timed part needs mains, so the chain waited.
- **From 00:03 another project's Playwright browser was open** (a playwright-cli session `r`, `--config=hl.json`, a
  server from another Claude session's scratchpad; not ours, left alone), the owner's Chrome beside it at 8 to 38% of
  the CPU, free memory 2.4 to 3.7 GB. **From 00:47 a second one** (session `p`, also not ours, left alone).
- **The owner's OLED Care screensaver ran from 00:50** to the end (left alone).
- The chain waited for a fit machine twice, 00:05 to 00:35 and 00:39 to 01:09 (back on mains by 00:15), and stopped
  each time at its 30 minutes. At 01:09 the two other browsers and the screensaver were still there.
- No Ableton Live at any reading from 23:02 to 01:09 (only the owner's `AbletonAudioCpl` and `ableton-mcp`, left
  alone).
- The System log: no event 41, 1001 or 6008 from 23:00 on 17 December to 01:10 on 18 December (read at 23:35, after
  each batch, and at 01:10).

### The rest of the sitting (18 December, 10:39 to 22:08)

The main lane passed on the owner's word, "run it when free". `scripts/r12/sit-run.sh` waited for two readings 5 minutes
apart that were fit and had no Ableton Live (`sit-wait.sh`), made the fixtures for the UTC day (18 December), ran the
chain, and went back to waiting after an unfit stop. (The word first reached the lane at 10:20, past a 09:00 limit
since lifted.) Five chains:

| chain | ran | what it took | the machine |
|---|---|---|---|
| 1 | 10:39 to 10:43 | load-4x stalled twice on both builds: stopped (8) | mains, CPU 2 to 9%, 5.9 to 6.0 GB free, no screensaver |
| 2 | 10:58 to 11:39 | load pass 1; Low pass 1 on Pinecrest and Frostfang; then another project's browser from about 11:09: 30 minutes, stopped (9) | mains, CPU 1 to 8%, 4.4 to 6.2 GB, no screensaver |
| 3 | 14:41 to 15:34 | Low pass 1 on the other six; the session; garbage; load pass 2 until load-4x-phone stalled twice on both builds: stopped (8) | mains, CPU 4 to 15%, 7.6 to 7.8 GB, the screensaver at every probe |
| 4 | 15:39 to 17:40 | load-4x-phone pass 2; Low pass 2; switch; modes; hz; three minutes; sixty to Sakura; off mains at about 17:10, then two other projects' browsers: stopped (9) | mains to 17:10, CPU 3 to 9%, 7.4 to 7.8 GB, the screensaver at every probe |
| 5 | 21:14 to 22:08 | sixty on the last four; forty runs; the deadline passed before the room retake | mains, CPU 2 to 6%, 8.3 to 8.5 GB, the screensaver at every probe |

- No Ableton Live at any reading on 18 December. The owner's `ableton-mcp` and `AbletonAudioCpl` ran; left alone, as
  were the screensaver and the other projects' browsers.
- The System log: no event 41, 1001 or 6008 from 23:00 on 17 December to 22:10 on 18 December (read after every
  batch and at 22:10), and no sleep or wake from 10:00.
- The batches took 4 h 32 min in all: the forty runs started at 21:28, inside the four hours, and ran 39 minutes. The
  room part (round 11's Gablefall again) did not start; the main lane took it alone at 23:31 (Room at 1280x720, above).
- **A probe beside the screensaver is labelled** in `sit.log` and its `.ok` line. Frame and time rows stand with the
  label. GPU levels beside it do not stand (DECISIONS 473); they are given below as labelled pairs.

#### No hitch in a session (five runs from a first visit with results, Run Again and the Daily as the switch)

| | frames over 50 ms after the title (without the probe's own carry) | the longest, and where |
|---|---|---|
| round 11, s1 / s2 | 3 / 3 | 100 ms / 100 ms, at the press |
| round 12, s1 / s2 | 3 / 4 (s1 has one more, the probe's carry) | 100 ms / 117 ms, at the press |

**Short on both builds.** Two or three of each session's long frames are at a Ride press, one at the results. All four
beside the screensaver, 15:02 to 15:14.

#### Garbage (run 5 warmed, MiB a second as `r11-perf2-alloc.mjs` counts it)

Round 11 14.89 and 12.39; round 12 14.08 and 16.22. **Short on both** (8 the bar). Two profiles of one build differ by
2.1 to 2.5 MB a second, wider than `g1`'s (12.47 to 12.55 on the dev server). Not ranked. Beside the screensaver.

#### Low at 6x, on the Low a player reaches (two passes)

Each page starts on the tier it picks (Medium at 1280x720, no MSAA) and is moved to Low as the tier ladder moves it
(`tiers.force('low', from)`), so the antialias is the start's. A run's first 5 s are left out, as round 11's readers do.

| mountain | round 11 pass 1 / 2 (median / p95 ms) | round 12 pass 1 / 2 |
|---|---|---|
| Pinecrest | 16.8 / 50 short; 33.1 / 33.6 | 16.7 / 33.4; 16.7 / 33.4 |
| Frostfang | 33.3 / 66.7 short, set aside (below); 16.7 / 33.4 | 16.7 / 33.5; 16.7 / 33.4 |
| Ember Ridge | 16.8 / 33.5; 16.8 / 49.9 short | 16.7 / 33.4; 16.7 / 33.4 |
| Sakura | 33.0 / 33.5; 33.2 / 33.5 | 16.8 / 33.5; 16.8 / 33.5 |
| Lanternfall | 33.2 / 49.9 short; 16.8 / 33.5 | 16.7 / 33.4; 16.7 / 33.4 |
| the Old Run | 16.7 / 33.4; 16.7 / 33.4 | 16.7 / 33.4; 16.7 / 33.4 |
| Gullhaven | 16.8 / 33.4; 16.7 / 33.4 | 16.7 / 33.4; 16.7 / 33.4 |
| Gablefall | 16.7 / 33.4; 16.7 / 33.4 | 16.7 / 33.4; 16.7 / 33.4 |

**Met on round 12, 8 of 8 on both passes. Round 11 is short: 5 of 8, then 7 of 8.** Round 12 drew 12% and 9% more
frames over the eight (14,413 and 14,687 against 12,833 and 13,482). Pass 1's Pinecrest and round 12's Frostfang were
quiet (11:04 to 11:08); the rest were beside the screensaver.

**Round 11's Frostfang on pass 1 is set aside** (the main lane, at the merge). Its page ran 11:08:40 to about 11:09:55,
and its `.ok` line's after-reading has "browsers 1": another project's browser started during it, which the digest's
label does not read. It drew 1,115 frames, the fewest of any Low page by 400, and 2.47% past the clamp. Without it,
round 11 meets on 5 of the 7 other mountains on pass 1 (Pinecrest and Lanternfall short), so the bar is still short on
round 11 and the verdict stands. Over those seven, round 12 drew 9% more frames (12,748 against 11,718), as on pass 2.

#### Ride works at 4x (in the page, and the run going once clicked)

| pass | probe | round 11 (median of the rounds) | round 12 | the machine |
|---|---|---|---|---|
| 1 | desk, 5 rounds | 2.65 s | **2.45 s** | quiet (10:59) |
| 1 | phone, 3 rounds | 3.39 s (both tries stalled; the second kept, labelled) | 2.40 s | quiet (11:01 to 11:03) |
| 2 | desk, 5 rounds | 2.92 s | 2.62 s (both tries stalled; the second kept, labelled) | the screensaver (15:28 to 15:30) |
| 2 | phone, 3 rounds | 2.86 s | 2.52 s | the screensaver (15:41) |

**The 2.5 s bar: round 12 short, met on pass 1 (2.45 s) and 0.12 s over on pass 2. Round 11 short on both** (2.65 and
2.92 s). Round 12 is ahead on every pass, by 0.20 to 0.99 s.

**The stall check and this probe.** All twelve stalled tries on 18 December were the 4x load probes, on both builds. At
4x the game's own longest frame after Ride is 883 to 1,000 ms on clean tries. So the 1 s gap rule trips when that frame
grows by a few per cent. The stalled tries were mostly slower (their Ride works medians 2.58 to 3.57 s, against 2.40 to
2.92 clean), so setting them aside is right. But a 1.0 to 1.3 s frame there is the game's own frame grown, not a frozen
machine. The first chain's four stalled tries (10:40 to 10:43, both builds) came on a quiet machine (CPU 2 to 9%, no
screensaver, nothing else of note running).

#### Switch, modes, three minutes, sixty (beside the screensaver)

| | round 11 | round 12 |
|---|---|---|
| A switch, four pairs: frames over 100 ms once the run starts; the longest | 0; 50 to 67 ms | 0; 33 to 67 ms |
| (the title's longest frame after the switch, both: round 10's stricter reading) | 183 to 233 ms | 183 to 217 ms |
| The Daily, a Trial, a Long Night leg and Run Again, desk and phone: over 100 ms; the longest | 0; 17 to 50 ms | 0; 17 to 50 ms |
| Three minutes from a first run, desk and phone: over 100 ms; the longest | 0; 33 ms | 0; 50 ms |
| Medium on all eight: frames a second, p95 | 59.9 to 60.0, 16.8 | 59.9 to 60.0, 16.8 to 16.9 |

Only Medium was taken for the sixty row (`SIXTY_TIERS`' default). High, Ultra and the phone were not. Round 11's
Sakura sixty page ended off mains (17:10); it met (p95 16.8 ms, the longest 50), so the row is unchanged.

**GPU levels beside the screensaver (labelled; they do not stand).** The modes' GPU median, minutes apart:

| mode | desk: round 11 / round 12 (B − A) | phone: round 11 / round 12 (B − A) |
|---|---|---|
| the Daily (Ember) | 9.11 / 8.32 (−0.79) | 9.28 / 7.02 (−2.26) |
| a Trial (Lanternfall, mood 6) | 8.89 / 8.83 (−0.06) | 8.16 / 7.84 (−0.32) |
| a Long Night leg (Frostfang) | 9.15 / 8.13 (−1.02) | 8.72 / 8.12 (−0.60) |
| Run Again | 9.21 on Pinecrest / 8.51 on Ember | 8.93 on Pinecrest / 8.69 on Ember |

The probe's Run Again landed on Pinecrest on round 11 and Ember on round 12, so that row is not a pair.

#### Forty runs in one session (beside the screensaver)

Heap after GC, run 1 to run 40: **round 11 28.9 to 45.2 MB** (41.8 to 45.8 from run 21); **round 12 28.8 to 46.3 MB**
(42.3 to 46.8 from run 21). Both level from run 21 within 4 to 4.5 MB. Frame p50 16.7, p95 16.8 at run 1 and run 40 on
both.

#### 60, 144 and 165 Hz (round 12 only, beside the screensaver)

- **The virtual clock** (a pool rider; `hz-m0`, `hz-m7`). Where the probe's runs started, the sim is the same to the
  last digit: Pinecrest 60 against 144 Hz at 300, 900 and 1,500 m; Gablefall 60 against 165 Hz at 900 and 1,500 m.
  The 165 Hz run on Pinecrest and the 144 Hz run on Gablefall never left the start line in the probe (tick 0, 14 m/s,
  the start screen's HUD), and on Gablefall no rate had started by the 300 m sample. That is the probe's start on round
  12, not the sim. The suite proves the rest (above).
- **Real time** (no vsync, a rAF shim at the rate, the pilot on Medium): 60.0, 121.4 and 128.4 frames a second. At 144
  and 165 Hz, **9 and 17 frames over 100 ms** (the longest 227 ms), 546 and 788 ms lost to the 100 ms clamp, and the sim
  at 58.1 and 57.5 ticks a second. Round 11 on 5 December: 135.2 and 140.5 frames a second, no frame over 50 ms, and
  60.0 and 59.7 ticks. Not a pair (round 11 not taken tonight), and beside the screensaver, which shares the GPU. A
  lead, not a finding.


## Where each bar stands (round 11 at `6cf26432`, round 12 at `84ce6fa4`)

| bar | round 12 | round 11 | the machine |
|---|---|---|---|
| Room at 1280x720 (the picked tier's GPU median 13.5 ms or less, all eight) | **met**, 8 of 8 (8.40 to 13.09 ms) | met, 8 of 8 (9.06 to 12.78; Gablefall 12.73, taken alone on 18 December at 23:31 after its two stalled tries on 17 December) | quiet: 17 December 23:11 to 23:35, mains, CPU 1 to 29%, no screensaver, no Ableton Live; round 11's Gablefall 18 December 23:31, mains, CPU 9 to 11%, no screensaver |
| No hitch in a session (no frame over 50 ms once the first title is up) | **short**: 3 and 4 frames over 50 ms, the longest 100 and 117 ms, at a Ride press | short: 3 and 3, the longest 100 ms, at a Ride press | beside the screensaver, mains, CPU 4 to 15%, no Ableton Live |
| Garbage, 8 MB a second or less warmed | **short**: 14.08 and 16.22 | short: 14.89 and 12.39 | beside the screensaver, as above |
| Low at 6x, as a player reaches it (30 fps median, p95 45 ms or less, all eight, two passes) | **met**: 8 of 8 and 8 of 8 | short: 5 of 8 and 7 of 8 (5 of 7 on pass 1 without its Frostfang, set aside) | pass 1's Pinecrest quiet, round 12's Frostfang quiet and round 11's beside another browser; the rest beside the screensaver |
| Ride at 4x within 2.5 s of load (two passes) | **short**: 2.45 s (pass 1, quiet), 2.62 s (pass 2, labelled: its two tries stalled, the second kept) | short: 2.65 s (quiet), 2.92 s (beside the screensaver) | as in the row |

The sim at 60, 144 and 165 Hz, from the suite (no browser): on round 12's tree the main lane's suite on `84ce6fa4` is
green (189 files, 3,283 passed). In it `tests/determinism.test.ts` drives the fixed-step loop at 60 Hz, at 144 Hz with
jitter and at 37 Hz on five mountains' 90 s scripted runs, and asks for the same state hash tick by tick, the same score
and the same distance. `tests/r11main444.test.ts` counts the app's air ticks the same at 60, 144 and 165 Hz.

## The table for README (round 11 | round 12, medians)

Both columns are this sitting's, interleaved, on release builds, except the last row's round 11 (5 December). Two
passes give both figures. "Labelled" marks a figure taken beside the owner's screensaver; frame and time rows stand
with it.

| | Round 11 | Round 12 |
| --- | --- | --- |
| Script before the title (the entry and its preloads) | 2,510.4 KiB | 2,592.5 KiB |
| Room at 1280x720: the picked tier's GPU median, all eight | 9.1 to 12.8 ms | 8.4 to 13.1 ms |
| First frame at 1x; at 4x CPU throttle | 372 and 498 ms; 1,256 and 1,366 | 376 and 437 ms; 1,255 and 1,467 |
| Ride works at 1x; at 4x | 0.97 and 1.32 s; 2.65 and 2.92 | 1.08 and 1.26 s; 2.45 and 2.62 |
| Ride works at 4x, the phone | 3.39 and 2.86 s | 2.40 and 2.52 s |
| A session from a first visit: frames over 50 ms after the title (labelled) | 3 and 3 | 3 and 4 |
| Garbage, warmed (labelled) | 14.9 and 12.4 MB/s | 14.1 and 16.2 MB/s |
| Three minutes from a first run: over 100 ms, the longest (labelled) | 0, 33 ms | 0, 50 ms |
| A switch, once the run starts: over 100 ms, the longest (labelled) | 0, 50 to 67 ms | 0, 33 to 67 ms |
| The Daily, a Trial, a Long Night leg and Run Again, desk and phone (labelled) | 0, 17 to 50 ms | 0, 17 to 50 ms |
| Medium on all eight: frames a second (labelled) | 59.9 to 60.0 | 59.9 to 60.0 |
| Low at 6x as a player reaches it: mountains meeting the bar (mostly labelled) | 5 of 7 and 7 of 8 | 8 and 8 of 8 |
| Forty runs in one session: heap after GC, run 1 to run 40 (labelled) | 28.9 to 45.2 MB | 28.8 to 46.3 MB |
| The same run at 60, 144 and 165 Hz | the sim the same to the last digit (5 December) | the same: the suite, and the probe where its runs started |

README's round 11 column today (5 December's quiet sitting) differs from tonight's on the same build: first frame 416
and 419 ms, 1,602 and 1,564 at 4x; Ride works 1.15 and 1.35 s, 3.89 and 3.95 at 4x (3.09 and 3.03 after DECISIONS 447);
Low at 6x forced from the start, 1 and 1 of 8; heap 29.4 to 45.3 MB. Same build, another day, and Low was taken another
way. I recommend README takes both columns from one sitting, this one.

## What is still short

- **Ride at 4x within 2.5 s is short on round 12** by 0.12 s on pass 2 (labelled), though met on pass 1.
- **The session and garbage bars are short on both builds.**
- **Not taken:** High, Ultra and the phone in the sixty row (Medium only); round 11 at 60, 144 and 165 Hz (the brief
  takes the row on round 12 only); item 3's sharp bar at 1920x1080 (it is `m2b`'s, DECISIONS 483, cited, not retaken).

## For the main lane

- **Low at 6x is where round 12 is clearly ahead tonight**: 8 of 8 on both passes against round 11's 5 (of 7, its
  disturbed Frostfang set aside) and 7, and 9% more frames on both passes. Ride at 4x is ahead on every pass too, by
  0.20 to 0.99 s, though round 12 meets 2.5 s on one pass of two.
- **The room bar is met on round 12, and round 11 meets it too** on release builds on a quiet machine. The brief's
  premise for G1 (Medium's GPU frame 15 to 17 ms at 1280x720) does not hold on this page for either build. `g1`'s
  savings were measured on the dev server beside a loaded CPU. My recommendation: README gives both columns as measured
  and does not credit round 12 with winning the room at 1280x720 by this bar. The sharp bar at 1920x1080 (`m2b`,
  DECISIONS 483: the GPU's p95 1.1 to 2.0 ms under the base's at 0.85) is where round 12's room shows.
- **Round 11 stalls the GPU on Gullhaven and Gablefall in the cruise; round 12 does not** (379 to 846 ms GPU frames on
  all four of round 11's tries; none over 17 ms on round 12's, minutes apart). Not explained. I recommend it stays an
  observation unless a GPU trace on both says more.
- **The stall rule as run.** `38901be3` (kept, DECISIONS 488) stops a part only when both builds stall twice. Under it
  two figures were kept and labelled "the build's own": round 11's phone load at 4x on pass 1 and round 12's desk load
  at 4x on pass 2. Both are in the tables above with the label.
- **The stall check is tight for the 4x load probe.** The game's own longest frame after Ride at 4x is 0.88 to 1.0 s on
  clean tries, so the 1 s gap rule fires when it grows a little. All twelve stalled tries on 18 December were these
  probes, on both builds. For a later sitting I recommend the gap rule leaves out the frame that holds the Ride click at
  4x, or reads that probe by its own wall clock only.
- **A lead: round 12 at 144 and 165 Hz in real time** (beside the screensaver, not paired): 9 and 17 frames over 100 ms
  and the sim at 58.1 and 57.5 ticks a second, where round 11 had none and 60.0 and 59.7 on 5 December. Worth a paired
  take on a quiet machine before README says anything about high refresh in real time. The sim's sameness at those rates
  is proven by the suite either way.
- **The modes probe's Run Again lands on another mountain on each build** (round 11 Pinecrest, round 12 Ember, from the
  same save). Not looked into. It changes no figure here but the GPU pair, which is not used.

## What this does not show

- A person's hands on any of it, Safari or Firefox, a real phone, a cheap laptop, a 144 Hz screen: the phone rows are
  this laptop at a phone's size and touch, and the throttled rows are this laptop's CPU slowed by DevTools (which does
  not slow a worker: the bot jobs and the samples' worker run at full speed in them).
- The room bar's page is a first visit's run 1, pinned to the safe line: no arch tags or lines (a run past the first),
  no air, landings, set pieces or crashes. `m2b` measured those parts on round 12 (DECISIONS 483, 485).
- The session's first press: `r11-matrix.js` reads the page with `evaluate` before Ride, and Playwright's evaluate is a
  user gesture, so the sound is unlocked before the press on both builds (as in `g1`'s G3 probe). The press's own sound
  build is not in these frames.
- One page a build a mountain for the room bar, two sessions and two garbage profiles a build: enough to say met or
  short where the margin is wide, not to rank two builds a few tenths apart.
- Most of 18 December's figures were taken beside the owner's OLED Care screensaver, which runs on the GPU. Frame
  and time rows are labelled and stand; GPU levels beside it do not (DECISIONS 473).

## Shared-file hunks

None. New files only: `scripts/r12/sit.sh`, `sit-chain.sh`, `sit-run.sh`, `sit-wait.sh`, `sit-smooth.js`,
`sit-stall.mjs`, `sit-state.ps1`, `sit-fixture.ts`, `sit-digest.mjs`.
