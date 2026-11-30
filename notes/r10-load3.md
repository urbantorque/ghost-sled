# Round 10: the load3 lane (the first script under 2.5 MB, the load lanes' last step)

Written as I went. The summary is at the end; what the main lane must decide is just before it.

## The job

My brief is `notes/r10-briefs/load3.md`. The bars (DECISIONS 413, 427):

- the JavaScript fetched before the title (the entry and its modulepreloads in index.html) is 2.5 MB minified or less
  (2,441.4 KiB);
- a click on Ride starts the run within 0.25 s at 1x and 1 s at 4x; Ride works within 2 s of load at 4x on a warm
  program cache (my part apart from the compile's);
- the first frame is no slower than `round-10` at my cut (load2's 4x figure settled first);
- no new long frame: the run's first 10 s have no more frames over 100 ms than the base, and a switch's veil stands no
  longer.

Mine: the run-only render pieces through `world.loadRunWorlds`, and `palette.ts` per mountain, fetched before the World
is built.

## Builds and method

- **The base** is `round-10` at 7b833ed, my cut. It is built from a scratch copy of the tracked files (not the main
  checkout), with the module graph and hidden maps. My worktree built at the cut gives the same files by name and hash,
  so the copy is the cut.
- **Before load2,** for the first frame question: `round-10` at 9686d07 (the load2 merge's first parent), from a second
  scratch copy.
- **The tools:** load2's `r10-bundle.mjs`, `r10-seams.mjs`, `r10-load.js`, `r10-click.js` and `r10-load-smoke.js`, and
  the round's `stills.js` and `blind-pairs.mjs`. New here:
  - `scripts/playtest/r10-load3.sh`: jobs in one take of the browser slot, a fresh browser each, the heavy slot held as
    well for timing jobs, and the machine's state (mains or battery, the CPU's load) written beside each job.
  - `scripts/playtest/r10-palette-dump.ts`: every palette the game asks for, written out, to compare two trees value
    for value.
  - `scripts/playtest/r10-load3-switch.js`: how long a switch's travel veil stands, builds interleaved.
  - `scripts/playtest/r10-load3-boot.js`: a first visit before its first frame (the first script in, the mountain's
    light, the main thread's long tasks), builds interleaved.
  - `scripts/playtest/r10-load3-pieces.js`: whether the run's pieces are in before the title is first drawn.
- Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/load3/` (`bundle/base.txt` and `bundle/d.txt` are
  the chunk tables in full; `bundle/final.txt` the last build's; `boot/`, `click/`, `switch/`, `smooth/`, `pieces/`,
  `smoke/`, `stills/`, `pairs/` with the key in `keys/`, `truth/`, `machine.log`).

## The chunk table, before and after

KiB minified (1,024 bytes); * is fetched before the title (the entry and its modulepreloads in index.html). Base:
`round-10` at 7b833ed (`bundle/base.txt`). load3: this branch at d66f454 (`bundle/d.txt` has it by module).

| chunk | base | load3 | what |
|---|---:|---:|---|
| * index (the main chunk) | 2,046.8 | 1,105.4 | the game |
| * meshes | | 808.1 | three.js's renderer half and the render modules the run's pieces and the mountains' worlds share with the main chunk (the bundler's split, below) |
| * three.core | 226.6 | 226.6 | three.js's core |
| * course | 90.8 | 90.8 | the course |
| * standing, sim | 66.1 | 4.9, 61.2 | the sim and the record codec (the sim split from the codec: the landing aid reads one of its numbers) |
| * palette | | 11.3 | what is left of palette.ts: the base palette, the hours, the journey's machinery, Low's poster |
| * garage, results, sledsounds, dom | 99.2 | 99.2 | as before |
| * roster, charms, tricks, chaos, sleds, motion, beats | 25.7 | 25.7 | shared data, as before |
| * preload-helper | | 1.5 | vite's preload helper (the main chunk's own until now) |
| **before the title** | **2,554.2 (2.62 MB)** | **2,433.6 (2.49 MB)** | gzip 811.2 to 778.2 |
| runpieces | | 69.6 | the run's own render pieces (23.7 gzip) |
| alpinelight ... lanternlight | | 4.3 to 9.0 each | each mountain's light (1.9 to 3.1 gzip) |
| moods | | 5.9 | the chaos moods, shared by the eight lights |
| everything else | as before | as before | |

The bar is met by **7.8 KiB** (2,433.6 against 2,441.4; the last build, `dist/sit/load3g`; `bundle/d.txt` is the same tree before
the last two boot changes, 2,432.9), and by 13.5 with one chunk.

## The seams, each with its saving and its cost

Savings are the first script's, minified, measured build against build in the order they went in (`bundle/a.txt` to
`d.txt`).

| step | before the title | saving |
|---|---:|---:|
| the cut (7b833ed) | 2,554.2 | |
| 1. the run's render pieces: chaos visuals, landing aid, the lantern in the world | 2,502.4 | 51.8 |
| 2. each mountain's light, palette.ts's per-mountain code and tables | 2,452.4 | 50.0 |
| 3. the chaos moods, beside the lights | 2,446.8 | 5.6 |
| 4. the charm gates, beside the run's pieces | 2,432.9 | 13.9 |
| (5. one chunk for the first script, a chunking rule: not taken, see below) | (2,427.2) | (5.7) |

The two seams the brief named came to 101.8 KiB, not the 115 load2 estimated: palette.ts's per-mountain part is 53.0
KiB of its 68.0 (measured by source range through the hidden map), and every chunk boundary costs glue. They left the
first script 5.4 KiB over. Steps 3 and 4 are the same two seams carried one piece further: the moods are palette.ts's
last per-look code, and the charm gates are a run-only render piece that already built itself on idle time.

### 1 and 4. The run's own render pieces: 65.7 KiB

- **What.** `src/render/runpieces.ts` (new) is a chunk of `chaos.ts` (the chaos events' visuals), `landing.ts` (the
  landing aid), `spirit.ts` with `breaks.ts`, `wardfx.ts` and `skygates.ts` (the lantern in the world: the sky gates, a
  ward's lantern, a dash's light, what breaks), and `charmgates.ts` (the charm gates and a showdown's marker). 69.6 KiB,
  23.7 gzip. world.ts reads them as types; `chaos`, `landing`, `spirit` and `charmGates` are null until they are in, and
  every call into them is null-safe. The fireworks stay in the main chunk (the climax's world imports them); SpiritFx
  still makes its own.
- **Where they go.** Each root goes into an empty anchor that stands where the root stood in the scene's children, so
  the scene's order is the base's. They are built on the course, the tier, the viewport, the mirror and the light as
  they stand then (`mountPieces`: the constructor's, setQuality's, resize's and the palette's own calls, made once).
  The frame's reduced motion reaches the effects' hub (`fx.reduced`) before they are in, as SpiritFx's call did.
- **When.** The World asks for them two frames after it is built, once the first frame is up, and `loadRunWorlds` (the
  app's idle queue, a press on the title, a Ride) asks for the same chunk. The compile behind the title's veil, already
  running, takes them into the pass they land in (`warm`: at the end of a pass it waits for the world's own loads still
  on their way and asks for what came in beside the scene's programs), so they cost the veil no pass of its own, and
  it cannot end without them: they are in the scene and compiled before the title is drawn, and a run never compiles
  them. If they ever land after it (a fetch that failed, asked again), their programs are compiled out of sight without
  the veil, as the title's preheat does, and marked compiled (`compileLate`). The charm gates, which built their mesh
  on idle time, build it at once when they come in under the veil (`joinNow`): on idle time they came in up to 2 s
  after the title at 4x, after a quick Ride.
- **Five orders timed before this one** (the bars, below): built in the World's constructor after the boot waited for
  them (`load3c`), or asked for at the boot and built as they landed (`load3d`, `load3e`), the first frame at 4x came
  0.1 to 0.2 s later; asked for two frames after the World without the pass taking them in (`load3`), or with the
  veil's first pass waiting for them (`load3b`), the veil held a pass longer, Ride clickable 0.2 to 0.3 s later. The
  order kept (`load3f`, `load3g`) has neither of those costs; what is left at 4x is the light's (below).
- **What waits.** A Ride waits for them as it waits for the set pieces' worlds (`loadRunWorlds` resolves once both are
  in). The title's sky gates (six hung on Pinecrest's title shot, on both builds) are in from its first drawn frame.
- **Cost.** One 70 KiB chunk (24 KiB gzip) fetched and run under the veil after the first frame.
- **Rolldown's split.** With the pieces a chunk of their own, the bundler moved three.js's renderer half and the render
  modules the pieces share with the mountains' worlds into a preloaded chunk of their own (`meshes`, 808 KiB), and the
  sim out of `standing` (`sim`): 19 files before the title, not 15. The bytes are the same; the first frame is checked
  below.

### 2 and 3. Each mountain's light: 55.6 KiB

- **What.** `src/render/light/<biome>light.ts`, one per mountain (4.3 to 9.0 KiB each): what was the mountain's case in
  `biomeBase`, `clearSkies`, `round7`, `visualLift` and `valuePass`, and its rows of `JOURNEY`, `ALT_HOURS` and
  `PLACES`, moved there as they stood, comments and all (a one-off script over the TypeScript tree; every case ended in
  its return, none fell through). `light/moods.ts` (5.9 KiB) holds the six chaos moods' cases; every light carries it,
  so it is one chunk the eight share and comes with the first light. palette.ts keeps the base palette, the moods'
  shared finish, the blending, the hours, the journey's machinery and Low's poster (11.3 KiB, from 68.0), and dispatches
  to the mountain's light. `JOURNEY`, `ALT_HOURS` and `PLACES` are registries a light fills as it loads, so every reader
  reads them as before.
- **Every value is as it was.** `scripts/playtest/r10-palette-dump.ts` writes every palette the game asks for: each of
  the eight at both hours, getPalette in every mood, the journey with its course's places every 25 m down the course
  over and under a roof, the stamps, the dusk, the swatches and a blend. Run on the cut's tree and on this branch, the
  two files (12,726 entries, 19.4 MB) are byte for byte the same.
- **When.** The App asks for its mountain's light in its constructor and builds the World, the UI and their wiring once
  it is in (`build`, the constructor's second half until now); `main.ts` keeps the boot screen up until then. Every
  other light is asked for on idle once the title is up (`loadLights`, after the run's pieces).
- **What waits.** A switch on the title that comes before its light waits for it under the travel veil
  (`showMountain`, `whenWorldReady`), and its hour pick shows once it is in. A Ride waits for its mountain's light, or
  every light for a Long Night or a Trial (which may ride another), as it waits for the pools. The garage and the
  portraits wait for Pinecrest's. Which mountains have another hour is known before any light (`hasAltHour`, held to
  the lights by a test). The World makes a switch it is asked for before the light is in once the light lands, behind
  a compile's veil (a guard for any path I missed; none is known).
- **Cost.** A first visit fetches its mountain's light and the moods (two small chunks, in parallel) after the main
  chunk has run, and builds the World once they are in. The fetch itself is 3 to 9 ms on this laptop; a CDN adds a
  round trip on a connection already open. But the boot split at that wait costs more at 4x than the round trip: with
  Pinecrest's light put back in the first script for a test (`load3h`, not kept), the first frame at 4x was 1,192 ms
  against the cut's 1,256 and this branch's 1,322 (ten rounds each, interleaved). That is the one figure this lane
  leaves worse than the cut; the main lane must decide (below).

## The bars, interleaved against round-10 at my cut

Release builds served by one `vite preview --outDir dist/sit --port 4926` from this worktree: `pre` (round-10 at
9686d07, before load2), `cut` (7b833ed), `cut1` (the cut with every first-script module in one chunk), and this branch
as it went: `load3`, `load31` (one chunk), `load3b` to `load3g` (the orders of the run's pieces, above), `load3h` (a
test: Pinecrest's light in the first script). `load3g` is the branch's last build (d66f454). Each job a fresh browser,
warmed on each origin first, builds interleaved (the order turns each round), each round a first visit (the HTTP cache
and the save cleared). On mains (BatteryStatus 2) throughout; the CPU's load before and after each job is in
`machine.log` (14 to 100%: the deck3 lane's reader rounds and the main lane shared the laptop). **Indicative only**; the
main lane's quiet sitting decides. Within a sitting a build's rounds spread 100 to 300 ms at 4x, often in two clusters, so
only medians of six to ten rounds, side by side, are given.

### The first frame (`boot/boot*.json`, `r10-load3-boot.js`)

From navigation: the first script in (every file the HTML names), the first frame (`gs-first-frame`), and the main
thread's long tasks before it ("busy"). Medians, ms, 1x / 4x:

| sitting | cut | the others |
|---|---|---|
| 13:16, six rounds | 471 / 1,270 | pre 469 / 1,272; cut1 471 / 1,333; load3 390 / 1,186; load31 409 / 1,253 |
| 13:51, six | 469 / 1,228 | load3 447 / 1,106; load3b 316 / 1,132 |
| 14:04, six | 454 / 1,306 | load3b 349 / 1,236; load3c 430 / 1,464 |
| 14:29, six | 413 / 1,144 | load3c 379 / 1,350; load3d 324 / 1,292 |
| 14:37, six | 425 / 1,255 | load3c 377 / 1,309; load3e 328 / 1,353 |
| 14:46, six | 416 / 1,158 | load3e 345 / 1,297; load3f 327 / 1,267 |
| 15:08, ten | 402 / 1,165 | **load3g 329 / 1,320** |
| 15:16, ten | 471 / 1,256 | **load3g 411 / 1,322**; load3h 417 / 1,192 |

- **Load2's question, settled for these sittings: no.** Before and after load2 the first frame is the same (469 and 471
  ms at 1x, 1,272 and 1,270 at 4x). The 150 ms load2 saw at 4x was the machine, so its three shared chunks stay.
- **One chunk does not help** (cut1 against cut, load31 against load3): one 2.4 MB file comes in later than 15 or 19
  in parallel, and the work is the same. It saves 5.7 KiB of glue; not taken (the main lane has it if it needs bytes).
- **At 1x this branch's first frame is sooner in every sitting**, 60 to 90 ms (load3g: 329 against 402, 411 against
  471): 121 KiB less script to compile and run before it, and the run's pieces built after it.
- **At 4x it is later: 1,320 against 1,165 and 1,322 against 1,256** (load3g, ten rounds each), with 100 to 140 ms more
  long-task time before it. It is the light's wait, not the pieces: with Pinecrest's light in the first script
  (`load3h`) the same tree's first frame at 4x is 1,192, sooner than the cut's 1,256. Every order of the pieces that
  built them before the first frame (`load3c`, `load3d`, `load3e`) was later still.

### A click on Ride, and Ride working (`click/click7.json`, `r10-click.js`, 15:08, five rounds; and `click6`, 14:48)

The click comes the moment the veil lets it through. Medians, ms:

| | cut 1x | load3g 1x | cut 4x | load3g 4x |
|---|---:|---:|---:|---:|
| the click's own cost (pointer down to the run's phase) | 247 | 181 | 700 | 691 |
| Ride works (the run's phase, from navigation) | 917 | 945 | 2,859 | 2,840 |
| and at 14:48 (`load3f`, four rounds) | 946 | 919 | 3,086 | 2,755 |

- **Within 0.25 s at 1x:** met in the median on both (load3g 140 to 316 ms; the cut 104 to 429): a round over it is the
  audio device opening on the press (36 to 197 ms on either), as load2 found. **Within 1 s at 4x:** met on both
  (load3g 639 to 757).
- **My part apart from the compile's, at 4x:** a click that comes before the idle chunks are in waits for the director
  first on both builds (223 ms after the press on load3g, 258 on the cut); the run's worlds, which now carry the run's
  pieces, are in 10 to 20 ms after it on both, so my part is 0 to 20 ms (35 in one 1x round). The compile's part is the
  veil, from the first frame to the click going through: 731 to 1,088 ms on load3g, 685 to 1,239 on the cut.
- **Ride within 2 s at 4x** is short on both, as load2 found (2.8 s): the first frame, the veil's compile and the click.

### No new long frame (`smooth/*.json`, `switch/*.json`)

- **The run's first 10 s** (`r10-smooth.js` ride mode from a first visit's Ride, the tier the game picks: Medium here,
  three rides each, interleaved). At 1x (`f-*`, 14:49): one frame over 100 ms in every ride on both, the run's first
  (117 to 133 ms); over 50 ms 1 to 3 on the cut, 1 to 2 on load3f. At 4x (`g4-*`, 15:10): over 100 ms 4, 6 and 4 on the
  cut, 4, 4 and 3 on load3g, the same frames on both (the first at about 700 ms, one near frame 30 at about 400).
  Earlier orders that built the pieces late (`load3`, `load3d`) had a second run frame of 67 to 83 ms where the cut's is
  33 to 50; `load3c` and `load3f` do not.
- **A switch's veil** (`r10-load3-switch.js`: a mid-50 save on Pinecrest, the title held 3 s, the chip for each of four
  mountains, two rounds each, interleaved; `switch6`, 14:52). Medians cut / load3f: Gablefall 1,301 / 1,285 ms, Ember
  1,315 / 1,318, the Old Run 1,291 / 1,286, Lanternfall 1,292 / 1,292 (the cut's first Gablefall, its snow's first
  compile, 9,365). The longest frame under the veil 50 to 150 ms on both, at most one over 100 ms a switch on either.
  Every switch reached its mountain; no console line.

## Every screen still opens (what a script touched, and what I looked at)

- **The release smoke** (`r10-load-smoke.js`, `smoke/load3g.json` and its frames; the same on `load3` and `load3f`): a
  first visit, the title up and Ride clicked, the run 3 s in; then a mid-50 save switched to each of the eight
  mountains under the veil and ridden. Every switch reached its mountain and every Ride its run, every rider in; no
  console line on any build. Each switch's page booted on the mountain the last one left (the save keeps it), so the
  boot that waits for a mountain's light was run on all eight. I looked at the frames: the title on Pinecrest as the
  base draws it, a run with its HUD and three charm arches ahead, Lanternfall's title with its canal lanterns, a run
  through Gablefall's town with its charm gates and ghosts.
- **The run's pieces are in before the title is drawn** (`r10-load3-pieces.js`, `pieces/*.json`, three first visits at
  1x and three at 4x on each build): on every round the run's pieces were in before the compile behind the veil ended,
  and the title's shot had its six sky gates hung, as the base's does.
- **r9-truth on the dev server** (`truth/`, desk, the branch's last tree, d66f454): the titles (fresh and mid-50, the Cup and the
  Daily picked), every sheet (the garage's six shelves, both rooms, the league, The Twelve, medals, the Almanac, the
  album, settings, pause, photo mode), the first results with Details, and Run Again four times. Every one opened; no
  console error or warning; its two notes ("almanac tabs: none", "album tabs: none") are the base's rooms, as the load
  lanes found. I looked at the garage on its Sled shelf (lit as Pinecrest is, its light loaded for it) and the first
  results (Run Again with its goal, Home, Details, the next mountain's card).
- **Not looked at:** the phone, and the dev harness.

## The look

- **No value moves.** The palette dump is byte for byte the base's (above). The pieces are the same objects, built on
  the same course, tier, viewport and light, with their roots where they stood in the scene.
- **Stills at an equal page time on all eight** (`stills.js`: a pool rider replayed on a virtual clock, Ride at 15 s on
  both builds, High, at 200 and 800 m; `stills/cut/` and `stills/load3f/`): the same tick at the same metre on both
  (the sim's), but not the same pixels (SSIM 0.54 to 0.96): the field's riders are picked with the page's own randomness
  (two builds put different ghosts in the same run), and the camera eases toward the rival it is given, so the framing
  moves with them; snow and spray are random too.
- **So the differences went to a fresh critic as blind pairs** (`blind-pairs.mjs`, all sixteen, the new frame on a seeded
  side, the key in `keys/`; opus at extra effort, told only that the two frames of a pair are the same moment rendered
  twice and which differences to set aside, and asked to judge the world's rendering). **15 of 16 the same; in the
  sixteenth it picked the new frame** (Sakura at 200 m: the base's frame has no torii gate on the left bank and no
  stone terrace on the right; the new frame has both). **The old picked in 0 of 16.** I looked at that pair: the base
  frame is missing two of the course's set pieces at that moment, which the new one draws. Why the base's frame lacks
  them I did not settle (a piece filled late sits out until its program is ready, smooth2's `holdUnready`, is the
  likeliest); on this branch they are there.

## Hunks in shared files

- `src/render/world.ts` (imports, the seams, their call sites and the boot's order):
  - imports: `ChaosVisuals`, `LandingAid`, `SpiritFx` and `CharmGates` as types; `fx` from fxhub.ts; `lightReady` and
    `loadLight` from palette.ts;
  - module level, after `JOURNEY_LOW_MS`: `piecesMod`, `piecesFetch` and `askRunPieces()` (new; `loadPieces` asks through it);
  - fields: `spirit`, `chaos`, `landing` and `charmGates` nullable (no longer built where they were declared or in the
    constructor), the three anchors `spiritAt`, `landingAt`, `chaosAt`, `pieces`, `piecesAsk`, `fwNoRed`, `lateIn`,
    `lightFor`;
  - the constructor: the four pieces' construction and setup lines out; the anchors in the scene where their roots
    stood; after `this.warm()`, `loadPieces` two animation frames later;
  - `warm` (one hunk, the wait on my pieces the brief allows): at the end of a pass, the world's own loads still on
    their way are waited for, and when the run's pieces came in during the pass (`lateIn`) their programs and their
    shadow stand-ins are asked for beside the scene's, so the pass takes them in;
  - `resize`, `setQuality`, `setCourse`, `setMirrored`, `setMood`, `journey`, `beginRun`, `update`, `trickOf`,
    `onEvent`, `charmFx`, `showdownFx`: each call into a piece made null-safe (`?.`, or a guard); `journey` keeps
    `fwNoRed`; the frame sets `fx.reduced` itself while the pieces are not in;
  - `setCourse`: a switch whose mountain's light is not in waits for it (`lightFor`, `loading`, `warm`);
  - `loadRunWorlds` (now the set pieces' worlds and the run's pieces), and new after it: `loadPieces`, `mountPieces`
    (which has the charm gates build their mesh at once under the veil), `compileLate`;
  - `fireworks` getter: `this.spirit!`;
  - `sledPortrait`: waits for Pinecrest's light beside the portrait chunk.
- `src/game/app.ts` (imports, call sites and the boot's order):
  - imports: palette.ts's `LIGHT_IDS`, `hasAltHour`, `lightReady`, `loadLight`, `loadLights` (not `ALT_HOURS`);
  - fields `world`, `ui` and `input` declared definite (`!`): they are built in `build()`;
  - the constructor stops after `loadPool`: it asks for the mountain's light, and builds at once when the light is in; new after it: `lightAsk`, `builtDone`, `built`, `build()` (the constructor's second half, its
    lines unchanged but `root` read as `this.root`; `builtDone()` at its end);
  - the UI's `whenWorldReady`: waits on `lightWait` first;
  - `start()`: builds first when the constructor could not (the light retried every half second, 20 times at most);
    `later(() => loadLights())` after `loadRunWorlds`;
  - `showMountain`: waits for the mountain's light when it is not in (`lightWait`, new beside the title's section);
  - `openGarage`: waits for Pinecrest's light beside the garage chunk;
  - `ride()`: waits for the mountain's light, or every light for a Long Night or a Trial, beside the pools;
  - `hourHere` and `hourPicked`: `hasAltHour(...)` for `ALT_HOURS[...]`; `hourModel`: no pick until the light is in;
  - the two `this.world.landing.timeToLand` reads: `?.timeToLand ?? Infinity`.
- `src/main.ts`: the boot screen comes down on `app.built` (was at once after `start()`).
- `src/render/charmgates.ts`: `joinNow()` (new), and `join(now)` builds at once when asked to (else on idle, as before).
- `vitest.config.ts`: `setupFiles: ['tests/setup-light.ts']`.
- `scripts/playtest/r10-held.ts` (the deck lanes' tool): `HELD_DECLS` holds each light file's `LIGHT`, as it held
  palette.ts's `ALT_HOURS`.
- `scripts/playtest/far-bench.ts`, `low/build-bench.ts`, `places-plan.ts`, `props-tris.ts`: `await loadLights()` after
  their imports.
- Not touched: `ui.ts`, `vite.config.ts`, `save.ts`, `spineview.ts`, `contract.ts`, the deck, the shaders, `src/sim`,
  `src/bot`, `src/data/ghosts`. Kept clear of `world.primeGroundAt` and `reelCut` and of app.ts `endReel` (the main lane's).
- New: `src/render/runpieces.ts`, `src/render/light/*.ts` (eight lights and `moods.ts`), `tests/load3seams.test.ts`,
  `tests/setup-light.ts`, `scripts/playtest/r10-load3.sh`, `r10-load3-boot.js`, `r10-load3-pieces.js`,
  `r10-load3-switch.js`, `r10-palette-dump.ts`. Moved, not changed: palette.ts's per-mountain cases and tables and its
  six chaos moods (palette.ts 4,559 lines to 1,006).

## What the main lane must decide

1. **The first frame at 4x.** On this branch it is 1,320 and 1,322 ms against the cut's 1,165 and 1,256 (ten rounds
   each, two sittings), while at 1x it is 60 to 90 ms sooner in every sitting and Ride works at the same time at both
   throttles. The cause is the boot's wait for the mountain's light, not the bytes or the pieces: with Pinecrest's light
   (and the moods it carries) in the first script the same tree's first frame at 4x is 1,192, sooner than the cut. That
   costs 12.8 KiB of the first script, more than the 7.8 KiB margin, so I did not keep it. Choices: take it with the
   one-chunk rule (5.7 KiB back: about 1.4 KiB of margin, too thin while deck3 adds words); or take it and move the
   moods out of the lights into a chunk of their own with their own waits (a Ride, the title's Trial pick), for about
   6.9 KiB (about 0.9 KiB of margin); or let the quiet sitting judge the 4x figure as it stands first. A first visit is
   always Pinecrest, so the test build is what a first visit would get.
2. **The first script's margin is 7.8 KiB.** deck3 is still adding words, and most of the deck is in the first script
   (load2's section on what is left). If its merge takes the first script back over 2,441.4 KiB, the cheapest lever I
   measured is the one-chunk rule (5.7 KiB, no sooner and no later in the first frame; one line in `vite.config.ts`,
   `build.rolldownOptions.output.codeSplitting: { groups: [{ name: 'app', tags: ['$initial'] }] }`). The next is the
   deck's words that game modules read at load (about 75 KiB, the deck lanes').
3. **The two pieces beyond the brief's seams:** the chaos moods (5.6 KiB, the last per-look code in palette.ts) and
   the charm gates (13.9, a run-only render piece that already built itself on idle). Without them the bar is missed by
   5.4 KiB.
4. **A `warm` hunk.** The brief left the warm's logic to the smooth lanes, beyond waiting on my pieces. Its one hunk here
   is that wait: a pass that ends with the run's pieces still on their way waits for them and compiles them in that
   pass. Without it every order that kept the pieces off the first frame cost the veil a pass of its own.

## Green

- `npx tsc --noEmit -p .` clean at every commit.
- The full suite (`npx vitest run --maxWorkers=3`, in the heavy slot) on the last tree (d66f454): 131 files, 2,335
  tests passed. On the way it failed once, on the deck bar (`tests/r10plain.test.ts`): the other hours' words moved
  into the light files, which the bar's held list did not know; `r10-held.ts` holds them now.
- New: `tests/load3seams.test.ts` (every light in once loaded; `hasAltHour` held to the lights; no module imports a
  light or the run's pieces statically; palette.ts has no per-mountain case left) and `tests/setup-light.ts`.

## Summary

- **The first script: 2.62 to 2.49 MB** (2,554.2 to 2,433.6 KiB; gzip 811.2 to 778.2), under the 2.5 MB bar by 7.8
  KiB, from four pieces: the run's render pieces (the chaos visuals, the landing aid, the lantern in the world: 51.8
  KiB) and the charm gates beside them (13.9) are a chunk built once the first frame is up; each mountain's light
  (palette.ts's per-mountain code and tables: 50.0) is a chunk of its own, with the chaos moods (5.6) in one the eight
  share, fetched before the World is built on that mountain.
- **Nothing moved but code:** every palette the game asks for is byte for byte the base's; the pieces are built on the
  same course, tier and light where their roots stood; the old picked in 0 of 16 blind pairs of stills on all eight
  (15 the same, one where the new frame draws two set pieces the base's frame lacked).
- **Every screen opens:** the release smoke (a first visit, then all eight switched to and ridden, each booted on its
  own light) and r9-truth (every title, sheet and results screen, Run Again four times), no console line on any.
- **The bars on a shared laptop:** load2's 4x question settled, no. The first frame 60 to 90 ms sooner at 1x and
  **0.07 to 0.16 s later at 4x** (the light's wait: the main lane decides, above). A click on Ride within 0.25 s at 1x
  and 1 s at 4x in the median on both builds; Ride within 2 s at 4x short on both (2.8 s), my part 0 to 20 ms of it. The
  run's first 10 s and a switch's veil: no more frames over 100 ms, and no longer.
