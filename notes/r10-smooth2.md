# Round 10: the smooth2 lane (a first visit rides within 10 s on a cold program cache)

Written as I go; other lanes may read it at any time. The bar is DECISIONS 417 (`notes/r10-briefs/smooth2.md`).

## Builds and method

- The base: `round-10` at 98c3b52 (the load and smooth lanes merged), built as `dist/r10-smooth2-base`, served by
  `vite preview` on 4911. This lane's release on 4910.
- **A cold program cache:** a fresh headless Chrome for every visit (`cold.sh`): playwright's in-memory profile, so
  no program cache from an earlier visit, and `--disable-gpu-shader-disk-cache` (`.playwright/cold-headless.config.json`),
  so none on disk either. What stays warm is the GPU driver's own cache of the second stage (the Intel driver's from
  D3D bytecode to the GPU's code): Windows keeps it, and clearing it would touch every program on the machine. The D3D
  compiler's stage, the one that costs, is never cached outside the browser.
- **A warm visit:** the same browser loads the page once and the second load is timed.
- The laptop was shared with four wave A lanes and other projects' jobs, and on battery at the start (BatteryStatus 1).
  Compile times offline are CPU time on one pinned P-core (`fxc.ps1`); in the browser they are wall time and only
  indicative.
- Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/smooth2/`.

## Tools (new, under `scripts/playtest/smooth/`)

- `cold-probe.js` and `cold.sh`: first visits on builds side by side, interleaved, each in a fresh browser. From
  navigation: the first frame, the world's compile done, the canvas in, Ride in the page, the click, the run's first
  frame; every frame over 100 ms to the run's 10th second; or, with a save, each switch's veil.
- `lab.sh`: the compile lab (`lab-time.js`) in its own browser. `lab-time.js` gained `together` (copies linked at once:
  is the GPU process one queue?).
- `warn-probe.js`: every `deleteProgram` with whether its program had finished linking, lined up with the console's
  "Program object expected" warnings, through tier changes and runs; `defer` tries the fix in the page.
- `hlsl-funcs.mjs`: a translated shader's functions by size and calls, and by size once inlined.
- `progs.sh`: every program a build's title makes, as ANGLE translated it, for builds side by side, each pixel shader
  then timed by the D3D compiler outside the browser.

## 1. The leads, tried

### 1a. `#pragma optimize(off)` does not reach the D3D compiler

- **From ANGLE's source:** the translator reads the pragma into `TPragma.optimize`, and nothing reads it after that.
  ANGLE's D3D11 back end (`Renderer11::compileToExecutable`) always asks for optimisation level 2. Its only other flag
  from the shader is IEEE strictness. `skipOptimization` is set for D3D9's discard rewriting only, and D3D11 never
  reads it. Its fallbacks ("skip validation", then "skip optimization") are tried only when a compile fails.
- So no GLSL text can turn the optimiser off on D3D11. The browser lab's timing of the plain snow with and without the
  pragma is below.

### 1b. What the D3D compiler spends its time on (offline, STREET's snow, CPU s on one P-core)

- Branch and loop hints change nothing. `[branch]` on all 144 ifs: 8.5 s against 9.0 s; `[loop]` on its 8 loops:
  8.9 s (the bytecode the same size: the loops were never unrolled); both 10.1 s.
- **Instructions do.** Inlined, the shader's main is 2.5 times its text (`hlsl-funcs.mjs`: 239 K characters from 95
  K). Value noise alone is 30% of that: 43 calls, each four `hash13`s, each inlined. With the four corners' hashes
  done side by side on a vec4 (the same steps on each lane), the bytecode fell from 205 to 165 KB and the compile to
  7.6 s, from 9.0 and 10.4 s in two runs as it was. With the snow's fine work also compiled out (uSnowFx a constant 0,
  as Low's is): 4.7 s, and 5.9 s without the noise change.
- **The D3D compiler's own count of instruction slots** (`fxc.ps1` now reads it from the disassembly: a figure the
  machine's load does not move, where the times do): STREET's snow 6,480 slots (8.6 s), with the noise side by side
  5,060 (6.6 s), with the fine work compiled out too 3,822 (3.9 s). Taking out one part at a time from the 5,060 shows
  no part that owns the rest: the ice's cracks 458 slots, the fog and mist 259, the sastrugi 245, the ice's mirror
  231, the glints 160, the relief's shadow 153, the dunes 150, the cast shadow 136, the pillows 126, the rest under
  120 each (`shots/r10/smooth2/fxc/stubs.txt`).
- **So the noises are written that way now** (exact up to a rounding: the same steps on each lane, the dot product as
  multiply-adds): the snow's value noise and its gradient twin (`hash13x4`), the paired hashes of the ice's plates,
  the grain, the bubbles and the glints (`hash13z2`), the mist's noise (every lit material's fog), the sky's gradient
  noises (`hash2x4`, eight hashes each), the midground's and the avalanche powder's value noise.

### 1c. The cold load compiled the two longest shaders twice

`progs.sh` read every program the base's title makes (101, on Medium, a fresh browser) and `progs-dupes.mjs` grouped
those whose text differs only in three's defines. Three of the groups are compiles nothing needed:

- **The snow, twice (the stand-in).** My own stand-in from the smooth lane (`terrain.prepare`, a mesh that holds the
  course's snow material so the warm compiles it before a chunk exists) had an empty geometry. Without a normal
  attribute three leaves out `HAS_NORMAL`, so its program was not the chunks'. The snow, the longest compile of all,
  was compiled once for the stand-in, which never draws, and again for the first chunk. A switch to the Old Run or
  Gablefall paid the same twice for TRACK and STREET. **Fix:** the stand-in's geometry has a position and a normal.
- **The sky and the panorama, twice (the lake's bake).** The bake draws the sky's root by itself, with no light
  casting a shadow, so three wrote the sky's programs for it without `USE_SHADOWMAP` and `SHADOWMAP_TYPE_PCF`. The
  scene pass has both. The sky reads neither, but the text differs, so the dome (2.6 s offline), the panorama (1.5 s)
  and two small ones were compiled a second time. **Fix:** a twin of the sun under the sky's root, on a layer only the
  bake's lens sees (`lakemirror.ts`), casting a shadow that is never drawn (the bake turns the shadow map's updates
  off, as the reconstruction's passes do). The bake's programs are then the scene's own text, and the warm asks for
  them once the scene's are done, so the browser's program cache answers them.
- **Six toon programs from shapes not made yet.** Objects whose geometry is filled later (no positions at the warm)
  were compiled without `HAS_NORMAL` too, then again once filled; none of the six had a user. **Fix:** the warm sets
  such an object's material aside for the compile call (three's compile walks every mesh, hidden or not), and
  `holdUnready` holds it (it draws nothing) until it has a shape. A shape filled in place now counts as new there.

## 2. "glGetProgramiv: Program object expected"

- **The cause, measured** (`warn-probe.js` on the base's release: three tier changes on the title, then three runs).
  Every `deleteProgram` was noted with whether its program's parallel link had finished. 3 of the 90 deletes came
  while the link was still running, and they alone made the 24 warnings (eight each, at 31 s, 59 s and 59 s: a tier
  change and two runs' props rebuilds). The page never asked about a deleted program; the browser finished the link
  on a program that was gone.
- **The fix, tried in the page first:** the same probe holding those three deletes until their links were done: no
  warning (`shots/r10/smooth2/warn/base-defer.json`).
- **Built:** `src/render/gldeletes.ts` wraps the renderer's context's `deleteProgram` so a program still linking is
  deleted once its link is done; `world.frame` deletes those each frame. A context without the extension is left alone.
- **On this lane's release** (`shots/r10/smooth2/sit3/warn-mine.json`): three tier changes on the title and three runs,
  41 deletes, none while linking, no warning and nothing else in the console. (Twenty runs: the memory run, section 7.)

## 3. A hook for the wait (the boot's loading bar, DECISIONS 419)

- `world.warmProgress()`: 0 to 1 through a run of compiles behind the veil. It only moves forward (a later pass of the
  warm that finds more programs holds it where it is), stays at 0.99 or under while any compile runs, and is 1 once
  none does. `world.whenWarm()` resolves then. Through the UI's handlers: `worldWarm()` (`{ warming, share }`) and
  `whenWorldReady()` in `src/ui/contract.ts`, cheap to ask every frame.
- **For the main lane's wiring in `app.ts start()`** (not done here: the boot's bar and CrazyGames' loadingStop are
  yours at the merge): the world's first warm starts in its constructor, so by `start()` the bar can read
  `this.world.warmProgress()` each frame and `await this.world.whenWarm()` before `ui.setLoading(null)` and
  `platform.loadingStop()`. A switch's or a tier change's warm starts its own run of the share at 0.
- The share weighs each program by its expected part of the time, not by count: by count it reached nine tenths in the
  first second and then stood still while the snow compiled. A material names its cost in `userData.compileCost`
  (seconds on this laptop, roughly): the snow 7 (Low's 3), the sky 2, the panorama 1.5; any other program 0.05.

## 4. The browser lab (a fresh browser, the plain snow's GLSL as the base had it, `shots/r10/smooth2/lab/`)

- **The pragma, timed:** the plain snow 5.5, 5.9 and 5.1 s; with `#pragma optimize(off)` in both shaders 6.7 and 5.1 s.
  No effect, as ANGLE's source says. (The machine was quieter at 23:35 than in the smooth lane's lab: the same
  program took 15.9 s then.)
- **The GPU process compiles programs side by side.** Two copies of the snow linked at once (each its own nonce):
  done at 7.9 and 8.0 s, against 5.1 to 5.9 s for one alone. Two at once cost 8 s, not 11: the browser has more than one
  compile thread. So a cold load's wait is the longest chain of programs, not their sum, and a second compile of the
  snow beside the first (section 1c) is not free either: it slows the first.
- **This lane's title, read the same way:** 84 programs where the base made 101. One snow program (the stand-in's and
  the chunks' are one), one of each sky program, and no toon program without its normal. What groups remain differ in
  what they draw (instancing, a side, a define of the material's own), or are the portrait studio's and the
  reconstruction's own lights (`shots/r10/smooth2/sit2/progs/`).

## 5. The bars, cold (release builds side by side, `cold.sh`, a fresh browser each visit)

Indicative: the laptop at 90% CPU or more for most of it (four lanes and other projects), on mains by then.

### First sitting (`shots/r10/smooth2/sit2/cold/`): this lane with the dedupe and the noises (before the snow was asked for first)

| | base (98c3b52) | this lane |
|---|---|---|
| Ride rides (a click the moment Ride is in the page; the run's first frame), s from navigation | 20.5, 28.4, 29.5 | 10.8, 12.7, 12.3 |
| the title's picture in (the canvas faded in) | 20.6, 28.6, 29.7 | 11.1, 13.0, 12.6 |
| frames over 100 ms to the run's 10th second | 6, 7, 8 | 8, 6, 6 |
| a switch's veil, Gablefall / the Old Run, s | 15.8 / 15.4, 10.0 / 9.4 | 13.3 / 11.3, 6.8 / 9.8 |
| console | clean | clean |

- Every one of this lane's frames over 100 ms came on the boot (the first frame, 1.3 to 1.7 s, and two or three of
  150 to 780 ms while it compiled behind the title) or in the run's first second (100 to 350 ms, with waits of 30 to
  70 ms on three's first use of programs, `getProgramInfoLog`). The base had the same.
- One switch on this lane (the first round's) waited 1.1 s on a program's log after its veil had gone (29.3 s); the
  next sitting names the programs and their times.

### Second sitting (`shots/r10/smooth2/sit3/cold/`): the snow and the sky asked for first, first uses while the warm waits, three's log checks off in a release

The machine's load just before each visit is in brackets.

| | base (98c3b52) | this lane |
|---|---|---|
| Ride rides, s from navigation | 20.0 (27%), 25.0 (26%), 22.4 (49%) | **8.57 (16%), 8.91 (14%), 8.93 (15%)** |
| the title's picture in | 20.2, 25.3, 22.6 | 8.70, 9.07, 9.09 |
| frames over 100 ms in the run's first ten seconds | 2, 3, 3 | 1, 1, 1 (183, 233, 283 ms: the run's first frame) |
| a switch's veil, Gablefall / the Old Run, s | 9.8 / 10.4 (18%), 9.0 / 10.0 (24%) | 6.5 / 5.7 (23%), 6.1 / 5.6 (19%) |
| console | clean | clean |

- **What the base waited on** (`big` in each run's JSON: every program over 20,000 characters of fragment shader, from
  its link to its completion): the stand-in's snow 8.3 s from 0.3 s; then, asked for only once the scene's were done,
  the lake bake's sky 5.3 s and panorama 2.6 s; then the chunks' snow, a second time, 6.1 s. Twenty seconds in a chain.
- **What this lane waits on:** the snow, 7.7 to 8.1 s from 0.3 s, with the sky (6.0 to 6.5 s) and the panorama (4.1 to
  4.5 s) beside it. Then four of the ghosts' programs, asked for in the pass after the snow's (the reel's riders came
  in while it compiled): 0.3 s more. (Since then they are asked for beside it: below.)
- **The run's first frame** is still 183 to 283 ms (the base 267 to 283, then one or two of 100 to 117): its waits on
  first uses are gone (a 32 to 35 ms ask of a shader's type is the probe's own), so it is the run's own start
  (`startRun`, the field, the sound): not a compile. Still short of no frame over 100 ms in a run.
- **A switch** is the course's own snow (STREET 5.3 s, TRACK 4.6 s) and about 1.2 s of the veil's own travel and the
  last pass: 5.6 to 6.5 s, short of 5 by up to 1.5 s. So that program now compiles in the background on the title
  (below).
- **The boot's first frame** is still about 2 s on both builds: 1.4 to 2.0 s of it one ask of the driver waiting on the
  GPU process while it takes in the eighty-odd programs' shaders. It is before the title's picture and the loading bar
  is over it; it is in the 8.6 s above.

### Third sitting (`shots/r10/smooth2/sit4/`): with the late arrivals beside the snow and the preheat (two at once)

| | base | this lane |
|---|---|---|
| Ride rides, cold, desk, s (load) | 33.7 (37%), 29.3 (97%), 22.2 (26%) | 11.9 (35%), 12.3 (71%), **9.0 (17%)** |
| Ride rides, cold, phone config | 25.2 (40%), 27.7 (39%) | 11.2 (39%), 12.6 (40%) |
| Ride rides, warm (the same browser's second load) | 0.78 (52%), 0.69 (33%) | 1.71 (39%), 1.78 (85%) |
| a switch's veil, Gablefall / the Old Run | 11.1 / 10.6 (45%), 10.1 / 11.9 (32%) | 8.4 / **1.8** (19%), 7.5 / **2.1** (29%) |
| the warning, three tier changes and three runs | | none (43 deletes, none while linking) |

- **The load decides the cold figure.** The snow alone took 7.7 to 8.1 s at 14 to 16% and 11 s at 35%: the D3D
  compiler is CPU, and the other lanes' work takes the same cores. At 15 to 17% this lane rode at 8.6, 8.9, 8.9 and 9.0 s
  over two sittings; the base never under 20 s.
- **The preheat, two at once, was worse for the first switch.** STREET and TRACK compiled side by side from the
  warm's end took 10.6 and 11.2 s each, and the switch to Gablefall 3 s later waited for STREET: 7.5 to 8.4 s. The
  switch to the Old Run after it found TRACK done: 1.8 and 2.1 s (the veil's own travel and a pass). So the preheat now
  takes one at a time (c3a1098).
- **A returning visit was slower by a second.** The new wait between a pass's checks was a quarter second whether the
  compiles were done or not, and a warm cache finishes them in a frame: now it ends as soon as they are done (c3a1098).
- **The phone config** (390x844 at DPR 2) compiles the same programs as the desk: the same chain, the same figures.

### Fourth sitting (`shots/r10/smooth2/sit5/`): the final order (one preheat at a time, a pass that ends when done)

| | base | this lane |
|---|---|---|
| Ride rides, cold, desk, s (load) | 26.2 (31%), 30.7 (68%), 22.6 (23%) | 10.2 (25%), 10.8 (35%), 9.3 (41%) |
| Ride rides, warm | 0.91 (16%), 0.82 (31%) | 0.62 (60%), 0.78 (27%) |
| a switch's veil, Gablefall / the Old Run, 3 s after the title's picture | 11.0 / 11.2 (27%), 11.4 / 14.3 (20%) | 8.1 / 1.3 (24%), 7.7 / 1.3 (44%) |

- The machine was busier than in the second sitting (25 to 41% against 14 to 17%), and the snow with it: 9.7 s.
- **A returning visit** rides as fast as the base again (0.6 to 0.8 s).
- **The switches, preheated one at a time:** the Old Run's TRACK compiles first (the mountains' own order), from the
  title's picture on. The probe switches to Gablefall 3 s after it, while TRACK is still compiling: STREET then
  compiles beside it, 7.7 and 8.1 s. The Old Run after it finds TRACK done: 1.3 s, the veil's own travel. A switch made
  once the title has been up about 10 s finds both done (each 4.6 to 5.3 s alone). Without the preheat (second sitting)
  both were 5.6 to 6.5 s. Neither way meets 5 s for every switch at every moment: what stands in the way is one
  program of 4.6 to 5.3 s on this laptop, compiled only once the switch is known.

## 6. What else was built (the order, the first uses, the late arrivals, the preheat)

- **The snow and the sky asked for first** (`world.warm`: the stand-in's and the sky root's compileAsync before the
  scene's). The compile threads take programs in the order asked for, so the longest chain starts at once.
- **First uses while the warm waits** (`firstUsesWarming`, four a frame): the programs already done get three's first
  use (their uniforms and attributes read) while the page waits on the snow, not in the run's first frames.
- **Three's log checks only where a developer reads them** (`renderer.debug.checkShaderErrors` on the dev server and
  with `?debug`): its first use of a program asked the driver for three logs and the link status, each a wait.
- **Late arrivals beside the long compile** (`compileScene` every quarter second while a pass waits): the reel's
  ghosts came in while the snow compiled and waited a pass for it.
- **The Old Run's and Gablefall's snow on the title** (`world.preheat`, asked by the app every 2 s on the title when
  no warm runs, for the open mountains): compiled in the background, without the veil and without holding a frame
  (section 4: the browser compiles side by side), so a switch to either finds its longest compile done or under way.
  Once per material and version (a tier change makes it again). A fresh save has neither open, so a first visit never
  pays for it. This is what the smooth lane tried and took out (a Ride soon after waited behind it, it said then): the
  lab now shows the GPU process compiles programs side by side, and the warm's own programs are asked for first and
  done before any Ride.

## 7. Not run: the scaler beside the base, twenty runs' console, the final build cold

- **Not run, for want of the browser slot.** The last sitting (`sitting.sh`: two cold visits and a warm one on the
  final build, desk High and phone Medium forced beside the base for the scaler, twenty runs' memory and console)
  waited from 04:56 to 06:31 and never got the slot: other lanes took it the moment it came free. The base's server
  and this lane's were stopped at 06:31. The sitting is ready to run as it stands:
  `bash scripts/playtest/smooth/sitting.sh <base url> <this lane's url> <out> "cold:2 warmcold:1 three:high three-phone:medium memory+"`,
  then `node scripts/playtest/smooth/scales.mjs <out>/base <out>/mine` for every scale step with the frames beside it
  (`r10-smooth.js` now logs the steps).
- **What the code says about the scaler** (not measured): a step calls `renderer.setPixelRatio` and `world.resize()`,
  which sizes the drawing buffer and the post stack's targets again. Its cost is that frame's reallocation; whether it
  is a long frame, and whether the scaler goes up and down under load, are owed.
- **The final build** (96544cb on: the first uses' time budget, 6 ms a frame) was not run cold. The fourth sitting's
  build differs from it only there. Twenty runs' console is owed; three tier changes and three runs (twice) were clean.

## 8. The look

- **What can change a picture, by construction:** the noises' hashes side by side. Each lane takes the same steps as
  before, but a dot product becomes multiply-adds, so a hash can differ in its last bits, and a value noise by a few
  thousandths at most. Everything else here changes when a program is compiled or deleted, not what it draws: the
  stand-in's normal, the bake's twin (its shadow is never drawn, and the sky reads no shadow), the order, the first
  uses, the holds, the preheat, the deferred deletes. three's log checks only read logs.
- **Stills at an equal page time** (`stills.js` with `at: 40`: the page on a virtual clock from its first script,
  frames stepped until the world's compile is done, on to 40 s of that clock, then Ride; `stills-pair.sh`, the base
  on 4911 and this lane on 4912). Both builds shoot the same ticks (625, 2,891 and 7,324 on Pinecrest at High), so the
  sim is the same. The pictures are not the same to the bit, and not between two runs of the same build either: the
  base against itself is 23 to 26 dB PSNR, the base against this lane 17 to 23 dB. The rider's gestures, the ghosts'
  places on the screen and the lens's sway differ run to run (the idle queue and the ghost worker run in real time
  while the clock waits). So PSNR cannot say the look held, and the blind pairs are the test.

- **The blind pairs** (`blind-pairs.mjs`, ten of the fifteen stills, the new frame on a seeded side, the key kept
  apart in `shots/r10/smooth2/keys/`): Pinecrest at High, Medium and Low, the Old Run and Gablefall at High, at 300,
  1,200 and 2,400 m. A fresh critic (opus, extra effort) was told only that the two frames of a pair are the same
  moment rendered twice and that pose, ghosts, framing and particles may differ for other reasons, and asked to judge
  the rendering. **Verdict: no rendering difference in 9 of 10** ("same"; it also measured tile by tile: fine detail
  0.994 to 1.002 between the two, colour within 0.5/255). In the tenth (Pinecrest, Low, 300 m) it picked the old
  frame, at low confidence, for one thing: two far pines on the crest that the new frame did not draw. **The critic
  picked the old in 1 of 10: the bar (1 of 3 at most) holds.**
- **The pines, explained:** something filled after the warm (here a Low far forest's pieces) now sits out until its
  program is compiled (`holdUnready`, with the warm leaving shapes not made yet to it), where the base drew it at once
  and waited on the driver in that frame. In play that is a pop-in of a fraction of a second on a cold cache in place of
  a hitch. The stills step a virtual clock fast while the compile runs in real time, so there the wait spans many
  frames, and the frame at 300 m caught it.

## 9. The suite

- `npx vitest run --maxWorkers=3` in the heavy slot at 96544cb's code: 123 files, 2,206 passed and the 6 expected to
  fail (`shots/r10/smooth2/vitest1.txt`). `npx tsc --noEmit -p .` clean.

## Hunks in shared files (for the merge)

- **`src/game/app.ts`** (three hunks): in the UI handlers, `worldWarm` after `whenWorldReady`; the field `preheatAt`
  after `scaler`; in `frame()`, after the tier's and the scaler's lines, the call to `world.preheat` on the title.
- **`src/ui/contract.ts`**: `worldWarm?()` after `whenWorldReady?()`.
- **`src/render/world.ts`** (the load lane edits it too: its lantern, `syncLantern`, `loadRunWorlds`; none of mine
  touch those): the gldeletes import; module scope after `SHADOW_SIDE` (`COST_SMALL`, `WARM_SHARE_MAX`,
  `FIRST_USE_MS`, `blank()`, `shapeSig()`); fields after `warmDone` (`warmBase`, `progCost`, `warmShare`, `progSeen`,
  `releasePrograms`) and after `geoAt` (`sigAt`); the constructor's two lines after `setPixelRatio`; `preheat`,
  `warmProgress` and `weighPrograms` (new, by `whenWarm`); in `warm()`: the share's reset, the lead compile,
  `compileScene`, the bake after the scene's, the pass's wait; `compileScene` and `firstUsesWarming` (new, before
  `markReady`); `frame()`: `releasePrograms()` first, the first uses while warming; `holdUnready`: the blank hold and
  `shapeSig`; `markReady`: `sigAt`; `depthStandIns`: the blank skip.
- **`scripts/playtest/stills.js`**: the `at` option (a virtual clock from the game page's first script; without `at`
  it runs as it did), and its last navigation given up after 5 s.
- **`scripts/playtest/r10-smooth.js`**: the ledger logs the scaler's steps (`L.scales`).
- Mine alone: `materials.ts`, `sky.ts`, `massif.ts`, `midground.ts`, `post.ts` (the avalanche powder's noise),
  `terrain.ts`, `lakemirror.ts`, `gldeletes.ts` (new), and `scripts/playtest/smooth/`.

## Still short

- **10 s at any load.** A cold first visit rides at 8.6 to 9.0 s when the laptop is at 14 to 17% before it starts, and
  at 9.3 to 12.3 s at 25 to 71% (the base: 20 to 34 s). What is left is one program: the snow, 7.7 to 11 s from its
  link to done, the longest chain of a cold load, CPU on one of the browser's compile threads. Each step that made it
  smaller is in section 1; the next ones are of the same size (a few per cent each: the ice's cracks' loop, the paired
  hashes left in the rock), or change a picture (a quick snow first, compiled out of its fine work, swapped in later:
  4.7 s against 7.6 s offline, but it shows near the lens, and a swap needs a cut to hide behind).
- **A switch's veil at most 5 s.** With the preheat, a switch made once the title has been up about 10 s waits 1.3 s
  (the veil's travel); the first switch made 3 s after the title's picture, to the mountain not being preheated, waits
  7.7 to 8.1 s (two big compiles side by side). Without the preheat both were 5.6 to 6.5 s. The program is 4.6 to 5.3 s
  alone; the click starts it only once the veil has swept in (about 0.6 s, title.ts's travel, the deck lane's file).
- **The run's first frame** is 167 to 283 ms on both builds: not a compile any more (its waits on first uses are gone);
  the run's own start.
- **The boot's first frame** is about 2 s on both builds: one ask of the driver waits 1.4 to 2.0 s while the GPU
  process takes in the eighty-odd programs. It is under the loading bar (DECISIONS 419) and before the title's picture.
- **Late pieces pop in** for a fraction of a second on a cold cache where the base hitched instead (section 8).
- Indicative only: four lanes and other projects shared the laptop; the main lane's quiet sitting decides.

## What the main lane must decide

1. **The preheat** (`world.preheat`, the app's call in `frame()`): keep it (a switch after about 10 s on the title is
   1.3 s; the first switch inside that, to the other mountain, 7.7 to 8.1 s), or drop the app's three lines (both
   switches 5.6 to 6.5 s).
2. **three's log checks off in a release** (`renderer.debug.checkShaderErrors`, on with `?debug` and on the dev
   server): a broken shader then draws nothing without a console error in a release. Every lane's probes use `?debug`
   or the dev server, so they still see one.
3. **The loading bar's wiring** (`app.ts start()`, yours at the merge): `world.warmProgress()` each frame and
   `await world.whenWarm()` before `ui.setLoading(null)` and `platform.loadingStop()` (section 3).

## Summary

- **The cold wait was mostly compiles nothing needed.** On the base a cold first visit compiled the snow twice (my
  own stand-in from the smooth lane lacked a normal, so its program was not the chunks'), and the lake's bake
  compiled the sky and the panorama a second time (no shadow defines when the bake draws the sky alone), each asked
  for only after the one before: a twenty-second chain. 101 programs on the title; 84 now.
- **What was built:** each shader compiled once (the stand-in's normal, the bake's twin of the sun, shapes not made
  yet left to `holdUnready`); the noises' hashes side by side (a fifth fewer instructions in the snow, the same
  values to a rounding); the snow and the sky asked for first, the late arrivals beside them, first uses while the
  warm waits, three's log checks only where a developer reads them; the Old Run's and Gablefall's snow preheated on
  the title; a program never deleted while it links (the console's "Program object expected" gone); and a hook for the
  boot's loading bar (`warmProgress`, forward only, 1 at `whenWarm`).
- **The bars (indicative, a shared laptop):** a cold first visit rides at 8.6 to 9.0 s from navigation with the laptop
  at 14 to 17%, 9.3 to 12.3 s at 25 to 71%; the base 20 to 34 s. A returning visit 0.6 to 0.8 s (the base 0.7 to
  0.9). A switch to the Old Run or Gablefall: 1.3 s when its snow was preheated, 7.7 to 8.1 s for the first switch to
  the other within the preheat's first seconds, 5.6 to 6.5 s with no preheat; the base 9 to 16 s. The console clean.
- **The look held:** the blind pairs at an equal page time, 9 of 10 the same to a fresh critic, the old picked once
  (two far pines a late piece held back for its compile): within the bar.
- **Still short:** 10 s at any load (one 7.7 to 11 s program, the snow), a switch's 5 s at every moment, the run's
  first frame (167 to 283 ms, not a compile), the boot's first frame (about 2 s under the loading bar).
