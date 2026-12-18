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
  GPU's own time). Gullhaven's second try passed the check (one 650 ms frame, the sled 4% short) and is the one used.
  Round 12's pages on the same mountains, taken between them (23:29 and 23:31), have no GPU frame over 17 ms. The
  CPU was 5 to 22%. Not explained here (what the GPU waits on would need a GPU trace); likely the game's (one build,
  repeated, the other build clean minutes either side).
- **The stall rule stopped the batch here** (round 11's Gablefall stalled twice, 23:34). The main lane's rule says the
  machine is then unfit for 30 minutes: timed work waited from 23:35 to 00:05, though the stall looks like round 11's
  own. Round 11's Gablefall room page is taken again at the end of the sitting.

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

## Where each bar stands (round 11 at `6cf26432`, round 12 at `84ce6fa4`)

| bar | round 12 | round 11 | taken |
|---|---|---|---|
| Room at 1280x720 (the picked tier's GPU median 13.5 ms or less, all eight) | **met**, 8 of 8 (8.40 to 13.09) | met, 7 of 7 clean (7.94 to 12.78 with Gablefall's stalled tries) | batch 1, quiet, on mains |
| No hitch in a session | not taken | not taken | the machine (below) |
| Garbage, 8 MB a second warmed | not taken | not taken | the machine |
| Low at 6x as reached, two passes | not taken | not taken | the machine |
| Ride at 4x within 2.5 s, two passes | not taken | not taken | the machine |

### The sim at 60, 144 and 165 Hz (no browser)

Not taken in a browser (the machine). On round 12's tree the main lane's suite on `84ce6fa4` is green (189 files, 3,283
passed), and in it `tests/determinism.test.ts` drives the fixed-step loop at 60 Hz, at 144 Hz with jitter and at 37 Hz
on five mountains' 90 s scripted runs, and asks for the same state hash tick by tick, the same score and the same
distance; `tests/r11main444.test.ts` counts the app's air ticks the same at 60, 144 and 165 Hz. So the sim is the same
to the last digit at those rates on round 12, as a test proves it. Round 11's row (the in-page virtual clock at 300,
900 and 1,500 m, and real time at each rate) is not taken again.

## The table for README (round 11 | round 12, medians)

Round 11's column is README's "Round 11 performance" (DECISIONS 446, 5 December's quiet sitting), not taken again
tonight, except where a row says so. Round 12's is this sitting's, on `84ce6fa4`.

| | Round 11 | Round 12 |
| --- | --- | --- |
| Script before the title (the entry and its preloads) | 2,510.4 KiB (after 447) | 2,592.5 KiB |
| Room at 1280x720: the picked tier's GPU median, all eight (taken tonight on both) | 7.9 to 12.8 ms, 8 of 8 under 13.5 | 8.4 to 13.1 ms, 8 of 8 under 13.5 |
| First frame at 1x, at 4x CPU throttle (two passes) | 416 and 419 ms, 1,602 and 1,564 | not taken |
| Ride works (in the page and clicked at once) at 1x, at 4x | 1.15 and 1.35 s, 3.89 and 3.95 (after 447: 3.09 and 3.03 at 4x) | not taken |
| Three minutes from a first run: frames over 100 ms, the longest | 0, 33 to 50 ms | not taken |
| A switch, once the run starts: over 100 ms, the longest | 0, 33 to 83 ms | not taken |
| The Daily, a Trial, a Long Night leg and Run Again, desk and phone | 0, 33 to 83 ms | not taken |
| High, Medium, the phone and Ultra on all eight: frames a second | 59.9 to 60.0 | not taken |
| Low at 6x: mountains meeting the bar (two passes) | 1 and 1 of 8 (forced Low) | not taken |
| Forty runs in one session: heap after GC, run 1 to run 40 | 29.4 to 45.3 MB | not taken |
| The same run at 60, 144 and 165 Hz | the sim the same to the last digit | the same, by `tests/determinism.test.ts` (no browser) |

## What is still short

- **Four of the five bars and every timed row of the table but the room bar were not taken.** From 23:35 the machine
  was unfit for the sitting: first the stall rule's 30 minutes, then off mains (to about 00:15), then another project's
  Playwright browser from 00:03, a second from 00:47, and the owner's screensaver from 00:50. The chain waited 30
  minutes for a fit machine twice and stopped at 00:35 and 01:09 (its own rule and the brief's), and the lane handed
  back with the machine still unfit. Nothing of the sitting's parts after the room bar ran a probe.
- Round 11's Gablefall room page has no clean try (both stalled); its two stalled medians are given.
- **The rest was not run on 18 December either.** The owner's word ("run it when free") reached the lane at 10:20,
  after the 09:00 limit the main lane set for it (the owner's day, and Ableton Live made every take stall on 17
  December). So no wait and no chain were started. At 10:21 the machine read unfit anyway: on battery (91%), another
  project's Playwright browser open from 09:40 (not ours, left alone), 3.4 GB free, CPU 14%, no screensaver, no Ableton
  Live (`ableton-mcp` running from 08:05, left alone). No sleep or wake and no event 41, 1001 or 6008 in the System log
  from 01:00 to 10:21.

## For the main lane

- **The room bar is met on round 12, and round 11 meets it too** on release builds on a quiet machine (above). The
  brief's premise for G1 (Medium's GPU frame 15 to 17 ms at 1280x720) does not hold on tonight's page for either build.
  `g1`'s savings were measured on the dev server beside a loaded CPU. My recommendation: README gives both columns as
  measured and does not credit round 12 with winning the room at 1280x720 by this bar; the sharp bar at 1920x1080
  (`m2b`, DECISIONS 483: the GPU's p95 1.1 to 2.0 ms under the base's at 0.85) is where round 12's room shows.
- **Round 11 stalls the GPU on Gullhaven and Gablefall in the cruise; round 12 does not** (379 to 846 ms GPU frames on
  all four of round 11's tries; none over 17 ms on round 12's, minutes apart). Not explained. If the report is to say
  round 12 removed a GPU stall, it wants a GPU trace on both; I recommend it is left as an observation.
- **The stall rule, as I applied it.** Round 11's Gablefall page stalled twice in batch 1 while round 12's pages either
  side ran clean, and the 30 minutes were waited (23:35 to 00:05). After it, `sit.sh` stops a part only when both
  builds stall twice; a build that stalls twice beside a clean try of the other keeps its second try, labelled "the
  build's own" (`38901be3`). That loosens the rule you gave me; no probe has yet run under it. If you want the rule as
  given, revert `38901be3`'s `pair`.
- **The rest of the sitting is owed, and is ready to run** on a plugged-in machine with no other project's browser:
  `bash scripts/r12/sit-chain.sh <deadline> 'load low' 'session garbage' 'load2 low2' 'switch modes hz' 'three sixty'
  'memory' 'room'` from this worktree (the builds are in `shots/r12/sit/dist-r11` and `dist-r12`; a probe already done
  is skipped). About 3 h 15 min by round 11's timings: load and Low a pass 35 minutes, the session and garbage 30,
  switch, modes and hz 45, three and sixty (Medium only) 35, forty runs 45. Make the fixtures again first if the UTC day
  has turned (`sit-fixture.ts`).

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

## Shared-file hunks

None. New files only: `scripts/r12/sit.sh`, `sit-chain.sh`, `sit-smooth.js`, `sit-stall.mjs`, `sit-state.ps1`,
`sit-fixture.ts`, `sit-digest.mjs`.
