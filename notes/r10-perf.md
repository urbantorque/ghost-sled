# Round 10: the perf lane (milestone 0, P0: where the time goes)

Work in progress. Written as I go; the main lane and the other lanes may read it at any time.

## Builds and method

- **The build.** `dist/r10-perf-map`: `npx vite build --outDir dist/r10-perf-map --emptyOutDir --sourcemap hidden` at
  round-10's head (d8af4e0). Its 24 JS files are byte for byte the plain release's (`dist/r10-perf`, compared with
  `cmp`); hidden maps add `.map` files and no `sourceMappingURL` line, so every figure here is the release's, and the
  maps let a profile's minified frames be read as source files. Served with `vite preview` on 4910.
- **`?platform=mock`** on every load: the facade otherwise fetches CrazyGames' SDK from the network (about 2.5 s of
  timeout and an outside request). It is not `?debug`, so the game runs as shipped. Forced tiers use `?debug&tier=X`
  (perf.js's way); the picked tier uses no switch at all.
- **Vite preview serves files uncompressed**, so "fetched" in a local run is the decoded size. GitHub Pages and
  CrazyGames compress: gzip sizes are given beside.
- **The machine.** Intel Arc 130V, 8 logical cores, 16 GB; on mains at the start (BatteryStatus 2, 100%), shared
  with two other lanes and another project's idle node scripts. Frame rates are indicative only. Counts, sizes and
  causes are settled.
- Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/perf/`.

## The tools (new this round)

- `scripts/playtest/r10-bundle.mjs`: every byte of every chunk put down to a source module through the hidden maps,
  by module and by directory, minified and gzipped; with `r10-bundle.config.mjs`'s module graph, the dominator tree of
  the static imports from `src/main.ts`, so each module's subtree is what an `import()` seam there would take out of
  the first script.
- `scripts/playtest/r10-smooth.js`: one run-code script with modes (`ride`, `load`, `coverage`, `memory`, `tier`,
  `hz`), with a ledger put in the page before the game's own script: every frame's interval, and for each frame over
  33 ms what WebGL took inside it (shader compile, link and the sync queries three makes after them; texture, mip and
  buffer uploads), audio set-up (decodes, the worklet, offline renders), fetches, and the Long Animation Frames entry.
- `scripts/playtest/r10-smooth-digest.mjs`: joins a ride's ledger to its devtools trace (garbage collection, style and
  layout, script compile and evaluation, the main thread's busy time, CPU samples put down to source modules) and
  names each long frame's cause.

## 3. The first script, by module

From `r10-bundle.mjs` on `dist/r10-perf-map` (`shots/r10/perf/bundle/bundle.txt`). KiB are 1,024 bytes; MB are
1,000,000.

**Fetched before the title** (the entry and its eight modulepreloads, all in index.html): **3,441.6 KiB, 3.52 MB
minified, 1,167.7 KiB gzipped.** The main chunk alone is 3,090.6 KiB (the brief's "3.09 MB" is this, in MiB; it is
3.16 MB). The other eight: three.core 227.3, course 90.8, garage (the shop's data) 14.8, roster 6.7, charms 5.8,
chaos 4.2, motion 0.9, sledsounds 0.5. The ghost worker (231.3 KiB) is apart: when it is fetched is measured below.

| before the title, by directory | KiB minified | KiB gzip (each module alone) | modules |
|---|---|---|---|
| src/render | 1,588.7 | 562.1 | 91 |
| three.js (three.module 344.0, three.core 225.2) | 574.1 | 143.4 | 3 |
| unmapped: the eight ghost pools (JSON) and the import lines | 331.5 | 179.4 | |
| src/game | 304.5 | 115.0 | 56 |
| src/ui | 230.5 | 81.0 | 30 |
| src/audio | 217.0 | 76.4 | 25 |
| src/sim | 170.1 | 62.8 | 19 |
| src/platform | 15.0 | 6.3 | 7 |
| src/bot | 9.5 | 4.1 | 2 |

The unmapped bytes: rolldown emits a JSON module with no mapping. Line 2 of the main chunk has its first mapping at
column 331,841, and the pools (`{version:1,simVersion:10,mountain:\`pinecrest\`...`) sit before it. The pools are
337 KB as files; app.ts imports all eight eagerly (`import.meta.glob(..., { eager: true })`) and twelve.ts imports
all eight again by name.

The largest modules before the title: three.module.js 344.0 KiB, three.core.js 225.2, src/render/materials.ts 156.7
(most of it GLSL in template strings), app.ts 93.2, rider.ts 69.4, palette.ts 68.0, particles.ts 60.4, meshes.ts
58.8, sim.ts 56.1, post.ts 54.0, ghosts.ts 53.0, sfx.ts 51.7, world.ts 50.5, life.ts 46.4, camera.ts 45.1, massif.ts
44.3, lanternworld.ts 43.0, course.ts 42.1, hud.ts 41.3, sky.ts 39.2, director.ts 36.8. The full list of 80 is in
`bundle.txt`.

**What is already behind `import()`** (255.6 KiB): the three new mountains' worlds (gullhavenworld 48.3,
gablefallworld 41.4, oldrunworld 21.7), produced.json (the stem manifest, 27.6), the audio probe 21.6, reelshow 16.2,
garagescene 16.1, jukebox 15.0, rooms 13.0, the garage UI 11.6, portrait 8.6, books 5.6, cliptake 4.9, clip 3.0.

**The ghost worker** (231.3 KiB): src/sim 167.1 (the whole sim and course), src/bot 56.4, src/game 4.8.

**Seams** (the dominator tree of the static imports from main.ts: what leaves the first script if every static import
of a module became an `import()`; from `bundle.txt`):

| module | KiB that would leave | importers | what it is |
|---|---|---|---|
| src/render/world.ts | 809.9 | 1 | the whole 3D world (the title draws it) |
| three.module.js | 569.2 (with three.core) | 75 | the renderer |
| src/audio/engine.ts | 211.9 | 1 | every sound: engine, music, sfx, ambience, stems |
| src/render/materials.ts | 161.2 | 40 | the shaders |
| src/sim/sim.ts | 111.5 | 11 | the sim (the title's reel replays through it) |
| src/render/marqueeworld.ts | 95.7 | 2 | the set pieces' world, every mountain |
| the eight ghost pools | 41 to 50 each, 357 in all | 2 each | pool records (app.ts's glob and twelve.ts) |
| src/ui/ui.ts | 64.3 | 1 | the screens' root |
| src/audio/music.ts | 58.4 | 1 | the score |
| src/render/landmarks.ts | 55.2 | 2 | towns, tunnels, bridges |
| src/render/legendworld.ts | 45.7 | 1 | the four older mountains' legend moments |
| src/render/lanternworld.ts | 43.0 | 1 | Lanternfall's own world |
| src/ui/menus.ts | 37.6 | 2 | the shop and menus |
| src/ui/results.ts | 25.5 | 2 | the results |
| src/render/verbworld.ts | 19.2 | 2 | the four older mountains' verbs |

(More below once the coverage run says which of these the title runs.)

## 4. The auto tier (from the code; watched below)

`src/game/quality.ts`, wired in `app.ts` (constructor and `frame`) and `world.ts setQuality`.

- **The first guess is from the device, never from timing.** `guessTier()`: Low when `deviceMemory` is 2 GB or less,
  2 cores or fewer, or a software GPU; Medium on a touch screen (`pointer: coarse`), 4 GB or less, 4 cores or fewer, or
  any GPU named Intel, Mali, Adreno or PowerVR; High otherwise. A CPU throttle changes none of this, so a throttled run
  starts where an unthrottled one does. On this laptop (Intel Arc 130V, 8 threads, `deviceMemory` 8): **Medium**.
  A phone-sized window is not a phone: the size plays no part, touch does (the phone config has touch, so Medium).
- **The ceiling.** `autoCeiling()`: Ultra only for a GPU named as discrete (RTX, GTX 10 and 16 and up, Radeon RX, Arc
  A or B). "Arc 130V" is integrated, so the ceiling here is High.
- **Stepping down.** After 1.5 s of warm-up (1.2 s after any change), once 1.5 s of frames are in: a median over the
  last 1.5 s above 19.5 ms steps down one tier at once. Judder also steps down: more than 15% of frames over 21 ms in a
  full 4 s window. Frames over 100 ms and frames while the tab is hidden are ignored (a hitch never counts). So a
  slow device goes Medium to Low in about 3 s, High to Low in about 5.7 s. A tier left for running long is never
  stepped back up to that session.
- **Stepping up.** In a full 4 s window with 2% or fewer frames over 21 ms and the frame's own main-thread work under
  6.5 ms at the 90th percentile, held for 6 s (12 s into Ultra): one tier up, at most twice a session. **The
  controller runs in every phase, the run included**, so it can step up mid-run. P3's "never up mid-run" is not true
  today.
- **What a change costs.** `world.setQuality` sets the pixel ratio, shadows, MSAA, passes, every system's detail,
  then marks every material in the scene `needsUpdate` and calls `prewarm()`, which is `renderer.compile(scene,
  camera)`: a synchronous compile of every program in the scene. Every step, down or up, is a rebuild hitch on the
  frame it happens (measured below).
- **Pixel ratio by tier** (`qualityFor`): Low `clamp(dpr, 0.75, 1)`, Medium `min(dpr, 1.5)`, High and Ultra
  `min(dpr, 2)`. On a desk at DPR 1 every tier draws at 1. On the phone config (DPR 2): Low 1, Medium 1.5, High 2.
  High and Ultra also draw the scene at 0.7 and 0.85 of the frame under the temporal reconstruction, but never fewer
  scene pixels than CSS pixels (`renderScale`): at DPR 1 that floor makes it 1, so the reconstruction saves nothing
  on a desk at DPR 1; at DPR 2 it draws 0.7 (High).

## 5. 144 and 165 Hz: what steps per frame (from the code; the virtual-clock run below)

The sim cannot change with the frame rate: `FixedLoop` (loop.ts) feeds real time into whole 1/60 s ticks and the
render interpolates between the last two (`lerpSnap`, app.ts frameRun); the input is sampled once a tick. So the
sim's state at a tick, the clock at the line and the score are the same at any rate by construction (checked below).
What the code steps per frame rather than per second, in render, audio and UI:

- **The lens's speed blur** (`postfx/lens.ts` render, High and Ultra): the blur is the motion since the last frame,
  scaled to a 60 Hz shutter only when a frame is long (`min(1, (1/60)/dt)`). A short frame is never scaled up, so at
  144 Hz the streaks are 60/144 = 0.42 of their 60 Hz length, and at 165 Hz 0.36. The look at speed changes on a fast
  screen. Fix: scale by `(1/60)/dt` both ways (a fixed shutter), capped where the reprojection breaks.
- **The weather's gust** (`particles.ts follow`): `uGust += (target - uGust) * 0.08` a frame. It eases 2.4 times faster
  at 144 Hz. Seen only when reduced motion is switched (the target is 0 or 1), so it is a fade's speed, not a look.
- **The trail's ribbons** (`trailforms.ts tickRibbons`, the ribbon trail): `ribbonK += (k0 - ribbonK) * 0.08` a frame:
  the ribbons fold and unfold 2.4 times faster at 144 Hz (their length with speed, and at a stop).
- **The temporal reconstruction's history** (`postfx/taa.ts`): a fixed blend a frame, as every TAA is. At 144 Hz a
  moving edge's trail is shorter in time. Standard, and not a fault.
- **The auto tier** (quality.ts) is time-based (windows in seconds, a 21 ms long frame), so a 144 Hz screen never reads
  as judder; its headroom rule (6.5 ms of work) is close to a 144 Hz frame's whole budget (6.9 ms), so a step up on a
  fast screen can leave it just under 144 without ever stepping back down. Not an equality fault.
- **Everything else read is per second**: particle emission by accumulators (`driftAcc`, `fAcc`, `sAcc`, the
  fireworks' `emberAcc`), the camera's springs (`camera.ts update(t, dt)`), the rider's springs in substeps of at most
  1/60 s, life's flocks, the HUD's beat (`pagebeat.ts`, 48 ms on the frame's timestamp), the results' counts
  (`fx.ts`, read off the animation's own clock), every Web Animation and CSS transition. The music runs on the audio
  clock, not the frame.
- Dev only, not shipped: the `?fps` overlay refreshes every 15 frames.

## 1. Every frame over 50 ms, with its cause

`r10-smooth.js` ride mode on the release build, a first visit (no cache, no music cache, no save), the tier the game
picks (no switch), the title held 2 s, Ride clicked, then the safe-line pilot with a small pop every 4 s, to the line.
Digest: `r10-smooth-digest.mjs` (the ledger joined to the trace). Files: `shots/r10/perf/ride/desk-first.{json,md,
trace.json}` and `phone-first.*`.

### The desk, 1280x720, DPR 1 (the game picked Medium)

A whole first run on Pinecrest, 3 min 5 s to the line (10,899 run frames): median 16.7 ms, p95 16.8, p99 33.2, max
1,100. **12 frames over 50 ms in the run, 7 over 100.** Draw calls 95 a frame (median, every pass), 99 at p90.

| frame | ms | when (run s, metre) | what the player was doing | cause | the parts (ms) |
|---|---|---|---|---|---|
| 130 | 800 | 0.0 s, 2 m | clicked Ride: the run's first frame | the audio engine built on the click, then first-use shaders | the click's `pointerdown` handler 477 ms (LoAF; `AudioEngine.create`: the context, the synth graph, its periodic waves), `ride()` 93 ms, the frame 212 ms; script 588, shader 158 (2 links), style and layout 42, GC 10 |
| 131 | 150 | 0.1 s, 3 m | first metres | first-use shaders, the run's chunks | script 79, shader 57 (2 links), layout 13 |
| 132 | 133 | 0.2 s, 5 m | first metres | chunk building (geometry merges, flora) | script 116 (`mergeVertices`, `convertBufferAttribute`, `flora.ts part`) |
| 199 | 50 | 1.5 s, 26 m | riding | chunk building | script 48 (`mergeAttributes` 21%) |
| 910 | 83 | 13.6 s, 350 m | riding | a program's first use, waiting on its compile | shader 48 (three's `onFirstUse`: the link status query blocks until the GPU process has compiled), idle 20 |
| 1383 | 1,100 | 21.3 s, 541 m | riding | **the auto tier stepped up, Medium to High** | shader 1,028 (20 links: `setQuality` marks every material and `prewarm()` compiles them all at once), script 58; High's targets made (2048 shadow map, 1280x720 MSAA targets) |
| 1403 | 767 | 21.8 s, 553 m | riding | High's programs on first use | shader 752 (2 links, the rest `onFirstUse` waits) |
| 1445 | 150 | 22.8 s, 584 m | riding | more of High's programs | shader 128 |
| 1476 | 50 | 23.5 s, 604 m | riding | the GPU (High is too much here) | main thread idle 45 of 50 |
| 1522 | 50 | 24.5 s, 637 m | riding | the GPU | idle 45 |
| 1603 | 117 | 26.3 s, 704 m | riding | **the auto tier stepped back down, High to Medium** | shader 77 (10 links), script 31; a 1024 shadow map again |
| 1670 | 50 | 27.6 s, 752 m | riding | a program's first use after the step | shader 46 |

Outside the run: the first frame (633 ms: the main chunk's evaluation 410 ms, the boot's prewarm compile 166 ms) and
a 117 ms title frame (the title's terrain chunks and 6 programs).

**The rest of the run, 752 m to the line (2 min 37 s), had no frame over 50 ms.** Every hitch in a first ride on
this desk falls in its first second or in the auto tier's two steps.
