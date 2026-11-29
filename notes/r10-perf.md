# Round 10: the perf lane (milestone 0, P0: where the time goes)

Written as I went; the main lane and the other lanes may read it at any time. The summary for the stop is at the end.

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
this desk falls in its first second, in the auto tier's two steps, or on one program's first use (83 ms at 13.6 s).

### The phone config, 390x844, DPR 2, touch (the game picked Medium, drawn at DPR 1.5)

A whole first run on Pinecrest (10,949 run frames): median 16.7, p95 16.9, p99 17.1, max 767. **6 frames over 50 ms,
all 6 over 100.** Draw calls 94 a frame (median), 106 at p90.

| frame | ms | when | what the player was doing | cause | the parts (ms) |
|---|---|---|---|---|---|
| 137 | 633 | 0.0 s, 2 m | tapped Ride: the run's first frame | the audio engine built on the tap, first-use shaders | script 490 (`AudioEngine.create` 31%, the synth's buffers), shader 116 (2 links), layout 17, GC 9 |
| 138 | 117 | 0.1 s, 3 m | first metres | chunk building | script 94 (geometry merges) |
| 139 | 117 | 0.2 s, 5 m | first metres | chunk building | script 101, GC 13 |
| 731 | 767 | 10.2 s, 249 m | riding | **the auto tier stepped up, Medium to High** (DPR 1.5 to 2) | shader 717 (22 links, the prewarm), script 48 |
| 746 | 733 | 10.6 s, 260 m | riding | High's programs on first use | shader 732 |
| 2272 | 217 | 36.4 s, 951 m | riding | **the auto tier stepped back down** after 1.5 s of judder at High (every other frame 33 ms from 34.8 s) | script 161 (three's material set-up), shader 48 (10 links) |

Outside the run: the first frame (617 ms: evaluation 364, the prewarm 175) and one title frame of 117 ms.

So on both forms a first ride's hitches are the same three things: the run's first second (the audio engine made on
Ride's click, a few first-use programs, chunk builds), and the auto tier stepping up mid-run and back down, each a
whole-scene recompile. Nothing else in three minutes went over 50 ms.

### A mountain switch (the desk, a mid-50 save moved to today, the picked tier)

The title opened on Pinecrest (Ember for the last), held 2 s; the mountain's chip clicked (the travel veil, the
mountain built under it); Ride once the veil had gone; 60 s ridden. `shots/r10/perf/ride/switch-*.{json,md,trace.json}`.

| switch | the title after the click: frames over 100 ms (ms) | programs linked on the title | the new run: over 100 / over 50 / max | what the run's long frames were |
|---|---|---|---|---|
| Pinecrest to the Old Run | 417 (the click), 133, **6,767**, **11,500** | 83 | 2 / 4 / 300 | its first second (300 ms, 133 ms of first-use shaders) |
| Pinecrest to Gullhaven | 433 (the click), **2,117** | 13 | 4 / 9 / 583 | the first second (233), the auto tier up (583, 583 at 17.5 s), a 150 at 53 s |
| Pinecrest to Gablefall | 433 (the click), 133, 183, **11,467** | 11 | 5 / 8 / 1,033 | the first second (333, 150), the auto tier up (983, 1,033 at 10.3 s), 233 at 15.3 s (Gablefall's world, `gablefallworld.ts:149`) |
| Ember to Sakura | 500 (the click), 350 | 9 | 4 / 10 / 1,233 | the first second (383 and four of 67 to 83), the auto tier up (1,233, 867 at 10.4 s), 150 at 16.7 s |

- **The switch itself: the new mountains freeze the title for 2 to 18 seconds.** The cause is shader compile, and
  in all three it sits in one call: `getProgramInfoLog` inside three's `onFirstUse`. three asks for the program's
  info log first (its `checkShaderErrors`, on by default), and that call blocks until the GPU process has compiled
  the program. Gablefall: 5 programs took 11.4 s. The Old Run: 6 programs took 6.7 s, then the auto tier read the
  next frames as slow, stepped down to Low on the title, and Low's rebuild (72 programs) took another 11.5 s; the Old
  Run was then ridden on Low. Gullhaven: 11 programs, 2.1 s. One of the five (Sakura) is 350 ms. Which programs, and
  why they cost so much on this GPU's D3D11 compiler, is the next probe (below).
- **The click on the chip is a 417 to 500 ms frame** on its own: the first pointer press of the session builds the
  audio engine (`AudioEngine.create`, the same 477 ms as Ride's click on a first visit). On a returning visit the
  first press is often a chip, not Ride.
- **Once the run starts**, the same pattern as a first ride: the first second (one frame of 233 to 383 ms, a few more
  of 50 to 150), then the auto tier stepping up mid-run at 10 to 18 s (two frames of 600 to 1,200 ms) and later down.
  The bar ("no frame over 100 ms once the new run starts") fails on all four, by 2 to 5 frames.

**Which programs a switch waits on** (a second run of two switches, `switch2-*.json`, with each program's wait put
down to it and named by the meshes that use it):

| switch | program (three's cache key: shader ids, defines, output) | wait | used by |
|---|---|---|---|
| to Gablefall | the snow material (`makeSnowMaterial`, ids 91 and 92) with `STREET` (Gablefall's trodden street) | **5,608 ms** | the terrain's chunks |
| to Gablefall | the lit prop material with `HERO`, two variants | 420 and 306 ms | Gablefall's hero pieces |
| to Gablefall | the lit prop material with `COVERAGE_FADE, HAZARD, STONE` | 362 ms | hazards |
| to Gablefall | `MeshDepthMaterial` | 333 ms | the shadow pass |
| to the Old Run | the snow material with `TRACK` (the ice channel), rendered into the scene target | **6,145 ms** | the terrain |
| to the Old Run | the same with `TRACK`, rendered straight to the canvas (Low: no post) | **5,362 ms** | the terrain on Low |
| to the Old Run | the sky (`CLOUD_Q 0, SEA_Q 0`, to the canvas) | **3,702 ms** | the sky dome on Low |

So one program each, the terrain's own snow shader in the variant only that mountain compiles (`#ifdef TRACK`,
`#ifdef STREET` in `materials.ts`), costs 5.6 to 6.1 s to compile on this GPU (ANGLE over D3D11). The plain snow
program of the five is in the boot's prewarm, whose 10 programs took 166 ms all told on Pinecrest. When the tier changes, every program
compiles again for the new output (Low draws straight to the canvas, so each program is a new variant): that is
the Old Run's second freeze. In this second run the step down to Low came at the run's start, and the Old Run's
first run frame took 9,350 ms. **Gablefall and the Old Run are the worst hitches in the game by a factor of five.**
Gullhaven has no single program like these (2.1 s for 11).

### The causes, ranked by time lost to frames over 50 ms

Time lost is each frame's time beyond one 60 Hz frame (16.7 ms), summed. From the six traced runs above.

| rank | cause | where it bit | time lost | the fix to aim at (P1) |
|---|---|---|---|---|
| 1 | **Shader compile: the new mountains' terrain variants** (`makeSnowMaterial` with `TRACK` or `STREET`: one program 5.6 to 6.1 s; Low's canvas variant of each again; the Old Run's Low sky 3.7 s) | a switch to Gablefall or the Old Run, on the title or the run's first frame | 11.5 s (Gablefall), 18.2 s (the Old Run: two compiles and a tier drop) | find what in those branches the D3D11 compiler chokes on (likely a loop it unrolls, or the mirror's taps); then compile it with `compileAsync` (KHR_parallel_shader_compile) well before it is needed, behind the veil and the title |
| 2 | **Shader compile: the auto tier's rebuild** (`world.setQuality`: every material `needsUpdate`, then `prewarm()` compiles the whole scene at once) | every first ride on this machine: up at 10 to 21 s, down 5 to 26 s later | 1.4 to 2.1 s a first ride (two frames of 600 to 1,100 ms, then 100 to 200 ms ones) | never step up mid-run; step only behind a veil or between runs; compile the new tier with `compileAsync` before switching to it |
| 3 | **Script: the run's first frame** (the sound engine built on the first click, 477 ms at 1x; `ride()` 93 ms; the run's chunks and first-use programs) | every first ride, every first click of a session | 0.8 to 1.0 s a first ride | build the audio engine (`Core`) on idle after the title, resume it on the click; build the run's first chunks under the title; precompile what the run's first second draws |
| 4 | **Script compile and evaluation at boot** (the main chunk's 410 ms at 1x, inside the first frame) | the first frame | 0.6 s at 1x, about 2 s at 4x | P2's seams |
| 5 | **Shader compile: first use** of a program the boot's prewarm did not cover (the landing ring, set-piece materials, High's extra passes) | the run's first second, a set piece's first sight | 50 to 150 ms each, a few a run | widen the prewarm to every program the mountain can draw, async |
| 6 | **The GPU** (the main thread idle in a long frame) | High after a step up on this integrated GPU; a few 50 to 83 ms frames | under 0.1 s a run | the resolution scaler (P3) |

**Not causes on this machine** (each checked in every long frame): texture uploads (98 to 112 ms over a whole
three-minute run, in 3,800 calls, almost all the far shadow table's 23x1 `texSubImage2D`; never more than 3 ms of a
long frame); garbage collection (never more than 20 ms of a long frame, never the largest share); audio decode (the
5.4 MB music pack arrives as the run starts and decodes off the main thread, 0.1 ms of main-thread time a decode;
offline renders 0.1 to 0.5 ms); asset loads mid-run (the only fetches in a run are the music pack at its start and
the second worker's script); style and layout (at most 42 ms, in the run's first frame).

**Shader programs a mountain compiles** (Pinecrest, a first visit): 89 at load and on the title (the boot's
prewarm, then the title's chunks), 5 in the run's first 5 s, then 36 to 37 more when the auto tier steps up (the
whole scene again, for High) and 10 when it steps down: **130 linked in a first ride, 102 to 103 alive at the end.**
Without the tier's steps it would be about 94. After a switch: Gullhaven 13 more on the title, Gablefall 11, Sakura 9,
the Old Run 83 (its own and then Low's whole scene).

**Textures uploaded after the run starts**: none of any size outside a tier change, apart from the far shadow table
(23x1, a few times a second), the far shadow tiles (1024x512, 22 in a run) and the label atlas rows (256 wide, 99 in
a run). A tier change makes its targets (2048 shadow map, the MSAA and post targets at the frame's size).

## 2. Low at 6x, per system, on all eight

`systime.js` (extended to the three new worlds, the row, the gates, the flow, the near forest, the trail's forms, the
sky and the weather, and the whole rAF callback `app.frame`), Low forced, 6x, a very first run, 8 s warm and 25 s
timed, each mountain in a fresh browser; `frametrace.js` on Pinecrest, Gullhaven and Gablefall (12 s traced). Files:
`shots/r10/perf/low/`. Milliseconds a frame at 6x (divide by 6 for 1x); indicative frame rates.

| system | Pinecrest | Frostfang | Ember | Sakura | Lanternfall | Old Run | Gullhaven | Gablefall |
|---|---|---|---|---|---|---|---|---|
| fps (indicative) | 20.0 | 17.7 | 17.2 | 19.5 | 23.0 | 25.7 | 17.4 | 27.4 |
| the rAF callback (`app.frame`) | 32.7 | 37.2 | 37.0 | 32.8 | 29.3 | 28.3 | 39.1 | 27.2 |
| the world (`world.frame`) | 25.0 | 28.7 | 28.5 | 25.5 | 22.7 | 22.1 | 30.6 | 20.6 |
| of it, three's draw (`renderer.render`) | **13.9** | 16.2 | 15.1 | 13.2 | 11.8 | 13.0 | **18.3** | 11.1 |
| the sim's ticks (`advance`) | 2.1 | 2.2 | 2.5 | 1.9 | 1.8 | 1.8 | 2.3 | 1.7 |
| ghosts (poses, ribbons) | 1.8 | 1.9 | 2.7 | 1.7 | 1.6 | 1.6 | 2.3 | 1.3 |
| labels (the name tags) | 1.4 | 1.6 | 1.4 | 1.1 | 1.2 | 1.1 | 1.5 | 1.5 |
| rider | 1.4 | 1.5 | 1.4 | 1.4 | 1.3 | 1.2 | 1.4 | 1.2 |
| chunk updates | 1.0 | 1.2 | 1.3 | 1.2 | 1.3 | 0.5 | 1.4 | 0.7 |
| camera | 1.0 | 1.0 | 1.1 | 1.1 | 0.9 | 0.9 | 1.0 | 0.8 |
| HUD (`updateHud`, script only) | 0.9 | 1.1 | 1.1 | 1.0 | 0.7 | 0.7 | 1.0 | 0.8 |
| terrain | 0.6 | 0.5 | 0.7 | 0.6 | 0.7 | 0.3 | 0.6 | 0.3 |
| set pieces | 0.2 | 0.3 | 0.6 | **1.4** | 0.3 | 0.3 | 0.3 | 0.2 |
| the mountain's own world | | | | | 0.6 (lantern) | 0.2 | **0.7** | 0.4 |
| everything else timed (marquee, spirit, midground, landing, props, gates, far, particles, flow, journey) | 2.5 | 3.1 | 2.8 | 2.7 | 2.3 | 1.4 | 2.0 | 1.6 |

**Outside the callback** (frametrace, per second of a 6x Low ride; Pinecrest / Gullhaven / Gablefall): the main thread
is busy 989 / 988 / 991 ms a second, so it is saturated and every millisecond anywhere costs frames.

- **The page's own lifecycle** (style, layout, paint, commit, after the callback): 196 / 148 / 149 ms a second, about
  **11.6 / 7.4 / 6.3 ms a frame**, the second largest cost after three's draw: style and layout 107 / 64 / 79, paint 48 /
  47 / 35, commit 28 / 28 / 31. This is the HUD's DOM over the canvas (DECISIONS 205 and 217 found the same).
- **The audio scheduler's timer** (`engine.ts:1269`, `setInterval` tick): 44 / 40 / 29 ms a second (up to 67 ms in one
  tick at 6x): about 2.5 ms a frame.
- **Idle work on its timeout**: the far shadows' bake (`farshadow.ts:554`) 13 / 15 / 16 ms a second, the towns' builds
  (`landmarks.ts:193`) 7 on Pinecrest, the snow relief (`snowrelief.ts`) 1.
- **Garbage collection**: 1 ms a second. Not a cost.
- The frame intervals: Pinecrest median 50 ms (16.9 fps), p90 100; Gullhaven median 33.4, p90 83; Gablefall 33.4 and 67.

**What costs time without showing on screen at Low** (the P3 list, largest first):

1. **Three's draw**: 11 to 18 ms a frame at 6x, about 40% of the callback. It is the CPU side of the draw calls (state,
   uniforms, the walk). Gullhaven's is 4.4 ms more than Pinecrest's: its sea, cliffs, drifts and fence are draws that
   Low still makes (the world's own update adds 0.7). The draw count on Low is in section 7.
2. **The page's lifecycle**: 6 to 12 ms a frame, the HUD's DOM. Fewer things changing on the page (four HUD things, as
   D2 asks) is also P3's biggest single saving on Low.
3. **The audio scheduler**: about 2.5 ms a frame, off the frame callback. Low's audio could tick less often or
   schedule further ahead.
4. **The ghosts and their labels**: 2.7 to 4.1 ms a frame together (poses, ribbons, the tags' canvas), all eight.
5. **The far shadows' bake**: 13 to 16 ms a second of idle work on its timeout (a saturated frame leaves no idle time).
6. **The sim's ticks**: 1.7 to 2.5 ms a frame. Closed (the sim is not ours to change), but more ticks run in a long
   frame, so every saving above also saves sim time.
7. Small: Sakura's set pieces (1.4), the camera (0.8 to 1.1), chunk updates (0.5 to 1.4), particles (0.1: Low's
   budget already keeps them cheap), Lanternfall's and the new mountains' own worlds (0.2 to 0.7). Shadows and
   reflections cost nothing on Low (none are drawn; the lake mirror did not reach 0.15 ms).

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

### What the title runs (V8 coverage, function by function; `shots/r10/perf/bundle/coverage.txt`)

A first visit: coverage at the title (3 s after it appears) and after 30 s of a first ride (`r10-coverage.mjs`, the
two takes laid over each other). Of the 3,478 KiB of script the title has loaded, 2,617 KiB is inside functions; the
title calls 1,370 KiB of that (52%), and by 30 s into a first ride 1,788 KiB (68%) has run. 23 modules (147 KiB)
had no function run at all by then.

- **Never called by the title** (their top level ran, nothing else): the whole sim (`sim.ts` 56.1 KiB: the title's
  reel poses its riders from their records, not through the sim), the whole sound engine before a gesture (`sfx.ts`
  51.7, `music.ts` 22.6, `ambience.ts` 13.1, `scape.ts` 11.8, `stemdeck.ts` 10.3, `takes.ts` 8.8, `stemform.ts` 7.7,
  `graph.ts` 7.2 and the rest of `src/audio`, about 180 KiB), and the three new mountains' sim mechanics.
- **Never called by the end of 30 s of a first ride either**: `legendforms.ts` 25.8 KiB, `ui/art.ts` 14.0,
  `ui/sequence.ts` 12.8 (the results' sequence), `lanternkit.ts` 12.7 (Lanternfall), `ui/photo.ts` 11.8, `game/rank.ts`
  7.4, `ui/garageart.ts` 6.7, `game/goals.ts`, `spineview.ts`, `spinesave.ts`, `contracts.ts`, `album.ts`,
  `platform/crazygames.ts` (the mock ran), `platform/mockfx.ts`.
- **Mostly unused by the title**: `app.ts` 24% of its functions' bytes, `director.ts` 8%, `ui/fx.ts` 7%, `results.ts`
  7%, `notices.ts` 12%, `menus.ts` 16%, `lanternworld.ts` 23%, `legendworld.ts` 11%, `verbworld.ts` 29%, `hud.ts` 39%.
- **three.js**: three.module.js 344 KiB in the main chunk (the WebGL renderer and its shader chunks) and three.core
  225 KiB; the title calls 67% and 38% of their functions' bytes. Tree-shaking already took the rest; nothing large
  left to cut there short of a smaller build of three.
- **The ghost worker** (231 KiB: the sim 167, the bot 56) is fetched as the title appears (the Daily's pool) and a
  second time as the first run starts (the Cup's, a worker of its own), and both ride bot pools on other cores
  through the first ride.

### The P2 cut plan: which `import()` seams, and what each risks

The dominator tree says what each seam takes out (minified KiB, from `bundle-seams.json`, no double counting):

| seam | KiB out of the first script | how | the risk |
|---|---|---|---|
| the eight ghost pools | about 330 (357 as rendered) | a small index (names, scores, times) in the first script for The Twelve's ladder and the shop; each mountain's records a JSON chunk; the saved mountain's fetched at boot beside the main chunk, the rest on a switch | the title's riders arrive a moment after the first frame (the reel already waits for its tracks); a switch waits on its pool (fold it into the veil) |
| the sound engine (`audio/engine.ts` and all it alone imports) | 212 | `import()` after the first frame, where `warm()` already defers produced.json; a few-line unlock shim keeps the first gesture's `AudioContext` and hands it over | a gesture before it lands is silent for a moment; **it also moves the 477 ms `Core` build off the first click**, which fixes the run's first frame (build it on idle after load, the context resumed on the click) |
| the sim (`sim/sim.ts`) | 112 | `import()` during the title (the worker has its own copy) | Ride waits on it if the title is left in under a second; at 4x it must land inside 2 s |
| later screens (results, its sequence, photo mode, art, garage art, notices, rank, goals, contracts, album, the spine, the Almanac, the night's beat) | 101 | `import()` when the run starts (results) or when opened | the results' first show waits on its chunk: load it during the run |
| the older mountains' own worlds (legend world and forms, Lanternfall's world and kit, the verbs' world, the Old Run's flora) | 126 | with the mountain, as the three new worlds already are | a switch to one of them waits on its chunk (the veil); a first visit to Pinecrest needs the legend and verb worlds only when a moment starts: they can load during the run |
| the director (the run's beats) | 43 | when Ride is pressed | the run's first frame waits on it |
| the other platform | 7 | load the one in use | none |

**All of these together: about 930 KiB, so the first script goes from 3.52 MB to about 2.57 MB** (gzip roughly 1.17
to 0.85 MB). **The bar's 1.5 MB is not reachable with the title as it is**: three.js (569 KiB), the shaders (157) and
the world the title draws (about 1,300 KiB of `src/render`: the terrain, sky, massif, forests, towns, places, the
ghosts and the rider, the post passes) are all on its first frame. 1.5 MB needs a title that paints in two stages
(the logo, Ride and a still first, the 3D world streamed in behind), which is a design change. I would argue for
**2.5 MB minified (0.85 MB gzip) before the title, with "Ride works within 2 s at 4x" as the bar that matters**, since
that one is what a player on a cheap device feels, and today it is lost after the click (below), not in the bytes.

### The first load and Ride (load mode, `shots/r10/perf/load/`)

A first visit each round (cache, music cache, save and album cleared), after one warm load; from navigation start.

| | first frame ms | Ride in the page ms | a click on Ride to the run ms | Ride works ms (both) | rounds |
|---|---|---|---|---|---|
| desk, 4x | 2,098 (1,597 to 2,795) | 2,045 | 1,944 (1,610 to 4,316) | **3,743** (3,525 to 7,084) | 5 |
| desk, 1x | 808 (805 to 884) | 795 | 616 (610 to 1,356) | 1,503 (1,429 to 2,166) | 3 |
| phone, 4x | 2,171 (1,522 to 2,977) | 2,085 | 3,201 (1,887 to 4,441) | **5,397** (3,434 to 7,441) | 3 |

**"Ride works within 2 s of the page loading at 4x" fails today**: about 3.7 s on the desk and 5.4 s on the phone
config, and half of it is after the click: the run's first frame (the audio engine built on the click, the run's
chunks and first-use programs) takes as long as the whole page load. The first frame itself is about 2.1 s at 4x.

**The JavaScript fetched before the title is 3,524,239 bytes (3.52 MB)**, the entry and its eight modulepreloads;
in most rounds the ghost worker (236,817 bytes) starts loading in the same millisecond as the title appears (the
Daily's pool), so 3.76 MB by the time the title is up. A second copy of the worker script is fetched for the Cup's
pool when the run starts (`ghost.worker` at 7,084 ms in round 1): two workers riding bot pools through a first ride.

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

### What the auto tier did (watched: `shots/r10/perf/tier/tier-*.json`)

| form, throttle | first guess | what it did | when |
|---|---|---|---|
| desk, 1x | Medium | up to High | 12.5 s after load, 1 s into the run (z 17) |
| desk, 4x | Medium | down to Low | 5.1 s after load, on the title |
| desk, 6x | Medium | down to Low | 6.5 s after load, on the title |
| phone config, 1x | Medium (DPR 1.5) | up to High (DPR 2) | 12.3 s after load, 1 s into the run |

With the ride probes above: the desk stepped up at 21 s into the run and back down at 26 s; the phone up at 10 s and
down at 36 s. So on this machine the auto tier **always** changes tier during the first ride or just before it, and
each change is a whole-scene recompile (0.6 to 1.1 s of frozen frames on the five, many seconds on the new
mountains). Stepping down on a throttled machine is quick (4 to 6 s, on the title). After a step up it has stepped
back down within 5 to 26 s each time: the headroom rule (main-thread work under 6.5 ms) says nothing about the GPU,
and on this integrated GPU High's fill rate does not hold on every stretch. **Both throttled runs logged 12 WebGL
warnings** after the step down on the title (`GL_INVALID_VALUE: glGetProgramiv: Program object expected`): a
program queried after it was deleted, most likely an async compile (`compileAsync` in charmgates.ts, poster.ts or
taa.ts) polling a program the rebuild threw away. Not seen without a tier change. To check without the ledger.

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

### The virtual-clock run at 60, 144 and 165 Hz (`shots/r10/perf/bars/hz-m0.json`, `hz-m7.json`)

A pool rider replayed as the player (`?demo=0`, its own inputs a tick) from a fresh save on Medium, stepped on a virtual
clock at 1000/60, 1000/144 and 1000/165 ms a frame (stills.js's shim: `performance.now`, rAF and `setTimeout`), and
read at the first frame at or past 300, 900 and 1,500 m, on Pinecrest and Gablefall.

- **The sim is the same at all three rates.** At 900 and 1,500 m on Pinecrest and at all three metres on Gablefall the
  frame falls on the same tick at every rate, and the tick, x, z and speed match to the fourth decimal. (Pinecrest's
  300 m row is read before any tick that far: the sled starts past it, so each rate stopped at its first frame.)
- **The camera** differs by 0.08 to 0.55 m between rates at the same tick, less than one tick's travel at those
  speeds (16 to 43 m/s, 0.27 to 0.72 m a tick): the frames fall at different points inside the tick, and the render
  interpolates. No drift.
- **The HUD's text cannot be compared this way**, and differs: the virtual clock moves `performance.now`, rAF and
  timers, but not the document's timeline, so the page beat (`pagebeat.ts`, on `document.timeline.currentTime`) and
  every card's Web Animation run on real time while the run runs on virtual time. A real-time check needs a browser
  started with `--disable-gpu-vsync --disable-frame-rate-limit` and a rAF shim that hands frames on at 144 or 165 Hz
  on the real clock, with the achieved rate measured (not done here: the per-frame list above is from reading the
  code).
- **The clock at the line** is the sim's tick count, so it matches with the sim.

### Real time at 60, 144 and 165 Hz (`hzreal`: `shots/r10/perf/bars/hzreal-*.json`, `hzreal2-*.json`)

A browser started without vsync or a frame-rate limit (`.playwright/cli-headless-unvsync.config.json`) and a shim, put
in before the game's script, that hands rAF frames on at the rate on the real clock, so the page's timeline, its
animations and its timers run as on a screen of that rate. A first run, the pilot, 20 s timed from 3 s in.

| tier, target | frames a second | sim ticks a second | HUD changes a second | draws a frame | frames over 100 ms (time past 100 ms) |
|---|---|---|---|---|---|
| Low, 60 Hz | 60.0 | 59.99 | 20.8 | 48.8 | 0 |
| Low, 144 Hz | 135.0 | 58.39 | 22.8 | 48.4 | 4 (534 ms) |
| Medium, 60 Hz | 60.0 | 59.99 | 65.7 | 93.3 | |
| Medium, 144 Hz | 85.6 | 49.46 | 48.3 | 92.9 | |
| Medium, 165 Hz | 83.3 | 46.81 | 46.8 | 90.6 | |

- **The HUD steps by time, not by frame**: about 21 to 23 changes a second at 60 and at 144 Hz on Low (the page's
  48 ms beat). On Medium the count is noisier (the run's events differ), and no higher at the higher rates.
- **Draws a frame do not change with the rate**, so a 144 Hz screen asks 2.2 times the draws a second: this machine
  managed 135 frames a second on Low and about 85 on Medium.
- **The sim's ticks a second fell below 60 at the high rates, and the cause is the app's 100 ms cap on a frame's
  time** (`app.ts frame`: `dt = min(0.1, ...)`), not the rate: on Low at 144 Hz, 4 frames over 100 ms carried 534 ms
  past the cap, exactly the 2.7% of time the sim lost (58.39 of 60 a second). Those long frames are this method's (a
  browser without vsync stalls when the GPU's queue fills); a real 144 Hz screen has vsync. But the cap holds at every
  rate: **any frame over 100 ms drops its time past 100 ms from the run**, while the music runs on the audio clock, so
  a hitch also slips the music against the run by the same amount.
- What this method cannot show: how the look reads at 144 Hz (the lens's shorter speed blur, the two per-frame eases
  in the list above). That needs eyes on a fast screen.

## 6. Memory and long sessions

`r10-smooth.js` memory mode (`shots/r10/perf/bars/memory.json`): the mid-50 save on Pinecrest, desk, the picked
tier; 20 runs in one session, each ridden 20 s by the pilot, carried to the line by the review's pin, the results
held 3.5 s, then Run Again (`app.runAgain`, which also took the save to the Daily after the first results, as the
results' own button does on this save), and every seventh run home to the title and over to the next mountain
(Gablefall at 8, Ember at 15). After each run a forced GC (`HeapProfiler.collectGarbage`), then the JS heap
(`Runtime.getHeapUsage`), the DOM's counters (`Memory.getDOMCounters`), the renderer's `info` and the run's frames.
`performance.measureUserAgentSpecificMemory` is not available here (no cross-origin isolation), and the GPU's own
memory is not exposed: three's counts stand in for it.

| run | mountain | heap after GC MB | DOM nodes | listeners | programs | geometries | textures | scene objects | p50 | p95 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Pinecrest | 29.2 | 752 | 119 | 106 | 120 | 32 | 221 | 16.7 | 17.0 |
| 7 | the Daily | 34.8 | 749 | 119 | 106 | 130 | 27 | 212 | 16.7 | 17.0 |
| 8 | Gablefall | 36.2 | 747 | 112 | 103 | 162 | 27 | 268 | 16.6 | 17.1 |
| 12 | Gablefall | 37.7 | 758 | 112 | 105 | 172 | 30 | 274 | 16.7 | 17.0 |
| 15 | Ember | 38.2 | 788 | 114 | 110 | 175 | 30 | 221 | 16.7 | 17.0 |
| 19 | Ember | 40.1 | 777 | 118 | 110 | 199 | 30 | 222 | 16.7 | 17.0 |
| 20 | the Daily | 38.6 | 763 | 118 | 110 | 194 | 30 | 213 | 16.7 | 17.0 |

(Every run is in `bars.md`.)

- **Run 20 is no slower than run 1**: median 16.7 ms and p95 17.0 on both (at 1x on this machine; frames over 50 ms:
  2 in each of runs 1 to 3, none after).
- **Stable**: the DOM (740 to 788 nodes, one document), listeners (112 to 120), programs (103 to 110), textures (27 to
  32), the scene's objects (back to 212 to 222 on a mountain of the five after Gablefall's 274).
- **What grows: geometries**, 120 to 194 over 20 runs, and they grow on one mountain from run to run: the Daily 124
  to 130 over runs 2 to 7, Gablefall 162 to 172 over 8 to 12, Ember 175 to 199 over 15 to 19 (about 2 to 6 a run),
  and switching away does not give them back (the Daily at run 20 has 194 where it had 130). three counts a geometry
  from its first draw to its `dispose()`, so these are geometries drawn once and dropped without being disposed:
  GPU buffers that are never freed. P4 should find them (a per-run diff of the geometries in the scene against
  `info.memory.geometries`).
- **The JS heap after a forced GC grows 29.2 to 40.1 MB** (about 0.5 MB a run, slowing: 37 to 40 over runs 9 to 20).
  Part of it is expected (each mountain's course and caches once ridden, the Daily's pools); the geometries' own
  arrays are the rest's first suspect. A heap snapshot diff between run 10 and run 20 on one mountain would settle it.

## 7. The bars as scripts

**How to run them** (the main lane's quiet sitting; on mains, held awake, nothing else running):

```
npx vite build --outDir dist/r10-perf-map --emptyOutDir --sourcemap hidden     # the release's JS byte for byte, plus maps
npx vite preview --outDir dist/r10-perf-map --port 4910 --host 127.0.0.1 --strictPort &
npx tsx scripts/playtest/r10-fixture.ts mid-50                                 # the save a switch and the memory run ride from
scripts/playtest/r10-smooth.sh http://127.0.0.1:4910/ "C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/main/smooth"
```

Parts in order (all by default, or name them: `load three switch low sixty hz memory`); a fresh browser per probe,
each through the slot (`SLOT_LANE`, default `r10-smooth`; `none` when the caller holds it); subsets with
`THREE_DESK`, `THREE_PHONE`, `SIXTY_TIERS`, `MOUNTAINS`. At the end `r10-smooth-bars.mjs` prints every bar with its
figure and "meets" or "short" into `bars.md`. A whole sitting is about 1 h 40 min: load 5 min, three 35, switch 8, low
12, sixty 35, hz 5, memory 12.

- **The rider.** Every ride uses perf.js's safe-line pilot (the input replaced on each new run) with a small pop every
  4 s; three minutes of riding go through Run Again (`app.runAgain`, the results' button) when a run ends. Low and the
  60 fps rows ride without pops (perf.js's plan). The 144 Hz check replays a pool rider (`?demo=0`) on a virtual clock.
- **The figures.** Frames are the page's own rAF intervals in the game's `run` phase (the first run's first frame
  included); Low and 60 fps skip each run's first 5 s, as perf.js did. "fps" in the 60 rows is frames a second, not
  the median.
- **Forced tiers** use `?debug&tier=X` (the release honours `?debug`; perf.js's way); the picked tier uses no switch.
  `?platform=mock` everywhere.

**Today's figures** (one run each on `dist/r10-perf-map`, this lane's shared machine: indicative only):

| bar | probe | today | verdict |
|---|---|---|---|
| No frame over 100 ms, at most 3 over 50, in three minutes from a first run | desk, the picked tier (Medium, up to High at 10 s) | 5 over 100, 7 over 50, max 900 ms | short |
| | desk, High forced | 2 over 100, 4 over 50, max 783 (the run's first frame) | short |
| | phone config, the picked tier (Medium, up to High) | 4 over 100, 5 over 50, max 783 | short |
| | phone config, Medium forced | 1 over 100, 3 over 50, max 567 (the run's first frame) | short, by one frame |
| No frame over 100 ms once a switched mountain's run starts | Pinecrest to the Old Run / Gullhaven / Gablefall, Ember to Sakura | 3 / 3 / 3 / 3 over 100 (and on the title after the click: 6,267, 2,567, 6,050 and 350 ms) | short on all four |
| Low at 6x: 30 fps median, p95 45 ms or less, all eight | a fresh browser each, 45 s, first 5 s skipped | medians 33.3 to 33.6 ms (30 fps) on Frostfang, the Old Run, Gullhaven, Gablefall; 49.8 to 50 ms (20 fps) on Pinecrest, Ember, Sakura, Lanternfall; p95 83 to 133 ms | short on all eight (the p95) |
| JavaScript before the title 1.5 MB or less | load, 4x | 3.52 MB (3.76 with the worker that starts with the title) | short |
| Ride works within 2 s at 4x | load, 4x, 5 rounds, two sittings | 3.7 and 5.3 s medians (3.5 to 7.1); the phone config 5.4 and 6.6 s | short |
| High, Medium, Ultra and the phone hold 60 fps on all eight | 45 s each, the first 5 s skipped; frames a second | Medium 59.1 to 60.0 on all eight; High 58.6 to 60.0 on six, Pinecrest 54.5, Ember 57.8; Ultra Pinecrest 56.9, the Old Run 58.6 (two mountains only); the phone config (stepped up to High) 57.4 to 58.8 | Medium meets; High, Ultra and the phone short on some |
| The first frame no slower | load | 2.1 s at 4x, 0.81 s at 1x (today's; the yardstick for P2) | the baseline |
| The same at 60, 144 and 165 Hz | virtual clock, two mountains; real time without vsync | the sim identical at equal ticks; the camera within a tick; the HUD on its time beat at every rate; the lens's speed blur 0.42 of its length at 144 (from the code) | met for the sim and the HUD; short for the look |
| Memory doesn't grow over 20 runs | memory, 20 runs, three switches | heap after GC 29.2 to 38.6 MB (peak 40.1); geometries 120 to 194 | short (geometries) |
| Run 20 no slower than run 1 | memory | p50 16.7 and p95 17.0 on both | met |

## 8. Section 1 "Performance", line by line

- **"The lag is hitches, not frame rate."** Right at 1x on both forms: a whole first run has a median of 16.7 ms and a
  p95 of 16.8 to 16.9 (desk and phone config). Wrong for a cheap device: at Low 6x the frame rate itself is the
  problem (17 to 27 fps; section 2).
- **"A 40-second first ride runs at a 60 fps median, but on a desk the worst frame took 900 ms, with 2 frames over
  100 ms. On a phone-sized window the worst took 1,250 ms, with 3 over 100 ms and 25 over 33 ms."** The same order:
  on a whole first run the desk's worst is 1,100 ms with 7 over 100 (all in the first 27 s), the phone config's 767
  with 6 over 100. The review's sample differs in three ways that matter: the live site (the CrazyGames SDK's fetch
  and its 2.5 s timeout run in that window), no steering (the rider meets whatever is in the line), and a 40 s window,
  which catches the run's first second and the auto tier's step up (10 to 21 s in) but not the step down.
- **"Likely causes: shaders compiling on first use (68 to 78 programs a mountain)"**: right that shader compile is
  the top cause, wrong about where. On the five the big compiles are **the auto tier's mid-run rebuild** (a whole
  scene compiled at once, twice a first ride), not first sight; first use costs 50 to 150 ms a time. And it missed the
  worst: **the new mountains' terrain shader** (one program 5.6 to 6.1 s on Gablefall and the Old Run). Count: 94
  programs a first ride on Pinecrest without the tier's steps, 130 with them, 102 alive at the end.
- **"textures uploading on first sight"**: wrong. Uploads in a whole first run are 98 to 112 ms in all, almost all the
  far shadow table's 23x1 updates; no long frame had more than 3 ms of uploads.
- **"music and set-piece assets arriving mid-run"**: wrong. The music pack (5.4 MB) arrives as the run starts and
  decodes off the main thread (0.1 ms of main-thread time a decode); set pieces are built in code. The sound's cost is
  **the engine built on the first click** (477 ms at 1x), which it missed.
- **"garbage collection"**: wrong. Never more than 20 ms of a long frame; 1 ms a second at Low 6x.
- **"The main bundle is 3.09 MB of JavaScript, plus a 231 KB worker, a 227 KB three.js core and 127 KB of CSS, all
  parsed before the title."** Nearly: the main chunk is 3.16 MB (3.09 MiB); with three.core and seven smaller
  modulepreloads (course 93 KB, the shop's data 15 KB and five under 7 KB) **3.52 MB is fetched before the title**;
  the worker is fetched as the title appears, and fetched again as the first run starts (a second worker, the Cup's);
  CSS 130 KB.
- **"On a 4 GB Chromebook, parsing that much takes seconds."** Plausible: the main chunk's evaluation is about 410 ms
  of the first frame at 1x, and at 4x the first frame lands at about 2.1 s. But the larger loss on a slow device is
  **after the click**: at 4x a click on Ride takes about 1.9 s (desk) to 3.2 s (phone config) to start the run, so Ride
  works at 3.7 and 5.4 s.
- **"Low is slow on a slow CPU: 17 to 23 fps medians at 6x."** Right in kind, slower here: on this build and machine the medians are **20 to 30 fps** (the median frame is two or three vsyncs: 33.3 ms on Frostfang, the Old Run, Gullhaven and Gablefall, 50 ms on Pinecrest, Ember, Sakura and Lanternfall), the 95th percentile 83 to 133 ms, and 37 to 77 frames over 100 ms in 40 s. The main thread is saturated (989 ms busy a second).
- **"Draw calls 90 to 110 a frame on High, 42 to 52 on Low."** Right for Low: **42 to 50 GL draw calls a frame** (median, every pass) on the eight. Medium on Pinecrest 95 (desk) and 94 (phone config). High: section 7.
- **"Gullhaven draws 10 to 24% more than Pinecrest on Low"**: it costs more than that on the CPU: three's draw on
  Gullhaven is 18.3 ms a frame at 6x against Pinecrest's 13.9 (+31%), and the whole callback 39.1 against 32.7.
- **"The Old Run on Ultra 57 to 59 fps; one High pass on Pinecrest at 47."** Close: in one 45 s pass each (first 5 s skipped) High held 58 to 60 frames a second on six of the eight, but **Pinecrest on High ran 54.5** (9.3% of frames over 21 ms, p95 33.3) and Ember 57.8; Ultra on Pinecrest 56.9 and on the Old Run 58.6; Medium 59.1 to 60.0 on all eight; the phone config (the picked tier, which stepped up to High at DPR 2) 57.4 to 58.8.
- **"Size is fine: the first download is 11.72 MB"**: not re-measured as a whole; the parts this lane saw on a cold
  start are 3.52 MB of script and 130 KB of CSS before the title, the title's first music section (a 189 KiB slice of
  its pack, decoded) and the first run's music pack (5.4 MB) as it starts. Size is fine; the time it takes to make use of it is not.
- **"Never measured: 144 and 165 Hz, memory over a long session"**: measured here (sections 5 and 6).

**What it missed**: the auto tier changing tier during the first ride on this machine every time, each change a
whole-scene recompile, and on the new mountains a multi-second one; the audio engine built on the first click (on
the title's mountain chip as often as on Ride); Gablefall's and the Old Run's 6 to 18 s title freeze on a switch;
two bot workers riding pools through a first ride; WebGL warnings after a tier change on the title; and that on Low
the page's own style and layout is the second largest cost.

## 9. Changes to section 2's perf targets I would argue for

- **"The first script is lighter: 1.5 MB or less before the title."** Not reachable with the title as designed (three.js,
  the shaders and the world it draws are about 2.4 MB on its first frame; section 3). Either make it **2.5 MB
  minified, 0.85 MB gzipped, before the title**, or keep 1.5 MB and design a title that paints in two stages. Keep
  **"Ride works within 2 s of the page loading at 4x"**, and add **"a click on Ride starts the run within 0.25 s at 1x
  and 1 s at 4x"**: today the click alone takes 0.6 to 1.4 s at 1x and 1.6 to 4.4 s at 4x, and no byte cut fixes it.
- **"Switching mountains doesn't hitch: no frame over 100 ms once the new mountain's run starts."** It misses the worst
  hitch in the game, which is on the title, before the run: Gablefall's and the Old Run's 6 to 18 s freezes would pass
  it if they finished before Ride. Add: **"from the chip to the new title, no frame over 250 ms (the veil may carry a
  short wait, not a freeze), and the new mountain's run starts on the same tier the title was on"**.
- **"No hitches"**: keep the figures; add that **the tier never changes during a run** (P3 says it; the bar should
  test it: a three-minute run at the picked tier counts every tier change as a fail).
- **"Low at 6x: a 30 fps median and a 95th percentile frame of 45 ms or less."** Under vsync a frame is 16.7, 33.3 or
  50 ms, so "p95 45 ms or less" is "95% of frames within two vsyncs", the same as a steady 30 floor, and far from today
  (p95 83 to 133 ms). From the profile, getting Low from a 50 ms to a 33 ms median at 6x needs about 17 ms a frame out
  of three's draw (11 to 18), the page's lifecycle (6 to 12), the audio timer (2.5) and the ghosts and labels (3 to 4);
  that is P3's whole list. I would keep the 30 fps median and make the tail **p95 50 ms or less** (three vsyncs) for
  this round, with 45 as the stretch.
- **"Steady over time: memory doesn't grow over 20 runs."** Make it testable: **geometries back to their first lap's
  count on each mountain (today they grow 2 to 6 a run and never come back), and the heap after a forced GC within
  5 MB of run 2's** (today +6.7 MB from run 2 to run 20).
- **"The same at 60, 144 and 165 Hz."** Add the look at speed: **the lens's speed blur the same length at 144 Hz as at
  60** (today 0.42 of it), and the two eases that step a frame (the weather's gust, the trail's ribbons).

## What the main lane must decide

1. **The auto tier.** It changed tier in or just before every first ride on this machine, each a whole-scene
   recompile, and in all five rides that stepped up to High (the shadow map going 1024 to 2048) it stepped back down 5 to
   36 s later. Choose: never step mid-run (only on the title, behind a
   veil, or between runs), and on an integrated GPU never step up to High by itself (start at the guess, step down
   only). P3 can then add the resolution scaler to hold frame time inside the tier.
2. **Gablefall's and the Old Run's terrain shaders** (`makeSnowMaterial` with `STREET`, `TRACK`): 5.6 to 6.1 s each to
   compile on ANGLE's D3D11. Simplify the branches until they compile in under 0.3 s (the lever with no risk to the
   frame), or start compiling them with `compileAsync` as soon as the title is up for whichever mountain is open (they
   still cost the GPU process 6 s each). Either way the look needs its blind pair.
3. **P2's bar**: 2.5 MB or a two-stage title.
4. **The switch bar**: extend it to the title (above).
5. **The sound engine's build** (`AudioEngine.create`, 477 ms at 1x on the first click): build it on idle after the
   title's first frame and only resume the context on the click. This is P1's quickest win (a 0.8 s frame becomes a
   0.3 s one on every first ride).
6. **The two bot workers through the first ride** (the Daily's from the title, the Cup's from the run's start): defer
   the Cup's to the first results, or run both in one worker. They take cores a 4-core device needs.
7. **The WebGL warnings after a tier change** (`glGetProgramiv: Program object expected`, 12 a time): a console that
   is not clean. Find which async compile polls a deleted program.

## The release from this branch

Nothing a player gets has changed: `git diff d8af4e0 --stat -- src tests vite.config.ts index.html public` is empty.
The branch adds only notes, scripts under `scripts/playtest/` and one playwright config, none of which ships. A release
built from `r10-perf` is round-10's at d8af4e0 byte for byte. `npx tsc --noEmit -p .` is clean; I touched nothing
under `src/` or `tests/`, so the full suite was not needed.

## Still short (what this lane did not settle)

- **Frame rates are indicative**: one run each on a shared laptop (on mains at the start). The bars' figures that count
  come from the main lane's quiet sitting with `r10-smooth.sh`.
- **Why the TRACK and STREET programs are so slow to compile** on D3D11: the branches are named, the instruction that
  costs is not. Compile each variant alone in a page (with and without each block) and time `getProgramInfoLog`.
- **The returning title's second frame** (300 ms on a mid-50 save; 33 ms on a first visit) is one task with only
  15 ms of script in it; the trace's categories here did not name the rest. A trace with `toplevel` and
  `disabled-by-default-devtools.timeline.frame` on that frame would.
- **The leaking geometries** are counted, not named (section 6).
- **The WebGL warnings after a tier change** were seen with the ledger in the page; the ledger only forwards calls, but
  the check without it was not made.
- **144 and 165 Hz on the real clock** were measured without vsync (section 5); a real fast screen is still needed for
  the look.
- **No real low-end device or CrazyGames' iframe** was used; 4x and 6x CPU throttles stand in for them.

## Summary for the stop

- **The hitches, ranked by time lost**: (1) Gablefall's and the Old Run's terrain shaders (`STREET`, `TRACK`), 5.6
  to 6.1 s each to compile, freezing the title 6 to 18 s on a switch; (2) the auto tier's mid-run rebuilds, which
  recompile the whole scene (0.6 to 1.1 s frames, twice a first ride on this machine); (3) the run's first frame (the
  sound engine built on the first click, 477 ms; chunk builds; first-use programs), 0.6 to 0.8 s; (4) the boot's
  evaluation, 0.4 s at 1x. Not causes: texture uploads, GC, audio decode, mid-run asset loads.
- **Low at 6x**: 20 to 30 fps, p95 83 to 133 ms; three's draw (11 to 18 ms a frame), the page's lifecycle (6 to 12),
  the audio timer (2.5), the ghosts and labels (3 to 4).
- **The first script**: 3.52 MB before the title (3.76 with the worker). About 930 KiB of `import()` seams (the ghost
  pools, the sound engine, the sim, later screens, the older mountains' worlds, the director) take it to about 2.57 MB;
  1.5 MB needs a two-stage title. Ride works at 3.7 to 5.3 s at 4x, half of it after the click.
- **The auto tier**: Medium here by name (Intel), up to High within 10 to 21 s of a ride, back down 5 to 36 s later,
  every time; down to Low within 4 to 6 s at 4x and 6x, on the title. It runs during runs.
- **144 and 165 Hz**: the sim is the same at every rate; the HUD steps by time; the lens's speed blur is 0.42 of its
  length at 144 Hz, and two eases step a frame; any frame over 100 ms drops its excess from the run.
- **Memory**: run 20 as fast as run 1; geometries leak (120 to 194 over 20 runs).
- **Decide**: the auto tier's policy, the two terrain shaders, P2's bar, the switch bar on the title (section 9 and the
  list above).
