# Round 11: the perf2 lane (wave B: every mode smooth and lean)

Written as I go. The summary for the main lane is at the end. DECISIONS 435 sets the targets and 436 the calls; perf0's
`notes/r11-perf.md` is the method and smooth1's `notes/r11-smooth1.md` the starting list.

## Method

- **Builds.** The base is `round-11` at 42279cb, built once before any change (`dist/r11-perf2-base`); this branch is
  built into `dist/r11-perf2` before each batch. Both `npx vite build --sourcemap hidden` (hidden maps add `.map` files
  only: the JavaScript is the release's). One `vite preview --outDir dist` on 4921 serves both by path, so a batch runs
  them side by side in one browser.
- **Probes.** perf0's `r11-matrix.js` through `scripts/playtest/r11-perf2-batch.sh` (the browser slot taken every half
  second, read back with `who`, and only once no other lane's browser is open; `HEAVY=1` takes the heavy slot too).
  New in the probe: `allocTop` keeps the whole allocation profile, not its top 60 sites; `heapdiff` snapshots the heap
  after two runs of a session and sums what the second has that the first did not (by kind and name, the net change,
  and five holders up). `scripts/playtest/r11-perf2-alloc.mjs` lays each allocation at the door of the first render,
  game, UI or sound function up its stack (a sim function's garbage belongs to whoever asked it). `timerMin` keeps only
  the timed calls over it, so a session's per-frame calls do not fill the record before the frame looked for (`b20`).
  `scripts/playtest/r11-perf2-cold.js` (round 10's cold probe) times WebGL's calls and the App's and the World's
  methods frame by frame from the click, and names each program new in a run's first frames (`cold3`, `cold4`).
- **The machine** was shared with first2 and course2 throughout, on mains. Frame rates are indicative; causes, counts
  and sizes are settled. Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf2/`.
- **The 3 December bugcheck.** The laptop blue-screened at 14:04 (0xD1), three minutes after this lane gave the slot and
  first2 took it, just after this lane's build. The lane resumed at 23:13 from 1be646be. Since then every batch takes
  the slot through the shared `take` (10 s after any lane's give), and each build ran in the heavy slot with this lane
  holding the browser slot and no browser open on the machine.

## 1. The every-mode matrix (this branch at 9f2a33f5, `mx/a`, `mx/b`, `mx/p`)

perf0's `r11-matrix.js`, a mid-50 save, one probe each (the machine shared, so the figures are indicative). The desk is
1280 x 720 headless; the phone 390 x 844 at DPR 2, its tier the game's own choice (Medium). The tier is forced where
named, the game's own otherwise. *The start* is the longest frame from the click on Ride to the run's sixth frame. The
run's figures leave out the probe's own moves (a put, a carry to the line, and 1.5 s after each). Digest:
`node scripts/playtest/r11-perf2-matrix.mjs <probe.json>...`.

| probe | tier | place | the start (ms) | fps | p95 | over 33 / 50 / 100 | longest | GPU p50 / p95 | callback p50 / p95 |
|---|---|---|---|---|---|---|---|---|---|
| desk, Pinecrest | medium | pinecrest | 83 | 59.7 | 16.8 | 2 / 1 / 0 | 50 | 15.2 / 17.1 | 3.4 / 6.0 |
| desk, Frostfang | medium | frostfang | 117 | 58.2 | 16.8 | 2 / 2 / 1 | 117 | 15.4 / 19.2 | 4.4 / 8.0 |
| desk, Ember | medium | ember | 67 | 59.5 | 16.8 | 0 / 0 / 0 | 33 | 13.3 / 17.9 | 4.3 / 6.7 |
| desk, Sakura | medium | sakura | 100 | 59.6 | 16.8 | 1 / 0 / 0 | 50 | 15.2 / 17.4 | 4.8 / 7.3 |
| desk, Lanternfall | medium | lanternfall | 67 | 59.6 | 16.8 | 1 / 0 / 0 | 50 | 15.0 / 17.6 | 4.5 / 6.5 |
| desk, the Old Run | medium | oldrun | 67 | 54.7 | 33.3 | 4 / 0 / 0 | 34 | 17.7 / 21.3 | 4.2 / 6.2 |
| desk, Gullhaven | medium | gullhaven | 50 | 59.6 | 16.8 | 2 / 0 / 0 | 34 | 15.3 / 18.0 | 4.1 / 5.6 |
| desk, Gablefall | medium | gablefall | 67 | 59.7 | 16.8 | 1 / 1 / 0 | 100 | 13.2 / 16.9 | 3.6 / 5.4 |
| desk, the Daily | medium | ember | 67 | 59.6 | 16.8 | 1 / 1 / 0 | 67 | 15.2 / 17.2 | 4.4 / 6.4 |
| desk, a Trial | medium | pinecrest | 67 | 59.7 | 16.8 | 0 / 0 / 0 | 33 | 15.4 / 17.3 | 4.0 / 5.2 |
| desk, the Long Night, three legs | medium | frostfang | **167** | 58.8 | 16.8 | 5 / 3 / 0 | 83 | 15.3 / 18.3 | 4.2 / 6.2 |
| desk, Run Again twice, the Daily | medium (to Low at run 3's results) | | 83 | 57.0 | 17.1 | 15 / 3 / 1 | 117 | 7.2 / 19.3 | 2.9 / 5.6 |
| desk, a switch to the Old Run | medium | oldrun | 83 | 53.4 | 33.4 | 8 / 2 / 0 | 67 | 18.0 / 21.5 | 3.8 / 5.7 |
| Low, Pinecrest | low | pinecrest | 100 | 59.8 | 16.8 | 0 / 0 / 0 | 33 | 7.7 / 10.1 | 3.3 / 5.2 |
| Low, the Old Run | low | oldrun | 50 | 60.0 | 16.8 | 0 / 0 / 0 | 17 | 9.0 / 12.1 | 2.9 / 4.9 |
| Low, Gablefall | low | gablefall | 67 | 60.0 | 16.8 | 0 / 0 / 0 | 17 | 5.8 / 8.0 | 2.5 / 3.8 |
| Low, the Long Night | low | frostfang | **150** | 59.9 | 16.8 | 1 / 0 / 0 | 50 | 8.0 / 10.9 | 2.7 / 4.1 |
| Low, Run Again twice | low | | 67 | 59.8 | 16.8 | 4 / 2 / 0 | 67 | 7.9 / 10.7 | 2.7 / 4.0 |
| Low, a switch | low | oldrun | 50 | 60.0 | 16.8 | 0 / 0 / 0 | 33 | 8.6 / 12.0 | 2.9 / 4.4 |
| High, Pinecrest | high | pinecrest | 67 | **46.8** | 33.4 | 41 / 0 / 0 | 50 | **19.3 / 29.7** | 4.5 / 6.8 |
| High, the Old Run | high | oldrun | 67 | 54.1 | 33.4 | 24 / 4 / 1 | **150** | 16.4 / 24.2 | 3.9 / 5.8 |
| High, Gablefall | high | gablefall | 50 | 60.0 | 16.8 | 0 / 0 / 0 | 17 | 12.2 / 17.1 | 3.5 / 4.8 |
| High, the Long Night | high | frostfang | **150** | 58.3 | 16.8 | 9 / 1 / 0 | 83 | 14.7 / 19.2 | 3.7 / 5.2 |
| High, Run Again twice | high | | 83 | 55.2 | 33.3 | 33 / 6 / 1 | **233** | 16.0 / 22.1 | 3.7 / 5.7 |
| High, a switch | high | oldrun | 67 | 56.9 | 33.1 | 8 / 2 / 0 | 50 | 15.1 / 27.1 | 3.8 / 5.1 |
| Ultra, Pinecrest | ultra | pinecrest | 67 | 52.4 | 33.4 | 27 / 4 / 0 | 67 | 17.2 / 25.7 | 3.9 / 5.7 |
| Ultra, the Old Run | ultra | oldrun | 67 | 58.3 | 16.8 | 3 / 0 / 0 | 50 | 15.3 / 20.1 | 3.8 / 5.3 |
| Ultra, Run Again twice | ultra | | 67 | 54.7 | 33.3 | 34 / 6 / 1 | **233** | 16.1 / 22.5 | 3.6 / 5.3 |
| Ultra, a switch | ultra | oldrun | 67 | 54.7 | 33.3 | 10 / 1 / 0 | 67 | 15.9 / 28.1 | 2.9 / 4.7 |
| phone, Pinecrest | medium | pinecrest | 67 | 60.0 | 16.8 | 0 / 0 / 0 | 33 | 14.2 / 16.4 | 4.3 / 6.6 |
| phone, the Old Run | medium | oldrun | 83 | 60.0 | 16.8 | 0 / 0 / 0 | 33 | 15.2 / 17.6 | 4.0 / 6.2 |
| phone, Gablefall | medium | gablefall | 50 | 59.9 | 16.8 | 0 / 0 / 0 | 33 | 11.1 / 13.1 | 3.5 / 5.3 |
| phone, the Daily | medium | ember | 50 | 60.0 | 16.8 | 0 / 0 / 0 | 33 | 12.8 / 15.5 | 4.2 / 6.7 |
| phone, the Long Night | medium | frostfang | **200** | 59.8 | 16.8 | 2 / 1 / 0 | 83 | 14.0 / 17.0 | 4.4 / 6.6 |
| phone, Run Again twice | medium | pinecrest | 67 | 59.7 | 16.8 | 4 / 2 / 0 | 67 | 13.6 / 15.7 | 4.3 / 6.7 |

No console error or warning in any of the 35. **The worst cells:**

1. **Run Again on High and Ultra: a 233 ms frame and a 100 ms one at the second run's start** (both probes alike;
   Medium 117, Low 67, the phone 67). The 233 ms is the frame callback (224 to 235 ms of script) with nothing drawn; the
   frame after makes 16 shaders and links 8 programs (the page had 104 at the results, 96 at the start, 103 after).
   Timed in `b20`: a set piece of the start made in a held frame of its own (smooth1's `makeStartPiece`), when a moody
   run's start was not remade on the results' idle time. On the base too. Section 1b.
2. **The Long Night's start: 150 to 200 ms on every tier and the phone.** The click on Ride's handler is 100 to 118 ms of
   script (`BUTTON.onclick`), then a frame callback of 46 to 98. The same on Low as on High: main-thread work, not the
   GPU. Its legs' results hold a timer of 100 to 122 ms (`setTimeout`) too. Section 1b.
3. **High and Ultra on Pinecrest at 1280 x 720: 46.8 and 52.4 fps**, the GPU at 23 to 29 ms a frame for ten seconds at
   the full scale. The scaler stepped to 0.85 half a second into the run, took the step back two seconds later (its
   rule that a step which did not make the frames faster is undone: it was judged against the run's lighter first
   frames) and held 1 for half a minute. The base does the same (`b13/b-look-high`, `b7/b-ultra-pine`). The step had
   saved; fixed in the scaler, section 4c.
4. **The Old Run is the GPU's heaviest place on every tier** (Medium 54.7 fps at 1 with its GPU at 17.7 / 21.3; High
   one frame of 150 ms with its GPU at 31; a switch to it 53.4 on Medium). Separately, the Run Again probe on Medium
   went to Low at run 3's results, the finish's frames having run 33 ms one frame in six. Once in 35 probes; the
   eighteen-run session in 2d stayed on Medium throughout.
5. Low is at 59.8 to 60 fps in every cell, its longest frame 17 to 67 ms; the phone at 59.7 to 60 everywhere.

### 1b. The two long starts, timed by their parts

- **The Long Night's click** (`b18/*-night-med`, Medium, the App's and the World's methods timed): Ride's handler,
  `ride()`, finds the night's first leg on another mountain and calls `prepareCourse`, which runs `world.setCourse`
  inside the click: 83 ms on this branch, 85 on the base (`BUTTON.onclick` 85 and 87 ms). The frame after is 117 ms on
  the branch and 133 on the base: the click, then a frame callback of 41 ms (the new course's first chunks,
  `updateChunks` and `world.frame`). The same on both builds: smooth1's `prepareCourse` (round 11) took the compile off
  the run's first frames, not the course's build off the click. The leg's results hold a 100 to 122 ms timer
  (`setTimeout`) too, not traced here. Decision 5.
- **Run Again's held frame on High and Ultra** (`b18`, `b20`: Run Again three times on High, base and branch in turn
  twice, the run's and the World's parts timed, only calls over 6 ms kept so the record lasts the session). The 233 ms
  frame is a set piece made in one frame. smooth1's round 11 start (`landmarks.ts makeStartPiece`, app.ts `startRun`):
  a piece of the start not made ahead on the results' idle time is made in a frame of its own that draws nothing,
  before the run's first picture, and `makeNow` runs all of the piece's steps in it. A moody run remakes every piece in
  its light (`setCourse`), so whether a Run Again finds its start made depends on the mood and on how long the results
  stood: the matrix's sitting found it on High and Ultra (224 to 235 ms of frame callback, no draw), `b18` once on the
  base (167 ms), `b20` once on the branch (200 ms, nothing drawn and no timed method in it, `makeStartPiece` being
  called from app.ts's `startNext`; the next frame made 12 shaders and 6 programs again, the page's programs 96 to 101,
  with 22 ms of waits on their link status). The same build in one frame is the other long frames here:
  `setPieces.update` 211 to 266 ms when the probe carries the rider to the finish town (`b20`, both builds: a site within
  three chunks unmade is made there and then), and 119 to 272 ms on a cold visit's title (`cold3`, both builds).
  Decision 6.
- Run Again onto the Daily (the results' next rung), both builds alike (`b20`, three runs): `runAgain` 86 to 104 ms on
  the results, then a start of 83 to 100 ms (`startRun` 91 to 95, of it `updateChunks` 62 to 65) and, three frames
  later, 14 shaders and 7 programs linked in a run frame with 26 to 28 ms of waits on their link status (the page's
  programs 106 to 112).

## 2. What a run's frame allocates (DECISIONS 435: under 4 MB a second)

**The base** (`b1/b-alloc-med`: Pinecrest at Medium, a mid-50 save, 15 s from 6 s into the run, a sample each 4 KB,
garbage included, every site kept): **20.3 MB a second** (perf0 read 23.5 before smooth1's sorts went).

By the first render, game, UI or sound function up each stack (KB a second, the largest):

| KB/s | where | what it is |
|---|---|---|
| 1,919 | `landing.ts update` | the touchdown march: the sim's ground asked at every tick of a flight up to 5 s ahead, each frame |
| 1,349 | `terrain.ts step` | the chunks' builds (three grounds and three drifts a vertex): streaming |
| 1,091 | three `setValueV3f` | three's uniform uploads: a changed vec3 is passed to WebGL as three boxed doubles, per program per frame |
| 883 | three `getParameters` | three making a material's parameters and program key again to find its program (section 2b) |
| 638 | `trailforms.ts tickRibbons` | a new Color, two colour parses and an array a vertex, every frame |
| 526 | `rider.ts buildScarf` | |
| 487 | `farshadow.ts stepFine` | the far shadows' bake on idle: streaming |
| 477 | `nearfield.ts update` | the lens's near snow: eleven boxed doubles an emitted flake, and the ground under each |
| 436 + 229 | `midground.ts sideInfo`, `height` | the mid-ground's builds: streaming |
| 415 + 111 | `quality.ts` `TierController.frame`, `frameByGpu` | the controllers' quantiles |
| 361 | `camera.ts update` | |
| 338 | `life.ts updateFigures` | |
| 325 | `post.ts render` | three's render list sort (a comparator sort allocates) |
| 312 | `momentkit.ts decal` | a verb's decal laid on the ground each frame |
| 285 | `game/run.ts tick` | the sim's own step (closed) |

- **The sim's own functions make a quarter of it.** Of the 20.3 MB a second, 4.6 is allocated inside `sim/noise.ts
  noise2`, `course.ts bareGround`, `shapeAt` (an `Object.assign` a call), `dmath.ts lerp` and `prng.ts mix32`, asked by
  the render (the landing aid, the terrain, the near snow, the ghosts' shadows, the decals, the figures) and by the
  sound (`listen.ts hear`). A call between functions V8 has not inlined passes and returns its doubles boxed: one
  `Course.ground` is about 400 bytes of garbage. The sim is closed (436), so the render can only ask it less often.
- **Three's own is 2.6 MB a second**: the uploads (1.4, a floor while three uploads per program) and the program
  re-checks (1.2, which section 2b closes).
- **Streaming** (the terrain's, the mid-ground's, the far shadows', the set pieces' builds: 3 to 4 MB a second) is new
  geometry for the course ahead. It is work the run must do.

### 2b. Three's program re-checks: a light state flipped twice a frame, and a material shared by two kinds of mesh

three keeps one light state per scene, and a material made for one light state, one kind of mesh (instanced or not)
and one target finds its program again (`getProgram`: its parameters and its program key, a string of a hundred parts,
made afresh) whenever any of those differ from its last draw. Found by counting each material's parameter reads by the
pass that drew it (`b3/m-churn-*`: a getter on the materials' `precision`, which only three's `getParameters` reads;
`renderer.render` labelled by target, scene and layer mask):

- **High and Ultra:** the reconstruction's after pass (`postfx/after.ts`) draws the same scene with the lens on the after
  and hero layers alone, where no light stands. Each frame the scene's light state went from the sun to none and back,
  and every lit material either pass drew found its program again: **22 a frame on High** (the terrain, the stage
  dressing, the rails, the props, the rider's parts). Now the after pass draws a Scene of its own over the same children
  (its fog, background and environment the scene's): its light state never changes, nor the scene's. What both passes
  draw, the rider's parts on the hero layer, still asks twice a frame (four to five materials).
- **Medium:** the overlooks' rails and rocks (instanced) and their compose frames (a plain mesh) shared one toon
  material: an instanced draw and a plain one want two programs, so it was found again at every switch between them,
  about twice a frame. The frames now have a toon material of their own with the same options (the same program).
  A check of every mountain (`b7/m-mixed-*`: each material in the scene drawn by more than one kind of mesh, as three
  tells programs apart) found more: on all eight a prop material drawn instanced with an instance colour and plain
  (`#81`), another instanced and plain (`#37`), the overlooks' rails (instanced) and rocks (instanced with an instance
  colour); on the Old Run three more (its world's posts and houses, its pieces), on Gullhaven three (the fence and the
  windsocks, the moor's walls and cairns, the geos and the stacks). Fixed for all of them at once: `holdUnready` gives
  the second kind of mesh a twin of a shader material, sharing its uniforms and defines (`render/kindtwins.ts`, its
  test), so each kind keeps its own program. Not a shader material: left alone (a twin would not follow its colour).
- **The rider's parts on High and Ultra** are drawn in the after pass with a twin of each material too (`after.ts`), so
  neither pass finds the rider's programs again each frame. Two faults in the twins, found and closed: a twin first
  shared the material's light uniforms, so three wired the after pass's empty lights into the material and High threw
  (`shadowIntensity` of undefined, 127 to 234 errors a probe in `b11`): a twin now keeps its own (`twinUniforms`,
  1be646be). And a part listed twice before a draw (a frame that drew no after pass leaves its list for the next) was
  lent its twin, then a twin of the twin, and given back first to last, so it kept the twin in the scene pass: that one
  material found its program in both passes, 1,302 times in 612 frames (`b17/m-churnwho-high`). Now a twin is never lent
  again, the materials go back last first, and a part is listed once (2b69ebf8).
- **High now:** no material finds its program 20 times in 10 s of a run (`mx/a/m-churnwho-high2`, a getter on each
  material's `precision`, read only by three's `getParameters`). The base: 22 a frame. Medium with the kind twins: 116
  in 1,060 frames (`b11/m-churn-med3`), against about 3 a frame on the base.
- **Medium, a session warmed** (`b19/m-churnwho-med-steady`: the getter from the title on, four runs and a fifth, about
  150 s): two materials are read more than 40 times, the terrain's (169) and a prop's (`#37`, 59), and every read is
  outside a draw: three's `compile`, which walks the whole scene for the chunks and pieces that come in
  (`holdUnready`). No material finds its program again in a draw. What is left of `getParameters` in the allocation
  (0.38 MB a second in a first run) is those compiles.
- **Found on the way, a look question for the main lane:** on High and Ultra the rider's parts and the things that move
  on their own (lift chairs, birds, figures, flags: `after.adopt`) are drawn again over the rebuilt frame with the lens
  on the after and hero layers, where no light stands. The toon material takes only the sun's shadow from three's
  lights (`materials.ts`, `NUM_DIR_LIGHT_SHADOWS`), so the rider that is seen on High and Ultra takes no cast shadow
  (Medium's and Low's do). Putting the sun on those layers too would give them their shadows and end the last program
  re-checks (the rider's parts, twice a frame), but it changes what a player sees: it wants a blind pair first. Not done.

### 2c. A first run's code is not yet optimised: two measures, a first run and a session warmed

- **V8's tiers.** Read with `%GetOptimizationStatus` in the page (`.playwright/perf2-natives-headless.config.json`):
  13 s into a first run, the app's frame body, `frameRun`, `world.frame`, the camera's `update`, the rider's, the
  scaler's and the tier controller's were still in V8's baseline tier (Sparkplug), which boxes every double it makes.
  A function called once a frame takes thousands of calls to be optimised (in node the scaler's `frame` was baseline
  after 3,000 calls). After four runs (about 2.5 minutes) most are optimised (Maglev or TurboFan); the camera's
  `update` (some 1,300 lines) and the terrain's were still baseline in one probe of three (`b6/*-alloc-steady`,
  `post`). So a first run's allocation is the higher of the two, and both are given.
- **Two V8 traps found and closed in the controllers** (in node on the built module, 60,000 warm frames, TurboFan):
  a `for (const x of doubles)` boxes every value, and so did storing `isNaN(x) ? Infinity : x` into a typed array.
  The tier controller, the scaler and the quantiles made 10.6 KB of garbage a frame; now 48 bytes.
- **The sim's ground is about 400 bytes of garbage a call even optimised** (node, `Course.ground` and `safeX` on all
  eight, 100,000 calls each after warming: 662 to 721 bytes for the two on the five, 170 to 486 on the newer three).
  Its helpers (`shapeAt`'s `Object.assign`, the noise lattices, `lerp`, `mix32`) return boxed doubles across calls
  V8 does not inline. The render asks it thousands of times a second (the chunks' builds, the landing march, the near
  snow, the ghosts' shadows, the decals, the figures, the sound's listener), and the sim is closed (436).

| (MB a second, Pinecrest, a mid-50 save) | Medium, a first run, 6 to 21 s in | Medium, run 5, after four runs | Low, run 5 |
|---|---|---|---|
| the base (42279cb) | 20.3 (`b1/b-alloc-med`) | 16.0 (`b6/b-alloc-steady`) | 10.1 (`b19/b-alloc-low-steady`) |
| this branch, the landing march, the ribbons, the poses, holdUnready, the after pass | 19.5 (`b2/m-alloc-med`) | 13.6 (`b6/m-alloc-steady`) | |
| and the twins (9f2a33f5) | 20.1 (`b12/m-alloc-first`), 2.2 of it the take bank | 13.4 (`b12/m-alloc-steady`) | 7.9 (`b12/m-alloc-low-steady`) |
| and the takes' phasor (7a260da5) | **18.1** (`b19/m-alloc-first2`) | | |

- **The take bank** (`audio/takes.ts`: the sound's recorded takes, made a slice at a time in the sound's frame pass,
  1.5 ms a frame on the title and 0.4 in a run) made 2.2 MB a second of a first run's garbage: its partials ran as a
  generator, which V8 runs
  unoptimised, so every sample's doubles were boxed. The phasor now runs a slice at a time in a plain function the
  generator calls (7a260da5): every take the same to the bit (`tests/takesphasor.test.ts`, and all 17 takes hashed
  before and after), and gone from the list. Still left for the sound's owner: the crowd's cheer take makes about 50 MB
  of garbage as it is made (687 bytes a sample), mostly on the title.
- A first run's figure moves by about a megabyte a second from sitting to sitting (how much course streams in the
  window); a warmed run's is steadier.

### 2d. The heap over a session (DECISIONS 435: flat over ten runs; perf0 read 0.27 MB a run)

`b9/m-mem-18` (this branch, a mid-50 save, eighteen runs: Run Again, a switch to Gablefall, the Daily, a switch to
Pinecrest; each ridden 8 s, carried to the line, the results 3 s, then a forced GC):

| runs | 1 | 5 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| heap MB | 27.9 | 34.1 | 36.8 | 38.4 | 38.8 | 39.1 | 39.1 | 39.2 | 39.6 | 38.3 | 38.9 |
| programs | 90 | 91 | 95 | 97 | 97 | 97 | 97 | 97 | 99 | 97 | 97 |

- **Flat from run 11:** 38.3 to 39.6 MB over the last eight runs (0.07 MB a run end to end, within a run's own swing);
  the DOM 764 to 805 nodes, the listeners 112 to 115, the programs 97 (99 for one run), the geometries level by
  mountain. The base's fourteen (`b0/b-mem-14`) ended 40.0 at run 14 against this branch's 39.1.
- **What the early runs' growth is** (`b9/m-heapdiff`: the heap after run 4 and after run 12, the objects the second has
  that the first did not, summed by kind and by five holders up): of the net 3.1 MB, 2.2 MB is V8's own compiled code
  (as more of the game's functions are optimised: section 2c), 0.8 MB the probe's own frame ledger (`window.__L`), and
  the rest shaders' text and small objects. The set pieces' crowd figures and spots (`landmarks.ts figures`, `extras`)
  are made again each run and let go; nothing of the game's own grows run on run.

## 3. Ride at 4x (DECISIONS 436: the run's pieces compiled after the title is up, out of sight, as a switch does)

- **Done.** `world.ts loadPieces`: the boot's compile behind the veil neither waits for the run's pieces' chunk
  (`runpieces`: the spirit, the landing aid, the chaos, the charm gates) nor takes them into its passes. They are built
  as their chunk lands, their programs asked for at once beside any compile that runs (`compileLate` on the roots while
  they are still out of the scene, with the scene's lights), and put in the scene once the compile is done; a Ride
  waits for them in the scene, not compiled (a piece whose program is not ready sits a frame out, `holdUnready`).
- **What it gave: nothing measurable at 4x.** The 4x timeline (`b4/*-4x-*`: a fresh cache and save, Ride clicked the
  moment it is in the page, App methods timed, the page's clock from navigation), base / branch:

| | Ride in the page | the click lands | the compile behind the veil done | `startRun` |
|---|---|---|---|---|
| base, two loads | 1.48, 2.00 s | 2.65, 2.88 | 3.17, 3.14 | 3.69, 3.50 |
| branch, two loads | 2.21, 2.11 | 3.26, 2.90 | 3.10, 3.19 | 3.79, 3.56 |

- **smooth1's measure, again** (`load1/load4x-*`: round 10's `r10-smooth.js load` at 4x, a cleared cache and save each
  round, Ride clicked as it appears; navigation to the run's first frame): the base 2.62, 3.90, 3.14 s; this branch
  2.99, 3.34, 3.57. A second pass a minute later read 13 to 15 s on both after its first round (the click to the run
  11.5 to 13 s). Something outside the page held the machine then, and the bugcheck came three minutes after, so that
  pass is left out.

- **What holds a Ride at 4x is the boot itself, not the pieces.** The page's first long task (`import.then`: the main
  chunk evaluated and `App.build`, the World made) runs from 0.36 to 2.20 s at 4x (1.84 s, `m-4x-1`'s Long Animation
  Frames); nothing is drawn or clicked until it ends. The title's compile then ends at 3.1 s whatever the pieces do
  (their programs were ready at 2.96 s, compiled beside it), and the start (`startRun`, 280 ms at 4x) follows on the
  next frames. Two seconds at 4x would need the boot's first task under about a second at 4x: the World built across
  frames behind the boot screen, or what it builds cached between visits (the bar is a first visit, which a cache
  cannot help). That is a restructuring of the boot, not a lane's hunk.

## 4. The scaler's step without a long frame (DECISIONS 436: "a cheaper step, the post stack into a scaled target")

- **How.** Under the post stack the scaler no longer resizes the canvas. `post.ts setResScale` sizes every pass of the
  stack at the scaled frame (the scene's targets, the reconstruction, the occlusion, the shafts, the lens, the bloom),
  and the composite, the stack's last pass, draws into the whole canvas, which keeps its size: it reads the smaller
  picture and fills the canvas from it, as the browser's scaling of a smaller canvas did, so it is the blit. A step
  resizes the stack's targets only. What draws itself in pixels into the scene (the particles' points, the spirit, the
  lantern, the weather) takes the scaled pixels (`world.ts scenePixels`, after smooth1's 9b200a3). Low draws to the
  canvas with no stack, and is resized as before.
- **Why not smooth1's 9b200a3.** It scaled the scene's targets alone, so the reconstruction, the lens and the bloom
  stayed at the frame's size, and on High it saved the GPU almost nothing. Here every pass is at the scale, as the
  canvas's own resize had it, and only the composite is drawn at the canvas's size.

### 4b. The step, measured (`b5/`: 1920 x 1080, High, Frostfang, so the GPU is the bound: 20 to 47 ms a frame)

The scale stepped from the page every 1.5 s through 0.85, 1, 0.72, 0.6 and back (`*-step-high*`, two passes each,
base and branch in turn), and the scaler left to itself for 40 s (`*-free-high`):

| | the step's own call | the frames after a step | the GPU's median at 1 / 0.85 / 0.72 / 0.6 (pass 1) |
|---|---|---|---|
| base (the canvas resized) | `renderer.setSize` up to 156 ms (106 in pass 2; 37 to 79 ms free) | 67 to 167 ms, ten of eleven steps over 50 | 35 to 47 / 33 to 38 / 24 to 30 / 20.5 |
| this branch (the stack's targets) | `post.setResScale` 0.3 to 1.1 ms | 17 to 50 ms, none over 50 | 23 to 45 / 23 to 38 / 17 to 23 / 16.6 |

- **No step costs a long frame now**, and the scaled frame saves the GPU what the canvas's resize saved (the composite,
  drawn at the canvas's size, is the only pass that does not shrink; within the place-to-place noise here).
- Free, the scaler stepped six times in 40 s on both (1 to 0.72 to 0.6, and back up as the place allowed): the base's
  steps took 37 to 79 ms each and one left an 83 ms frame; the branch's took under 1 ms, and its frames after them
  17 to 33 ms.
- **Again on the build with the twins** (`b14/*-free-high-3`, 40 s each, the same place): the base's six steps took
  3.6 to 102.5 ms in `renderer.setSize` (four of them followed by frames of 100, 50, 50 and 117 ms); the branch's under 1 ms, no
  frame after one over 33. The GPU's median by the scale it drew at, over three such sittings (`b5`, `b11`, `b14`): at
  0.6 the base 15.2 to 15.6 ms, the branch 15.2 to 15.5; at 0.72 the base 18.8 to 20.2, the branch 17.6 to 19.3. The
  composite's own pass at the canvas's size costs nothing measurable here.

### 4c. A step taken back that had saved (the matrix's High and Ultra on Pinecrest)

- **What held High at 47 fps.** In `mx/b/high-m0` the scaler stepped to 0.85 half a second into the run and took the
  step back two seconds later, then held the full scale for 30 s (`DEEPER_RETRY_S`) at 40 to 48 fps. The step had
  saved: the GPU ran 23.5 to 24.3 ms at 0.85 and 29.4 in the second back at 1. It was judged against the second before
  it, 21.3 ms, the run's lighter first frames; the place grew heavier under the step, which read as a step that saved
  nothing. Ultra the same (`ultra-m0`: 21.6 before, 21.6 at 0.85, 24.3 back at 1), and the base alike (`b13`, `b7`).
- **The fix** (`quality.ts`, mine): a take-back is checked by its first full second back above. If that second runs
  more than 3% over what the step's own second measured, the step had saved after all: the hold is let go, and the
  scaler steps again at once (two scales if far over, as before). Once in `DEEPER_RETRY_S`, so a place whose GPU swings
  as much as a step does cannot see-saw: a second take-back inside it holds as before. A step that saved nothing (the
  same GPU at both scales) is still taken back and held. `tests/quality.test.ts`: two new tests, both failing on the
  old scaler (the first is Pinecrest's case: 21 ms before the step, then 29 ms at the full scale, 80% of it by the
  pixels).
- **Measured against the base** (`b21/`, Pinecrest, 25 s of a run, base and branch in turn):

| | the base: fps, GPU p50 / p95, the scales | this branch: fps, GPU p50 / p95, the scales |
|---|---|---|
| High, pass 1 | 54.7, 16.7 / 24.9, 0.85 then 1 | **58.6**, 15.4 / 19.5, 0.85 0.72 0.85 0.72 0.85 1 0.85 |
| Ultra | 48.8, 19.0 / 27.8, 0.85 then 1 | **59.9**, 14.5 / 18.1, 0.85 0.72 0.6 0.72 0.85 |
| High, pass 2 | 52.2, 17.8 / 24.0, 0.85 then 1 | **59.2**, 14.8 / 18.8, 0.85 0.72 0.85 0.72 |
| Medium, Frostfang | 60.0, 13.2 / 16.8, 0.85 1 0.85 1 | 60.0, 13.2 / 17.2, the same |

  In this sitting the branch's first step was kept, not taken back, so `b21` shows the branch's scaler as a whole
  against the base's; `b22` sets the branch with the check against the branch without it.
- **The check alone** (`b22/`: this branch built without it, `dist/r11-perf2-nofix`, against with it; Pinecrest, two
  passes each of High and Ultra, in turn). Where the first step was taken back, without the check the full scale was
  held for the rest of the run: High 54.5 fps (GPU 16.9 / 23.4), Ultra 52.0 (17.2 / 27.4). With it, the one take-back
  (Ultra, pass 2) was let go 69 frames later and the scaler went to 0.72 and 0.6: 56.2 fps. Where the first step was
  kept, both alike: 57.1 to 59.6 fps. Every run 0 errors.
- **Each step's frames** (`b21`, `b22`): the longest of the six frames after each of the branch's 63 steps is 17 to 50
  ms but one, 133 ms three frames after the step of two scales that followed the let-go (its callback 4 ms, its GPU
  20 ms; not seen after any other step here, nor in `b5`, `b11`, `b14`). The base's steps on High and Ultra (the
  canvas resized): 50 to 117 ms after each; on Medium 17.

## 5. Medium floored at 0.85 (DECISIONS 436)

`quality.ts TIER_FLOOR` (Low 0.6, Medium 0.85, High 0.6, Ultra 0.6) and `ResolutionScaler.setTier`, set at the build
and at each tier change (`app.ts`): Medium's scaler stops at 0.85, two steps at once included, and a scale under a new
tier's floor is left at once. Held by `tests/quality.test.ts` (a GPU far over budget for 30 s leaves Medium at 0.85 and
the others at 0.6; a High at 0.6 switched to Medium goes to 0.85).

## 6. Ultra's first picture, and what a run's first frames compile

- **What smooth1's 217 ms frame was** (`shots/r11/smooth1/final2/m-ultra-oldrun.json`, re-read): the run's first picture
  compiled four shaders and linked two programs (the page's programs 97 to 99), and the frame after waited 185 ms in
  20 asks of the driver for them (`getProgramParameter`, three's link status): a program first needed in the run, made
  in the frame that drew with it. The GPU's 190 ms was that frame's.
- **What a run's first frames still make** (`b7/*-ultra-*`, the programs the page has after the run against those it
  had at Ride, `pre` and `post`): on every tier and mountain three or four, the same on the base and this branch: three
  plain shader materials (custom shaders `125` to `131`: made with the run's own things), one or two shadow depth
  programs for new casters, and on the Old Run a stone toon (`LAMP_AIR`, `STONE`). The scene's own are held out of their
  first frame until linked (`holdUnready`, round 10); what the reconstruction's after pass draws was not.
- **Closed for the after pass** (`postfx/after.ts prepared`): a thing moved to the after layer (a lift's chairs, a set
  piece's bells, a trail's kites) or a rider's part put on the hero layer has its programs for that pass compiled out
  of sight first (no lights, through the pass's own scene, into a target of its kind) and goes on its layer only once
  they have linked and had their first use; meanwhile the scene pass draws it, as before it was moved.
  `tests/afterprepare.test.ts`.
- **Measured in this sitting, Ultra, Ride 4 s after the title** (the run's start and first picture, the longest frames):
  base on the Old Run 83, 67, 50 ms in three loads, on Pinecrest 50; this branch on the Old Run 67. No frame over 100 in
  any. The 217 ms did not come back on the base either (smooth1 saw it once in four): it is a race between a link and
  the frame that first draws, which the branch now closes for the after pass; the scene's three new programs at a run's
  start are `holdUnready`'s and cost 7 to 8 ms of link status asks here.
- **A cold first visit's run start** (DECISIONS 435: no 117 ms frame; `load1`, `cold2`, `cold3`: round 10's cold probe,
  a cleared cache and save, Ride clicked as it appears, base and branch in turn; `cold3` with WebGL's calls and the
  App's and the World's methods timed frame by frame, `scripts/playtest/r11-perf2-cold.js`): **not met on either
  build.** The run's first picture (its third frame) is 100 to 133 ms on the base in six loads, 100 to 117 on the branch
  in four of six (`cold2`'s two under 100). In it, the same on both: `frameRun` 91 to 99 ms, of which three's
  `render` 58 to 66: about 320 first uploads of geometry (`bufferData`, 14 to 17 ms), 4 to 8 shaders compiled and 2
  to 4 programs linked in the frame, 5 new render targets; the lake's mirror 6 to 7 ms. The geometry is the run's own,
  made at `startRun` and `beginRun` (37 ms, two frames before) and first drawn here: the start's ground and pieces,
  which the title, standing far down the course, never drew. The programs (`cold4`, each new one named by the custom
  uniforms its fragment shader declares): in that frame a shader material with `uIceMood` (`uLit`, `uShade`, `uDeep`,
  `uSunColor`, `uFog`) and a shadow depth program for a new caster; two frames later one with `uCut` and one with
  `uBody`, `uLens`, `uNear`. The same four on both builds.
- **What a cold visit holds before the run, on both builds** (`cold3`, `cold4`): the set pieces' build on the title,
  `setPieces.update`, is 113 to 272 ms in one frame (a site made there and then, section 1b); the first press on the
  page (`DOMWindow.onpointerdown`, app.ts's listener: `askRide` and the sound's `unlock`) runs 177 to 357 ms of script by
  Long Animation Frames, though `askRide`, `unlock`, `buildCore` and `create`, each timed in `cold4`, recorded nothing:
  where in that task the time goes is not settled here; and idle callbacks of 156 to 215 ms.

## 7. Low's new costs (the lamplit line, the motes, the stage dressing, the set pieces)

At 1x on this desk Low holds 59.8 to 60 fps in every cell of the matrix, set pieces and the Long Night included, so
each new cost was measured on the base (42279cb) with the CPU slowed 6x, the thing on against the thing off (hidden from
the page, or `prewave` for the set pieces: smooth1's base before wave A, b42ecab), at the same place, in turn.
`b8/` once, `b8b/` twice more. The callback is the frame's own script (p50, ms at 6x).

| the thing | on: fps, callback | off: fps, callback | verdict |
|---|---|---|---|
| the lamplit line (`at` its stretch) | 21.7, 28.3 | 21.5, 28.6 | nothing measurable |
| the motes (a run, 25 s) | 21.7, 26.4 / 23.4, 24.5 / 23.2, 23.4 | 37.6, 13.9 / 22.5, 25.1 / 23.7, 23.6 | nothing: the first pair was noise, the next two even |
| the stage dressing (`at` 1250 to 1530 m) | 22.2, 27.5 / 26.9, 22.6 / 29.9, 19.9 | 30.5, 22.4 / 34.1, 18.1 / 29.8, 20.5 | at most 2 to 5 ms of callback at 6x (under 1 ms at 1x); the third pair, its window the same length, even |
| Pinecrest's set pieces (rings, slide, steps) | 38.3, 29.1, 37.1 | 20.8, 29.2, 38.1 | nothing |
| Frostfang's collapse | 19.3, 34.8 / 24.7, 25.2 | 47.2, 11.0 / 28.3, 21.8 | the dearest: 3 to 24 ms of callback at 6x |
| Frostfang's race and gates | 34.4 and 40.1 / 28.1 and 33.3 | 42.0 and 33.2 / 40.3 and 44.1 | 2 to 8 ms of callback at 6x |

- **The one to look at is Frostfang's collapse**: in both passes the slowest set piece against the same stretch before
  wave A. At 1x it is inside the frame (the Long Night on Low, which rides Frostfang: 59.9 fps); on a phone's CPU it is
  where Low would drop frames first. Not traced or fixed here (the set pieces are course2's, merged since).
- The set pieces' win and the lamplit line's moment are inside these windows, not timed apart.

## 8. Looks: what was meant to stay the same, and what I looked at

No change on this branch is meant to change a picture, so no blind pair was run. The after pass's twins and the kind
twins share the material's uniforms and defines (the same program; a twin keeps its own light entries only, which
three fills as it fills the material's); the scaled frame is the same stack at the same scale, filled into the canvas
by one linear blit as the browser's scaling of a smaller canvas filled it; the takes are the same bit for bit. I looked
at the end frames of a High, an Ultra and a Medium run on both builds (`b13/*-end.png`, Pinecrest, Sakura and
Gullhaven, 10 s in): the rider, the scarf, the ghosts, the sky and the snow alike on both, nothing missing or dark. The
one look question found is the main lane's (the rider's shadow on High and Ultra, decision 3).

The take-back's check (4c) changes when High and Ultra draw at a lower scale, not what a scale looks like: on Pinecrest
they now go to 0.72 (Ultra to 0.6) where the base held 1 at 48 to 55 fps. Those scales and floors are 436's, judged
there, so I ran no new blind pair; the main lane may want one of a High run in motion at 0.72 against 1. I looked at
`b21/b-high-pine-1-end.png` and `b21/m-high-pine-1-end.png` (High, 25 s in, the branch's just after a step to 0.85):
the same place, the branch's a touch softer, nothing missing, dark or torn.

## What is met, and what is still short

| DECISIONS 435 and 436 | where it stands |
|---|---|
| a run's allocation under 4 MB a second | **short**: a first run 18.1 (the base 20.3), a session warmed 13.4 (16.0), Low warmed 7.9 (10.1). Decision 1 |
| the heap flat over ten runs | **met**: 38.3 to 39.6 MB over runs 11 to 18 |
| Ride at 4x within 2 s | **short**: 3.0 to 3.6 s, the base 2.6 to 3.9. Decision 2 |
| the scaler's step without a long frame | **met**: the step's own call under 2 ms (the base up to 156); no frame over 50 after 62 of 63 steps, one of 133 (section 4c) |
| Medium floored at 0.85 | **met**, with its tests |
| Ultra's first picture without a 200 ms frame | **met** in this sitting: 50 to 83 ms, and the after pass's programs prepared |
| a cold first visit's run start without a 117 ms frame | **short** on both builds: 100 to 117 on the branch, 100 to 133 on the base. Decision 8 |
| every mode smooth | the Long Night's start (117 to 200 ms) and a set piece made in one frame (up to 235 ms at a Run Again) are short, on the base too. Decisions 5 and 6 |

## Every hunk in a shared file, or one another lane owns (each marked "Round 11, the perf2 lane")

- **`src/game/app.ts`** (shared): the `posePool` field and `pooledPose()` beside `ghostPoses`; `pooledPose` in place of
  `emptyPose()` in the run's frame, the title's reel and the results' frame (three lines); the reel's own `reelPoses`
  map (two hunks in `watchReel`'s closure); `this.scaler.setTier(...)` at the build and in the tier's `apply`.
- **`src/render/world.ts`** (shared; the warm, prime and `beginRun`, the renderer's targets and the snow are mine):
  `resize()` through the new `scenePixels()`; `setRenderScale()` under the post stack; `setQuality()` resets the stack's
  share; `loadPieces()` and `mountPieces()` (the run's pieces off the boot's compile); `mountPieces()`'s spirit viewport
  at the scene's pixels; holdUnready's `oneMat` (a field and one line) and its kind twins (the `kinds` field and one
  line); the after pass's `host` set beside the post stack (one line).
- **Not on a wave B lane's list, touched for allocation or frame cost:** `src/render/landing.ts` (the touchdown march,
  `MARCH_BLOCK`, `MARCH_CLEAR`, the ring's colours), `src/render/trailforms.ts` (the ribbons' colours, the kites'
  quaternion), `src/render/overlook.ts` (the compose frames' material), `src/render/postfx/pipeline.ts` (`configure`
  lets the after pass's twins go on a tier without the reconstruction: one line), `src/audio/listen.ts` (where a
  site's crowd and a flock stand, kept across the run: `edge`'s cache), `src/audio/takes.ts` (`partial` exported for its
  test, its phasor in `phasor()`).
- Mine: `src/game/quality.ts`, `src/render/post.ts`, `src/render/postfx/after.ts`, `src/render/kindtwins.ts`, the tests
  (`quality`, `landingmarch`, `afterprepare`, `kindtwins`, `takesphasor`), the probes (`scripts/playtest/r11-perf2-*`,
  `r11-matrix.js`'s options, `.playwright/perf2-natives-headless.config.json`).

## What the main lane must decide (each with my recommendation)

1. **The allocation target (435: under 4 MB a second).** Not met, and not reachable with the sim closed: the sim's
   `Course` makes about 400 bytes of garbage a `ground` call even optimised, the render asks it thousands of times a
   second (the chunks' builds, the landing march, the near snow, the ghosts' shadows, the decals, the figures, the
   sound's listener), three boxes every changed vec3 it uploads (1.1 to 1.4 MB a second, per program per frame), and
   the course's streaming builds new geometry all the way down. *Recommend:* keep the bar as a direction, not a gate,
   for this release: judge a session warmed (run 5) at its own figure, with what is left named by source in these
   notes; and open the sim in round 12 for an allocation pass on `Course` alone (`shapeAt` without `Object.assign`,
   the noise lattices and `ground`'s helpers kept from boxing across calls), held bit for bit by `tests/five.test.ts`
   and every record's replay. That is the one change left that moves the figure by megabytes.
2. **Ride at 4x within 2 s.** Not met (the 4x timeline: `startRun` 3.5 to 3.8 s on base and branch alike). The pieces
   are off the boot's compile as 436 asked; what holds it is the boot's first task (1.84 s at 4x) and the title's own
   compile. *Recommend:* accept the figure for this release and record it; a 2 s Ride at 4x needs the World built across
   frames behind the boot screen, a round's work on the boot, not a lane's hunk.
3. **The rider's shadow on High and Ultra** (section 2b): the rider that is seen there is drawn again with no lights, so
   it takes no cast shadow, where Medium's and Low's do. *Recommend:* a blind pair of High frames under a tree's or a
   gate's shadow, the sun put on the hero and after layers against today's; if the lit one is picked (I expect it,
   since it is Medium's look), take it. (The program re-checks it caused are closed either way, by the twins.)
4. **The scaler's actuator.** *Recommend:* take this branch's (the post stack at the scale, the canvas kept): a step
   costs under 2 ms where the canvas's resize cost up to 156; the softer frame at a step is the same pixels as before.
   Keep Medium's floor at 0.85, and take the take-back's check (section 4c): a step judged against a lighter second
   before it no longer holds High and Ultra at the full scale for half a minute (Pinecrest: 54.5 and 52.0 fps held,
   56.2 to 59.9 with the scaler free).
5. **The Long Night's start** (section 1b): Ride's click builds the first leg's course (`world.setCourse`, 83 to 85 ms
   inside the click), and the frame after is 117 to 133 ms, on every tier and the phone, on the base too. *Recommend:*
   set the night's first leg when the night is picked on the title, behind the switch's veil as a title chip does, so
   Ride starts on the next frame. It changes what the title stands on (the leg's mountain), so it is yours to call; the
   hunk is a few lines in app.ts (`newNight` and `ride`).
6. **A set piece made in one frame** (section 1b): smooth1's start piece made in a held frame of its own at a run's
   start (200 to 235 ms on High and Ultra at a Run Again after a moody run), and the same build at once wherever a site
   comes within three chunks unmade (113 to 272 ms on a cold visit's title; 211 to 266 at the probe's carry). On the base
   too. *Recommend:* make such a piece one of its steps a frame (the steps are already the idle path's units: `makeNow`
   runs them all at once), in frames that draw nothing at a run's start, so no frame holds a whole piece. The set pieces
   are course2's and smooth1's code (`landmarks.ts`, app.ts `startRun`), so I left it to you.
7. **Frostfang's collapse on Low** (section 7): the dearest of the new set pieces on Low, 3 to 24 ms of frame callback at
   6x, inside the frame at 1x on this desk. *Recommend:* course2 traces it at 6x before the release; nothing else new on
   Low costs a measurable frame.
8. **A cold first visit's run start** (section 6): not met on either build (the run's first picture 100 to 133 ms: three's
   first uploads of the run's geometry, the programs it compiles in that frame, its new render targets). *Recommend:*
   draw the run's scene once, out of sight, in the frames between `startRun` and its first picture (as the start's
   pieces get frames of their own now), so the uploads and the links land on frames that draw nothing.
9. **A cold visit's first press, and the cheer take:** the first press on the page holds a task of 177 to 357 ms (app.ts's
   pointerdown listener, both builds), which the methods it calls do not account for (section 6); and the crowd's cheer
   take makes about 50 MB of garbage as it is made (687 bytes a sample), mostly on the title. *Recommend:* a CPU profile
   of a cold visit's first press by the sound's owner or the load lane before the release; and the cheer's recipe given
   the take bank's plain-function treatment (7a260da5).
