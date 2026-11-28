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
