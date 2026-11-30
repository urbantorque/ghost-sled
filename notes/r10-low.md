# Round 10: the low lane (milestone 1, P3: Low on a cheap device, per system)

Written as I go; other lanes may read it at any time. The bar per mountain, before and after, is near the end.

## The bar (DECISIONS 413)

At Low with the CPU throttled 6x, on all eight mountains: a 30 fps median, and a 95th percentile frame of 50 ms or
less (45 the stretch). Measured with `scripts/playtest/r10-smooth.js` (its `low6x` probe: a very first run, the
safe-line pilot without pops, 45 s, the first 5 s skipped) in a fresh browser per pass, warmed first, this lane's
build interleaved with the round's base.

## Builds and method

- **The base:** `round-10` at d43db23 (every wave A lane merged), built with `npx vite build --outDir
  dist/r10-low-base --emptyOutDir --sourcemap hidden` (hidden maps add `.map` files and nothing else), served by
  `vite preview` on 4981. **This lane:** `dist/r10-low`, the same way, on 4980.
- **The machine** is shared with four other lanes (smooth2, sizes, deck2, load2) and the one browser slot. Every
  figure is indicative and says which build it is from. Battery state is noted with each sitting.
- Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/low/`.

## Tools (new, under `scripts/playtest/low/`)

- `lowprof.js` (run-code): systime.js's per-system timing on a very first run with the safe-line pilot, plus the
  frame intervals (median, p95, frames by vsyncs), each long frame's callback with the systems that took its time,
  every draw three makes timed and put down to what it draws (`draws: true`), the scene graph's matrix walk, and the
  callbacks outside the frame (timers, intervals, idle callbacks) by kind.
- `warm.js` (run-code): loads each origin with the probe's own tier and mountain and holds until the world's warm is
  done, so the probe never pays a cold program cache.
- `run.sh`: a jobs file of `name|tool|config` lines, each probe in a fresh browser taken through the slot and given
  back after it.
- `stills.sh`: Low stills of builds side by side at an equal page time (`stills-at.js`, the smooth2 lane's stills.js
  with `at`, copied so this lane's frames do not wait on its merge), one browser for every still.
- `digest.mjs`: the tables below from a sitting's folder, stack positions read back to source files through the
  build's hidden maps.

## The slot

- The other lanes' runners take the slot back the moment they give it (a half-second poll), so `browser-slot.sh
  take`'s 20 s poll did not get it for over 40 minutes. `run.sh` asks every half second through the same protocol (an
  atomic `mkdir` and its owner line) and holds it for four probes at a time (`HOLD`), each still its own fresh browser,
  then gives it back for at least 20 s.
- **A browser left open since 18:34 on 29 November:** a `r10-load` playwright session (`cliDaemon.js r10-load`, the
  mobile config, Chrome pid 15332, its daemon 31516), with no slot held. It was seen beside the slot holder's browser at
  00:31 and was still open at 05:47 on 30 November, using about a third of a core (Windows' per-process counter: 31%).
  The wave A load lane merged hours before, so it is most likely an orphan. Every perf figure taken on this machine
  since it opened, this lane's and the other lanes', ran beside it. Not this lane's to stop (the lane rules); **for the
  main lane**, before its quiet sitting.

## 1. First look at the merged build (base, 01:00 to 01:20, on mains, the machine quieter than milestone 0's)

- **The median is not the problem now; the tail is.** Gullhaven and Pinecrest at Low 6x: the frame callback 11 to 12 ms
  (it was 33 to 39 ms in the perf lane's milestone 0 profile, on a machine at 50 to 100% load), the main thread idle
  for a third of the sampled time, the median frame 16.7 ms. The bar probe on Gullhaven: median 16.7 ms (59.9 fps),
  **p95 116.7 ms**, p99 233 ms; 177 of 1,339 frames over 50 ms and 84 over 100.
- **The long frames are the frame callback** (LoAF entries put down to scripts through the maps, `loaf.mjs`: 11.4 s of
  the 12.0 s of script in Gullhaven's 186 long frames is `app.frame`). Inside it, `lowprof.js` finds two kinds:
  - real builds: `updateChunks` and `midground` 100 to 240 ms at 6x in one frame, `far.update` 95 ms;
  - one system that normally takes under 1 ms taking 108 to 147 ms (`cam`, `rider`, `spirit`, `advance`, `ghosts`),
    several times a second. Garbage collection is 0.5 ms a frame in the profile, so it is not that.
- **The throttle itself pauses the page.** On Windows, Chrome's CPU throttling (`thread_cpu_throttler.cc`, Blink's
  scheduler) is a thread that busy-waits through a 200 µs cycle and suspends the page's main thread for `200 - 200/rate`
  µs of it with `SuspendThread`, then resumes it. When that thread is itself pre-empted (the machine's other work), the
  main thread stays suspended until it runs again. The 108 to 147 ms spikes in systems that never cost that are most
  likely those pauses; a 1x profile (queued) will tell real spikes from them. If so, Low's p95 at 6x on this laptop
  depends on the machine's load as much as on the game, and only the main lane's quiet sitting can say where it stands.
- **The resolution scaler takes Low to 0.6 at 6x**, in every probe so far (the bar's and lowprof's): `dpr 0.6`. Its
  test for a frame the GPU holds is the frame callback under 60% of the frame time, and at 6x the rest of the frame is
  the page's own work and the throttle's pauses, not the GPU. It steps down at once in each 2 s window (1, 0.85, 0.72,
  0.6) and never back up (that needs a 17.6 ms median), so it does not oscillate; Low is drawn at 60% of its pixel ratio
  for the rest of the session, a softer picture that buys no CPU time. The step's own cost is being measured.

## 2. Real work against the throttle's pauses (base)

- **At 1x there is no tail.** `lowprof.js` with no throttle (`lp-base1x-m0`, `-m6`): every one of 1,499 frames at 16.7 ms
  (p95 16.9 to 17.1, the longest 17.6), the frame callback 3.19 ms on Pinecrest and 2.46 on Gullhaven, three's draw
  1.21 and 1.15 of it, 44 and 52 draws costing 0.68 ms together. Only two frames in 25 s had a callback over 8 ms, both
  a ghost's body form made the frame it first shows (5.6 and 8.2 ms, `ghostBodyGeometry`).
- **The builds a Low run makes inside its frames are small** (`build-bench.ts`, node, 1x, the least of five runs): a
  mid-ground row 0.18 to 0.74 ms, the props' instances laid out again on a chunk step 0.25 to 0.39 ms. So the 100 to
  240 ms `updateChunks` and `midground` frames at 6x are not their work.
- **The same build, the same mountain, minutes apart:** Pinecrest at 6x with the machine at about a third idle
  (01:10): callback 12.1 ms, median frame 16.7 ms. At 01:43, with the machine at 91% load: callback 42.2 ms, median
  50.1 ms (16.9 fps), p95 116.7. The bar probe on Pinecrest at 01:46: median 50.0 ms (20 fps), p95 149.9. Low at 6x on
  this laptop measures the machine's load first and the game second: only builds interleaved in one sitting compare.
- **What is real in the tail, once the pauses are set aside** (outside the frame callback, at 1x and at 6x):
  - a set piece's build step on idle time (`landmarks.ts` pump): up to 7.3 ms at 1x, 31 to 252 ms at 6x;
  - the far shadows' bake slices: up to 5.7 ms at 1x, 23 to 47 ms at 6x;
  - the sound engine's samples made in idle steps (`engine.ts` prepareAudio, the load lane's): still running in the
    run at 6x, up to 203 ms a step under load (designed as 34 ms or less at 1x);
  - a ghost's body form, the first time each seat and hat is seen (5.6 to 8.2 ms at 1x).

## 3. Low's GPU, draw by draw (base, 1x, a timer query round each draw)

`lowprof.js` with `gpu: true` (EXT_disjoint_timer_query_webgl2; no frame lost to a disjoint). The CPU throttle does not
touch the GPU, so the bar never sees this; a cheap device's GPU is several times weaker than this laptop's Arc 130V,
and on one Low would be held by it before its CPU. GPU milliseconds a frame at 1280x720, DPR 1, Low:

| draw | Pinecrest | Gullhaven |
|---|---|---|
| the snow (terrain, 8 to 9 chunks) | 2.01 | 1.70 |
| the sky's dome | 1.30 | 1.47 |
| the far ranges (massif) | 0.60 | 0.21 |
| Gullhaven's sea plane | | 0.65 |
| props, rider, poster, mid-ground, the rest | 1.04 | 0.87 |
| **all draws** | **4.95** | **4.90** |

- **The dome, the far ranges and the sea are drawn first and then mostly covered.** The dome is at renderOrder -10,
  the ranges -9 and Gullhaven's sea -8, so each is shaded over the whole frame before the ground is drawn over most of
  it. All three are opaque and depth-tested, and the dome already sits at the far plane (`gl_Position = p.xyww`), so
  drawn after the world's opaque draws they give the same picture while the depth test turns away what the ground
  hides. Together they are 2.2 to 2.3 ms of Low's 4.9 ms.
- The sea is this lane's to change (`gullhavenworld.ts`); the dome and the ranges are `sky.ts` and `massif.ts`, which
  the smooth2 lane holds. The trial below measures all three in the page (`reorder`), so the main lane has the figure
  and the frames before it applies the two lines after smooth2's merge.

## 4. Low's CPU at 1x, function by function (base, Pinecrest, V8's sampler at 100 µs)

Of 16.7 ms a frame sampled, 12.5 ms idle: **4.2 ms of main-thread work a frame**, spread thin. three.js 0.96 ms (the
uniform upload loop the largest single function, 0.11 ms; the matrix walk 0.07; culling 0.05), native time not in any
script 0.69 ms (mostly the page's style, layout, paint and commit), the profiler's own wrappers 0.23 ms, and then every
game module under 0.15 ms: the course's ground samples 0.15, `app.ts` 0.14, `world.ts` 0.12, the rider 0.10, the tier
and scaler sorting their windows every frame (`quality.ts` 346 and 86) 0.09, the ghost layer 0.09, the sim 0.07, the
sound engine 0.06, the camera 0.06. No system on Low costs enough to be worth a visible cut; a cheap device six times
slower than this laptop would spend about 25 ms a frame, which holds 30 fps.

### The draw-order trial, A/B in one page (base, Low, 1x)

Two pages minutes apart are not a fair test of the GPU: its clock follows its load, and the per-draw queries overlap
each other (the first trial, `lp-gpuro`, read Pinecrest 0.7 ms *slower* with the dome late, the rider's five draws
four times their cost). So `lowprof.js`'s `ab` mode switches the trial on and off every 30 frames in the one page and
times each frame's whole scene draw with one query. Scene draw, GPU ms a frame (and the CPU's, for the same draws):

| mountain | as it is | the dome, the far ranges and the sea after the world | GPU saved | CPU |
|---|---|---|---|---|
| Pinecrest | 8.86 | 7.26 | **-18%** | 1.81 to 1.63 ms |
| Gullhaven | 8.99 | 6.35 | **-29%** | 1.64 to 1.55 |
| Gablefall | 5.18 | 4.70 | -9% | 0.89 to 0.89 |

(The whole-scene query counts the canvas's clear and its 4x MSAA, which the per-draw sum does not: 8.9 ms against 4.9.)

## 5. The cuts

### Cut 1: Gullhaven's sea after the world (`sea`, gullhavenworld.ts `setDetail`)

- **What:** on Low the sea plane's renderOrder is 48 (after every opaque draw in the world) instead of -8. Nothing else.
- **Saving:** the sea alone, A/B in one page on the base (`lp-absea-m6`): Gullhaven's scene draw **8.25 to 7.40 ms of GPU
  (-10%)**, the CPU's draw 2.03 and 2.11 ms (within its noise). With the dome and the ranges too, 29%.
- **Blind pair 1** (`stills1`, not seeded: the base and this lane's release at an equal page time, six frames from the
  cape to the harbour, `pairs/sea1`, key `keys/sea1.json`): a fresh critic (opus, extra effort, ART.md 1 and 10 and the
  frames only, asked which frame is the better picture or "same") answered **"same" on all six** and found nothing in the
  scene that differs, only what moves on its own (falling snow, spray, the scarf, the sea's sparkle). The old picked in
  0 of 6: the cut stands.

## 6. The resolution scaler at Low 6x (the brief's check)

- **It steps down and stays down; it does not oscillate.** Pinecrest at 6x (`lp-base-m0`, the machine loaded): to 0.85
  at 268 m, 0.72 at 430 m and 0.6 at 491 m, each step within a 2 s window of the last, the frame callback 41.6, 46.6 and
  38.4 ms at the time. It never came back up in any probe (that needs a 17.6 ms median held 4 s). Every 6x probe of
  the base ended at `dpr 0.6`; no 1x probe stepped at all (`dpr 1`).
- **A step costs 9 to 17 ms at 6x** (`setRenderScale`, the canvas resized): no long frame of its own. The frames either
  side of each step were 33 to 183 ms, the throttle's, not the step's.
- **Why it steps:** its test for a frame the GPU holds is the frame callback under 60% of the frame. At 6x the rest of
  the frame is the page's style, layout and paint, the timers, and the throttle's own pauses, none of them the GPU, so
  a CPU-bound Low frame reads as GPU-bound and is drawn at 60% of its pixel ratio for the rest of the session. That
  buys no CPU time and softens the picture. On a cheap device whose GPU really is the limit (section 3) the step is
  right, so the test is what is wrong, not the scaler. (`quality.ts` is the smooth2 lane's; for the main lane.)

### What the brief named, and why the rest was not cut

The profile decides, and it names little on Low's CPU (section 4). Each named system, base, Low, figures at 1x (CPU)
and on this laptop's GPU:

- **The field's glass at a distance.** The ghost layer's update 0.13 to 0.18 ms a frame, the labels 0.06, and the
  field's draws (the far ghosts' glass alone since round 8, the shared wisp, shadow, halo and sleds) about 0.1 ms of GPU.
  Round 8 already took a far ghost to one draw, and a build with no far ghost at all was no cheaper within its noise.
  Taking the glass away at a distance would change what Low shows (the field racing beside you is the design) for
  under 0.1 ms. Not cut.
- **Particle budgets.** The particles' update 0.02 ms and their two draws 0.03 ms of GPU; Low's budget (0.45) already
  holds them there. Not cut.
- **Shadow and reflection updates.** Low draws no shadow map and no mirror (`lakeMirror` 0.01 to 0.03 ms). Its only
  shadow is the far field, baked on idle time: 2.35 ms a second at 1x on Pinecrest, slices up to 7.4 ms. Its texels
  are what Low's shadows are made of, so a coarser bake would show; it runs outside the frame. Not cut; its slices are
  one of the real tails (section 2).
- **Gullhaven's sea on Low.** Cut, by draw order (cut 1), with no change to how it is drawn.
- **Whatever else the profile names.** On the GPU, the dome and the far ranges drawn first (for after smooth2's merge,
  section 7). Gablefall's far valley is drawn first too, at -6; drawn after the world (tried as a cut, 4d3a280) it saved
  nothing in an A/B in one page (7.20 against 7.26 ms; it stands past the run's end, behind the town for most of the
  run), so it was put back (65ade73). On the CPU, nothing a visible cut would pay for: the frame
  is 4.2 ms of work spread over twenty modules.

## 7. For after the smooth2 lane's merge: the dome and the far ranges after the world (made: cut 3, section 9)

Two lines, in files the smooth2 lane held, so written here first and made once it merged:

- `sky.ts`: `this.dome.renderOrder = -10` becomes a late order (50) on every tier, or on Low alone. The dome already
  writes its depth at the far plane (`gl_Position = p.xyww`), does not write depth, and three's default depth test is
  less-or-equal, so drawn after the world it fills only what nothing nearer covered: the same picture. (Its comment
  "first" holds for nothing on Low: Low has no pass that reads the sky before the world.)
- `massif.ts`: `this.mesh.renderOrder = -9` becomes 49. The ranges stand at 1.35 to 5 km and write depth, so the world
  in front of them hides them either way; drawn after it, the depth test turns their hidden fragments away unshaded.
- **The measure** (A/B in one page, Low, 1x, section 3): with Gullhaven's sea, the scene draw's GPU time fell 18% on
  Pinecrest and 29% on Gullhaven, 9% on Gablefall; the CPU's draw time did not rise. The dome and ranges alone:
  `lp-absky-m6` (below). Medium: `lp-abmed-m0` (below). Stills with the trial against the base: `b/stills/trial*`,
  diffed and judged (below).
- **Why it matters for Low:** Low's whole frame is 4.9 to 9 ms of this laptop's GPU at 720p, and a cheap device's GPU is
  several times weaker; there Low is held by its GPU before its CPU, and the resolution scaler then steps the picture
  down. A fifth less GPU work holds the picture sharper for longer.

### The single trials (A/B in one page, base, 1x; `shots/r10/low/b/`)

| trial | mountain, tier | scene draw GPU as it is | with the trial | GPU | the draw's CPU |
|---|---|---|---|---|---|
| the sea late (cut 1) | Gullhaven, Low | 8.25 ms | 7.40 ms | **-10%** | 2.03 to 2.11 ms |
| the dome and the ranges late (section 7) | Gullhaven, Low | 7.37 | 5.84 | **-21%** | 1.69 to 1.87 |
| the same | Pinecrest, Medium | 14.50 | 12.19 | **-16%** | 3.98 to 4.43 |
| Gablefall's valley late (tried, put back) | Gablefall, Low | 7.20 | 7.26 | +1% | 1.51 to 1.73 |

- **The CPU column is not settled.** Across the seven A/Bs the draw's CPU moved -0.18, -0.09, 0, +0.08, +0.22, +0.18
  and +0.45 ms: no sign either way that holds, and the windows alternate every half second, so a slow stretch of the
  machine lands on both sides. A drawn object's place in the order costs three the same work wherever it is, so a real
  rise would be a surprise; the final sitting's 1x profile (base against this lane, Gullhaven) is the second reading.

## 8. Hunks in shared files

None. This lane touched no file on the lane rules' shared list (`app.ts`, `save.ts`, `spineview.ts`, `contract.ts`,
`ui.ts`, `vite.config.ts`), and touched `sky.ts` and `massif.ts` only after the smooth2 lane merged and the
coordinator opened them. Everything under `src/` against round-10 at 7c953c7 (`git diff 7c953c7 -- src`):
- `src/render/lowcuts.ts` (new): the cuts' names (`sea`, `midground`, `sky`) and the `?debug&lowcut=-name` switch.
- `src/render/gullhavenworld.ts`: an import, `SEA_LATE`, and the sea's order in `setDetail` (four lines with comment).
- `src/render/midground.ts`: an import, `shoulderOrder()` with its comment, and one line each in the constructor and
  `setTier`.
- `src/render/sky.ts`: an import, `DOME_LATE`, and the dome's order at the top of `Sky.setDetail` (with comment).
- `src/render/massif.ts`: an import, `MASSIF_LATE`, and the ranges' order at the top of `Massif.setDetail`. The rest is under
`scripts/playtest/low/` and this file. `gablefallworld.ts` was changed for the valley trial (4d3a280) and put back
exactly (65ade73).

## 9. After the smooth2 lane's merge (round-10 at 7c953c7, merged into this branch at a35197a)

- The coordinator opened smooth2's files once it merged (each shader compiles once, the noise hashes four corners at a
  time, the lake's bake with a sun twin, `world.preheat`, `gldeletes.ts`). The merge was clean; none of it touches a
  draw's order.
- **The base for everything after this point is round-10 at 7c953c7** (`dist/r10-low-base2`, built from `git archive`
  of that commit, served on 4981; this lane on 4980), and this lane's release is the merge plus the cuts (`dist/r10-low`).

### Cut 2: the far flanks after the world (`midground`, midground.ts, 081f063)

- **Why:** three draws opaque things of one order material by material, in the order the materials were made. The Old
  Run's track and Gablefall's street are snow materials made when their course is first drawn, after the flanks'
  material, so on those two the flanks were shaded first and then covered by the run's own snow. The GPU profile shows
  it: the mid-ground 1.10 to 1.16 ms of a Low frame there, against 0.07 to 0.16 on the five.
- **What:** on Low the flanks' mesh is renderOrder 1 (after every order-0 opaque draw). Opaque and depth-tested: the
  same picture.
- **Saving** (A/B in one page, the old base, `shots/r10/low/b/`): the scene draw's GPU on the Old Run 11.47 to 10.47 ms
  (**-9%**), Gablefall 7.17 to 6.35 (**-12%**), Pinecrest 8.94 to 8.86 (the control: its snow is drawn first already).
  The draw's CPU 1.03 to 1.05, 0.83 to 0.82, 0.96 to 0.95 ms.

### Cut 3: the sky's dome and the far ranges after the world (`sky`, sky.ts and massif.ts, ed30e83)

- Section 7's recommendation, made: on Low the dome is renderOrder 50 and the ranges 49 (Gullhaven's sea 48), set where
  each takes its tier (`Sky.setDetail`, `Massif.setDetail`). No material's defines change, so no program is added.
- **Saving** (A/B in one page, the old base): the dome and ranges alone 7.37 to 5.84 ms on Gullhaven (**-21%**); with
  the sea, 18% on Pinecrest, 29% on Gullhaven, 9% on Gablefall. On the merged base, all four late draws together on all
  eight: below.

## 10. The suite

- `npx vitest run --maxWorkers=3` in the heavy slot: at 4d3a280 (the sea and valley cuts, before the merge) 129 files,
  2,274 passed, 4 expected failures (`shots/r10/low/vitest1.txt`); at f0e3f8b (round-10 merged, the sea, flanks and
  sky cuts) 129 files, 2,274 passed, 4 expected failures (`vitest2.txt`). `npx tsc --noEmit -p .` clean at each code
  commit.

### The title's programs with the cuts (`progs.js`, Low, `shots/r10/low/d/`)

- Pinecrest: **74 programs on the base and 74 with the cuts**; Old Run: 74 and 75 (a repeat is queued). No cut
  changes a material's defines, so none should add one; the title's reel field differs run to run (which riders, so
  which ghosts' programs), which can move the count by one. The console was clean on all four loads.
- The draw orders on the title, by the scene's own count: the base has one object at -10 (the dome) and one at -9 (the
  ranges); with the cuts they are at 50 and 49, and the flanks' mesh joins the order-1 group.
- (The smooth2 lane's 84 is the title at Medium, the auto tier's pick on this laptop; Low's title makes fewer.)

### The three cuts together on the merged base, all eight (A/B in one page, Low, 1x, `shots/r10/low/d/`)

The four late draws (the dome, the ranges, the flanks, Gullhaven's sea) switched on and off every 30 frames on
round-10 at 7c953c7; one GPU timer query round each frame's scene draw:

| mountain | scene draw GPU as it is | with the cuts | GPU | the draw's CPU |
|---|---|---|---|---|
| Pinecrest | 9.08 ms | 7.41 ms | **-18%** | 1.67 to 1.54 ms |
| Frostfang | 9.71 | 8.74 | **-10%** | 1.26 to 1.39 |
| Ember | 9.10 | 7.75 | **-15%** | 0.94 to 0.93 |
| Sakura | 8.74 | 7.99 | **-9%** | 1.92 to 2.06 |
| Lanternfall | 8.63 | 7.22 | **-16%** | 1.37 to 1.32 |
| Old Run | 9.82 | 8.34 | **-15%** | 1.61 to 1.55 |
| Gullhaven | 9.05 | 6.16 | **-32%** | 1.46 to 1.39 |
| Gablefall | 7.50 | 5.81 | **-22%** | 1.03 to 1.02 |

The CPU column moves -0.13 to +0.15 ms with a mean of -0.01: no cost to the CPU. (This laptop's GPU at 720p; a cheap
device's GPU is several times weaker, so the same share is several milliseconds there.)

## 11. What the main lane must decide

1. **How Low's bar is measured.** On this laptop, at 6x, Chrome's throttle is a thread that suspends the page every
   200 µs; when the machine is busy that thread is pre-empted and the page stays suspended for 100 ms and more, in
   whatever system happens to be running. At 1x Low has no frame over 17.6 ms in 25 s; at 6x the same build reads a
   16.7 ms median when the machine is quiet and 50 to 67 ms when it is loaded, minutes apart. The p95 at 6x measures
   the machine's load and the throttle as much as the game. Options: keep the bar and judge it only in the quiet
   sitting with nothing else running (and the orphan `r10-load` browser closed); or judge the tail by the frame's own
   work (the callback and the page's lifecycle from Long Animation Frames) rather than frame intervals; or add a 1x
   bar on the frame's main-thread work (about 4.2 ms on Pinecrest today). In the one quiet sitting this lane had
   (section 12: the other lanes off the slot, the orphan browser gone) both builds met the bar on all eight with a p95
   of 33.4 ms, so the bar is met when the machine is quiet; the main lane's quiet sitting should confirm it on mains.
2. **The resolution scaler on Low** (section 6): at 6x it takes Low to 0.6 of its pixel ratio and keeps it there,
   because its GPU test reads the page's own work and the throttle's pauses as the GPU's. Whether Low should keep its
   pixel ratio of 1 (the brief: "Low's DPR stays 1"), or the test should count the page's lifecycle as main-thread
   work.
3. **Low's real limit on a cheap device is likely its GPU.** Low's scene draw is 7.5 to 9.8 ms of this laptop's GPU
   at 720p (the whole-frame query); a GPU four or five times weaker is 30 to 50 ms, under 30 fps whatever the CPU
   does. The three cuts take 9 to 32% off it. What is left is mostly the snow (2 to 4 ms of the per-draw sum) and the
   canvas's 4x MSAA on Low (`antialias: !quality.post`), both visible choices: for a later round, with blind pairs.
4. **The remaining real tails** (outside the frame, at 1x): a set piece's build step on idle time (up to 7.3 ms), the
   far shadows' bake slices (up to 7.4 ms), a ghost's body form the first time each seat and hat is seen (5.6 to 8.2
   ms, the frame it shows), and the sound engine's idle sample steps that can run into the first run on a slow
   device. None changes a picture; each is a later round's job.

### The blind pair for the three cuts together (`stills4`, `pairs/cuts4`, key `keys/cuts4.json`)

- **The frames:** round-10 at 7c953c7 against this lane's release, Low, eight mountains, three places each (24 pairs),
  seeded and settled (`stills-at.js`: the page's clock held until what loads in the background is in, Ride at the same
  page time, the dice set at Ride), so most pairs match to under 1% of their pixels; the rest differ in the field's
  pacing and the edge chip, not the scene. The console was clean on all sixteen loads.
- **The critic** (a fresh opus at extra effort, ART.md 1 and 10 and the frames only, asked which is the better picture
  or "same"): **"same" on 22 of 24; the other two it picked this lane's frame** (Pinecrest at 400 m, for a sun shaft and a
  HUD clock that sat in another place, and Sakura at 3,900 m, where the base had not yet streamed the run's next
  chunk of snow past the torii: both timing, not the cuts). **The old was picked in 0 of 24: the three cuts stand.**
- The sea cut's own pair (section 5, `pairs/sea1`): "same" on 6 of 6.

## 12. The bar per mountain, before and after (`shots/r10/low/e/`)

**How:** `r10-smooth.js`'s `low6x` ride (a very first run, the safe-line pilot without pops, 45 s, the first 5 s left
out), Low forced, the CPU throttled 6x, a fresh browser per pass with both origins warmed first (`run.sh`, `warm.js`),
round-10 at 7c953c7 ("before") and this lane's release at ed30e83 ("after"; nothing under `src/` changed after it) interleaved mountain by mountain, one hold of
the slot from 11:08 to 11:29 on 30 November. The other lanes had been asked to stay off the slot, and the `r10-load`
browser of section "The slot" was gone (the session restart at 07:50 closed it). The laptop was **on battery**
(BatteryStatus 1), CPU load about 65% (the throttle's own busy thread is a core of it).

| mountain | before: median ms (fps) / p95 / frames over 50 and 100 ms | after: median (fps) / p95 / over 50 and 100 | bar (30 fps median, p95 50 ms, 45 the stretch) |
|---|---|---|---|
| Pinecrest | 16.7 (59.9) / 33.4 / 10, 0 | 16.7 (59.9) / 33.4 / 26, 1 | **met, both**, the stretch too |
| Frostfang | 16.7 (59.9) / 33.4 / 13, 1 | 16.7 (59.9) / 33.4 / 22, 0 | **met, both** |
| Ember | 16.7 (59.9) / 33.4 / 8, 0 | 16.7 (59.9) / 33.4 / 13, 1 | **met, both** |
| Sakura | 16.7 (59.9) / 33.4 / 32, 6 | 16.7 (59.9) / 33.4 / 15, 0 | **met, both** |
| Lanternfall | 16.7 (59.9) / 33.4 / 19, 2 | 16.7 (59.9) / 33.3 / 12, 0 | **met, both** |
| Old Run | 16.7 (59.9) / 33.4 / 15, 0 | 16.7 (59.9) / 33.6 / 38, 0 | **met, both** |
| Gullhaven | 16.7 (59.9) / 33.4 / 15, 0 | 16.7 (59.9) / 33.4 / 15, 0 | **met, both** |
| Gablefall | 16.7 (59.9) / 33.3 / 6, 0 | 16.7 (59.9) / 33.3 / 8, 1 | **met, both** |

(About 1,800 to 2,300 frames a run; the longest 67 to 250 ms. The console was clean in all sixteen.)

- **The bar is met on all eight, before and after, the 45 ms stretch included**, in this sitting. In this lane's
  earlier sittings the same base read a 50 to 67 ms median and a p95 of 117 to 150 ms with the machine loaded (sections
  1 and 2): the difference is the machine, not the code. The cuts are GPU work the CPU throttle does not see, so the
  bar does not move with them, and it was not meant to.
- **The scaler stepped Low down in 13 of the 16 runs** (to 0.85, 0.72 or 0.6) even on the quiet machine; three ended at
  1. Section 6 holds.
- **The per-system profile at 1x, before and after** (Pinecrest and Gullhaven, `lp-*1x-m0`, `-m6`): the frame callback
  2.75 and 2.65 ms on Pinecrest, 2.56 and 2.77 on Gullhaven; three's draw 1.06 and 1.03, 1.05 and 1.12; draws a frame
  46.0 and 46.1, 51.3 and 51.2; every other system within 0.03 ms; the scheduler's interval 4.9 and 5.0 ms a second.
  The same CPU work, as a draw-order change should be. The base's full per-system table on all eight at 6x is section
  1's sittings (`a-base`), and at 1x section 4.

## Summary

- **Where Low's time goes, on the merged build:** at 1x a Low frame is about 4.2 ms of main-thread work on Pinecrest
  (the frame callback 2.5 to 3.2 ms, spread over twenty modules, three's draw the largest share at 1.1 to 1.2 ms), with
  no frame over 17.6 ms. At 6x on this laptop the tail is the CPU throttle's own pauses and the machine's load; the
  same build reads 60 fps and a 33 ms p95 when the machine is quiet and 15 to 20 fps with a 117 to 150 ms p95 when it
  is not. On the GPU, Low's scene draw is 7.5 to 9.8 ms of this laptop's Arc at 720p, and a fifth to a third of it was
  far things shaded and then covered.
- **Three cuts, all draw order, none changing a picture or a program:** Gullhaven's sea (`sea`), the far flanks
  (`midground`) and the sky's dome with the far ranges (`sky`) are drawn after the world's opaque draws on Low. Low's
  scene draw is 9 to 32% less GPU on every mountain (A/B in one page), the CPU unchanged. Blind pairs: the sea alone
  6 of 6 "same"; all three on all eight 22 of 24 "same" and the other two picked this lane's frame for timing
  reasons; the old picked in 0 of 30. Tried and put back: Gablefall's far valley (no saving).
- **The bar** (30 fps median, p95 50 ms, 45 the stretch) **met on all eight, before and after**, in the quiet sitting
  (section 12), on battery. Not met in any sitting where the machine was loaded: that is for the main lane's quiet sitting.
- **For the main lane:** how Low's bar is measured; the resolution scaler drops Low to 0.6 to 0.85 at 6x even when quiet;
  Low's limit on a cheap device is probably its GPU; the remaining real tails are idle builds and first-sight ghost
  bodies (section 11). An `r10-load` browser was left open for 13 hours under every perf figure until the restart.
- **Not run:** the full 6x per-system table on all eight for the after build (the cuts do not touch the CPU, and the 1x
  profile before and after on two mountains shows the same work); a person on a real cheap device.
