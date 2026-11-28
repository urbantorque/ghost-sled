You are the `perf` lane of round 10 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is milestone 0's P0: **find where the time goes, name the cause of every
hitch, and write section 2's "Smooth" bars as scripts that print today's figures.** Milestone 1 (P1 to P4) builds
from your notes, so name causes precisely enough that a fix can be aimed at each.

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-perf` on branch
`r10-perf`. Read `notes/r10-lanes.md` in your worktree first; its rules hold (one browser on the machine through the
slot, shared with two other lanes, so batch; the heavy slot for builds, the suite and any long probe; CRLF; the trailer;
no edits to DECISIONS, README or ART; output under `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/perf/`; your
port 4910). Then read the brief `prompts/round-10-ready-for-crazygames.md` (all; section 1 "Performance", section 2
"Smooth", section 3's perf rules, section 4 P0 and P1 to P4 closely), DECISIONS 205, 206, 217 and the round 9 perf
items in 407, `notes/r8-perf.md`, `notes/r8-lowperf.md`, and the headers of `scripts/playtest/perf.js`, `profile.js`,
`systime.js`, `firstframe-profile.js`, `perf-r9.sh`, `perf-r9-low.sh` and `r10-review.js` (its `part: 'lag'`). Read
`src/game/quality.ts` (the tiers and the auto tier), `src/game/loop.ts`, `src/main.ts`, `vite.config.ts` and the
render's boot path before you profile.

Always on the release build (`npx vite build --outDir dist/r10-perf --emptyOutDir` in the heavy slot, then `vite
preview` on 4910). A second build with `build.minify: false` (or source maps) is fine for attribution; say which build
each figure is from.

## The items

1. **Every frame over 50 ms, with its cause.** Profile a first ride (a fresh save, the tier the game picks, at
   1280x720 and on the phone config) and a mountain switch (Pinecrest to each of the three new mountains, and one of
   the five to another) with a devtools performance trace (`Tracing` through CDP, or playwright's `page.context().
   tracing` / `browser.startTracing`) and the Long Animation Frames API (`PerformanceObserver` for
   `long-animation-frame`, with its scripts' attribution). For each frame over 50 ms name its cause: shader compile
   (`ProgramCache` / `WebGLProgram` / `glLinkProgram` / `getProgramParameter` time), texture upload (`texImage2D`,
   `texSubImage2D`, `generateMipmap`), garbage collection (major or minor GC events), script (which module and
   function), audio decode (`decodeAudioData`, worklet set-up, stem fetches), asset load (fetch plus parse), or layout
   and style (the DOM). Give the time each frame took, when in the run it fell (metre and seconds), and what the
   player was doing. A table, then the causes ranked by total time lost to frames over 50 ms. Count the shader
   programs each mountain compiles and when (title, first metres, first set piece, first stage line), and the textures
   uploaded after the run starts.
2. **Low at 6x, per system, on all eight.** `systime.js` (extend it if it does not know the three new mountains):
   each world system's ms a frame at Low with the CPU throttled 6x, plus the rAF callback against the frame interval
   and the page lifecycle (the memory's lesson: half of a Low frame once sat in style and layout, outside the
   callback). Name what costs time without showing on screen at Low (the field's glass at a distance, particles,
   shadow and reflection updates, Gullhaven's sea, the HUD's DOM). Indicative frame rates only; the bar's figure
   comes from the main lane's sitting.
3. **The 3.09 MB bundle, by module.** List what is in the main chunk and what loads before the title, by module and
   by directory, minified and gzipped (a rollup visualiser run, or `build.rollupOptions.output.manualChunks` reported
   with `vite build --mode` and a small script over the output and its source map). Which of it the title needs and
   which only a later screen does (the rooms, books, garage UI, reel, clip, photo mode, jukebox, dev harness, the
   ghost pools, music data such as `produced.json`, the three new mountains). What the ghost worker and three.js load
   first. A first cut plan for P2: which `import()` seams would get the first script to 1.5 MB or less, and what each
   risks (the first frame, Ride's delay). Measure today's "Ride works within 2 s of the page loading at 4x CPU
   throttle" and the first frame time, several times after a warm-up.
4. **The auto tier.** What it picks on this machine, what it picks with the CPU throttled 4x and 6x, how fast it steps
   down when frames are slow, whether it ever steps up mid-run, and what it does on a phone-sized window. What device
   pixel ratio each tier renders at. Read the code, then watch it.
5. **144 and 165 Hz.** Headless Chrome cannot set a refresh rate, so find an honest way (a page-side rAF shim that
   fires at 144 or 165 Hz on a virtual clock, as `stills.js` does, or `--disable-gpu-vsync` with
   `--disable-frame-rate-limit` and a measured rate). Check that physics, timing and animation give the same run at 60,
   144 and 165 Hz: the sim's state at fixed metres, the clock at the line, the camera, particle and animation speeds,
   the HUD's beats, music sync. List every place in render, audio and UI that steps per frame rather than per second.
6. **Memory and long sessions.** Twenty runs in one session (Run Again, with a mountain switch or two): the JS heap and
   GPU memory (`performance.measureUserAgentSpecificMemory` if available, else `performance.memory` and the renderer's
   `info.memory`), the number of geometries, textures and programs, DOM node count and listeners, and run 20's frame
   times against run 1's. Name anything that grows.
7. **The bars as scripts, printing today's figures.** One script per bar or one runner (`scripts/playtest/r10-smooth.js`
   with a shell wrapper like `perf-r9.sh`), on the release build: frames over 100 ms and over 50 ms in a three-minute
   run, first run included, on High at 1x and the phone at Medium, at the picked tier and at each forced tier;
   frames over 100 ms after a mountain switch's run starts; Low at 6x median and 95th percentile on all eight (a fresh
   browser per Low pass); High, Medium, Ultra and the phone at 60 on all eight; the JavaScript fetched before the
   title; Ride within 2 s at 4x; the 60, 144 and 165 Hz equality; memory and run 20 against run 1. A three-minute run
   needs a rider that keeps riding: the pool's replay or the review script's pinned rider, said which. Run them once
   each on your build so the scripts are proven, and record those figures as indicative; the main lane runs the quiet
   sitting with them.
8. **Check section 1 "Performance" line by line:** what is right, what is wrong, what it missed. Blunt, with the trace
   or figure for each.

## Deliver

Commits on `r10-perf`; `notes/r10-perf.md` with the hitch table and causes ranked, the shader and texture counts, Low's
per-system table, the bundle by module and the P2 cut plan, the auto tier's behaviour, the 144 and 165 Hz findings and
the per-frame list, the memory findings, the bars' scripts with how to run them and today's indicative figures, the
line-by-line check, and any changes to section 2's perf targets you would argue for (with the reason). Write the hitch
table into your notes as soon as it exists. Keep traces under `shots/r10/perf/` (they are large; keep the ones you
cite). Stop your server and close your browser at the end. Your final message: the causes of the hitches ranked, the
bundle's split plan, the auto tier and 144 Hz findings, today's figures on every bar, and what the main lane must
decide.
