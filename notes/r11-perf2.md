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
  game, UI or sound function up its stack (a sim function's garbage belongs to whoever asked it).
- **The machine** was shared with first2 and course2 throughout, on mains. Frame rates are indicative; causes, counts
  and sizes are settled. Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf2/`.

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
  neither pass finds the rider's programs again each frame.
- **Found on the way, a look question for the main lane:** on High and Ultra the rider's parts and the things that move
  on their own (lift chairs, birds, figures, flags: `after.adopt`) are drawn again over the rebuilt frame with the lens
  on the after and hero layers, where no light stands. The toon material takes only the sun's shadow from three's
  lights (`materials.ts`, `NUM_DIR_LIGHT_SHADOWS`), so the rider that is seen on High and Ultra takes no cast shadow
  (Medium's and Low's do). Putting the sun on those layers too would give them their shadows and end the last program
  re-checks (the rider's parts, twice a frame), but it changes what a player sees: it wants a blind pair first. Not done.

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

### 2c. A first run's code is not yet optimized: two measures, a first run and a session warmed

- **V8's tiers.** Read with `%GetOptimizationStatus` in the page (`.playwright/perf2-natives-headless.config.json`):
  13 s into a first run, the app's frame body, `frameRun`, `world.frame`, the camera's `update`, the rider's, the
  scaler's and the tier controller's were still in V8's baseline tier (Sparkplug), which boxes every double it makes.
  A function called once a frame takes thousands of calls to be optimized (in node the scaler's `frame` was baseline
  after 3,000 calls). After four runs (about 2.5 minutes) most are optimized (Maglev or TurboFan); the camera's
  `update` (some 1,300 lines) and the terrain's were still baseline in one probe of three (`b6/*-alloc-steady`,
  `post`). So a first run's allocation is the higher of the two, and both are given.
- **Two V8 traps found and closed in the controllers** (in node on the built module, 60,000 warm frames, TurboFan):
  a `for (const x of doubles)` boxes every value, and so did storing `isNaN(x) ? Infinity : x` into a typed array.
  The tier controller, the scaler and the quantiles made 10.6 KB of garbage a frame; now 48 bytes.
- **The sim's ground is about 400 bytes of garbage a call even optimized** (node, `Course.ground` and `safeX` on all
  eight, 100,000 calls each after warming: 662 to 721 bytes for the two on the five, 170 to 486 on the newer three).
  Its helpers (`shapeAt`'s `Object.assign`, the noise lattices, `lerp`, `mix32`) return boxed doubles across calls
  V8 does not inline. The render asks it thousands of times a second (the chunks' builds, the landing march, the near
  snow, the ghosts' shadows, the decals, the figures, the sound's listener), and the sim is closed (436).

| (MB a second, Pinecrest at Medium, a mid-50 save) | a first run, 6 to 21 s in | run 5, after four runs |
|---|---|---|
| the base (42279cb) | 20.3 (`b1/b-alloc-med`) | 16.0 (`b6/b-alloc-steady`) |
| this branch, the landing march, the ribbons, the poses, holdUnready, the after pass | 19.5 (`b2/m-alloc-med`) | 13.6 (`b6/m-alloc-steady`) |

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

- **What holds a Ride at 4x is the boot itself, not the pieces.** The page's first long task (`import.then`: the main
  chunk evaluated and `App.build`, the World made) runs from 0.36 to 2.20 s at 4x (1.84 s, `m-4x-1`'s Long Animation
  Frames); nothing is drawn or clicked until it ends. The title's compile then ends at 3.1 s whatever the pieces do
  (their programs were ready at 2.96 s, compiled beside it), and the start (`startRun`, 280 ms at 4x) follows on the
  next frames. Two seconds at 4x would need the boot's first task under about a second at 4x: the World built across
  frames behind the boot screen, or what it builds cached between visits (the bar is a first visit, which a cache
  cannot help). That is a restructuring of the boot, not a lane's hunk.

## 5. Medium floored at 0.85 (DECISIONS 436)

`quality.ts TIER_FLOOR` (Low 0.6, Medium 0.85, High 0.6, Ultra 0.6) and `ResolutionScaler.setTier`, set at the build
and at each tier change (`app.ts`): Medium's scaler stops at 0.85, two steps at once included, and a scale under a new
tier's floor is left at once. Held by `tests/quality.test.ts` (a GPU far over budget for 30 s leaves Medium at 0.85 and
the others at 0.6; a High at 0.6 switched to Medium goes to 0.85).

## Every hunk in a shared file, or one another lane owns (each marked "Round 11, the perf2 lane")

- **`src/game/app.ts`** (shared): the `posePool` field and `pooledPose()` beside `ghostPoses`; `pooledPose` in place of
  `emptyPose()` in the run's frame, the title's reel and the results' frame (three lines); the reel's own `reelPoses`
  map (two hunks in `watchReel`'s closure); `this.scaler.setTier(...)` at the build and in the tier's `apply`.
- **`src/render/world.ts`** (shared; the warm, prime and `beginRun`, the renderer's targets and the snow are mine):
  `resize()` through the new `scenePixels()`; `setRenderScale()` under the post stack; `setQuality()` resets the stack's
  share; `loadPieces()` and `mountPieces()` (the run's pieces off the boot's compile); `mountPieces()`'s spirit viewport
  at the scene's pixels; holdUnready's `oneMat` (a field and one line).
- **Not on a wave B lane's list, touched for allocation or frame cost:** `src/render/landing.ts` (the touchdown march,
  `MARCH_BLOCK`, `MARCH_CLEAR`, the ring's colours), `src/render/trailforms.ts` (the ribbons' colours, the kites'
  quaternion), `src/render/overlook.ts` (the compose frames' material). Mine: `src/game/quality.ts`,
  `src/render/post.ts`, `src/render/postfx/after.ts`, the tests (`quality`, `landingmarch`).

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

## What the main lane must decide (each with my recommendation)

1. **The allocation target (435: under 4 MB a second).** Not met, and not reachable with the sim closed: the sim's
   `Course` makes about 400 bytes of garbage a `ground` call even optimized, the render asks it thousands of times a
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
   since it is Medium's look), take it, which also ends the rider's two programs a frame.
4. **The scaler's actuator.** *Recommend:* take this branch's (the post stack at the scale, the canvas kept): a step
   costs under 2 ms where the canvas's resize cost up to 156; the softer frame at a step is the same pixels as before.
   Keep Medium's floor at 0.85.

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
  (as more of the game's functions are optimized: section 2c), 0.8 MB the probe's own frame ledger (`window.__L`), and
  the rest shaders' text and small objects. The set pieces' crowd figures and spots (`landmarks.ts figures`, `extras`)
  are made again each run and let go; nothing of the game's own grows run on run.
