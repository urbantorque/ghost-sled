# Round 11: the perf0 lane (milestone 0, P0: where the frames go, everywhere)

Written as I go. Other lanes and the main lane may read it at any time. The summary for the stop is at the end.

## Builds, method and the machine

- **The build.** `dist/r11-perf0`: `npx vite build --outDir dist/r11-perf0 --emptyOutDir --sourcemap hidden` at
  `round-11` 9936d40 (this branch changes nothing under `src/`). Hidden maps add `.map` files and no
  `sourceMappingURL` line, so the JavaScript is the release's (round 10's perf lane checked this byte for byte). Served
  by `vite preview` on 4920. Every figure here is from this build unless it says otherwise.
- **The probe.** `scripts/playtest/r11-matrix.js` (run by `r11-matrix.sh`, a jobs file per browser): one scenario of
  the matrix in a page of its own, the sibling of round 10's `r10-smooth.js` with the same ledger (every frame's
  interval; for a frame over 33 ms the shader compile, link and the waits on them, and the uploads inside it; the Long
  Animation Frames over 50 ms with their scripts). New in it, each frame: **the GPU's time for the whole frame** (a
  `EXT_disjoint_timer_query_webgl2` query around `App.frame`; the game makes none of its own), the frame callback's own
  time, the workers alive, the sled's metre and the scaler's scale. Workers are logged (made, ended, messages).
- **Switches are the probe's, not the game's.** The probe can hold the bot pools' and the Trial's worker jobs
  (`holdWorkers`), hold the resolution scaler at 1 (`holdScaler`: its `frame()` made a no-op from the page), and time any
  App method by its path (`timers`). Modes are reached with round 10's `?debug` switches (`m`, `mood`, `event`,
  `legend`, `mirror`, `night&legs`, `tier`) and the App's own methods from the page (`ride`, `selectMountain`,
  `openPhoto`, `watchReel`, `openGarage`). No game file changed for any of it.
- **Saves.** The dev fixtures do not load in a release build, so a probe writes the save into localStorage first:
  `mid-50`, `mid-100` and `novice-100` moved to today (`devsave.ts fixtureSaveJson`, as round 10's `r10-fixture.ts`),
  in `shots/r11/perf0/fixtures/`. A scenario with no save starts from a cleared origin (a new player).
- **The machine** (Core Ultra 5 226V, 4 P-cores and 4 LP E-cores, Arc 130V, 16 GB). On battery until 23:47
  on 30 November (BatteryStatus 1, balanced), on mains after it ("Best performance"). Shared with three other lanes, another agent's work in two other
  projects, and at times another project's Playwright end-to-end suite (`headless_shell` at 40 to 63% of the whole CPU,
  23:00 to 23:20 and 23:47 to 00:01). `shots/r11/perf0/loadlog.ps1` logs the load every few seconds (total CPU, the CPU's clock share,
  the GPU's 3D engines by process, the battery, the busiest processes) to `load.log`, and `r11-gap.mjs` puts each
  probe's average beside its figures. **Frame rates here are indicative.** Causes, counts and sizes are settled.
- Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf0/`.

## 0. Incidents on the machine (for the main lane)

- **23:00 to 23:17, 30 November:** another project's Playwright suite (`Deepest Hole`, `npm run e2e`, `headless_shell`
  at 40 to 78% of the whole CPU) ran beside every lane. My first High probe in that time read 25.6 fps with a 5.3 s
  frame; it is thrown away, and the batch was stopped.
- **23:32, 30 November: two Playwright browsers at once.** My runner took slot 1 at 23:32:19 (an atomic `mkdir`, its
  owner line written). At 23:32:26 an `r11-teach0` browser opened beside mine (`cliDaemon.js r11-teach0`, a run-code
  with a 45-minute timeout), and slot 1's owner line read `r11-teach0` four minutes later. Two browsers is what
  blue-screens this laptop, so I closed mine and stopped the batch (its first scenario's figures, `m1/desk-daily`, ran
  beside that browser and are marked so). My runners now also wait until no other lane's Playwright browser is open
  before they open one (`r11-matrix.sh` `others`), whoever the slot says holds it. **For the main lane:** a lane's take
  that overwrites an owner line, or opens without one, defeats the slot.

- **The slot's turns, 1 December.** From 00:38 my runner waited for slot 1 while it passed course0 to teach0 and back
  (00:38 to 00:56, 01:29 to 01:37, 01:43 to 01:59, 02:17 onward); at 02:26 `r11-teach0` gave it and took it again at
  once while this lane waited. My take now tries the atomic `mkdir` first (it had read the owner line first, a
  process each time on Windows, and lost every race). **For the main lane:** a turn order (a queue file) would serve the
  three lanes better than a race at half a second.

## 1. The matrix

### 1a. The 21 set-piece verbs on their mountains, desk, the picked tier (Medium), `shots/r11/perf0/m2/`

The sled put 150 m before each set piece (unhurt for the probe), the safe-line pilot through it to 20 m past. A mid-50
save. The window is the set piece (from the put to 20 m past it). **Pinecrest to Lanternfall ran while another
project's end-to-end suite held the machine at 92 to 100% CPU** (load.log); the Old Run, Gullhaven and Gablefall at 78
to 82%. The frame counts of the first five are the machine's more than the game's (section 2 names the cause of each).

| mountain | set piece (verb) | fps | p95 | over 33 / 50 / 100 | longest (cause) | GPU ms p50 / p95 | machine CPU |
|---|---|---|---|---|---|---|---|
| Pinecrest | The First Drop (rings) | 51.4 | 33 | 30 / 13 / 1 | 133 (the GPU) | 13.2 / 16.1 | 100% |
| Pinecrest | Mirror Lake (slide) | 54.3 | 33 | 15 / 5 / 0 | 67 (the GPU) | 13.9 / 17.2 | 100% |
| Pinecrest | Old Town (steps, hops) | 56.1 | 33 | 11 / 1 / 0 | 83 (idle) | 15.0 / 20.2 | 100% |
| Frostfang | collapse | 56.4 | 33 | 4 / 0 / 0 | 50 | 15.5 / 18.0 | 100% |
| Frostfang | race | 56.6 | 33 | 5 / 2 / 0 | 67 (idle) | 15.4 / 17.9 | 100% |
| Frostfang | gates | 53.2 | 33 | 24 / 6 / 1 | 117 (idle) | 17.6 / 19.9 | 100% |
| Ember | race | 55.4 | 20 | 9 / 3 / 1 | 233 (idle) | 15.3 / 17.9 | 100% |
| Ember | surge | 56.4 | 33 | 6 / 0 / 0 | 50 | 16.7 / 18.6 | 100% |
| Ember | gates | 56.3 | 33 | 3 / 1 / 0 | 67 (idle) | 16.8 / 19.1 | 100% |
| Sakura | steps | 56.5 | 33 | 8 / 2 / 0 | 50 (idle) | 14.4 / 16.8 | 100% |
| Sakura | flourish | 52.7 | 33 | 29 / 11 / 0 | 67 (idle) | 14.6 / 17.6 | 100% |
| Sakura | shatter | 56.4 | 33 | 1 / 0 / 0 | 35 | 17.3 / 19.1 | 100% |
| Lanternfall | follow | 55.3 | 33 | 14 / 6 / 0 | 67 (idle) | 14.5 / 17.0 | 92% |
| Lanternfall | kindle | 57.8 | 17 | 3 / 2 / 0 | 67 (idle) | 13.7 / 15.8 | 92% |
| Lanternfall | carry | 59.8 | 17 | 2 / 1 / 0 | 67 (idle) | 15 / 16.5 | 92% |
| the Old Run | The Bend Bells (peal) | 54.7 | 33 | 2 / 0 / 0 | 34 | 16.6 / 20.9 | about 80% |
| the Old Run | The Labyrinth (split) | 60 | 17 | 0 / 0 / 0 | 17 | 15.7 / 17.3 | about 80% |
| the Old Run | The Horseshoe (glaze) | 60 | 17 | 0 / 0 / 0 | 17 | 15.7 / 17.1 | about 80% |
| Gullhaven | beam | 60 | 17 | 0 / 0 / 0 | 17 | 16.0 / 16.9 | 78% |
| Gullhaven | soar | 60 | 17 | 0 / 0 / 0 | 17 | 15.6 / 17.2 | 78% |
| Gullhaven | stacks | 60 | 17 | 0 / 0 / 0 | 17 | 15.5 / 17.2 | 78% |
| Gablefall | chain | 60 | 17 | 0 / 0 / 0 | 33 | 13.3 / 15.2 | 82% |
| Gablefall | awnings | 60 | 17 | 0 / 0 / 0 | 17 | 12.8 / 14.7 | 82% |
| Gablefall | washing | 60 | 17 | 0 / 0 / 0 | 17 | 13.3 / 15.2 | 82% |

- **No set piece made a long frame of its own in this pass.** Of 55 frames over 50 ms in the windows (the probe's own
  puts and the 1.5 s after each left out), 35 had the page's main thread idle for most of the frame (the renderer
  waiting on the GPU process, the compositor, or a core the other project held), 12 were the GPU's own time, 4
  script (a frame callback of 40 to 60 ms that a quiet machine runs in 5: the machine again) and 2 a buffer upload
  (34 to 38 ms, a chunk of geometry). The set pieces on the three newer mountains, run with the machine at about 80%,
  made none, and none of their frames reached 34 ms.
- **What the GPU says.** On Medium at 1280x720 the GPU spends 13 to 17 ms on a median frame of a set piece: half the
  set pieces sit within 2 ms of a 60 Hz frame on the middle tier. The Old Run's first 470 m (the run's start and The
  Bend Bells) took 19 to 21 ms a frame on the GPU (10 to 18 frames a second over 21 ms) and then 14.5 to 16 ms for
  the rest of the course, with nothing else ending at that moment (the pools and the decodes were done 10 s before):
  that stretch of the Old Run is the heaviest place on Medium found so far, by the GPU. Re-run in a quieter hour.

### 1b. Screens, moods, events and switches, desk, the picked tier, `shots/r11/perf0/m3/` (light traces on)

A mid-50 save (mid-100 for the switches). Long frames named with the trace's thread time ("waiting for a core" is wall
time the page's main thread was ready but had no core: the machine's, not the game's). The probe's own puts (the
sled carried to the line) and the 1.5 s after them are left out (`r11-digest.mjs`).

| scenario | window | fps | p95 | over 33 / 50 / 100 | longest (cause) | GPU ms p50 / p95 | machine CPU |
|---|---|---|---|---|---|---|---|
| the title, 20 s | title | 59.8 | 16.8 | 0 / 0 / 0 | 33 | 14.6 / 16.6 | 100% |
| the garage, its shelves stepped through | garage | 59.6 | 16.8 | 1 / 1 / 1 | 117 (its chunk's evaluation and 3 programs on opening) | 5.5 / 5.7 | 100% |
| photo mode, the lens dragged about | photo | 59.6 | 16.8 | 1 / 1 / 0 | 67 | 15.5 / 17.3 | 100% |
| the finish and its fireworks | finish | 59.7 | 16.8 | 1 / 0 / 0 | 50 | 16.0 / 17.8 | 100% |
| the results | results | 60.0 | 16.8 | 0 / 0 / 0 | 17 | 14.9 / 17.1 | 100% |
| the highlight reel, 24 s | reel | 59.5 | 16.8 | 0 / 0 / 0 | 33 | 15.9 / 18.6 | 85% |
| Lantern Night (mood 2) | run | 58.6 | 16.8 | 2 / 0 / 0 | 50 | 15.7 / 18.7 | 76% |
| Glass Ice (mood 3) | run | 56.0 | 33.3 | 5 / 1 / 1 | 100 (waiting for a core) | **16.9 / 19.8** | 78% |
| Comet Night (mood 4) | run | 59.6 | 16.8 | 0 / 0 / 0 | 33 | 15.6 / 18.1 | 62% |
| Haunted (mood 5) | run | 58.9 | 16.8 | 2 / 0 / 0 | 34 | 15.5 / 18.4 | 63% |
| Powder (mood 6) | run | 59.8 | 16.8 | 0 / 0 / 0 | 33 | 15.3 / 17.9 | 78% |
| a blizzard on Gablefall | run | 60.0 | 16.8 | 0 / 0 / 0 | 33 | 13.3 / 16.5 | 83% |
| the yeti | event | 57.8 | 16.8 | 2 / 1 / 1 | 100 (waiting for a core) | 16.1 / 19.3 | 72% |
| the gift storm | event | 57.7 | 16.8 | 4 / 0 / 0 | 50 | 16.3 / 19.1 | 88% |
| the ghost train | event | 58.3 | 16.8 | 4 / 0 / 0 | 34 | 16.2 / 18.9 | 87% |
| Sakura's second legend | legend | 59.0 | 16.8 | 2 / 0 / 0 | 34 | 16.0 / 18.5 | 87% |
| a switch to Gablefall (from the pick, 15 s) | title | 58.8 | 16.8 | 3 / 3 / 2 | 150 (script, the new world's build) | 12.0 / 14.2 | 84% |
| a switch to the Old Run (from the pick, 15 s) | title | 53.8 | 33.3 | 10 / 7 / 2 | 183 (script) | **16 to 20 on Medium** | 93% |

- **Every screen and mood held 60 on Medium with nothing over 100 ms of the game's own**, under 62 to 100% machine
  load. The two frames of 100 ms were the page waiting for a core.
- **Medium's GPU is close to its budget.** The GPU's median frame is 15 to 17 ms in every run scenario on this desk at
  1280x720 (14.6 on the title, 5.5 in the garage), and 18 to 20 ms at the 95th percentile. Glass Ice is the heaviest
  mood (16.9 median). Under this load (section 3) that is enough for judder; on a quiet machine round 10 measured 60.
- **A switch to the Old Run still ends under Low's veil on this laptop.** The preheat did its work (the Old Run's
  world was drawn 0.3 s after the pick), but its title at Medium took 16 to 20 ms of GPU a frame, the tier controller
  read the judder (over 15% of frames over 21 ms) and stepped down to Low 7.9 s after the pick, and Low's 80 programs
  then compiled behind the veil: the title drew nothing from 8 s to past the 15 s window. A player who picks the Old
  Run and waits on the title sees its picture for 8 s, then the veil for 7 s or more. Round 10's milestone 0 saw the
  same step on this switch (`notes/r10-perf.md` 1); its sitting's switch probe rode 2.5 s after the veil, before the
  controller could judge. Gablefall's switch: 0.47 s of veil, its longest title frame
  150 ms (the new world's build), no tier change.

### 1c. The modes, desk, the picked tier (Medium), `shots/r11/perf0/m1/` (light traces on)

A mid-50 save (mid-100 for the Trial). The Daily, the Cup and the Trial picked on the title by `selectMountain` once
their rivals were in; the Long Night by `newNight` with `&debug&night&legs=3` (leg 1 ridden 30 s, carried to its line,
the beat, leg 2 ridden 30 s); The Twelve's duel is the save's next (Suki on Ember); the final is all twelve on
Lanternfall; Pinecrest's first legend and Frostfang's avalanche ridden from 150 m before they start. The machine at
60 to 71% CPU (the Daily, the first, beside a second lane's browser: section 0).

| scenario | window | fps | p95 | over 33 / 50 / 100 | longest (cause) | GPU ms p50 / p95 | the run's first frame |
|---|---|---|---|---|---|---|---|
| the Daily | run, 60 s | 57.3 | 17.1 | 36 / 7 / 4 | 433 (main thread idle; a second browser) | 12.9 / 16.4 | 117 |
| the Cup (its week's Comet Night and ghost train) | run, 40 s | 59.8 | 16.8 | 1 / 1 / 0 | 100 | 15.3 / 17.6 | 200 |
| the weekly Trial (Pinecrest, Powder) | run, 40 s | 59.9 | 16.8 | 0 / 0 / 0 | 33 | 15.4 / 17.7 | 200 |
| the Long Night, leg 1 (Frostfang) | 30 s | 58.6 | 16.8 | 3 / 0 / 0 | 34 | 15.7 / 18.4 | 250 |
| the Long Night, the beat and the carry | 9 s | 58.0 | 16.8 | 2 / 1 / 1 | 167 (leg 2's first frame: a 100 ms timer and an 81 ms frame) | 15.8 / 18.2 | |
| the Long Night, leg 2 | 30 s | 59.6 | 16.8 | 1 / 1 / 0 | 50 (waiting for a core) | 15.0 / 17.9 | |
| The Twelve, a duel (Suki, Ember) | run, 40 s | 60.0 | 16.8 | 0 / 0 / 0 | 33 | 14.6 / 17.0 | 133 |
| The Twelve, the final (twelve ghosts, Lanternfall) | run, 40 s | 60.0 | 16.8 | 0 / 0 / 0 | 33 | 15.2 / 17.5 | 150 |
| Pinecrest's first legend | legend | 56.2 | 33.3 | 1 / 0 / 0 | 50 | **17.0 / 19.4** | 133 |
| the avalanche (Frostfang) | event, 40 s | 57.2 | 16.9 | 9 / 1 / 0 | 50 | 16.3 / **20.1** | 233 |
| a blizzard (Pinecrest) | run, 35 s | 59.9 | 16.8 | 1 / 1 / 0 | 50 | 14.1 / 17.1 | 233 |
| Ember mirrored | run, 35 s | 59.8 | 16.8 | 1 / 1 / 0 | 100 | 14.4 / 16.5 | 133 |

- **Once a mode's run is going it holds 60 on Medium** with at most one frame over 50 ms in 30 to 40 s, and none over
  100 that was the game's (the Daily's four were beside another lane's browser).
- **Every mode's run starts with one frame of 117 to 250 ms**, the run's first frame (section 4), and a Long Night
  pays it again at each leg (167 ms for leg 2: the beat's timer and the new leg's first frame).
- **The heaviest moments on the GPU at Medium**: Pinecrest's first legend (17.0 ms median), the avalanche (20.1 at the
  95th percentile: its rear-view mirror draws the scene a second time), Glass Ice (16.9) and the Old Run's start
  (19 to 21). With Medium's median at 15 to 17 ms elsewhere, these are the places that judder first when the GPU is
  slowed (section 3).
- **The Daily's Ride waits for its rivals** (`rivalsComing`): on this loaded machine 56 s for the Daily's pool
  (section 3a). A player who picks the Daily in the first seconds of a session presses Ride and waits.

### 1d. The phone config (390x844, DPR 2, touch: the game picks Medium at DPR 1.5), `shots/r11/perf0/m4/` (light traces on, the machine at 33 to 52%)

| scenario | window | fps | p95 | over 33 / 50 / 100 | longest (cause) | GPU ms p50 / p95 | the run's first frame |
|---|---|---|---|---|---|---|---|
| the Daily | run, 45 s | 59.9 | 16.8 | 1 / 1 / 0 | 67 (script) | 9.7 / 15.7 | 67 |
| the Long Night, leg 1 | 25 s | 60.0 | 16.8 | 0 / 0 / 0 | 17 | 9.4 / 14.7 | 217 |
| the Long Night, the beat and the carry | 9 s | 59.0 | 16.8 | 1 / 1 / 1 | 150 (leg 2's first frame) | 9.5 / 11.7 | |
| the Long Night, leg 2 | 25 s | 60.0 | 16.9 | 0 / 0 / 0 | 33 | 9.3 / 12.0 | |
| The Twelve's final (twelve ghosts) | run, 45 s | 60.0 | 16.8 | 0 / 0 / 0 | 33 | 11.8 / 14.8 | 117 |
| a blizzard (Pinecrest) | run, 40 s | 60.0 | 16.8 | 0 / 0 / 0 | 33 | 9.8 / 13.1 | 167 |
| the avalanche (Frostfang) | event | 60.0 | 16.8 | 0 / 0 / 0 | 33 | 9.0 / 13.0 | 133 |
| the finish and the results | finish / results | 60.0 / 60.0 | 16.8 | 0 / 0 / 0 | 17 | 9.1 / 8.2 | 117 |
| the highlight reel | reel | 60.0 | 16.8 | 0 / 0 / 0 | 18 | 9.5 / 12.6 | 133 |
| the garage | garage | 59.6 | 16.8 | 2 / 2 / 0 | 83 (its opening) | 4.2 / 5.0 | |
| Gullhaven's three set pieces | beam / soar / stacks | 60.0 each | 16.8 | 0 / 0 / 0 | 18 | 10.5 to 12.5 / 12.6 to 15.6 | 83 |

- **The phone config holds 60 in every mode**, nothing over 100 ms in any window but the Long Night's leg 2's first
  frame (150 ms), and every run starts with its one long frame (67 to 217 ms; fix 1).
- **Its GPU has room the desk's lacks:** 8 to 12 ms a median frame at Medium and DPR 1.5 (0.74 million pixels against
  the desk's 0.92), against 15 to 17 on the desk at 1280x720. A real phone's GPU is several times weaker than this
  laptop's; this config tests the page's layout and touch, not a phone's GPU.

### 1e. Forced tiers, the heaviest places (`shots/r11/perf0/heavyB/`, 02:57 to 03:06, both slots held, the machine at 30 to 53%; 20 s on the title before Ride, so the first-run gap of 3f is mostly out of these)

| tier | scenario | fps | p95 | over 33 / 50 / 100 | longest | GPU ms p50 / p95 | the run's first frame |
|---|---|---|---|---|---|---|---|
| Ultra | Pinecrest | 59.0 | 16.8 | 3 / 0 / 0 | 50 | 16.1 / 19.0 | 183 |
| Ultra | the Old Run | 59.1 | 16.8 | 3 / 0 / 0 | 34 | 16.1 / 19.2 | **367** |
| Ultra | a blizzard on Pinecrest | 58.5 | 16.8 | 8 / 1 / 0 | 67 | 16.0 / 19.2 | 200 |
| High | Gullhaven | 60.0 | 16.8 | 0 / 0 / 0 | 18 | 15.8 / 17.8 | 100 |
| Medium | Gullhaven | 59.9 | 16.8 | 0 / 0 / 0 | 33 | 15.4 / 18.0 | 67 |
| Low | Gullhaven | 60.0 | 16.8 | 0 / 0 / 0 | 17 | **4.4** / 6.2 | 67 |

Per pass, Pinecrest once the run has settled (`ultra-pass-m0`, `high-pass-m0`): Ultra's frame 15.0 to 16.2 ms of GPU
and High's 14.9 to 16.2, the scene pass 9.9 to 11.1 on both; Ultra's AO, its 22-tap depth of field and its screen
mirror add under 1 ms here (the mirror draws only by water). **On this laptop at DPR 1 Ultra costs the GPU about what
High does**, and both what Medium does (15.4 on Gullhaven); Low is a third of it (4.4).

## 2. Every frame over 50 ms, with its cause: the causes ranked

From every probe of the desk matrix (1a to 1c), the first-frame and gap batches (`ff/`, `gap2/`), each long frame
named by `r11-digest.mjs` (the ledger's WebGL accounting, the Long Animation Frame, the GPU's time for the frame, and
where traced, the main thread's wall and thread time and the CPU samples by source function). Time lost is each
frame's time past 16.7 ms. The probe's own puts (the sled carried to a set piece or the line) are left out.

| rank | cause | frames over 50 ms (over 100) | time lost | where it fell | the fix (section 10) |
|---|---|---|---|---|---|
| 1 | **The run's start**: the click's `startRun` (the run's ground primed at once, the HUD's DOM, the field) and the first run frame's builds (the start's landmark, the ghosts' bodies) | 79 (46) in 43 probes: one of 100 to 267 ms and one or two of 50 to 100 in every run's first 0.3 s, every mode, every leg of a Long Night | 9.5 s | the run's first 3 frames, at 0 to 5 m | 1 |
| 2 | **The machine**: the page's main thread idle or waiting for a core while another process held the machine (named by the trace's thread time against wall time) | 49 + 7 | 3.8 s | anywhere; 44 of them in the set pieces' pass at 100% machine load | none in the game; the bars' method (9) |
| 3 | **The GPU**: a frame whose own GPU time ran past the vsync | 13 | 0.9 s | Pinecrest's First Drop and Mirror Lake, Lanternfall's follow, Sakura's flourish, at Medium under load | 2 (the scaler on the GPU's time) |
| 4 | **Script**: a new mountain's world built on the title after a switch (Gablefall: 2 frames of 117 and 150 ms), the night's beat (100 ms timer), single 50 to 100 ms frames on a blizzard and a mirrored run | 12 | 0.9 s | the title after a switch; the beat between legs | 1 (the leg's start), and a switch's build split over frames |
| 5 | **Buffer uploads** of a chunk's geometry (34 to 38 ms of a frame) | 2 | 0.1 s | set pieces | none needed |

**Not causes in any probe:** shader compile or link in a run (none after the warm in any of these runs), texture
uploads (never over 3 ms of a long frame), garbage collection (4 to 11 ms of a long frame at most, 8 in the run's
first), audio decodes (off the main thread; the music's 2 to 6 MB pack decodes in the run's first 15 s on other
threads).

**Outside the frame counts, and larger than any of them:**

- **High's first 10 s** (3f): 42 to 45 frames of 33 ms (single missed vsyncs, none over 50) on a first run ridden at
  once, the GPU the bound. The same on Ultra in round 10's sitting (70 to 210 in its first 15 s).
- **A switch to the Old Run** (1b): the tier stepped to Low on the title 7.9 s after the pick, then 7 s or more under
  Low's veil.
- **The Daily's Ride** (1c, 3a): it waits for the Daily's rivals (56 s on a loaded machine, 2.7 s on a quiet one).

## 3. High's first-run gap
### 3a. What runs beside a first ride: the bot pools (found on the way to the High gap)

- **The Daily's rivals take one core for 8.4 s** (node on this laptop, `generatePool` with the worker's own
  arguments: 16 budget runs, three signature riders, two fast riders of three tries each). The worker starts as the
  title is entered, so a Ride two seconds later rides its first 6 or more seconds beside it.
- **A returning save makes three in a row**: the Daily's, then the Cup's (at once when the save has ridden a Cup),
  then the Trial's (when Trials are open). That is up to about 25 s of one core from the title on.
- **Under load it is far longer.** In `m1/desk-daily` (two browsers on the machine) the Daily's pool took 56 s (3.6 to
  59.8 s), and the Daily's own Ride waited for it (`rivalsComing`): the player picks the Daily and Ride does nothing
  until its rivals exist. Then the Cup's started at 59.9 s and ran through the whole Daily run.
- **The field's replays** (the race's ten ghosts simulated whole, the long-lived replay worker, at every run's start)
  are 0.72 s of one core for ten Pinecrest records in node: small beside the pools.

### 3b. The resolution scaler on High: one step, always taken back, then locked (from the code and round 10's sitting)

- **When it steps.** `ResolutionScaler.frame` is fed on the title and in runs alike (`app.ts frame`, whenever no warm
  runs). After its 1.5 s wait and 1 s of frames it steps from 1 to 0.85 if the median frame is over 19.5 ms or more
  than 15% of frames are over 21 ms. In round 10's sitting it stepped on High on all eight but Gablefall, and on Ultra
  on all eight: 0.4 to 1.2 s into the run when Ride came 2 s after the title, and on the title (16 s before Ride) when
  the title was held 20 s. So it is "3.5 to 4 s after the title's warm ends", wherever that falls, not "4 s into the
  run".
- **Why it always comes back.** A step down is kept only if the next full window's median frame is 8% faster. On a
  60 Hz display the median frame is 16.7 ms at both scales whenever the GPU is only a little over budget (judder:
  most frames on vsync, some missing it), so no step can show a gain: it is taken back 2.5 to 3 s later, every time
  (2 changes in 15 of 16 High and Ultra probes; the Old Run's High once went to 0.72 and back).
- **Then it is off for the tier.** The take-back sets `floor = i - 1` = 0, so the scaler never steps down again until
  the tier changes. **On High and Ultra on this laptop the scaler does nothing after its first second or two**, and the
  resize it makes twice costs one 33 to 60 ms GPU frame each way (`smoke/s-ride`: 60.6 ms of GPU on the frame back
  to 1).
- **What it needs** (P1): judge the GPU's own time, not the frame interval. A timer query per frame
  (`EXT_disjoint_timer_query_webgl2`, the probe's way) gives the GPU's milliseconds directly: step down when the GPU's
  median is over about 15 ms for 2 s, keep the step when it falls by 8%, and never lock for the tier on one failed
  try. Where the extension is missing (Safari, some phones), keep today's rule but do not judge it until the run has
  settled (not in the title's first seconds, when the bot pools run; section 3a).

### 3c. Where in a run High's slow frames fall (round 10's quiet sitting, re-read)

Frames over 21 ms in each 5 s of the 45 s run, a fresh browser per probe, Ride 2 s after the title
(`shots/r10/main/sit/r10/sixty-*.json`):

| tier | Pinecrest | Frostfang | Ember | Sakura | Lanternfall | Old Run | Gullhaven | Gablefall |
|---|---|---|---|---|---|---|---|---|
| High | 31,28,84,1,0,6,12,0,0 | 30,63,34,0... | 15,14,62,0,5,0... | 21,40,41,0,0,0,0,3,4 | 25,6,82,2,0... | 91,9,0,0,14,28,28,25,1 | 17,54,29,0... | 14,5,0,0,0,0,0,1,0 |
| Ultra | 42,8,27,0,0,2,0,0,1 | 68,88,51,0... | 20,49,27,0... | 34,68,23,0,0,3,0,32,13 | 28,24,75,0,0,2,0,0,2 | 100,51,40,20,0... | 45,2,0... | 23,11,0... |
| Medium | 4,7,11,0... | 5,12,5,0... | 2,0... | 5,0... | 4,0... | 27,0... | 3,7,1,0... | 5,0... |
| phone (Medium, DPR 1.5) | 3,0... | 3,0... | 2,0... | 3,0... | 3,0... | 5,0... | 4,0... | 3,0... |

- **High's gap is the run's first 15 seconds.** After 15 s High and Ultra hold their frames on seven of eight (the Old
  Run is the exception, on its glaze). In the first 15 s, 50 to 180 frames miss a vsync on High and 70 to 210 on
  Ultra. Medium shows the same window faintly (5 to 27 frames). The phone config shows none.
- **My first two guesses for that window were wrong, and are kept here as tried:** the Daily's pool (8.4 s of a core
  in node under load; 2.7 s in the browser on a quiet machine, done before a 2 s look ends: 3f) and the package's
  shared power (three busy cores cost High's GPU 1.4%: 3e). What the window is, is in 3f and 3g.

### 3d. The CPU-load test, first try: void

`gap2/burn-high-m1` (00:20) is thrown away. A runner of mine from a queue I had stopped at 00:03 survived (the
queue's child had just started), waited for the slot under the same lane name, and at 00:20:12 took it beside the new
one: both drove the same browser session, so `m3/desk-title` and `m3/desk-garage` ran in a second page of that
browser during the burn windows. Its GPU times (15.5 to 29 ms for one paused High frame) are that second page's as much
as the machine's. `m3`'s two files from that time are overwritten by the rerun. From now on one queue at a time,
checked by process before each start.

### 3e. The CPU-load test, in a quiet pass: refuted (`gap2/burn-high-m1`, 01:17, both slots held, the machine at 21 to 44% before it)

The same test, this lane holding the browser slot and the heavy slot (no build, suite or lab beside it): a paused High
run on Frostfang, then 4 s windows beside 0, 1, 2 and 3 spinning workers, twice through.

| busy workers | GPU ms for the frame, p50 / p90 | frames over 21 ms | frame callback p50 |
|---|---|---|---|
| 0 | 15.68 / 17.34 | 0 of 483 | 4.2 to 4.6 |
| 1 | 15.86 / 17.15 | 0 of 482 | 4.1 to 4.3 |
| 2 | 15.90 / 17.34 | 0 of 481 | 4.6 to 4.7 |
| 3 | 15.90 / 17.55 | 0 of 482 | 4.5 |

- **Three cores held busy cost the GPU 1.4% (0.22 ms a frame) and not one missed vsync.** On a quiet machine the
  package's shared power does not move High's GPU time enough to matter, so a bot pool on its own core is not, by
  itself, the High gap. (The paused High frame's own GPU time is 15.7 ms, 94% of a 60 Hz frame: High has 1 ms of room
  on this laptop.)
- Section 3d's 15.5 to 29 ms swings were the second page's, not the package's.

### 3f. High's first-run gap, found (`gap2/`, 01:19 to 01:28, both slots held, the machine at 21 to 44% before each)

Frostfang on High, 45 s from a first run, the pilot without pops, two passes of five conditions in one browser
(`r11-gap.mjs`): A Ride 2 s after the title; B after 20 s; C 2 s, the bot pools held to the end; D 20 s, the pools held
until Ride (so they run in the run); E 2 s, the scaler held at 1.

| condition | fps, the run's first 10 s | fps, the rest | frames over 21 ms, first 10 s / rest | GPU ms a frame, the run's first 5 s / then | GPU ms on the title before Ride |
|---|---|---|---|---|---|
| A, Ride at 2 s | 55.5, 55.4 | 60.0, 60.0 | 45, 42 / 0, 0 | 18.8, 18.6 / 15.9 | 23.2, 22.2 |
| C, 2 s, pools held | 54.3, 56.3 | 59.9, 59.9 | 56, 37 / 2, 3 | 19.6, 18.1 / 16.0 | 19.4, 19.2 |
| B, Ride at 20 s | 58.4, 57.3 | 59.9, 59.9 | 16, 27 / 2, 3 | 16.5, 17.0 / 15.9 | 16.7, 16.3 |
| D, 20 s, pools in the run | 56.6, 55.5 | 60.0, 60.0 | 32, 45 / 0, 0 | 17.5, 18.4 / 16.0 | 16.1, 16.3 |
| E, 2 s, scaler held at 1 | 53.2 | 60.0 | 68 / 1 | 19.9 / 16.0 | 22.2 |

GPU time a second from the first frame the world drew (A: Ride at 2.7 s; B: Ride at 21.1 s):

- A: title 22.5, 23.8, 19.8; run 19.6, 17.6, 17.6, 19.4, 19.2, 15.6, 14.8, 16.7, then 15.3 to 16.5 for good.
- B: title 20.8, 23.6, 23.8, 18.3, 16.8, then 13.9 to 18.3; Ride; run 20.2, 17.4, 16.8, then 15.2 to 16.6 for good.

**What the gap is.** High's frame takes about 16 ms of GPU on this laptop at 1280x720: 1 ms of room. **For about
3 s after a page's world first draws, the same frames take 20 to 24 ms of GPU, and for about 2 s after a run
starts, 17 to 20 ms.** With Ride 2 s after the title the two overlap, so the run's first 10 s miss 42 to 45 vsyncs
(55.5 fps) and then run at exactly 60. Held 20 s on the title, only the run's own 2 s remain (16 to 27 misses, 57.3 to
58.4 fps). That is round 10's 55.7 to 56.9 against 58.3 to 58.9, and the whole of it lies in the first 10 s.

- **Not the bot pools.** On a quiet machine the Daily's pool takes 2.7 s in the browser and is done before a 2 s look
  ends (C, holding it, is no better than A). They cost frames only where they overlap a run: D, released at Ride, 32
  and 45 misses against B's 16 and 27. On a returning save the Cup's and the Trial's follow the Daily's, so they can.
- **Not the idle queue** (round 10's hold), **not shared power** (3e), **not shader compiles in a frame** (no link in
  any of these runs after the warm).
- **The scaler helps here, and then gets in the way.** It steps to 0.85 at the run's start (A, D) and takes it back
  2.4 s later, inside the warm-up; held at 1 (E) the first 10 s are worse still (68 misses, 53.2 fps).
- **What the GPU is doing in those first seconds** is a GPU-process trace's to say (the `ff` batch's
  `gpu-warm-high-*`, below): first draws of a new context (the driver turning cached programs into its own code at
  their first draw, and making each pipeline state it first meets), or the GPU's clocks ramping from the idle veil.
  Either way it is per page and per run, and it is the GPU's time, not the page's script.

### 3g. What the GPU is doing in those seconds (`ff/gpu-warm-high-*`, `ff/gpu-pass-*`: the GPU process traced; every `renderer.render` in its own timer query)

- **The GPU process's main thread is blocked, waiting on the GPU.** Through the title (both looks) and the run's first
  4 to 5 s, `CrGpuMain` is in tasks 870 to 1,010 ms of every second but runs on its core only 160 to 340 ms of it: the
  rest is `DXGISwapChainImageBacking::Present` waiting for the GPU to finish the frame before (1,139 ms of 3 s on the
  title). Once the run has settled (from about 5 s in) it is busy 420 to 640 ms a second and on its core for nearly all
  of it: the GPU keeps up. **The GPU is the bound, from the title through the run's first seconds, and only then.**
- **The scene pass is the pass that is heavier.** High on Frostfang, per frame: the scene into its 1280x720 target
  13.8 to 16.3 ms on the title's first 2 s and 13.5 to 13.8 in the run's first 5 s, then 10.1 to 12.1 for good; every
  other pass (AO, the shafts, the reconstruction, the lens, the canvas) is flat. Medium's scene pass (4x MSAA) is 13 to
  15.5 ms and its frame 15 to 18 ms, as High's (2x MSAA under the reconstruction, then 4 ms of post): **on this laptop
  at DPR 1, Medium costs the GPU about what High does**, and both sit at a 60 Hz frame.
- **The shop's sled portraits stall it on the title.** 1.2 s after the title appears the app draws every sled's
  portrait in turn (`prewarmSledPortraits`: seven jobs, the seated preview and the six sleds, each a 1280x854 render and a PNG encode); each encode reads
  its 2D canvas back on the GPU process's main thread (`RasterDecoderImpl::DoReadbackARGBImagePixelsINTERNAL`: 212 ms
  in the title's first 3 s at a 2 s look, 447 ms at a 20 s look), which holds up the WebGL commands queued behind it.
  These are the title's worst GPU seconds (21 to 24 ms a frame, T1 to T3). They stop at Ride (each job checks for the
  title), so a 2 s look carries them up to the run and a 20 s look finishes them first.
- **So the gap, in one line:** High's frame has about 1 ms of GPU room on this laptop; the title's first seconds add
  the portraits' readbacks and a scene pass 3 to 5 ms heavier, and the run's first 5 s add the start's own first draws
  (189 buffer uploads in the first run frame, the start's landmark and the field's ghosts new to the GPU) on a scene
  pass 2 to 3 ms heavier; with Ride at 2 s they overlap, and the run's first 10 s miss 42 to 45 vsyncs, then none.
  **The figure that proves it:** the same Frostfang High run, 55.4 to 55.5 fps in its first 10 s and 60.0 after
  (A), with the GPU's frame at 18.6 to 18.8 ms in its first 5 s against 15.9 after, and the GPU process waiting in
  `Present` for 70 to 80% of each of those seconds.
- **Why the scene pass is 2 to 5 ms heavier for its first seconds** is not settled here: first draws of a new
  context's programs and buffers in the driver are the likely part (it repeats per page and at the run's start, and the
  page's own work does not explain it), the start area's own scenery a smaller one (B's run, 20 s after the title,
  still has 2 s of it at the same metres).
- **What closes it (P1), in order of certainty:** (1) the sled portraits off the title, made when the garage first
  opens or on the first results (the GPU process's readbacks leave the title's first seconds); (2) the scaler judged on
  the GPU's own time (a timer query each frame where the browser has it), so High steps to 0.85 while the GPU is over
  and comes back when it is not (A against E: the scaler's 2.4 s at 0.85 saved 23 of 68 missed vsyncs even as it is);
  (3) a GPU warm behind the veil and in Ride's moment: draw the run's first view once off-screen before the veil lifts
  and before the click lands (the first draws' driver work then falls where no frame is shown).

## 4. The run's first frame

Round 10's sitting re-read first; this lane's parts in 4b.

The long frame is the second interval after the click, not the first: the click's handler runs between frames, and the
frame after it waits for it and then for its own callback. In round 10's quiet sitting (`three-*.json`, the Long
Animation Frame that holds it):

| probe | the long frame | the click's handler (`BUTTON.onclick`: ride, startRun) | the next frame's callback | style and layout |
|---|---|---|---|---|
| desk, picked tier | 117 | 72.5 | 39.2 | 5.3 |
| desk, Low | 133 | (a timer 63.8) | 80.3 | 6.0 |
| desk, Medium | 133 | 78.5 | 41.1 | 5.4 |
| desk, High | 150 | 97.2 | 48.5 | 6.6 |
| desk, Ultra | 167 | 127.1 | 41.0 | 7.0 |
| phone config, picked | 100 | 65.2 | 39.0 | 3.5 |
| phone config, Medium | 100 | 72.2 | 33.4 | 5.8 |

So about two thirds of it is the click's own work (`startRun`, 65 to 127 ms, more on the higher tiers) and a third the
first run frame's callback (33 to 48 ms). No compile, no upload of note, style and layout 4 to 7 ms. What inside
`startRun` costs is split by this lane's `ff` probes (App methods timed by path, a trace with CPU samples).

### 4b. The run's first frame in parts (`ff/`, a fresh save on Pinecrest, Ride 4 s after the title, App methods timed by path, CPU samples at 100 µs through the hidden maps)

| part (ms, inclusive) | Medium (picked) | High | Low |
|---|---|---|---|
| **the long frame** (the click's task and the first run frame's callback) | **183** | **250** | **100** |
| the click: `startRun` | 75 to 80 | 112 to 118 | 61 |
| of it: `world.beginRun` (its `terrain.prime`: the run's ground built at once) | 44 (31 to 36) | 51 to 55 (42 to 47) | 24 (16) |
| of it: `world.setGhostField` (`ghosts.setField`, its `clear` of the last field) | 8 | 28 (17) | 9 |
| of it: `ui.showHud` (the HUD's DOM, `dom.ts replay`) | 11 to 12 | 17 | 11.5 |
| of it: the director, the field, the mood, the graves | 9 | 8 | 9 |
| the first run frame: `world.frame` | 81 to 103 | 105 to 138 | 20 |
| of it: `landmarks.makeNow` (the start's landmark built the frame it is first in view; `chamfer.ts withChamfer`) | 51 | 71 (65) | small |
| of it: `ghosts.update` (each ghost's body form made the frame it first shows, `ghostBodyGeometry`) | 18 | 21 | |
| of it: the post stack's draw | 7 | 8 | 9 |
| garbage collection in the two | 8 | | |

- **Nothing in it is a compile or an upload.** It is geometry built on the frame it is first needed: the run's ground,
  the start's landmark, the ghosts' bodies, and the HUD's DOM. All of it could be made before Ride: the title stands
  at the same place the run starts, the field is known when Ride is pressed (and the title's reel already rides most
  of its riders), and the HUD's DOM does not depend on the run.
- **The fix (P1), and what it gives.** Build on the title's idle time, behind the veil or between Ride's press and
  release: prime the run's first chunks (31 to 47 ms), make the start's landmark and keep it (51 to 71), make the
  field's ghost bodies (18 to 21) and the HUD hidden (11 to 17). That takes 110 to 155 ms out, leaving about 70 ms on
  Medium and High and under 50 on Low: under the 100 ms bar on every tier. Split `startRun` so the click only marks
  the run and the next frame builds it (no frame then holds both).
- **The Long Night pays it at every leg** (167 to 250 ms, 1c), and Run Again likewise: the same parts, the same fix.

## 5. The first load, at 4x and cold

*The first load, at 4x and cold (`shots/r11/perf0/load/`, 02:54 to 02:57, both slots held, the machine at 20 to 37%)*

Round 10's `r10-smooth.js load` (a cleared cache and save each round after one warm load; Ride clicked the moment it
is in the page) and its `smooth/cold-probe.js` (a fresh browser, an in-memory profile and no GPU disk cache each
visit), in this lane's sessions; one 4x load ridden at once traced (`trace-4x`, CPU samples through the maps).

| | first frame | Ride in the page | click | **the run** | click to run |
|---|---|---|---|---|---|
| 4x, 5 rounds | 1.12 to 1.52 s | 1.07 to 1.27 s | at once | **2.99 to 3.49 s** (median 3.32) | 1.52 to 2.32 s |
| 1x, 3 rounds | 0.37 to 0.52 s | 0.36 to 0.50 s | at once | **1.12 to 1.35 s** | 0.59 to 0.80 s |
| cold, 3 fresh browsers | 2.54 to 2.74 s | 0.47 to 0.55 s | 3.1 to 4.3 s | **9.45, 10.35, 11.48 s** (load 20, 37, 26%) | |

The script before the title is 2.79 MB fetched (23 files, the entry 1.13 MB and `meshes` 0.83 MB the largest), as
round 10 left it. Round 10's quiet sitting read 2.5 s at 4x and about 9 s cold; this pass ran with the machine at 20
to 37% and reads 3.3 s and 9.5 to 11.5 s.

**Where 4x's 3.3 s goes** (the traced load, its CPU samples from the boot to the run's first frame; the trace slows it,
so read the shares, not the sums): the World's build before the first frame (`App.build` 779 ms at 4x: the rider's and
the ghost rider's geometry 242 and 125 of it), the title's first frames (`world.frame` 1,212 ms over them: the post
stack's first draws 474 with the programs' first uses, `getActiveUniform` and `getUniformLocation` 71; the title's
ground primed 166; the reel's field and its ghost bodies, `setAttractField` 111), the run's pieces mounted (121) and
`refreshTitle` (124), then the click: `startRun` (`beginRun` 111). And Ride waits for chunks: in the untraced rounds the
director, the run's UI, the verbs' and legends' worlds and the sound engine (`core`) were fetched from 2.15 to 2.51
s, a second after the click was sent: at 4x the title's first frames are long tasks, and both the click's handler (which
asks for them) and the idle queue (`later.ts`) wait behind them.

**What would cut it to 2 s at 4x** (P1): ask for everything Ride waits on as the first frame lands, not on idle and not on the
click (the director, the run's UI, the run's worlds, the sound engine), and keep the title's first frames short enough
for a click to be handled; make the title's reel field's ghost bodies and the rider's geometry once and cache them (they are built
from code each visit: 360 ms at 4x); and the run's start built before Ride (fix 1: `startRun` 111 ms at 4x of the
click's own). Each is a few hundred milliseconds at 4x; together they are the 1.3 s between 2 s and 3.3 s.

**The cold first visit** is still the snow's compile on a cold program cache (round 10, DECISIONS 424: the snow alone
7.7 to 11 s of the D3D compiler by the CPU's load): the warm ended at 9.45 to 11.48 s and Ride rode the same moment.
The lever round 10 left is the one with the gain: **draw the first title with Low's snow variant** (it compiles 2.5
times quicker, DECISIONS 424) **and swap in the full snow when its compile ends**, behind the picture rather than the
veil, so a cold first visit rides in about 4 to 5 s; it needs a blind pair for the first seconds' look.

## 6. Low, Ultra, and the spray at 144 and 165 Hz
### 6a. Low's figures by pass (round 10's sitting re-read; this lane's traced pass below)

Round 10's two Low passes on round 10's build (`shots/r10/main/sit/r10/low6x-*` and `r10-low2/`), the first 5 s
skipped, with each pass's Long Animation Frames over 50 ms summed a second (wall time, by what ran):

| mountain | pass 1 (began at 85% CPU from outside, `sit.log` 19:33) | pass 2 (6% at its start, 19:56) |
|---|---|---|
| Pinecrest | p50 16.7, p95 50.1; LoAF 174 ms a second, of it frame callbacks 114 | p50 16.8, p95 33.5; LoAF 44, callbacks 19 |
| Frostfang | p50 16.7, p95 50.1; LoAF 169, callbacks 121 | p95 33.4; LoAF 24, callbacks 10 |
| Ember | p50 33.2, p95 50; LoAF 54, callbacks 35 | p95 33.5; LoAF 21, callbacks 11 |
| Sakura to Gablefall | p95 33.4 to 33.5; LoAF 9 to 38 | p95 33.4 to 33.5; LoAF 6 to 36 |

- **The pass that missed is the pass that began under someone else's load.** The same build's frame callbacks took
  6 to 12 times longer (wall time) on Pinecrest and Frostfang in pass 1, its first two probes, than in pass 2. The
  game did the same work: a 6x throttle makes the page's main thread the bottleneck, so every core another process
  takes shows up whole in Low's frames. The variance is the machine's.
- **Long Animation Frames do not separate the two.** They are wall time too: round 10's decision to judge Low "by its
  own work (LoAF)" (426) reads the machine's load as the game's. **Thread time does**: a trace's top-level tasks carry
  both their wall time (`dur`) and the thread's CPU time (`tdur`); the difference is time the thread waited for a core.
  This lane's digest reports both for every long frame (`busy / thread`), and section 6b runs Low at 6x traced.
- **For the bar** (P4): judge Low at 6x on the frame callback's thread time and the frames together, and run each
  mountain twice interleaved in the quiet sitting, taking the better pass only if its thread time matches the other's.

### 6b. Low at 6x, traced (`late/low6x-m0-trace`, `low6x-m6-trace`, 02:01, the machine at 37 to 56%)

| mountain | fps | p50 / p95 | frames over 50 / 100 | the frame callback p50 / p95 (wall, 6x) | main-thread thread time in the frames over 50 ms |
|---|---|---|---|---|---|
| Pinecrest | 18.9 | 49.9 / 100.1 | 208 / 32 | 29.3 / 53.7 | 2.92 s of CPU in 19.5 s of those frames (15%) |
| Gullhaven | 20.5 | 50.0 / 83.4 | 191 / 11 | 28.7 / 47.2 | 2.37 s in 16.1 s (15%) |

- With the trace's own cost on a 6x-throttled page these are not the bar's figures (round 10's quiet untraced pass
  read 40 fps and a 33.5 ms p95 on both); they are here for the method. DevTools' throttle holds the page's main
  thread off its core five frames in six, so a saturated page at 6x runs at thread time = wall time / 6 (17%). These
  passes ran at 15%: 10% more wall time than the throttle alone makes, the share the machine's other work took.
- **So Low's own work at 6x is its thread time times six.** A pass whose thread-to-wall ratio falls under 1/6 by more
  than a few percent was sharing the machine, and its frame figures say so before they say anything about the game.
  The bar's probe should report the ratio beside the frames and drop a pass under 0.15.

### 6c. The snow spray at 144 and 165 Hz (from the code, `shots/r11/perf0/spray/`)

`world.ts` adds `sprayAmt * dt * 60 * 1.6` to an accumulator each frame and, once it reaches 1, emits one spray of
`min(2, acc)` and empties it; `particles.ts spray()` makes grains, puffs, plume and mist in proportion to that amount,
and each grain's speed and size grow with it. `spray.cjs` runs the same arithmetic at each rate (particles a second
before the tier's budget):

| riding | sprayAmt | 60 Hz | 144 Hz | 165 Hz | 144 against 60 |
|---|---|---|---|---|---|
| a light carve, 20 m/s | 0.4 | 305 a second, amount 1.28 a spray | 305, amount 1.07 | 305, amount 1.16 | the same |
| a drift, 26 m/s | 1.0 | 996, amount 1.6 | 996, amount 1.33 | 996, amount 1.16 | the same |
| a hard carve at speed, 36 m/s | 1.31 | 1,496 (capped at 2) | 1,568 | 1,568 | 1.05x |
| a drift at speed, 40 m/s | 1.4 | 1,608 (capped) | 1,801 | 1,801 | 1.12x |
| Honey Plume, a drift at 36 m/s | 2.0 | 1,496 (capped) | 2,394 | 2,394 | **1.60x** |

- **Two faults, not one.** Where a 60 Hz frame's share passes 2 (a hard carve or drift above about 30 m/s, and the
  Honey Plume trail nearly always), the cap throws the rest away at 60 Hz and not at 144, so a fast screen throws 5 to
  12% more spray, and 60% more with the Honey Plume. And at every speed each spray's amount is smaller at higher rates
  (1.6 at 60 Hz, 1.33 at 144, 1.16 at 165 in a drift), so each grain is slower and smaller: the plume looks thinner
  and lower on a fast screen even where the count matches.
- **The fix (P4):** emit by the second with a fixed amount a spray (accumulate grains, not amount; cap the rate a
  second, not the frame), so the count and each grain are the same at any rate. A test can hold it: the same
  particles a second and the same mean amount at 60, 144 and 165 Hz.

### 6d. Ultra (from the code and round 10's sitting; this lane's forced-tier figures in 1e)

- **What Ultra adds over High** (`postfx/tiers.ts`): GTAO with contact shadows (High: a lighter AO), 12 shaft taps (8),
  depth of field at 22 taps (8), 9 blur taps (5), a screen-space mirror (High bakes it), the reconstruction at 0.85 of
  the frame (0.7; at DPR 1 both are floored to the CSS size, so no saving on a desk), the lens's fringe at 1 (0.3) and
  a 44 m shadow reach (34). All of it is GPU work, none of it CPU.
- **Does the auto tier ever pick it where it cannot hold?** On this laptop, never: the guess is Medium (an Intel GPU),
  the climb ceiling is the guess (only a GPU named as discrete climbs, `climbCeiling`), and Ultra is only ever the
  player's pick or `?tier=ultra`. On a discrete GPU by name the controller may climb to Ultra between runs after 12 s
  of headroom, judged by the main thread's work and the frame interval; a GPU that cannot hold Ultra then rides one
  run at Ultra before the step down (waiting for the results, `inRun`) and never climbs again. So "never picked where
  it cannot hold" is true here and true elsewhere for all but one run; the GPU timer query (fix 2) would judge the
  climb on the GPU's own time and close that run too.
- **Round 10's sitting** (3c's table): Ultra's slow frames lie in the first 15 s as High's (70 to 210 of them), then
  hold on seven of eight; the Old Run's Ultra kept judder past 15 s. Ultra's 56 to 60 is High's first-run gap, larger.
- **This lane's figures** (1e): with 20 s on the title Ultra rides 58.5 to 59.1 fps (3 to 8 frames over 33 ms in 40 s),
  its GPU frame 16 ms, the same as High's at this size; what it costs over High is under 1 ms of GPU here. Ultra holds
  60 on this laptop once its first seconds are past, and the fixes for High's gap (2, 3 and 6) are Ultra's too. Its
  run's first frame is the longest of any tier (183 to 367 ms).

## 7. Memory over forty runs, and what a frame allocates
### 7a. Forty runs in one session (`late/mem-40`: a mid-50 save, each run ridden 10 s and carried to the line, the results 3 s, then a forced GC and the counts; Run Again, three switches, two Dailies picked, two Long Nights of three legs)

The whole table is in `shots/r11/perf0/late/mem-40.md`. Picked rows:

| run | how | mountain | heap after GC, MB | DOM nodes | listeners | programs | geometries | textures | p50 / p95 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | first | Ember | 27.1 | 772 | 109 | 88 | 111 | 23 | 16.7 / 16.8 |
| 6 | switch | Gablefall | 34.2 | 737 | 108 | 94 | 131 | 26 | 16.7 / 16.8 |
| 14 | Run Again | the Daily | 37.9 | 722 | 106 | 95 | 121 | 26 | 16.7 / 16.8 |
| 17 | a Night's third leg | Gablefall | 37.9 | 725 | 103 | 94 | 130 | 26 | 16.7 / 16.8 |
| 27 | Run Again | Gullhaven | 41.7 | 742 | 106 | 105 | 139 | 26 | 16.7 / 33.3 |
| 28 | the Daily (the tier then stepped to Low on its results) | the Daily | 41.6 | 723 | 106 | 109 | 126 | 26 | 16.7 / 33.3 |
| 29 | Run Again, on Low | the Daily | 42.4 | 724 | 106 | **195** | 107 | 15 | 16.7 / 33.3 |
| 34 | a Night's third leg | Gablefall | 42.6 | 726 | 103 | 199 | 117 | 15 | 16.7 / 16.8 |
| 40 | Run Again | the Daily | **45.0** | 755 | 109 | **213** | 116 | 15 | 16.7 / 16.8 |

- **Run 40 is no slower than run 1** (a 16.7 ms median, p95 16.8 on both). The DOM (722 to 788 nodes), the listeners
  (103 to 116), the geometries (104 to 139, each mountain level within itself: round 10's leak is fixed) and the scene's
  objects (209 to 279 by mountain) level.
- **The heap does not level.** After a forced GC it grows 27.1 MB to 37.9 by run 14, then on at about 0.27 MB a run to
  45.0 at run 40, through switches and nights alike: round 10's twenty runs ended in the same slope (38.7 at run 20).
  It is a steady 0.25 to 0.4 MB a run whatever the mode, which fits something kept per run (the album's sticker
  frames, the session's run records, the reel's records) more than a mountain's caches. A heap snapshot diff of run 20
  against run 40 names it (P3).
- **The programs double at a tier change and stay doubled.** The auto tier stepped Medium to Low on run 28's results
  (this laptop under load), and the program count went from 109 to 195, then 213: Low's programs were made and
  Medium's were never freed. That is GPU memory a long session keeps for a tier it will not draw again (and on a
  phone, the GPU memory it has least of). P3: free a tier's programs when it is left (three frees a program when no
  material uses it; something still does: the warm's stand-ins, the preheat's kit stand-in or `holdUnready`'s lists
  are the first places to look).

### 7b. What a run's frame allocates (`late/alloc-desk-pine`: a sampling heap profile, garbage included, 15 s of a Pinecrest run at Medium from 6 s in, one sample each 4 KB)

**About 23.5 MB a second, 390 KB a frame**, by the first game function up each stack (KB a second; the top 60 sites):

| KB a second | where | what it is | a pool's or a fix's |
|---|---|---|---|
| 1,127 | `sim/noise.ts noise2`, from `course.ground` (the landing ring, the terrain's steps) | the course's height asked for each frame | the sim is closed this round; the render side can cache `ground` per frame and place (`landing.ts update`, `terrain.ts step`) |
| 1,035 | `audio/takes.ts partialSliced` (the bell takes) | a generator's result objects, a slice of a bell's partial each step | yes: a plain loop over a resumable index, no generator |
| 1,008 + 832 | three's `setValueV3f` and `getParameters` (`setProgram`, `getProgram`) | three re-checks some programs every frame (a material or light state that changes each frame) and builds a parameters object each time | find what bumps the state each frame (the frame's local lights are the first suspect, `lights.ts beginLocalLights`) |
| 790 + 735 + 438 + 315 | `game/quality.ts`: the tier controller's and the scaler's `quantile`, `sort(ascending)` and `frame` | two sorts of a few hundred doubles each frame with a comparator (each comparison boxes a double) | yes: `Float64Array` windows sorted without a comparator, or a running median |
| 556 | `render/trailforms.ts tickRibbons` | the ribbon trail's points | yes: ring buffers |
| 509 + 266 | `render/terrain.ts step`, `snowDrift` | the chunk builds' arrays | expected, while a chunk builds |
| 468 + 438 | `render/farshadow.ts step`, `stepFine` (idle) | the far shadows' bake | expected, on idle |
| 392 | `render/rider.ts buildScarf` | the scarf's geometry rebuilt each frame | yes: write into the existing attributes |
| 318 | `render/camera.ts update` | vectors | yes |
| 291 | `render/landing.ts update` | the landing ring's ground samples | yes |
| 272 | `render/life.ts updateFigures` | | yes |
| 180 + 173 + 160 | `ghosts.update`, `nearfield.update`, `world.frame` | | yes |

- **What it costs:** a young-generation collection every second or two at this rate. Round 10 found garbage
  collection never more than 20 ms of a long frame, and this lane's traces agree (8 ms in the run's first frame, 4 to
  11 elsewhere): on this desk it is not a hitch. On a phone or Low at 6x it is CPU time the frame needs, and the bar
  says "no allocation a pool could hold".
- **P3's list, by gain:** the quality controller's sorts (2.3 MB a second, one file, no look change), the bell takes'
  generator (1.0), the scarf (0.4), the ribbons (0.6), the camera, the landing ring and the figures (0.9 together);
  then find three's per-frame program re-check (1.8).

## 8. Section 1 "Performance", line by line

- **"Met: the first frame 0.5 s at 1x"**: right (0.37 to 0.52 s here; Ride rides at 1.12 to 1.35 s at 1x: section 5).
- **"a switch's longest title frame 0.4 s"**: right for Gablefall (150 ms here, 0.47 s of veil). **Missed:** a switch
  to the Old Run on this laptop then steps the tier to Low on the title 7.9 s after the pick and stands under Low's
  veil 7 s or more while 80 programs compile (1b). The bar measures the click's frame, not the minute after it.
- **"Medium and the phone at 60 on all eight"**: right once a run is going, in every mode (1a to 1c). **Missed:**
  Medium's GPU sits at 15 to 17 ms a frame on this desk (about High's: 3g), so it has as little room as High, and its
  heaviest moments (Pinecrest's first legend, the avalanche, Glass Ice, the Old Run's start) judder on the GPU when
  anything else is drawing.
- **"Low at 6x on all eight in a quiet pass"**: right, and the variance is the machine's, not the game's (6a, 6b).
- **"memory levelling by run 12"**: half right. The DOM, the listeners, the geometries and the scene's objects level
  over forty runs, and run 40 is as fast as run 1; **the heap does not**: it grows about 0.27 MB a run to the end
  (27.1 to 45.0 MB after GC over forty runs), and **a tier change doubles the programs and keeps them** (109 to 213:
  section 7a). Round 10's twenty runs ended on the same slope.
- **Short, "Ride working within 2 s of the load at 4x: 2.5 s"**: right in kind; 3.0 to 3.5 s in this pass with the
  machine at 20 to 37%. Its parts (section 5): the World's build and the title's first frames before the click, the
  chunks Ride waits on fetched a second after the click (the click waits behind the title's long frames at 4x), and
  `startRun`.
- **Short, "the run's first frame 100 to 167 ms, on every tier"**: right, and wider: 100 ms (Low) to 250 ms (High) on a
  fresh save, 117 to 250 in every mode, at every leg of a Long Night (1c, 4b). Its parts are named (4b): the run's
  ground primed at once, the start's landmark made on the frame it shows, the field's ghost bodies, the HUD's DOM.
- **Short, "High on a first run ridden at once 57 to 58 fps; the cause is not found: not the idle queue; the
  resolution scaler steps down about 4 s into every High run and back about 3 s later"**: found (3f, 3g). The gap is
  all in the run's first 10 s (55.5 fps, then 60.0): the GPU's frame is 2 to 5 ms heavier for the first seconds after
  the world draws and after a run starts, on a frame with 1 ms of room, and the shop's portraits read back on the GPU
  process on the title. The scaler's step is "3.5 to 4 s after the title's warm ends", always taken back on a 60 Hz
  display, then locked for the tier (3b); it helps while it lasts (3f, E).
- **Short, "Ultra 56 to 60"**: it is High's first-run gap, larger; with 20 s on the title Ultra rides 58.5 to 59.1, its
  GPU frame the same 16 ms as High's here (1e, 6d). The auto tier never picks it on this laptop.
- **Short, "Low's figures vary by pass"**: the machine's (6a).
- **Short, "the snow spray asks for at most two puffs a frame, so 144 Hz throws a fuller spray"**: right where the cap
  bites (5 to 12%, 60% with the Honey Plume), and **missed:** each spray's grains are smaller and slower at higher
  rates at every speed (6c).
- **Short, "a cold first visit rides at about 9 s, a fresh browser stood under the veil at 15 s"**: right; 9.45 to
  11.48 s in this pass (the machine at 20 to 37%), still the snow's compile (section 5).
- **"Never measured"**: now measured, every one (section 1): the Daily, the Cup, the weekly Trial, a Long Night leg
  after the first, a duel and the final of The Twelve and a legend, each of the 21 set pieces, a mirrored course, every
  chaos mood and event, photo mode, the reel, the results with the finish's fireworks, the garage; the phone in 1d and
  the forced tiers in 1e.
- **What the review missed:** the bot pools (a core for 2.7 s quiet, 56 s under load, from the title on; the Daily's
  Ride waits for them: 3a); the sled portraits' readbacks on the title (3g); the scaler's lock after one try (3b); the
  Old Run's switch ending under Low's veil (1b); 23.5 MB a second of garbage in a run (7b); and that Medium costs this
  laptop's GPU about what High does at DPR 1 (3g).

## 9. The perf targets I would set

*The perf targets I would set for section 2 (and why)*

- **"No hitches in any mode": keep it, and say where the run starts.** "No frame over 100 ms from the click on Ride to
  the line, the click's own frame included, and at most 3 over 50 ms in three minutes", in every mode, at the tier the
  game picks and at each forced tier, desk and phone. Today every mode fails it by one frame (the run's first, 100 to
  250 ms) and by nothing else that is the game's; fix 1 meets it. Add: **"a Long Night's every leg, and Run Again, as
  the first run"** (they pay the same frame).
- **"The frame rate holds": judge the first 10 s on their own.** "High, Medium and the phone hold 60 fps on all eight
  on a first run ridden at once: at least 58 fps in the run's first 10 s and 59.5 after." The old wording (no gap to a
  run ridden after a wait) is right in kind, but the whole of today's gap lies in the first 10 s (55.5 against 60.0 on
  High) and a 45 s figure dilutes it 4.5 times.
- **Add a GPU budget, measured on the GPU.** "The GPU's median frame at most 14 ms (85% of 60 Hz) on the picked tier on
  this laptop, in every mode." Today Medium and High both sit at 15 to 17 ms here, which is why any first draw or
  readback costs a vsync. The probe's timer query is the measure, and the scaler (fix 2) is what holds it.
- **Ultra: the default stands** ("holds 60 here, or the auto tier never picks it here"); today the auto tier cannot
  pick it on this laptop at all (an Arc 130V is integrated by name; only a discrete GPU by name climbs, between runs).
  The figure Ultra needs is in 6d.
- **Low at 6x: judge it on its own work.** "A 30 fps median and a p95 of 50 ms or less on all eight, in a pass whose
  page thread ran at least 0.15 of wall time (the throttle's 1/6, less 10%); a pass under that is the machine's and is
  run again." Keep 45 ms as the stretch. Round 10's 45 ms on all eight met once and missed once on the same build.
- **The first load:** keep **Ride within 2 s at 4x** and **a cold first visit within 8 s** (section 5's figures say what
  each needs).
- **Steady over time:** keep forty runs level (section 7a), and make "no allocation a pool could hold" a figure: **a
  run's frame allocates under 4 MB a second** at Medium (23.5 today: 7b).
- **The same at 144 and 165 Hz:** add **"the spray's particles a second and each spray's amount the same at 60, 144 and
  165 Hz"** (a test can hold it: 6c).
- **A switch:** add **"no second veil: the title after a switch keeps its tier until the player rides"** (the Old Run,
  1b).

## 10. Fixes for milestone 2, ranked by gain

Gain is what a player feels, times how many players and how often: every run first, then every first visit, then the
cheap device, then the long session.

1. **The run's start built before Ride** (P1). Prime the run's first chunks on the title, make the start's landmark
   and keep it, make the field's ghost bodies when the field is picked, build the HUD's DOM hidden, and split
   `startRun` so the click only marks the run. *Gain:* the run's first frame from 100 to 367 ms to about 50 to 80 on
   every tier and mode, the Long Night's legs and Run Again included (110 to 155 ms of the long frame is that work:
   4b). It is the one frame over 100 ms left in every mode's run (1a to 1e), so it alone meets "no hitches".
2. **The resolution scaler judged on the GPU's own time** (P1, P4). A timer query a frame where the extension exists;
   step down when the GPU's median passes about 15.5 ms for 1 s, keep a step that brings it under, never lock for the
   tier after one failed try, and on a 60 Hz display never judge by the frame interval alone. *Gain:* High's and
   Ultra's first 10 s from 55.5 to about 59 fps (A against E already saved 23 of 68 misses in 2.4 s at 0.85), every
   GPU-bound moment on Medium (the legend, the avalanche, Glass Ice, the Old Run's start: 17 to 21 ms), and the tier
   controller's misreading of a GPU-bound title as a reason to drop a tier (fix 6). This laptop's Medium, High and
   Ultra all sit within 1 ms of a 60 Hz frame at DPR 1 (3g, 1e).
3. **A cold first visit drawn with Low's snow first** (P1). The title's first picture with Low's snow variant (2.5 times
   quicker to compile), the full snow swapped in when its compile ends, behind the picture. *Gain:* every new
   player's first visit from 9.5 to 11.5 s to about 4 to 5 s on this laptop (section 5); needs a blind pair of the first
   seconds.
4. **Ride at 4x** (P1). Ask for everything Ride waits on as the first frame lands (not on idle, not on the click);
   cache the rider's and the reel's ghost bodies' geometry (built from code each visit: 360 ms at 4x); and fix 1.
   *Gain:* 3.3 s to about 2 s at 4x (section 5).
5. **The sled portraits off the title** (P1). Make them when the garage first opens. *Gain:* 150 to 450 ms of
   readbacks on the GPU process's main thread leave the title's first seconds, where they hold up every WebGL frame
   queued behind them (3g); with 2, the rest of High's title.
6. **A switch never ends under a second veil** (P2). No tier step in the first 10 s after a switch; the tier judged on
   the GPU's time (2); the next tier down's terrain variant preheated for a mountain that has one. *Gain:* the Old
   Run's 7 s or more under Low's veil on this laptop goes (1b).
7. **A long session's memory** (P3). Free a tier's programs when it is left (109 to 213 after one step, kept: 7a), and
   find the heap's 0.27 MB a run with a snapshot diff (the album's frames and the session's records first). *Gain:*
   GPU memory on a phone, and a heap that levels.
8. **The bot pools never beside a run** (P2, P3). The Daily's, the Cup's and the Trial's pools only on the title or
   the results; a run that starts holds a pool in flight. And the Daily's Ride says it is making rivals while it waits.
   *Gain:* D against B in 3f (16 to 18 more missed vsyncs when a pool overlaps a run's first seconds); a core back on a
   4-core phone; no silent Ride.
9. **What a frame allocates** (P3). The quality controller's sorts (2.3 MB a second), the bell takes' generator (1.0),
   the scarf rebuilt each frame (0.4), the ribbons (0.6), the camera, the landing ring and the figures (0.9), then
   three's per-frame program re-check (1.8). *Gain:* 23.5 MB a second to under 4; GC time on phones and Low.
10. **A GPU warm behind the veil and in Ride's moment** (P1). Draw the run's first view off-screen before the veil
    lifts and on Ride's press. *Gain:* the part of High's first seconds the driver's first draws make (3g), the least
    settled cause on this list: measure before and after.
11. **The spray by the second** (P4). *Gain:* the look the same at 144 and 165 Hz (6c); no frame-time gain.
12. **Low's bar judged by thread time** (the method, not the game). *Gain:* a bar that measures the game (6a, 6b).

## What the main lane must decide (with my recommendation)

1. **The run's start built before Ride** (fix 1): the one change that meets "no frame over 100 ms in any mode" on its
   own. *Recommend:* yes, first in P1, with a test that holds `startRun` and the first run frame under 50 ms of script
   at 1x on the desk (the App methods timed as this lane's `timers` do).
2. **The scaler judged on the GPU's own time** (fix 2), with a timer query each frame where the browser has the
   extension. *Recommend:* yes; it is the one fix that holds High and Medium at 60 on a GPU with 1 ms of room, and it
   removes the lock after one try. Fall back to today's rule (not judged in the title's first seconds) without it.
3. **The sled portraits off the title** (fix 3). *Recommend:* yes, made when the garage first opens; the garage already
   waits on its own chunk, so a portrait there costs nothing a player sees.
4. **The bot pools never beside a run** (fix 5). *Recommend:* yes, and the Daily's Ride says it is making rivals while
   it waits, instead of not answering.
5. **The tier controller after a switch** (fix 4). *Recommend:* no tier step in the first 10 s after a switch, and the
   tier judged on the GPU's time (2); the Old Run's second veil goes.
6. **The targets** (section 9). *Recommend:* count the run's first frame in "no hitches", judge the first 10 s on their
   own for 60 fps, add a GPU budget of 14 ms on the picked tier, judge Low by its own thread time, and add an
   allocation rate and the spray's equality at 144 Hz.
7. **The slot's turns** (section 0). *Recommend:* a turn order for the three lanes (a queue file in the slot's
   folder), not a race.

## The release from this branch

Nothing a player gets has changed: `git diff 9936d40 --stat -- src tests vite.config.ts index.html public
package.json` is empty. The branch adds only these notes and scripts under `scripts/playtest/` (`r11-matrix.js` and
`.sh`, `r11-load.sh`, `r11-digest.mjs`, `r11-causes.mjs`, `r11-gap.mjs`, `r11-burn.mjs`, `r11-ff.mjs`,
`r11-samples.mjs`, `r11-passes.mjs`, `r11-gputrace.mjs`, `r11-alloc.mjs`), none of which ships. Every switch the probes
used is the probe's (in the page, from outside) or round 10's existing `?debug` switches; no debug switch was added to
the game. A release built from `r11-perf0` is `round-11` at 9936d40 byte for byte. I touched nothing under `src/` or
`tests/`, so the full suite was not needed (the lane rules); `npx tsc --noEmit -p .` was clean at the first commit.

## Still short (what this lane did not settle)

- **Frame rates are indicative.** The machine was shared throughout: three lanes, another agent's work, another
  project's end-to-end suite at 100% CPU for two stretches, Windows Defender at 5 to 20%. Every probe carries its
  machine load (`load.log`). Causes, counts and parts are settled; the bars' figures are the main lane's quiet sitting.
- **Why the scene pass is 2 to 5 ms heavier on the GPU for its first seconds** (3g): the driver's first draws are the
  likely part, not proved. A GPU warm (fix 10) measured before and after would prove or drop it.
- **What grows the heap 0.27 MB a run** (7a): named by suspicion (the album's frames, the session's records), not by a
  snapshot diff.
- **Why three re-checks some programs every frame** (7b): the frame's local lights are the first suspect, not proved.
- **The set pieces' first pass** (1a, Pinecrest to Lanternfall) ran beside another project's suite at 92 to 100% CPU;
  their frame counts are the machine's. Their GPU times (13 to 17.6 ms at Medium) stand; a quiet re-run would give
  their counts.
- **The Old Run's switch** (1b) ran at 93% machine load; whether the tier step to Low happens on a quiet machine was not
  re-run (round 10's milestone 0 saw it, its sitting did not look).
- **No real phone, no real 144 Hz screen, no CrazyGames iframe.** The phone config is a phone-sized window on this
  laptop's GPU; 144 Hz is worked from the code (6c).
- **Not run:** a fresh browser per probe for the matrix (one browser a batch, a fresh page each scenario; the gap
  batch's fresh-browser runs were stopped under the outside load and the quiet pass ran in one browser, so round 10's
  larger 45 s gap, 55.7 to 56.9 fps, likely includes a fresh GPU process's own first seconds too).

## Summary for the stop

- **The matrix** (1a to 1e): every mode, the 21 set-piece verbs, every chaos mood and event, mirrored, photo, the reel,
  the results and their fireworks, the garage, the Daily, the Cup, the Trial, a Long Night's carry, The Twelve's duel and
  final, a legend, on the desk at the picked tier (Medium), the phone config, and Ultra, High, Medium and Low at the
  heaviest places. **Once a run is going every one holds 60 with nothing over 100 ms of the game's own.** Every run in
  every mode starts with one frame of 67 to 367 ms (Low the least, Ultra the most), a Long Night at every leg.
- **The causes ranked** (2): the run's start (79 frames over 50 ms in 43 probes, 9.5 s lost), then the machine's other
  load, then the GPU at Medium's heaviest moments, then a switch's world build. No shader compile, upload, decode or
  GC made a long frame.
- **High's first-run gap, found** (3f, 3g): High's frame has 1 ms of GPU room on this laptop; for about 3 s after the
  world first draws (with the shop's sled portraits read back on the GPU process on the title) and 2 s after a run
  starts, the scene pass is 2 to 5 ms heavier and the GPU process waits in `Present`. Ride at 2 s overlaps the two:
  **55.4 to 55.5 fps in the run's first 10 s, 60.0 after, the GPU's frame 18.6 to 18.8 ms against 15.9.** Not the bot
  pools (done in 2.7 s on a quiet machine), not the idle queue, not shared power (3 busy cores cost 1.4%).
- **The run's first frame in parts** (4b): the run's ground primed at once (31 to 47 ms), the start's landmark made
  on the frame it shows (51 to 71), the ghosts' bodies (18 to 21), the HUD's DOM (11 to 17), the last field's clear
  (17 on High). 110 to 155 ms of it can be built before Ride.
- **The first load** (5): 3.0 to 3.5 s at 4x (the World's build, the title's first frames, chunks Ride waits on fetched
  a second after the click, `startRun`); cold 9.5 to 11.5 s (the snow's compile).
- **Low, Ultra, the spray** (6): Low's pass-to-pass variance is the machine's (judge it by thread time); Ultra costs the
  GPU what High does here and rides 58.5 to 59.1 once past its first seconds, never picked by the auto tier here; the
  spray is fuller (5 to 60%) and finer at 144 Hz.
- **Memory** (7): run 40 as fast as run 1, the DOM and geometries level; the heap grows 0.27 MB a run to run 40; a
  tier change doubles the programs and keeps them; a run's frame allocates 23.5 MB a second.
- **Fixes, ranked** (10): the run's start built before Ride; the scaler judged on the GPU's time; a cold first visit
  drawn with Low's snow first; Ride at 4x; the portraits off the title; no second veil after a switch; a tier's
  programs freed; the pools never beside a run; the allocations; a GPU warm; the spray; Low's bar by thread time.
- **Targets** (9): count the run's first frame, judge the first 10 s on their own, a 14 ms GPU budget on the picked
  tier, Low by its own work, an allocation rate, the spray's equality at 144 Hz, no second veil.
