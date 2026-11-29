# Round 10: the load lane (milestone 1, P2: a lighter first load, and the sound engine's start)

Written as I go. Other lanes may read it at any time. The summary and the final figures are at the end.

## The job

The title loads only what the title needs, and a click on Ride starts the run at once (`notes/r10-briefs/load.md`).
The bars (DECISIONS 413):

- the JavaScript fetched before the title is 2.5 MB minified or less (3.52 MB at the base);
- a click on Ride starts the run within 0.25 s at 1x and 1 s at 4x CPU throttle;
- Ride works within 2 s of load at 4x;
- the first frame is no slower than the base build, at 1x and 4x.

## Builds and method

- **The base.** `round-10` at e1197c7, built from this worktree before any change:
  `npx vite build --outDir dist/r10-load-base --emptyOutDir --sourcemap hidden`. Hidden maps add `.map` files only;
  the JS is the release's byte for byte. Its first script is 3,441.6 KiB (3.52 MB), the perf lane's figure exactly.
- **The tools.** The perf lane's `r10-bundle.mjs` (chunks by module, and with `r10-bundle.config.mjs`'s module graph
  the dominator tree of the static imports), `r10-coverage.mjs`, and `r10-smooth.sh`'s load mode. New:
  `scripts/playtest/r10-load.js`, two builds side by side in one browser, interleaved, each round a first visit.
- **A fix to `r10-bundle.mjs`.** Its seam table put module ids down to sources with a pattern that only knew the perf
  lane's worktree (`r10-perf`). From any other checkout every size fell back on the unminified length. It now strips
  any worktree's path or the main checkout's.
- **A correction to the perf lane's seam table.** Its "KiB that would leave" sums a module's bytes over every chunk,
  the ghost worker's included. The sim is in both, so "the sim, 111.5 KiB" is 56.1 KiB of the first script (plus 3.4
  of `replay.ts`). The plan's total of about 930 KiB was about 870.
- Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/load/` (`bundle/base.txt` and `bundle/load.txt`
  are the two chunk tables in full).

## The chunk table, before and after

KiB minified (1,024 bytes); * is fetched before the title (the entry and its modulepreloads in index.html). The load lane's
figures are the branch's last build (`dist/r10-load-final`).

| chunk | base | load lane | what |
|---|---:|---:|---|
| * index (the main chunk) | 3,090.6 | 2,235.0 | the game |
| * three.core | 227.3 | 226.6 | three.js's core |
| * course | 90.8 | 90.8 | the course (the sim's, shared with lazy chunks) |
| * garage, roster, charms, chaos, motion, sledsounds | 33.0 | 33.0 | shared data |
| * beats | | 0.7 | shared by the main chunk and the director's |
| **before the title** | **3,441.6 (3.52 MB)** | **2,585.9 (2.65 MB)** | gzip 1,167.7 to 822.4 |
| core | | 182.2 | the sound engine's heavy half (and its samples' steps) |
| director | | 42.9 | the run's beats |
| legendworld, verbworld | | 41.2, 18.9 | the set pieces' legends and verbs (run only) |
| lanternworld | | 37.8 | Lanternfall's world |
| photo | | 11.9 | photo mode |
| eight pools | | 37.2 to 45.9 each | each mountain's records |
| ghost.worker | 231.3 | 231.3 | unchanged |

The release has 75 files (59 at the base); the package's cap is 1,500 (`scripts/package.ts`).

## The seams, each with its saving and its cost

Savings are the first script's, minified, measured build against build.

### 1. The ghost pools: 292 KiB

- **What.** `src/game/pools.ts` (new). The eight pools were in the first script twice over (app.ts's eager glob and
  twelve.ts), 357 KiB. The title reads only their names, scores, times, stage times and falls (the ladders on its
  cards, The Twelve's times, the medals, the graveyards). So the first script carries `src/game/poolindex.json`
  (27 KiB: every rider without the record, as arrays; written by `scripts/pool-index.ts`, row format in
  `src/game/poolrows.ts`), and each mountain's pool file is a chunk of its own.
- **When.** The title's own mountain's records are asked for in the App constructor, before the world is built, so
  they arrive while it builds. The rest come one at a time in the idle queue once the title is up (`src/game/later.ts`).
- **What waits.** The title reel's riders, until their records are in (they already joined late, once their replays
  came back from the worker). A Ride before the records are in waits for them, then rides (a Long Night or a Trial
  waits for all eight, since it may ride another mountain). A board read before its records keeps the same riders and
  times but is not cached until they are in (the results ride the next rung's record).
- **Same numbers before and after.** `withSlowRiders` gained a `records` switch: with it off, the slow riders come out
  in the same order with the same names, times and stage times, and an empty record. `tests/pools.test.ts` checks the
  index against every pool file, the slow riders before and after the records land, and The Twelve's and the album's
  times against the old reading. If the pools change, `npx tsx scripts/pool-index.ts` writes the index again (the test
  says so when it is stale).
- **Cost.** The title's own pool chunk (37 to 46 KiB) is fetched beside the main chunk's evaluation, so the load mode
  still counts it before the title.

### 2. The sound engine's heavy half: 181 KiB

- **What.** `src/audio/core.ts` and everything only it brings (the synth graph, music, effects, ambience, soundscape)
  are a chunk of their own (`loadAudioCore` in engine.ts). `AudioEngine` itself stays in the first script with its
  whole API, so no caller changed. Its one value import from the effects (`bankLandDelay`) now reads `bankRoll` from
  `cues.ts`, which the engine already used.
- **When.** In the idle queue once the title is up, after what a Ride needs (the director, the run's worlds), with its
  samples and the context (below). A gesture before it lands makes the AudioContext (and resumes and primes it, as
  before); the Core is built into it in the next idle moment once the chunk is in, so the run that tap starts is not
  held up by it.

### 2b. The sound engine's start: the click only resumes the context

Where a click on Ride went (`shots/r10/load/bars/clickprobe.json`, each part timed in the page, the release builds,
1x, a first visit, the click 3 s after the title):

| | the pointer's `unlock()` | `ride()` | the click's own cost |
|---|---:|---:|---:|
| base | 195 to 198 ms (the context and the Core) | 56 ms | about 255 ms |
| load lane | 0.1 to 0.3 ms (a resume) | 59 to 67 ms | about 65 ms |

- **The context.** Making an AudioContext opens the audio device: 33 to 492 ms on this laptop, varying run to run
  (`ctxprobe`). No amount of preparation shortens it, so it is made before the tap: in the idle time after the
  samples (`earlyContext` in engine.ts). A browser makes a context made before a gesture suspended; one that would let
  it run (autoplay allowed, as headless Chrome does) has it suspended at once, and an unmute never resumes it before the
  first gesture (`gestured`), so nothing sounds before a tap, as before. **Chrome (not headless) prints a warning for it
  in the console**, "The AudioContext was not allowed to start": a warning, not an error. If the main lane wants that
  line gone, drop the `earlyContext()` call in `prepare()` and the tap makes the context again (the samples still save
  their part).
- **The Core's samples.** About two thirds of a cold Core's 126 to 166 ms is JS making samples: the noise beds, the
  room's impulse, the bells, the drum kit. They need only the rate, not a context, so `sampleSteps` (core.ts, from
  `bankSteps` and `kitSteps`) makes them a part at a time in the idle time (sixteen steps, none over 34 ms at 1x), at
  48 kHz, the rate most devices' output runs at. The Core made from them took 30 to 36 ms instead of 132 to 162.
  At another rate the Core makes its own, as before. The kit is seeded, so its samples are the same as ever; the noise
  is new noise each time it is made, as it always was.
- **The tap.** `unlock()` is unchanged: it finds the context made, resumes it and primes it (iOS) inside the gesture.
  For the cg lane: the touchend and pointerup unlocks go there as planned; `unlock()` now also sets `gestured` on its
  first line.

### 3. The shaders' indents and comment lines: 224 KiB

Measured on the final build with and without the plugin (`dist/r10-load-notrim`: 2,809.8 KiB, 2.88 MB, against
2,585.9 KiB, 2.65 MB). The commit says 234 KiB: that was measured against an earlier state of the branch.

- **What.** The game's GLSL is in template strings in `src/render`, written to be read: indents on every line and a
  comment for every idea. A minifier never touches a template string's text, so that was about 7% of the first script.
  A build-only transform in `vite.config.ts` (`glslTrim`) takes out each line's indent and every whole-line `//`
  comment, in templates under `src/render` that read as GLSL. Every newline stays (so a shader log's line numbers and
  the module's map stand), text inside a line is never touched (the game's onBeforeCompile hooks find their lines by
  text), and no template outside `src/render` is read. `materials.ts` alone went from 156.7 to 90.9 KiB.
  `tests/glsltrim.test.ts` holds the rules.
- **The main lane must decide.** My brief says `vite.config.ts` is for chunking only. This is a transform, not
  chunking, and it is the largest single saving after the pools. It is one plugin and one line in the plugins list; drop
  the line to take it out. The dev server serves the shaders as written.
- **Cost.** None at run time. The look: the shaders are the same programs; the blind pair and the stills are in
  section 6.

### 4. The director: 43 KiB

`src/game/director.ts` (and finales, charm copy, streak) is a chunk, made in the idle queue. `App.director` is a getter
over it (probes read `__gs.director` as before). Only the title touches it (`mirrored`), and a Ride waits for it.

### 5. The run's own worlds: 98 KiB

- **The set pieces' verbs and legends** (`verbworld.ts`, `legendworld.ts`, `legendforms.ts`, 60 KiB). Neither draws on
  the title: verbworld hides its meshes there, and legendworld draws only in a run. MarqueeWorld makes them in
  `loadWorlds` (idle queue), builds them on the course as it stands, and a Ride waits for them. Until then a set piece
  reads as theirs, so no stand-in is drawn in its place. The paper lantern the climax also hangs moved to
  `src/render/lanterngeo.ts`, so the climax keeps it.
- **Lanternfall's world** (`lanternworld.ts`, 38 KiB): loaded the first time its course is drawn, as round 9's three
  are (`syncLantern` in world.ts, its own root in the scene where its root stood). The forest keeps the canal's ground
  clear from its first chunk, so the canal's reaches are laid from the course alone in `src/render/lanternplan.ts`
  (as `oldrunplan.ts` does for the Old Run) and kept for the course and the tier; the world lays the same reaches from
  the same function. **Cost:** on a first load straight onto Lanternfall its lanterns arrive a moment after the first
  frame, as Gablefall's town does today; on a switch they arrive under the veil.

### 6. Photo mode: 12 KiB

`src/ui/photo.ts` is a chunk, asked for last in the idle queue and at once by a first open that comes before it.

### 7. The Cup's bot pool, after the first results

The week's Cup's rivals were made right after the Daily's, in a second worker, through a first ride. Now they wait
for the session's first results (`cupSoon`). A link to the Cup, and a save that has ridden a Cup before, still have
them made at once, as before. (The Trial's field followed the Cup's and still does.)

### What did not move, and why

- **The sim** (56 KiB, plus 3.4 of `replay.ts`). `src/sim/replay.ts` imports `Sim`, and the title needs the record
  codec before its first frame: `save.ts` checks every saved record as the save loads, and the pools' slow riders are
  records. The sim is closed, so the seam needs a codec module apart from the replayer in round 11.
- **The platform** (7 KiB: the mock or CrazyGames' half): the cg lane's layer.
- **The run's UI and the results** (`hud.ts`, `fx.ts`, `notices.ts`, `results.ts`, `sequence.ts`, `reveal.ts`,
  `hint.ts`, `touch.ts`, `beatsui.ts`: 120 KiB together, measured on the module graph). All of it is built by `ui.ts`
  at boot, and the hud and first lanes are rewriting it now. It is the one large seam left: one chunk behind `ui.ts`,
  made in the idle queue, a Ride waiting for it as it waits for the director. Best done after wave A merges.
- **`palette.ts`** (68 KiB): every mountain's light, hours and places in one module. Per mountain it would be about
  58 KiB less, but every reader of the palette changes. Not this round's risk.

## Hunks in shared files

- `src/game/app.ts` (imports and their call sites only):
  - imports: `pools.ts` and `later.ts` beside the save's import; `Director` and `PhotoMode` as types;
  - the pools' glob and `poolFor` left for pools.ts (one comment line stands where they were);
  - the constructor: `void loadPool(this.mountain.id)` before the world is made;
  - `start()`: the idle queue (director, run worlds, the other pools, photo mode) and `openLater()`;
  - `generateDaily`: the Cup only when `cupSoon()`; `firstRunDone` and `cupSoon` (new, after it);
  - `twelveModel`'s rung: `homeTime(r)` (twelve.ts) for the time;
  - `enterTitle`: `if (this.dir) this.dir.mirrored = false`;
  - `setAttractField`: the reel's riders split into `setReelRiders` (new), re-run when the records land;
  - `boardFor`: a board is kept only once its records are in;
  - `ride()`: waits for the mountain's records, the director and the run worlds before riding;
  - the director field: `dir`, the `director` getter, `loadDirector`, `runWorlds`, `loadRunWorlds`;
  - `openPhoto`: `photoMod`, `loadPhoto`, the open waiting for the chunk; `savePhoto`'s file name from it;
  - `showResults`: the first results set `firstRunDone` and ask for the Cup.
- `vite.config.ts`: `glslTrim` and its helpers (new, after `saveFixtures`), and `glslTrim()` in the plugins list.
- `src/render/world.ts`: the LanternWorld import as a type and lanternplan's; the `lantern` field and its root;
  `syncLantern` (new, before `syncOldRun`); every `this.lantern.` a `?.`; the forest's clearings from the plan;
  `loadRunWorlds` (new, before `sledPortrait`).
- `src/audio/engine.ts` (for the cg lane: the unlock path is unchanged; `unlock()` still makes the context in the
  gesture): `loadAudioCore` (module level), `create()` now makes the context and builds the Core only if its chunk is
  in, `buildCore()` (new, the rest of the old `create()`), `later(loadAudioCore)` in the constructor.

## The bars, before and after

`scripts/playtest/r10-load.js` on the two release builds (`dist/r10-load-base` and `dist/r10-load`, both served by one
`vite preview`), one browser, interleaved (the order turns each round), each round a first visit (HTTP cache, music
cache, save and album cleared) after one warm load of each. On mains power (BatteryStatus 2), the machine shared with
other lanes: **indicative only**; the main lane's quiet sitting decides. Medians of 3 rounds (the phone 2). Raw:
`shots/r10/load/bars/desk-w0.json`, `desk-w3000.json`, `phone-w0.json`.

- **The click's own cost** (`inPage`): the pointer going down to the click handled with the run started, in the page.
  **The click as the script sees it** (`click`) adds the driver's own time (about 70 ms before the pointer goes down)
  and the frame after. The perf lane's bar was measured the second way.
- **An immediate click** comes the moment Ride is in the page, as the perf lane's load mode clicks; **after a look**
  comes 3 s later, when the idle queue is done (at 1x; at 4x it is not, see below).

| bar | probe | base | load lane | verdict |
|---|---|---:|---:|---|
| JS before the title 2.5 MB or less | static (index.html's entry and modulepreloads) | 3.52 MB | 2.65 MB | short by 0.15 MB |
| | load mode (every .js started before Ride is in the page) | 3.52 MB | 2.69 MB (with the title's pool records) | short |
| The first frame no slower | desk 1x | 1,185 ms | 871 ms | meets (27% sooner) |
| | desk 4x | 1,755 ms | 1,319 ms | meets (25% sooner) |
| | phone config 1x / 4x (2 rounds) | 1,005 to 1,132 / 1,900 to 1,986 | 775 to 1,111 / 1,242 to 1,641 | meets |
| A click on Ride starts the run within 0.25 s at 1x | desk, after a look, in the page | 290 ms | **75 ms** (64 to 83) | meets |
| | desk, after a look, as the script sees it | 536 ms | 311 ms | |
| | desk, immediate, in the page | 459 ms | 328 ms (277 to 329) | short |
| | desk, immediate, as the script sees it | 1,155 ms | 842 ms | short |
| | phone config, immediate, in the page | 330 to 859 | 263 to 476 | short |
| ... and within 1 s at 4x | desk, immediate, in the page | 663 ms | 589 ms | meets |
| | desk, after a look, in the page | 586 ms | 584 ms | meets |
| | desk, immediate / after a look, as the script sees it | 1,412 / 1,483 ms | 1,123 / 2,052 ms | short (see below) |
| Ride works within 2 s of load at 4x | desk, immediate (Ride in the page and clicked) | 3,071 ms | 2,485 ms | short by 0.5 s |
| | phone config | 3,132 to 3,471 | 2,083 to 3,080 | short |

What the figures say:

- **After a look, the click is the run's start and nothing else.** `unlock()` takes 0.1 to 0.3 ms (it resumes the
  context made earlier) and `ride()` about 60 ms (`world.beginRun` 37 to 49 of it, then the field). Base's same click
  spent 195 ms making the context and the Core first.
- **An immediate click still makes the context.** The audio device opens in the pointer's handler (33 to 492 ms here),
  then the click waits for the director and the run's worlds (fetched at once, not from the queue). That is the floor
  for a click in the first moment: the device cannot open before a gesture without the early context, and the early
  context waits for the idle time after the first frame.
- **At 4x the idle queue is not done in 3 s, and the auto tier recompiles the title's scene.** The "glGetProgramiv:
  Program object expected" warnings in both builds' 4x rounds are its signature (the perf lane saw the tier step down
  to Low on the title within 4 to 6 s at 4x). A click that lands in a recompile waits for it: the script's 2,052 ms
  (one round 14 s) is that, in both builds. The tier's policy is the smooth lane's; with it held, the 4x click is the
  in-page figure.
- **Ride works at 4x in 2.5 s, not 2.** The first frame at 4x is 1.3 s, and an immediate click then pays the device
  and the run's start.

## Every screen still opens (what a script touched, and what I looked at)

- **The seams on a release build** (`scripts/playtest/r10-load-smoke.js`, `shots/r10/load/smoke/`): a first visit (the
  title's pool records at 435 ms, before the first frame at 662 ms; the sound's heavy half at 751 ms; the director and
  the run's worlds by 1.9 s; every pool and photo mode by 2.4 s; the reel's riders all in by 0.4 s; the sound ready
  the moment Ride is clicked), then a mid-50 save switched to each of the eight mountains under the veil and ridden.
  No console line on any of it. I looked at the frames: the title and a run on each, Lanternfall's lanterns there on
  its title (its world loaded on the switch), Ember's duel with its rival's record.
- **r9-truth on the dev server, a mid-50 save** (`shots/r10/load/truth/`, desk): the titles (fresh and mid-50, the Cup
  and the Daily picked), every sheet (the garage's six shelves, both rooms, the league, The Twelve, medals, the
  Almanac, the album, settings, pause, photo mode), the first results with Details, and Run Again four times. Every
  one opened; no console error or warning. Its note "almanac tabs: none" is the base's rooms (the Almanac is its own
  sheet since round 9's last pass), not a seam.

- **Green.** `npx tsc --noEmit -p .` clean. The full suite (`npx vitest run --maxWorkers=3`, in the heavy slot): 123
  files, 2,196 passed and the 6 expected failures (the plain bars). New: `tests/pools.test.ts`, `tests/glsltrim.test.ts`.

## What the main lane must decide

1. **The shaders' trim** (`glslTrim` in vite.config.ts, its own commit cf8f927): 224 KiB, the same programs. My brief
   kept vite.config.ts to chunking. Keep it or revert that commit.
2. **The early AudioContext.** It is what makes the tap cheap (the device opens in idle time, not in the tap), and it
   costs one console warning in a real Chrome ("The AudioContext was not allowed to start"; headless prints none).
   Keep it, or drop the `earlyContext()` call in `AudioEngine.prepare()` and the tap opens the device again (still
   about 100 ms cheaper than base, from the samples).
3. **The rest of the 2.5 MB.** The branch is at 2.65 MB. The largest seam left is the run's UI and the results
   behind `ui.ts` (120 KiB: hud, fx, notices, results, sequence, reveal, hint, touch, beatsui), best done once the hud
   and first lanes have merged, in wave B or by the main lane; with it the first script is about 2.52 MB. The rest
   needs `palette.ts` per mountain (about 58 KiB) or the sim's record codec apart from its replayer (round 11; the sim is
   closed). I did neither.
4. **The Cup's deferral rule** (`cupSoon`): a save that has ridden a Cup, or a Cup link, still makes the Cup's rivals
   at once. Every other save waits for its first results. Say if every save should wait.

## For the other lanes

- **cg:** `unlock()`'s body is unchanged but for its first line (`this.gestured = true`). Add the touchend and
  pointerup unlocks as planned; they will find the context made and only resume it.
- **smooth:** world.ts hunks are listed above (the lantern's lines, `loadRunWorlds`). Programs: the verbs' and legends'
  meshes are added to the scene in the idle time on the title, before any Ride (a Ride waits for them); Lanternfall's
  world is added when its course is drawn, as the Old Run's is, so it compiles where the Old Run's does. If you
  compile a mountain's programs behind the veil, these are in the scene by then.
- **hud and first:** nothing of yours moved. The 120 KiB seam in `ui.ts` is noted for after your merge.

## The look

- **The shaders' trim changes no shader.** `scripts/playtest/r10-load-glsl.mjs` reads every template string of two builds
  of the same source, one with the trim and one without (`dist/r10-load-notrim`, `dist/r10-load-final2`), in order,
  and compares them with comments out and every run of whitespace made one space (chunk names without their hash).
  All 28,416 are the same; the trimmed build has 235.5 KiB fewer characters over all its chunks. The trim keeps every
  newline and never touches the text inside a line, so no two tokens can join. (A blind pair would judge noise: stills
  of two rides differ anyway, the field and the rider's poses ride to ride on any build. I shot High stills of Pinecrest,
  Lanternfall and Gablefall on both builds, `dist/stills-base`, `dist/stills-load`, and looked at them: the same world,
  the same lanterns on Lanternfall, different fields.)
- **Nothing else drawn changed.** The seams move code, not looks. The verbs' and legends' worlds draw only in a run and
  are in before one; Lanternfall's world arrives as round 9's three do (a moment after a first load straight onto it,
  under the veil on a switch). I looked at the title and a run on every mountain (`shots/r10/load/smoke/`).

## Summary

- **The first script: 3.52 to 2.65 MB** (gzip 1.17 to 0.82 MB), 0.15 MB short of the 2.5 MB bar. Without the shaders'
  trim, which the main lane must keep or drop, 2.88 MB.
- **A click on Ride after a look costs 75 ms in the page at 1x** (base 290): the tap only resumes a context made in
  the idle time, and the run starts. An immediate click still opens the audio device (328 ms; base 459).
- **The first frame is 25 to 27% sooner** at 1x and 4x. **Ride works at 4x in 2.5 s** (base 3.1), short of 2.
- **Every screen opens**, the console is clean on every capture, the suite is green.
- **Still short:** 0.15 MB (the run's UI behind `ui.ts`, 120 KiB, after wave A; `palette.ts` per mountain); Ride at 4x
  in 2 s; the immediate click (the device opens in a gesture unless the early context is in first). All figures are
  a shared laptop's, indicative only.
