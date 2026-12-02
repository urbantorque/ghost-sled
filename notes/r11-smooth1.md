# Round 11: the smooth1 lane (wave A: milestone 2's P1 and P4)

Written as I go. The run's start, the scaler, the first load, the switch, the pools, the spray. DECISIONS 435 orders the
work; `notes/r11-perf.md` (perf0) is the spec. The summary for the main lane is at the end.

## Method

- **Builds.** The base is `round-11` at b42ecab, built once before any change (`dist/r11-smooth1-base`); this branch is
  built into `dist/r11-smooth1` before each batch. Both with `npx vite build --sourcemap hidden` (hidden maps add `.map`
  files only: the JavaScript is the release's). One `vite preview --outDir dist` on 4920 serves both, each by its path,
  so every batch runs the two side by side in one browser, interleaved.
- **Probes.** perf0's `r11-matrix.js` (every frame's interval, the GPU's time for the frame, the frame callback's,
  methods timed by path) through `scripts/playtest/r11-smooth1-batch.sh`, which takes the browser slot (every half
  second), waits until no other lane's browser is open, takes the heavy slot, and gives both back. `r11-ff.mjs` reads a
  run's first frames, `r11-gap.mjs` the first-run gap in 5 s buckets. The first load by `r11-smooth1-load.sh` (round
  10's `cold-probe.js`, a fresh browser each, and `r10-smooth.js load` at 4x). The stills by `r11-smooth1-stills.js`.
- **The GPU's time is now the game's own.** This branch times its own frames (`src/render/gputimer.ts`, for the
  scaler), and WebGL's timer queries cannot nest, so `r11-matrix.js` now reads the game's results when it has them
  instead of opening its own query around the frame (the same span: the whole `App.frame`). The base keeps the probe's.
- **The machine** was shared with three other lanes throughout. Frame rates are indicative; causes and counts are
  settled. Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/smooth1/`.

## Incidents (for the main lane)

- **Two browsers, 1 December 04:28.** This lane held slot 1 from 04:24:17 (its batch's owner line written, both slots
  held). At 04:28:36 an `r11-course1` Playwright browser opened beside it (its `cliDaemon` with a chrome child, slot 1's
  owner line still `r11-smooth1`). I stopped my batch and closed my browser at 04:30, so the machine had one again. The
  probes from 04:28 to 04:30 (`gap2/m-high-A2`: 36.5 fps, the GPU 30 to 37 ms a frame even at 0.6) are thrown away. My
  scripts now wait until no other lane's browser is open before they open one, whatever the slot says.
- **My own fault, 04:20 to 04:23:** my first wrapper took the heavy slot before the browser slot and held it while
  another lane had the browser. Stopped and rewritten: browser slot first, then heavy.

## 1. The run's start built before Ride (P1)

Three parts.

- **Made ahead.** The run's ground (`terrain.ts prepareStart`: chunks -2 to 4, a row at a time, 1.5 ms of a title or
  results frame) and the start's set pieces (`landmarks.ts prepareStart`: every site the first run frame would make
  there and then, queued for idle time and pinned so the title's far-off view never drops them) are made while the title
  and the results stand elsewhere on the course. The terrain also keeps the start's chunks when a run's view leaves them,
  so Run Again on the same mountain finds them built.
- **A start in three frames.** A run asked for (Ride, Run Again, a night's next leg, after an ad) starts on the next
  frame's callback, which draws nothing (`app.ts startNext`); the field's ghost bodies are made on the frame after,
  which draws nothing either (`ghosts.ts makeBodies`, not on each ghost's first pose in the first picture); the run's
  first picture is the third. The click's own work and the run's first frame were one frame.
- **Nothing a player sees changes** but the title's picture held for one or two frames under the HUD as it comes in.

**Before and after** (`shots/r11/smooth1/ff1/`, a fresh save on Pinecrest, Ride 4 s after the title, two passes each,
interleaved; frame intervals, with the start and the first picture as two frames, before the bodies had a frame of
their own):

| tier | base: the long frame | this branch: start + first picture |
|---|---|---|
| Medium (picked) | 133, 150 ms | 50 + 33, 50 + 50 |
| High | 117, 133 | 50 + 50, 50 + 50 |
| Low | 67, 150 | 50 + 33, 33 + 50 |

What was left in them (Medium): the start frame `startRun` 48 ms (the field's bodies 18, the HUD 8, `beginRun` 8, the
field 5, the midground 4); the first picture 34 ms (`world.frame` 20, the post 6, the ground's streaming 4). The bodies
now have their own frame. The modes (a night's legs, Ultra on the Old Run, a moody run): section 1b below.

### 1b. Every mode's start (`shots/r11/smooth1/ff2/`, base and branch interleaved; every frame over 45 ms from the click)

| scenario | base | this branch |
|---|---|---|
| Lantern Night as a first run (Medium, Pinecrest) | 217 ms (`setPieces.update` 58 in it: the start's landmark remade in the mood's light) | 83, 50, 67, 50 (the start; the bodies; the first picture) |
| Ultra, the Old Run | 167, then 350 (`post.render` 298: the first draws) | 50, 50, 67 |
| a Long Night's first leg (mid-50) | 250, and 1.1 s of its run with no picture (a compile in the run) | 83, 83, 50, and none in the run |
| a Long Night's second leg | 167, and 3.5 s of its run with no picture | 50, 50, 33, and none in the run |
| the garage, its shelves stepped through, portraits drawn there | | 59.5 fps, one frame of 100 ms (its opening), no console line |

- **A run with no picture** is teach0's frozen picture: the probe counts every tenth of a second the world draws nothing
  in a run (`warmInRun`). The base's night: 11 (1.1 s at leg 1, 3.5 s at leg 2, on a warm browser cache); this branch's:
  0. Each leg's mountain is now compiled under the beat (section 6).
- **What is left.** The first leg's start frame (83 ms: `startRun` 78, the ground primed 32) was the ground of a
  mountain set at the click; the start is now also made behind the veil (c5c398b), not measured in this batch.

## 9. The spray by the second (P4)

`world.ts` added `rate * dt * 60 * 1.6` to an accumulator each frame and threw `min(2, acc)` once it reached 1. The
accumulator now steps on a 60 Hz clock of its own (`src/render/sprayclock.ts`): a 60 Hz frame is one step (its jitter
of a millisecond either way included), a 144 Hz frame one about every 2.4 frames, a 30 Hz frame two, at most three a
frame. `tests/sprayclock.test.ts` holds it: at 60 Hz exactly what round 10 threw, frame for frame; at 144 and 165 Hz
the same sprays a second (within one in 20 s) and the same mean amount, for a light carve, a drift, a hard carve and a
drift at speed, and the Honey Plume. Nothing a 60 Hz player sees changes.

## 3. The sled portraits off the title (P1)

Drawn when the garage first opens (`openGarage`, one at a time while it stays open), not 1.2 s after the title. A
portrait asked for before its turn is drawn on demand, as before (`menus.ts sledPic`).

## 2. The resolution scaler judged on the GPU's own time (P1)

- **The GPU's time.** `src/render/gputimer.ts`: one `EXT_disjoint_timer_query_webgl2` query around each whole frame
  (`app.ts frame`), read back a frame or two later, never waited on; a disjoint drops what is in flight; a frame whose
  query cannot open (one already open, eight in flight, a lost context) goes untimed. Where the browser has no timer
  (Safari, some phones) the scaler judges by the frames as before.
- **The rule, by the GPU** (`quality.ts ResolutionScaler`): a step down when the GPU's median frame over the last second
  passes 16.4 ms or 30% of its frames pass 17.5; each step measured by the first full second after it (the GPU's frame
  at one scale against the other); a step down that saved under 3% is taken back and the scaler goes no deeper for 30
  s; the way back up is judged by what the last step between the two scales measured, while that is under 30 s old,
  and with none as fresh the scale above is tried, a try that fails waiting twice as long for the next (2 s up to 120).
  Nothing locks for the tier any more (round 10 locked after one try). A new place's first draws are not judged: the
  scaler waits 2 s after a compile behind the veil ends.
- **The tier controller beside it.** Frames that run long while the main thread's work is under 60% of them are the
  scaler's while it has room; the tier steps down only once it has none, or for frames the main thread holds. No step
  for 10 s after a switch, and none taken on the title after a switch until the player rides (it waits for the results,
  as a step in a run does). A step up asks the GPU's 90th percentile under 10 ms too, where it is timed.
- **Why the measured way back.** How much of the GPU's frame the pixels hold changes by the place. On Frostfang at High
  the first 400 m cost 22 to 27 ms at 1 and 10 to 15 at 0.6 (pixels), and the kilometre after it 16 ms at 0.72 and at 1
  alike (`gap2/m-high-A1` against `b-high-A1`): with a fixed share of the frame by the pixels, the scaler stayed at 0.72
  there for half a minute for nothing.

**Before and after** (`final1/`: Frostfang, Ride 2 s after the title, 45 s on the safe line; two passes each, interleaved,
the base and this branch at c5c398b; the first 10 s of the run and the rest apart):

| tier | base: first 10 s / after | this branch: first 10 s / after | frames over 100 ms in the run |
|---|---|---|---|
| High | 40.8, 41.2 fps (188, 183 frames over 21 ms) / 57.5, 57.5 | 55.7, 55.8 (28, 29) / 59.1, 59.2 | base 0, 0; branch 1, 2 |
| Medium (picked) | 57.6, 56.0 (23, 36) / 60.0, 59.4 | 59.6, 60.0 (3, 0) / 59.7, 59.7 | 0 on both |
| Ultra, the Old Run (`ff2/`, 8 s) | 33.2 fps, its GPU 31 ms a frame | 59.6, its GPU 15.9 | |

- **High's first 10 s: short of 58** (55.7), against 41 on the base in this hour (perf0 read 55.5 in a quieter one).
  The misses that are left fall in the first 5 s, before and between the scaler's first steps, and at its steps: each
  step resized the canvas, and on a GPU-bound High frame that took one frame of 83 to 117 ms (three of the four steps in
  `m-high-A1`; on Medium 16 to 33). That is the frame over 100 ms in the run. Fixed since (9b200a3: the scaler sizes the
  scene's pixels inside the post stack and the canvas keeps its size) and the descent made quicker (e9db293: two scales
  at once past 1.3 times the budget); measured in `resize2/`.
- **After the first 10 s: 59.1 against 59.5.** In c5c398b a ratio measured in the heavy stretch held High at 0.6 from 4
  s to 35 s, where the base at 1 cost 16 ms of GPU and missed nothing: kept 8 s now, not 30 (15805c2).
- **What a step costs** (`trace4x/m-resize-*`: the scaler held, its scale stepped from the page every 1.7 s through a
  High and a Medium run on Frostfang): `renderer.setSize` (the canvas's drawing buffer) took 32 to 65 ms of the main
  thread on High, whose GPU is the bound there, and 2 to 27 ms on Medium; the post stack's own resize under 1 ms. I tried
  scaling only the scene's targets inside the post stack, the canvas kept (9b200a3): a step then took 0.3 ms, but on High
  it saved the GPU almost nothing (`resize2/m-resize-high`: 20 to 28 ms at 0.85 and 0.72 as at 1, against 9 to 12 ms saved
  by the canvas's own resize in the same stretch; the run's first 10 s fell to 49.7 fps). High's frame here is in the
  passes drawn at the frame's size as much as in its scene. Reverted (9e9d069). A scaler step on High therefore costs a
  frame of up to about 100 ms of the main thread; fewer steps is what this branch does about it (two at once when far
  over, a way back judged on 8 s of evidence). **Still short:** a step that resizes nothing the GPU process must wait on
  (the post stack drawn into a target of the scaled size and blitted to the canvas, a pass of its own): wave B.
- **The look.** This branch spends more of a run under the full scale than the base did (the base stepped once and
  locked). The blind pairs of the scales against the full frame are in section "Blind pairs".

## 6. No second veil after a switch (P2)

- **On the title.** No tier step is judged on a switch's first 10 s (`TierController.hold`), the scaler takes GPU-bound
  frames first (section 2), and a step the frames still call for after a switch waits until the player rides and is
  taken at that run's results (`app.ts switchHeld`): the title after a switch keeps its tier, so it never stands under
  a second veil while a lower tier compiles.
- **Run Again onto another mountain, and every leg of a Long Night.** teach0's frozen picture (15.8 s on the Old Run's
  first ride after a Daily) was a compile in the run: Run Again had followed the results to another mountain, and
  `startRun`'s `setCourse` compiled it while the run rode (the world draws nothing while it compiles). Now the next
  run's mountain is set ahead and compiled behind the results card, the night's beat or the title (`app.ts
  prepareCourse`, `startWhenReady`): Run Again onto the results' next rung or the Daily, a night's next leg (set as its
  beat starts), a night's first leg (Ride into a Long Night, Run Again into a new night). The picture holds meanwhile
  (`frameRun` draws nothing while the world's course is not the run's, and `world.prepareAhead` makes that run's start).
  A start that waited goes ahead only from where it was asked: Home meanwhile starts nothing.

**Before and after, the switch to the Old Run** (`final1/*-sw-oldrun*`: a mid-100 save on Pinecrest's title at the picked
tier, Medium, the Old Run picked 3 s in, 20 s watched): the base held Medium once and once stepped to Low 6.9 s after the
pick and drew nothing for 6.2 s of the 20 (the second veil); this branch held Medium both times, drew nothing for 0.3 s
(the travel), and its scaler took the Old Run's heavy title (0.72 to 1 as it moved).

## 7. A tier's programs freed when it is left (P3)

three keeps every program a material has drawn with until the material is disposed, so a tier change doubled the
programs and kept them (perf0: 109, then 195 and 213 over forty runs). `world.ts setQuality` now disposes each scene
material as it marks it for the new tier: three lets go of every program only the old tier held, and the new tier's
warm makes each afresh behind the veil or the results card (what both tiers share comes back from the browser's program
cache). Only scene materials: the post stack's own passes and three's shadow-map materials keep theirs.

**Before and after** (`final1/*-tier`: the title on Pinecrest at Medium, the tier forced to Low, then back to Medium
9.5 s later; `renderer.info.programs` before, 9 s after the first change and 10.5 s after the second): base 83, 147,
150; this branch 84, 88, 85. Four runs in one session with a switch and a Run Again onto the Daily (`final1/*-runs`):
the base's tier stepped Medium to Low at the third run's results and its programs went 89 to 158; this branch's tier
held Medium (its scaler took the frames) and its programs stayed 86 to 92. The heap, the DOM and the listeners match.

- **The cost, and its fix.** Letting the programs go asked the driver, for each, whether it had finished linking
  (`gldeletes.ts`, two round trips to the GPU process each): the tier change's task took 126 to 160 ms (`final1/m-tier`,
  frames of 167 and 183 ms under the veil). Programs three has found linked are now marked as a warm ends and deleted
  straight away (`markLinked`, 7aa48c9): the same change's task 42 ms, no frame over 100, the programs 80, 83, 81
  (`resize2/m-tier2`).

## 8. The bot pools never beside a run, and the Daily's wait said (P2, P3)

- **Held.** The Daily's, the Cup's and the Trial's riders run in short-lived workers (`game/ghosts.ts botJob`). They
  run on the title and the results only (`holdJobs`, set each frame): a run that starts ends a job in flight (its worker
  terminated, the job kept), and the next title or results begins it again from the top. A job has no point to pause
  at, so one stopped is begun again; it makes the same riders however often it is begun. Seen in the probes: the base's
  Daily, Cup and Trial pools ran 1.8, 5.7 and 9.7 s into its runs; this branch's ended as each run started.
- **Said.** A link's Daily or Cup whose rivals are still being made shows "Making your rivals…" in Ride's reason line
  (Ride waits, as before; its name for a reader adds "Your rivals are being made."). The deck holds both
  (`deck/title.ts title.ride.making`, `title.ride.makingAria`).

## 4. A cold first visit draws a lite snow first (P1)

- **How.** On a save's first visit (`runs === 0`) the World is made with `liteSnow` (`world.ts`): every snow material
  carries `SNOW_LITE` (`materials.ts`: Low's work compiled out as Low's is, `uSnowFx` 0, and no poster, which the other
  tiers never draw), so the compile behind the veil waits on the lite program. Once the veil is off the full snow is
  compiled behind the picture (`terrain.ts fullStandIn`, its own material: three keeps one program for both), given its
  first use on a frame of its own, and put in at the picture's next cut (`world.cut`: a run's start, the title's loop
  and its first hero, a switch, the reel), never in front of the player. Low has its own snow and never takes it; the
  title's preheat of the Old Run's and Gablefall's snow waits until it is in (one big compile at a time).
- **Not Low's snow as the brief words it.** Low's own (`SNOW_LOW`) turns the poster on, which flattens the snow's light
  into Low's painted steps: on Medium that is a look no other tier has. The lite snow is Low's work without the poster.

**The cold first visit, before and after** (`shots/r11/smooth1/load1/cold-*`, a fresh browser each, an in-memory profile
and no GPU disk cache, Ride clicked the moment it is in the page; base and branch in turn, the machine at 19 to 34%):

| | the first frame | Ride in the page | the compile done | **the run** |
|---|---|---|---|---|
| base | 2.45, 2.93, 2.26 s | 0.51, 0.56, 0.50 | 10.06, 10.31, 9.59 | **10.06, 10.31, 9.59 s** |
| this branch | 2.49, 2.90, 2.10 | 0.47, 0.51, 0.45 | 7.84, 7.75, 7.74 | **7.89, 7.86, 7.79 s** |

Under 8 s on all three, by a tenth. No console line on any. One of the three (`cold-m-1`) had a frame of 667 ms 0.9 s
into its run (none in the other two, none on the base): the full snow's compile had begun as the veil lifted, beside
the run, and a program the run first drew linked behind it, I believe (no program wait was caught on the page). The
full snow now waits for the title or the results (18b8c68); the run's first frames on a cold visit (117 to 150 ms
here: nothing of the start was made, the Ride came under the veil) are now made behind the veil too (c5c398b). Both
are measured again in the last batch.

## 5. Ride at 4x (P1)

- **Asked for as the first frame lands.** The director, the run's worlds and the run's UI, which a Ride waits for, are
  asked for two frames after the first (`app.ts start`), not on idle time: at 4x they were fetched from 2.6 s, a second
  after the click; now from 1.4 s (`load1/load4x-*`, the resources' start times).
- **Before and after** (`r10-smooth.js load`, a cleared cache and save each round, Ride clicked the moment it is in the
  page, the run when the phase is the run's; six rounds each, two browsers each, interleaved): base 2.82 to 3.62 s
  (median 3.23), this branch 2.40 to 3.25 (median 2.93). **Short of 2 s.** The click to the run is 1.2 to 2.1 s on this
  branch; what it waits on at 4x is traced in the last batch (`trace4x/`).
- **Not done:** the rider's and the ghosts' geometry cached between visits. The bar is a first visit (the probe clears
  every cache and the save each round), which a cache cannot help.
- **Where the rest goes** (`trace4x/`, one traced first load at 4x each, Ride clicked the moment it is in the page; the
  trace slows both): the click lands while the boot's compile behind the veil still runs (this branch: Ride in 2.92 s,
  the click 4.16, the compile done 4.58, `startRun` 5.02; the base: 2.34, 3.31, 3.70, 4.33), and Ride waits for it.
  That compile waits, by round 10's design, for the run's pieces (`runpieces`, asked for two frames after the first,
  fetched, built and compiled in the pass they land in) and for the view's ground, and at 4x every step of it is the
  main thread's: the title's frames meanwhile are long (`world.frame` 4.5 s summed over the trace, the post stack's
  first draws 2.7 of it). The run's chunks now arrive a second earlier; what holds Ride is the compile's own passes.
  **What I would try next** (not done, wave B): let the boot's compile end without the run's pieces and compile them
  after it, out of sight, as a switch already does (`compileLate`), so a Ride at once waits only for the title's own
  programs; and the title's first frames drawn at Low's post until the first Ride at 4x-class devices.
- **The probe's "run" lags the start at 4x.** `r10-smooth.js` reads the phase from the page, and at 4x its read waits
  behind the start's frames (the base's 0.56 s after `startRun`, this branch's 1.2 s with its three frames each a task
  of 80 to 200 ms there). The start itself came 0.4 to 0.9 s after the compile ended on both.

## Every hunk in a shared file (all additive, each marked "Round 11, the smooth1 lane")

- **`src/game/app.ts`:** the `GpuTimer` import; four fields beside the scaler (`gpuTimer`, `frameNo`, `wasWarming`,
  `switchHeld`); `build()` makes the World with `{ liteSnow: runs === 0 }` and the timer; `start()` asks for the
  director, the run's worlds and the run's UI two frames after the first, and no longer draws the portraits on the
  title (a comment in its place); `showMountain()` holds the tier (`hold(10)`, `switchHeld`); `openGarage()` draws the
  portraits while the garage is open; `ride()` waits for `startNext`/`againWaits`, starts through `startNext`, and
  prepares a night's first leg; the `startNext` field; `nightBetween()` prepares the next leg; `startRun()` clears
  `switchHeld` and chains the bodies' and the start pieces' frames; `runAgain()`'s guard, its night step, its new night
  and its end go through `startWhenReady(prepareCourse(...))`, with `againWaits`, `startWhenReady` and `prepareCourse`
  after it; `frame()` runs `startNext` first and times the frame on the GPU around `frameBody()`, which is the old
  frame body split out unchanged but for four lines (the tier's `inRun` with `switchHeld`, the scaler paused after a
  compile, `holdJobs`, the scaler's room and the GPU's p90 to the tier controller); `frameRun()` holds the picture
  while the world's course is set ahead (`prepareAhead`).
- **`src/render/world.ts`** (its warm, prime and `beginRun` parts are mine; the rest shared): the `SprayClock` and
  `markLinked` imports; `START_MS`; the spray's loop; the constructor's `liteSnow` option; the preheat's guard; the lite
  snow's state (`stepLiteSnow`, `dropFullSnow`, `cut`) beside `whenWarm`; `resize()` through `scenePixels()`;
  `setRenderScale()` under the post stack; `setQuality()` (the post's scale reset, the lite snow on Low, each scene
  material disposed); `prepareStart`, `prepareAhead`, `startPieceDue`, `makeStartPiece` beside `beginRun`, which, with
  `reelCut`, calls `cut()`; two lines in `frame()` (the start made on the title and the results; the lite snow's step);
  `markReady()` marks linked programs; `mountPieces()`'s spirit viewport at the scene's pixels.
- **`src/ui/title.ts`:** `rideBlock()` only (Ride's reason line and name while a link's rivals are made).
- **Not in a wave A lane's list, touched here:** `src/render/post.ts` (`resScale`, `sizeScene`, `setResScale`: the scaler's
  share of the scene's pixels), `src/render/landmarks.ts` (the start's pieces: `prepareStart`, `startDue`,
  `makeStartPiece`, pins kept from eviction), `src/render/ghosts.ts` (`makeBodies`), `src/game/ghosts.ts` (`botJob`,
  `holdJobs`), `src/render/gldeletes.ts` (`markLinked`). `src/ui/ui.ts`: nothing.
- **Mine:** `src/game/quality.ts`, `src/render/terrain.ts`, `src/render/materials.ts` (`SNOW_LITE`), `src/render/gputimer.ts`
  and `src/render/sprayclock.ts` (new), the deck's two words (`deck/title.ts`), the tests (`quality`, `sprayclock`).

## The last measures (`final2/`, `load2/`: this branch at 7047954, 3 December's resumed session's machine; indicative)

- **The run's start, a fresh save on Pinecrest:** Medium 33 + 33 ms (the start 28, the bodies 18 to 21, the first
  picture 21 to 34), High 33 + 33, Low 33 + 33. Lantern Night as a first run: 67, 33, 50, 67, 50. Ultra on the Old Run:
  33, 50, then one frame of 217 ms in the first picture's wake (`post.render` 190 ms with the GPU at 189: the post
  stack's first draws at Ultra; the base's was 350 at the same moment, and `ff2` on 1 December had none).
- **High's first run** (Frostfang, Ride at 2 s, two passes): the first 10 s 58.0 and 59.3 fps (15 and 5 frames over 21
  ms), after them 59.7 and 59.7; no frame over 100. **Meets 58 and 59.5 on both passes here.** Its scale: 1 for 36% and
  18% of the run, 0.85 for 55% and 74%, 0.72 for 9% (the base: 1 for 94%). Medium: 60.0 and 59.9 at 1 throughout.
- **The cold first visit** (two each, the machine at 8 to 20%): base 7.37 and 8.28 s, each run starting on a 183 ms
  frame; this branch **6.33 and 6.55 s**, one 117 ms frame at one run's start, none at the other.

## Blind pairs (`shots/r11/smooth1/stills/`; the keys in `stills/keys/`, outside each pairs folder)

Six frames of a held run each (Pinecrest, Frostfang, Ember and Gablefall at Medium, Pinecrest and Frostfang at High; the
run paused and the UI hidden; `r11-smooth1-stills.js`), the full frame against: the lite snow (`pairs-lite`), the
scaler's 0.85 (`pairs-s85`) and its 0.72 (`pairs-s72`). A fresh critic each (Opus at extra effort), given ART.md 1, 4
and 9 and the folder, asked which frame it would ship and whether a player would notice at speed.

| set | the new frame picked | what the critic saw |
|---|---|---|
| the lite snow | 4 of 6 (one "either", Gablefall's street, identical to 4 levels in 255; one for the full snow) | only marks on the snow differ. On Pinecrest it preferred the lite frame (the full snow's runner grooves read as detached and its far bands as stripes); on Ember the lite snow drops the rider's own grooves. "Most players would not notice." |
| 0.85 | 0 of 6 | evenly softer, 40 to 47% less fine-edge energy; the name tags and the rider's edges first. "At full speed, almost certainly not"; seen at 1:1 only measured or zoomed |
| 0.72 | 0 of 6 | evenly softer, about a 0.7 px blur; tags and in-world signs ("6 ghosts fell here") smear; the snow's glints dull. "Probably not consciously" at speed; "obvious at once" switching between them |

- **The lite snow passes** the round's bar (round 10 picked in at most 1 of 3): it shows only on a save's first visit
  until the next cut, and a critic preferred it as often as not.
- **The scaler's steps do not pass in stills**, as any fewer pixels cannot: the full frame wins every pair. On High here
  this branch's scaler spends 55 to 74% of a first run at 0.85 (the base 6%), to hold 58 to 59 fps in the first 10 s
  against the base's 41. That is the main lane's call (below).

## Still short

- **Ride at 4x: 2.4 to 3.25 s** (median 2.93, base 3.23), against 2 s. What holds it is the boot's compile behind the
  veil, which waits for the run's pieces (section 5). Not done: compiling those after the title is up.
- **A scaler step on High** costs one frame of 32 to 65 ms of main thread (the canvas's resize on a GPU-bound frame);
  a cheaper actuator (the post stack into a scaled target, blitted) is wave B's. This branch only takes fewer steps.
- **Ultra's first picture** can still hold one frame of about 200 ms (the post stack's first draws; once in four
  probes here, against 350 on the base each time).
- **A cold first visit's run start** can still be 117 ms when Ride is clicked under the veil (one of four).
- **Item 10, a GPU warm-up draw, not built.** With High's first 10 s at 58.0 and 59.3 fps the brief's condition ("if 2
  leaves the first seconds short") was not met on this laptop; the gap that was left lay in the scaler's own steps.
- **The allocation target** (under 4 MB a second, DECISIONS 435) is P3's, not this brief's: only the controllers'
  sorts (2.3 MB a second, perf0 7b) are gone here (a typed array's sort).
- **Frame rates are indicative**: three lanes shared the machine, and on 3 December the laptop was on battery.

## What the main lane must decide (with my recommendation)

1. **How far down the scaler may go on Medium and above.** By the GPU it holds High's first 10 s at 58 to 59 fps (the
   base 41 here) and Ultra on the Old Run at 59.6 (the base 33), but High rides 0.85 for most of a run on this laptop,
   and a critic picks the full frame in every still pair. *Recommend:* keep it as built for High and Ultra (the frame
   rate is the bar the owner asked for, and at speed the critics did not expect a player to see 0.85), floor Medium at
   0.85 (it held 60 at 1 here without stepping), and judge it once more in the main lane's quiet sitting on moving
   captures, where the critics said the softer frame's calmer edges may even help.
2. **Ride at 4x.** *Recommend:* wave B compiles the run's pieces after the title is up, out of sight (as a switch does),
   so a first Ride waits only for the title's own programs; then measure again against 2 s.
3. **The lite snow** for a save's first visit. *Recommend:* keep it (cold 9.6 to 10.3 s became 7.8 to 7.9, and 6.3 to
   6.6 on a quieter machine; the blind pair passes). Note for ART.md 4: on a first visit the snow's finer work arrives at
   the first cut.
4. **"Making your rivals…"** under a waiting Ride (deck/title.ts). *Recommend:* keep; it is the one new line, in the
   deck, and the silent wait read as broken.
5. **Text for DECISIONS** (the main lane's to write): "smooth1 merged: a run starts in three frames of at most 33 to 67
   ms (the start, the field's bodies, the first picture) with its ground and pieces made ahead, every mode and leg; the
   scaler judged on the GPU's time and never locked; a switch keeps its tier until Ride; Run Again and every night's leg
   compiled before their run (no frozen picture); a tier's programs let go; the pools never beside a run; a first visit
   draws a lite snow until the next cut; the spray by the second."
