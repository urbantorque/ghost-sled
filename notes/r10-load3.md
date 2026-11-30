# Round 10: the load3 lane (the first script under 2.5 MB, the load lanes' last step)

Written as I go. Other lanes may read it at any time. The summary is at the end.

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
- Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/load3/` (`bundle/base.txt` and `bundle/d.txt` are
  the chunk tables in full; `bars/`, `click/`, `switch/`, `smooth/`, `smoke/`, `stills/`, `machine.log`).

## The chunk table, before and after

KiB minified (1,024 bytes); * is fetched before the title (the entry and its modulepreloads in index.html). Base:
`round-10` at 7b833ed (`bundle/base.txt`). load3: this branch (`bundle/d.txt`, the default chunking; `bundle/d1.txt`
with one chunk, below).

| chunk | base | load3 | what |
|---|---:|---:|---|
| * index (the main chunk) | 2,046.8 | 1,104.7 | the game |
| * meshes | | 808.1 | three.js's renderer half and the render modules the run's pieces and the mountains' worlds share with the main chunk (the bundler's split, below) |
| * three.core | 226.6 | 226.6 | three.js's core |
| * course | 90.8 | 90.8 | the course |
| * standing, sim | 66.1 | 4.9, 61.2 | the sim and the record codec (the sim split from the codec: the landing aid reads one of its numbers) |
| * palette | | 11.3 | what is left of palette.ts: the base palette, the hours, the journey's machinery, Low's poster |
| * garage, results, sledsounds, dom | 99.2 | 99.2 | as before |
| * roster, charms, tricks, chaos, sleds, motion, beats | 25.7 | 25.7 | shared data, as before |
| * preload-helper | | 1.5 | vite's preload helper (the main chunk's own until now) |
| **before the title** | **2,554.2 (2.62 MB)** | **2,432.9 (2.49 MB)** | gzip 811.2 to 778.1 |
| runpieces | | 69.6 | the run's own render pieces (23.7 gzip) |
| alpinelight ... lanternlight | | 4.3 to 9.0 each | each mountain's light (1.9 to 3.1 gzip) |
| moods | | 5.9 | the chaos moods, shared by the eight lights |
| everything else | as before | as before | |

The bar is met by **8.5 KiB** (2,432.9 against 2,441.4), and by 14.2 with one chunk.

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
- **When.** The World asks for them two frames after it is built (after the first frame), and `loadRunWorlds` (the
  app's idle queue, a press on the title, a Ride) asks for the same. The ask is one of the World's loads, so the compile
  behind the title's veil, which runs far longer than two frames, cannot end without them: they are in the scene and
  compiled with the place before the title is drawn. If one ever lands after that compile (a fetch that failed and is
  asked again), its programs are compiled out of sight without the veil, as the title's preheat does, and marked
  compiled, so neither the title nor a run's first jump waits on them (`compileLate`).
- **What waits.** A Ride waits for them as it waits for the set pieces' worlds (`loadRunWorlds` resolves once both are
  in). The title's sky gates and the trees' shake under the reel are in from its first drawn frame.
- **Cost.** One 70 KiB chunk fetched and evaluated under the veil, two frames after the World is built.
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
  chunk has run and before the World is built: one more round trip before the first frame. Served from the same host as
  the main chunk, it is one request on a connection already open. The first frame is measured below.

## The bars, interleaved against round-10 at my cut

Release builds served by one `vite preview --outDir dist/sit --port 4926`: `pre` (round-10 at 9686d07, before load2),
`cut` (7b833ed), `cut1` (the cut with one chunk), `load3` (this branch), `load31` (this branch with one chunk). Each job a
fresh browser, warmed on each origin first, builds interleaved (the order turns each round), each round a first visit
(the HTTP cache and the save cleared). On mains (BatteryStatus 2) throughout; the CPU's load beside each job is in
`machine.log`. The laptop was shared with the deck3 lane's reader rounds and the main lane: **indicative only**; the
main lane's quiet sitting decides.

### The first frame, and load2's question first (`boot/boot.json`, 13:16 to 13:18, six rounds)

`r10-load3-boot.js` reads, from navigation: the first script in (every file the HTML names), the mountain's light asked
for and in, the first frame (`gs-first-frame`), and the main thread's long tasks before it, summed ("busy": the page's
own work, which a shared machine stretches less than the wall clock). Medians of six:

| build | 1x first script in | 1x first frame | 1x busy | 4x first frame | 4x busy |
|---|---:|---:|---:|---:|---:|
| pre (before load2) | 119 | 469 | 274 | 1,272 | 1,057 |
| cut | 118 | 471 | 277 | 1,270 | 1,062 |
| cut1 (one chunk) | 123 | 471 | 273 | 1,333 | 1,100 |
| **load3** | **77** | **390** | **216** | **1,186** | **990** |
| load31 (one chunk) | 98 | 409 | 203 | 1,253 | 1,007 |

- **Load2's question is settled for this sitting: no.** Before and after load2 the first frame is the same at 1x (469
  and 471 ms) and at 4x (1,272 and 1,270); every round of the six is within the spread of the other build's. The 150 ms
  load2 saw at 4x was the machine. So I kept its chunks as they are.
- **One chunk does not help.** The same tree with every first-script module in one file is no sooner (cut1 against cut,
  load31 against load3): the files come in later (one 2.4 MB file against 15 or 19 in parallel) and the work is the
  same. It saves 5.7 KiB of glue; the default chunking is kept, and the main lane has the rule if it ever needs the
  bytes (below).
- **load3's first frame is 81 ms sooner at 1x and 84 at 4x** (17% and 7%), and the main thread does 61 to 72 ms less
  before it: 121 KiB less script to compile and run, and the run's pieces no longer built in the World's constructor.
- **The light's round trip** is in that: asked at 101 to 116 ms at 1x, in 5 or 6 ms later (151 to 237 ms at 4x, in 3 to 6
  ms later), on this machine's own server. On a CDN it is one round trip on a connection already open, before the World
  is built.
- The first sitting of the day (`bars/ff.json`, 13:07, 100% CPU from other lanes) is in the folder: its spread (512 to
  1,751 ms for one build at 1x) says nothing either way.

### A switch's veil, and the run's first 10 s (`switch/switch.json`, `smooth/*.json`, 13:20 to 13:25)

These were taken on `load3` as it stood then (the pieces asked for two frames after the World); the change since
touches only the boot.

- **A switch's veil stands no longer.** `r10-load3-switch.js`: a mid-50 save on Pinecrest, the title held 3 s (the
  idle chunks, every light among them, in), then the chip for each of four mountains, the veil timed from the click to
  its going; two rounds each, interleaved. Medians: Gablefall 1,311 ms on the cut and 1,299 on load3, Ember 1,307 and
  1,318, the Old Run 1,301 and 1,273, Lanternfall 1,314 and 1,331 (the cut's first Gablefall, its snow's first compile,
  7,494). The longest frame under the veil: 51 to 133 ms on both, at most one over 100 ms in a switch on either. Every
  switch reached its mountain; no console line.
- **The run's first 10 s have no more frames over 100 ms.** `r10-smooth.js` ride mode, 10 s from a first visit's Ride
  (the pilot riding, the tier the game picks: Medium on this laptop), three rides each, interleaved: one frame over 100
  ms in every ride on both builds, the run's first (117 to 133 ms, the cut; 117, load3). Over 50 ms: 1, 1 and 2 on the
  cut, 2, 3 and 3 on load3: load3's second run frame read 67 ms in all three, the cut's 33 to 50. That frame's own work
  is small on both (a buffer upload, a query); what lands in it on load3 is a compile poll of three's (a 26 to 31 ms
  setTimeout) that on the cut lands a frame sooner, in the click's own frame. Its source is a compile still running
  when Ride is pressed 2 s after the title: on that build the run's pieces came in two frames after the World and cost
  the veil a pass of its own. The boot now asks for them beside the light; checked again below.

## Hunks in shared files

- `src/render/world.ts` (imports, the seams, their call sites and the boot's order):
  - imports: `ChaosVisuals`, `LandingAid`, `SpiritFx` and `CharmGates` as types; `fx` from fxhub.ts; `lightReady` and
    `loadLight` from palette.ts;
  - module level, after `JOURNEY_LOW_MS`: `piecesMod`, `piecesFetch` and `askRunPieces()` (new);
  - fields: `spirit`, `chaos`, `landing` and `charmGates` nullable (no longer built where they were declared or in the
    constructor), the three anchors `spiritAt`, `landingAt`, `chaosAt`, `pieces`, `piecesAsk`, `fwNoRed`, `lightFor`;
  - the constructor: the four pieces' construction and setup lines out; the anchors in the scene where their roots
    stood; `this.loadPieces(true)` before `this.warm()`;
  - `resize`, `setQuality`, `setCourse`, `setMirrored`, `setMood`, `journey`, `beginRun`, `update`, `trickOf`,
    `onEvent`, `charmFx`, `showdownFx`: each call into a piece made null-safe (`?.`, or a guard); `journey` keeps
    `fwNoRed`; the frame sets `fx.reduced` itself while the pieces are not in;
  - `setCourse`: a switch whose mountain's light is not in waits for it (`lightFor`, `loading`, `warm`);
  - `loadRunWorlds` (now the set pieces' worlds and the run's pieces), and new after it: `loadPieces`, `mountPieces`,
    `compileLate`;
  - `fireworks` getter: `this.spirit!`;
  - `sledPortrait`: waits for Pinecrest's light beside the portrait chunk.
- `src/game/app.ts` (imports, call sites and the boot's order):
  - imports: palette.ts's `LIGHT_IDS`, `hasAltHour`, `lightReady`, `loadLight`, `loadLights` (not `ALT_HOURS`);
    `askRunPieces` from world.ts;
  - fields `world`, `ui` and `input` declared definite (`!`): they are built in `build()`;
  - the constructor stops after `loadPool`: it asks for the mountain's light and the run's pieces, and builds at once
    when the light is in; new after it: `lightAsk`, `builtDone`, `built`, `build()` (the constructor's second half, its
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
