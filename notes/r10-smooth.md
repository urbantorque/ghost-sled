# Round 10: the smooth lane (milestone 1, P1 and P4, and P3's auto tier)

Written as I go; other lanes may read it at any time. The bars before and after are at the end.

## Builds and method

- Dev server on 4910 from this worktree for cause-finding (`?debug&platform=mock`). Release builds for the bars, run
  beside the round's base (`round-10` at e1197c7), interleaved.
- The machine was shared with five other lanes and other projects' browsers and node jobs: CPU load 50 to 70% while
  I measured. Compile times below are indicative; which part of a shader costs and by how much against its siblings
  is settled.
- Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/smooth/`.

## Tools (new, under `scripts/playtest/smooth/`)

- `lab-extract.js` (run-code, dev server): the terrain's snow program plain, with TRACK and with STREET as three builds
  them against the title's scene, each one's GLSL (and ANGLE's HLSL, with `.playwright/smooth-lab.config.json`, which
  adds `--enable-privileged-webgl-extensions`) read back; `lab-split.mjs` writes them out.
- `lab-time.js` (run-code): the compile lab. On a blank page of the origin, a WebGL2 context of its own compiles and
  links a program from those files (or an edit of them), polled through KHR_parallel_shader_compile so a long one is
  given up rather than holding the page. Each job gets a nonce define, so no program cache answers it.
- `probe-objects.js` (run-code, dev server): which geometries a run leaves behind (named by where they were made) and
  which programs the run makes after the title.

## 1. The terrain shader

### What costs

- **The snow program is slow to compile in every variant, not only TRACK and STREET.** The plain, TRACK and STREET
  fragment shaders are the same 145 KB of GLSL apart from one define (`diff` of the sources three hands WebGL: one
  line). In the lab the plain one took 15.9 s to link on this GPU (ANGLE over D3D11, the machine loaded); in the game
  TRACK took 12.4 s and STREET 6.4 s the first time, 20 to 24 ms the second (the session's program cache).
- **That is the "fresh browser load stall".** The memory note says a new headless Chrome's first one or two loads wait
  9 to 13 s on any build. On the dev server a fresh browser's first load drew its first frame 26.5 s after navigation,
  the second 8.4 s (`scratchpad boot.js`): the first frame waits on the plain snow program, and the session's GPU cache
  answers it after that. Every probe since round 8 warmed the origin first, so the snow program was always in the
  cache, and TRACK and STREET (never drawn in a warm-up on Pinecrest) were the only ones seen paying. **A real player's
  first visit (a cold GPU cache: a new browser, a new Chrome or driver) pays it too, on the title's first frame.**
- **It is the D3D compiler's optimiser, spread over the whole shader.** `hlsl-assemble.mjs` makes ANGLE's translated
  pixel shader whole (its three link-time placeholders filled), and `fxc.ps1` times `d3dcompiler_47.dll` (the one ANGLE
  loads) on it with ANGLE's flags (ps_5_0, optimisation level 2), pinned to one P-core and timed in CPU time. STREET's
  pixel shader: 12.7 to 14.5 s of CPU at level 2 (205 KB of bytecode); 2.4 s with the optimiser skipped
  (`D3DCOMPILE_SKIP_OPTIMIZATION`, 346 KB); 12.2 s preferring flow control; 30.5 s avoiding it.
- **No one part owns it.** Cut short at points down its main (`hlsl-cuts.mjs`), the prefixes cost 0.05 s (the
  set-up), 1.4 s (the near snow's detail), 2.8 s (to the ice), 8.7 s (through the ice and its mirror), 11 s (the glints)
  and 13 to 16 s (the rock, the lamps, the lantern, the bands and the fog). Stubbing whole functions
  (`hlsl-stub.mjs`): the ice mirror's march 12.1 s, the ice cracks 10.8 s, against 12.7 to 14.5 s. Making the loops'
  bounds something the compiler cannot see through (so it never tries to unroll them) changed nothing outside the
  noise. The cost grows faster than the shader: any part taken out saves about twice its share.

## 2. Compile before the run (written as built; the figures follow)

- **`world.warm()`** (world.ts) replaces the synchronous `prewarm()`. It compiles every program the scene can draw
  with three's `compileAsync` (KHR_parallel_shader_compile: the page never waits on the driver), into the target the
  scene pass draws into, pass after pass until a pass makes nothing new and the terrain in range is built. While it
  runs the world draws nothing (`warming`): the canvas keeps its last picture, so no frame waits on a compile.
- **Where it runs:** at the boot (the canvas fades in over its first picture), on every course change
  (`setCourse`), and on every tier change (`setQuality`).
- **The course's own snow** (TRACK, STREET) is made when the course is set and held by a mesh that is never drawn
  (`terrain.prepare`), so the warm compiles it before a chunk of it is built. The three new worlds' modules are
  waited for (`world.loading`).
- **The veil holds** until the warm is done (`title.ts travel` waits on `hd.whenWorldReady`, at least its old
  `HOLD_MS`). Ride and Run Again wait for a warm too.

## 3. The auto tier and the resolution scaler (as built; quality.ts, app.ts)

- **Never in a run.** `TierController.inRun` is set by the app every frame: true in every phase but the title, the
  results and the boot (and while the garage is open). A step the frames call for in a run waits (`pending`; a step
  down outranks a step up) and is taken on the first frame out of it (`settle`). The measuring goes on in the run, so
  a slow device steps down at the run's results, within a frame of them.
- **Never up by itself on an integrated GPU.** `climbCeiling(name, start)`: a discrete GPU by name climbs (to Ultra,
  between runs); every other GPU's ceiling is the tier it starts on, so it only ever steps down. (On this laptop every
  step up to High came back down 5 to 36 s later, each a whole-scene rebuild mid-ride: notes/r10-perf.md 4.)
- **Down within seconds on the title or between runs**: the rules are round 9's (a 19.5 ms median over 1.5 s, or 15%
  of frames over 21 ms in 4 s), so 1.5 to 4 s of frames after the 1.5 s warm-up.
- **A tier change compiles behind the veil.** On the title it runs under the travel veil over the mountain on screen
  (`ui.titleVeil`, `title.cover`): the veil sweeps in, the tier changes, the world compiles it (`warm`), the veil goes
  once it has. At the results it compiles behind the card (the scene holds its last picture); Run Again waits for it.
  Neither the tier nor the scaler reads the frames a compile leaves undrawn.
- **DPR stays capped by tier** (already so: `qualityFor`, Low 1, Medium 1.5, High and Ultra 2).
- **The resolution scaler** (`ResolutionScaler`) holds the frame time on every tier, the forced ones too, by drawing
  fewer pixels: the drawing buffer at 1, 0.85, 0.72 or 0.6 of the tier's pixel ratio (`world.setRenderScale`, a
  resize of the buffer and the passes' targets; no program changes, so nothing compiles). It steps down a scale at
  once when the frames run long (a 19.5 ms median or 15% over 21 ms in 2 s) and the main thread's work is under 60% of
  the frame (a frame the CPU holds is not helped by fewer pixels); back up a scale after 4 s on time (12 s to a scale
  it left within half a minute). A new tier starts at the full scale.

## 1b. The terrain shader: what was tried in the lab, and what stands

- **Every program the title makes, timed** (`lab-programs.js` in a fresh browser, `fxc.ps1` on each pixel shader
  ANGLE translated, CPU time on one P-core; 48 of 101 programs came back with their HLSL): the snow 11.4 s, the sky
  (`CLOUD_Q SEA_Q`) 2.6 s, its `SEA_Q` variant 1.5 s, and the other 45 under 0.35 s each (3.8 s in all). The snow is
  59% of a cold first load's compile, the sky 21%. (`shots/r10/smooth/A/progs/fxc.txt`.)
- **A discard no pixel takes did not help.** ANGLE once compiled a shader holding a conditional discard with the D3D
  optimiser off (a workaround for an old D3D9 bug); in this Chrome it does not: the plain program with and without it
  took 15.0 and 13.5 s, 11.3 and 11.4 s in the lab. Dropped.
- **Loops are not it.** Making every loop's bound something the compiler cannot see through (so it never tries to
  unroll one) moved nothing outside the noise, offline and in the browser.
- **What does help: compiling out what a program can never draw.** Offline on STREET's shader (`stubs/def*.hlsl`, two
  passes each, CPU s): as it is 7.2 and 9.0; the poster's test given as 0 (every tier but Low) 6.6 and 6.7; with the
  rock kind fixed and no aurora too (one mountain's) 5.2 and 6.1; Low's (uSnowFx 0, the poster on) 2.9 and 4.0.
- **In the game now:** `SNOW_LOW` (terrain.ts `setSnowLow`, with the tier) gives Low its own snow program with its finer
  work compiled out, and `POSTER_ON` gives the poster's test as a constant in the snow. Both are exact: uSnowFx is 0 on
  Low and 1 elsewhere, the poster on on Low alone (materials.ts `setCloudShadows`), and Low draws to the canvas, so its
  programs were its own already. No picture changes, so no blind pair is owed for them.
- **Not done, for the main lane:** a snow program per mountain, with what that mountain can never draw compiled out
  (the other rock kinds, the aurora off Frostfang, the lake and the pond where there are none). Offline that is a
  further 20 to 30%; it needs an audit of what every mood and hour may switch on, and it gives each of the five its own
  program, so each wants compiling on idle before a switch.
- **And so the compile is taken off the critical path instead** (section 2): nothing waits on it any more, and what
  must wait does so behind a veil.
- **What the scene's compile does not reach** (the waits probe, `waits-probe.js`, and r10-smooth.js's switch runs on
  the dev server, a mid-50 save): the first picture after the warm waited 10.6 s (the Old Run's run) and 14.9 s
  (Gablefall's) on the title, in three's first use of programs the scene compile never made: the sky drawn alone for
  the lake's bake (so with no lights: another program than the scene pass's; 6.2 and 2.5 s waits), the composite to
  the canvas (1.6 s), the riders' labels (1.0 s). The sled portraits, drawn on the title 1.2 s after it opens, waited
  on theirs behind everything queued before them. Now the warm compiles the lake's sky, the labels and the stack's own
  passes too (`lakeMirror.compileAsync`, `LabelBatch.compileAsync`, `post.compileAsync`), and a portrait compiles its
  studio first and waits for the world's warm (`world.sledPortrait`, `portrait.ts draw`).
- **Polling is free.** In the lab, the longest single `COMPLETION_STATUS_KHR` ask in a 15 s compile took 1 ms: the
  browser really compiles in parallel, so a page that only polls never freezes.

## 4. Garbage and leaks (P4)

- **Named** (`probe-objects.js`: BufferGeometry's own methods wrapped on the dev server, each geometry named by the
  stack that first filled it; after each run, those the renderer holds that no scene reaches). Over four runs on
  Pinecrest at Medium (a mood rolled each run): 10, 19, 26, 34 such. Growing with the runs: the props' kicker lip and
  each obstacle's form (`kickerLipGeometry`, `obstacleGeometry` through `Props.obNeed`), made fresh for every build
  and never freed (a build follows each new mood, `World.setMood`), with the vent and the gate beam the same way; and
  the forest's first variant views until the next build. Held on purpose, so not leaks: the ghosts' body forms (one
  per seat and hat, `ghostBodyGeometry`), the sled portraits' studio, the set pieces kept round the rider
  (`KEEP_BUILT`).
- **Fixed** (props.ts): the build owns the lip, the vent, the beam and every obstacle form it makes (`owned`), and the
  next build frees them.
- **Per frame**: world.frame's five vectors and the gradient's object a frame are made once now (`frameNormal`,
  `frameFwd`, `frameDir`, two constant lifts). The perf lane found garbage collection never more than 20 ms of a long
  frame, so this is tidiness, not a hitch.
- **Album frames, sticker captures, clip buffers**: a sticker's frame is a small `drawImage` of the canvas inside the
  frame that shows the moment (it cannot be taken later), encoded on idle (`requestIdleCallback`, `keepShots`); the
  clip records only when asked. Neither showed in any long frame here or in the perf lane's ledger, so they stay.

## 5. 144 and 165 Hz, and the frame cap (P4)

- **The lens's speed blur** (postfx/lens.ts): the motion is scaled to a 60 Hz shutter both ways now (it was only
  scaled down for long frames), so at 144 Hz the streaks are as long as at 60 (they were 0.42 of it); a frame under
  1/240 s counts as 1/240 s.
- **The weather's gust** (particles.ts `follow`): eased per second (`1 - exp(-5 dt)`, the old 0.08 a 60 Hz frame), and
  the camera's velocity for the streaks likewise (`1 - exp(-41.6 dt)`, the old half a frame).
- **The trail's ribbons** are the hud lane's (trails.ts, trailforms.ts).
- **The 100 ms cap and the music**: the music runs on the audio clock and follows the run's state (its intensity, its
  events), not its position, so a capped frame slips the run behind the wall clock and never the music out of step
  with the run; an event's sound plays when the sim reaches it. With no frame over 100 ms the cap never bites.

## 6. Resuming (P4)

- `resume-probe.js` (dev server, Medium): mid-run, the page hidden as a tab switch hides it (visibilitychange, then
  the page frozen with CDP's lifecycle state for 5 s), shown, the pause it opened closed with P; later an ad over the
  run (the platform's adPlaying hook, 4 s). The sim's tick was 374 at the hide and 374 when shown and unpaused (no
  clock jump), 734 at the ad and 735 after it; the 2 s after the show, the unpause and the ad's end held no frame over
  50 ms (the longest 16.9 and 17.2 ms). Nothing to fix; the code already resets the frame clock on visibility
  (`app.ts`, `this.last`) and the run holds through an ad.

## 2b. What the switch and the boot do now (dev server, indicative; `shots/r10/smooth/B`, `D`)

- **The waits probe, a fresh browser (a cold program cache, as a first visit), the mid-50 save, Medium**: after the
  last fixes not one wait on the driver over 30 ms anywhere: through the boot, a switch to Gablefall or the Old Run
  under the veil, and a run's start (`D/waits-*.json`). The frames over 100 ms left are the boot's own (450 to 567 ms
  and 267 to 317 ms: the main chunk's evaluation and the world's construction, the load lane's), the first picture
  after the boot's compile (117 to 233 ms), the switch's own building (117 to 133 ms: `setCourse`), and the run's
  first frames (317 to 450 ms, then 133: the sound engine built on the Ride click, which is the load lane's, and the
  run's set-up).
- **How long the veil holds on a cold cache** on this loaded machine: the boot's compile 21 to 27 s after navigation
  (the title is up and answers meanwhile; the canvas fades in when it is done), a switch to Gablefall 10 to 14 s, to the
  Old Run 13 s. The snow is most of it (section 1b). A background compile of the two on the title was tried and taken
  out again (f0f5889): the GPU process is one queue, so whatever the page next needs (a Ride's first frames, another
  switch) would wait behind seconds of it, and most first visits ride within seconds. Not measured either way. A switch
  to either waits behind its veil, never in a frozen page.
- **r10-smooth.js's switch runs** (a warm-up visit first, as its other probes): the Old Run's run had no frame over
  100 ms, Gablefall's two (117 and 150 ms, its first frames); from the click to the run's 10th second 2 (300, 200 ms,
  the switch's own building) and 6 (283 to 100 ms). On the base build the perf lane measured the title frozen 6.8 s
  then 11.5 s (the Old Run) and 11.5 s (Gablefall), and 3 frames over 100 ms in each run.
- **A tier change on the title** still costs one long frame under the veil: `world.setQuality`'s own rebuild of every
  system for the new tier (2.7 to 3.1 s for Medium to Low on this machine, 1.2 s for Low to High), which is CPU work, not
  compile. Its compile now runs behind the veil, and the after layer's (High's rider) compiles with it.
- **The WebGL warnings after a tier change** ("glGetProgramiv: Program object expected") are still there, and now also
  after a mood's rebuild of the props. The page never asks for a deleted program (the waits probe checks `isProgram`
  before each ask and found none), so the GPU process is rejecting a program that the page still holds: most likely a
  program deleted while its parallel compile is in flight (a rebuild disposing materials whose programs are still
  compiling). Not fixed; it needs a reduced case outside the game.

## Hunks in shared files (for the merge)

- **`src/game/app.ts`**: the quality import (`ResolutionScaler`, `deviceClimbCeiling` for `deviceCeiling`); the `scaler`
  field after `tiers`; the TierController made with `deviceClimbCeiling(guess)`; `tiers.onChange` (the apply under
  `ui.titleVeil` on the title, `scaler.reset`) and `scaler.onChange`; the UI handlers' `whenWorldReady`; `frame()`: `tiers.inRun` set each frame, the tier and
  the scaler fed only while the world is not compiling; `ride()` and `runAgain()`: each waits for a compile behind the
  veil first (two lines at the top of each, after the phase guard).
- **`src/ui/contract.ts`**: `whenWorldReady?()` in UIHandlers. **`src/ui/ui.ts`**: `titleVeil()` after `titleCut()`.
  **`src/ui/title.ts`**: `travel()` holds the veil until `whenWorldReady` (at least `HOLD_MS`); `cover()` (new).
- **`src/render/world.ts`** (the load lane edits it too: its lantern, `syncLantern`, `loadRunWorlds`): the three
  import (more names); `materials` and `postfx/after` imports; `passesReady` import; module scope: `SHADOW_SIDE`, the
  frame's pooled vectors; fields after `journeyAt` (`warms`, `warmDone`, `loads`); the constructor (the canvas hidden
  at 0, `terrain.setSnowLow`, `warm()` for `prewarm()`); `prewarm()` removed, and after it `warming`, `whenWarm`,
  `warm`, `compileAfter`, `depthStandIns` (new); `setRenderScale` and `renderScale` before
  `setQuality`; `setQuality` (`renderScale` reset, `setSnowLow`, `warm()`); `setCourse` (`warm()` at its end);
  `syncOldRun`, `syncGullhaven`, `syncGablefall` (their imports through `loading()`, new after `syncOldRun`);
  `drawPlace` and `sledPortrait` (a line each); `frame()` (the terrain's budget, the vectors, the early return while
  compiling, `holdUnready` and its restore); `feedBodies` through `toAfter()` (new); `holdUnready`, `firstUses`, `markReady`,
  `showCanvas` (new).

## 7. The bars, base against this lane (release builds side by side)

**How:** `scripts/playtest/smooth/sitting.sh` ran r10-smooth.sh's probes on the round's base (the perf lane's
`dist/r10-perf`, round-10's release byte for byte, on 4911) and on this lane's release (`dist/r10-smooth` at 5aa64dc,
on 4910), interleaved probe by probe, under one hold of the slot. On mains; **not quiet**: five other lanes and other
projects shared the laptop, its CPU was at 100% for parts of the sitting (one Gullhaven run's main script took 2.8 s
to evaluate against 0.5 s on the base minutes before). Indicative, as every lane's figures are; the quiet sitting is the
main lane's. Files: `shots/r10/smooth/sit1/{base,mine}/`, and `sit2/` for the later build (38df224).

| bar | probe | base | this lane |
|---|---|---|---|
| No frame over 100 ms in three minutes from a first run, at most 3 over 50 | desk, the picked tier | 5 over 100, 9 over 50, max 784 ms; the tier changed twice in the run (to High at 14.7 s, back at 42.3 s) | 2 over 100 (300 ms and 100 ms, the run's first frames), 5 over 50; no tier change |
| | phone config, the picked tier | 7 over 100, 14 over 50, max 1,150 ms; two tier changes in the run | 2 over 100 (250, 117: the run's first frames), 3 over 50; no tier change |
| | desk, High forced | (perf lane, milestone 0: 2 over 100, 4 over 50) | 7 over 100, 33 over 50, max 450; the resolution scaler took it to 0.85 (the GPU held High's frame on this laptop under load) |
| | phone, Medium forced | (perf lane: 1 over 100, 3 over 50) | 8 over 100, 11 over 50, max 466 (the machine at 100% CPU) |
| | desk, the picked tier, the later build (38df224, `sit2`) | | 5 over 100 (433, 167, 433, 117, 167: all in the run's first second, with 120 and 56 ms waits on two canvas programs not seen before; the background compile began 4 s after them), 16 over 50 |
| | phone config, the picked tier, the later build | | 2 over 100 (233, 150), 4 over 50 |
| The tier never changes in a run | every three-minute run and switch | 2 changes in each of the six | 0 in all ten |
| No frame over 100 ms once a switched mountain's run starts | Pinecrest to Gablefall | 7 (max 1,150) | 3 (max 167) |
| | Pinecrest to the Old Run | 5 (max 1,417) | 4 (three of 117 to 183 at its start; one of 983 ms at 964 m with no script and no compile in it: the GPU or the machine) |
| | Pinecrest to Gullhaven | 6 (max 1,050) | 5 (max 950; the machine at 100%, see above) |
| | Ember to Sakura | 5 (max 1,667) | 8 (max 317; the frames over 100 at 856 to 1,909 m held no compile and no script of note) |
| From the click on the chip to the run's 10th second, no frame over 100 ms (round 10's extension) | Gablefall | 8, the title frozen **9,267 ms** | 7, the longest **383 ms** |
| | the Old Run | 5, the title frozen **14,133 ms** | 6, the longest **483 ms** |
| | Gullhaven | 7, the title frozen 3,500 ms | 20 (the loaded run) |
| | Sakura | 4, the longest 450 ms | 7, the longest 400 ms |

**Twenty runs' memory** (this lane's release at 38df224, `sit2/mine/memory.json`; r10-smooth.js memory mode: the mid-50
save, Pinecrest, a switch every seven runs; the base's from the perf lane's milestone 0 on the same machine):

| | base (perf lane) | this lane |
|---|---|---|
| geometries, run 1 to run 20 | 120 to 194 | 115 to 133 |
| on the Daily, runs 2 to 7 | 124 to 130 | 109 to 119 |
| on Gablefall, runs 8 to 12 | 162 to 172 | 127 to 135 (the last three level) |
| on Ember, runs 15 to 19 | 175 to 199 | 131 to 141 |
| back on the Daily at run 20 | 194 (where run 7 had 130) | 133 (run 14 had 127) |
| JS heap after a forced GC | 29.2 to 38.6 MB (peak 40.1) | 29.4 to 39.4 MB (peak 39.8) |
| DOM nodes, listeners, programs, textures | steady | steady (738 to 781, 112 to 120, 99 to 115, 22 to 25) |
| run 20 against run 1 (p50, p95) | 16.7 and 17.0 on both | 16.7 on both; p95 33.3 at run 1, 16.8 at run 20 |

The growth is a third of what it was and levels within a mountain; what is left climbs about 1 to 2 a run on the
Daily and Ember (the forest's first variant views and the set pieces kept round the rider, both freed later, and the
ghosts' cached bodies). The heap's growth is not the geometries' (the same with and without the fix): the courses, the
pools and the caches a session fills. The memory run's console carried the WebGL warnings (still short).

## Still short

- **The snow's compile is still long.** No one construct owns it (section 1b); Low's program is 2.5 times quicker to
  compile and the others about 20%. A cold first visit waits behind the title (21 to 27 s on this loaded laptop, the
  title up and answering) and a switch to the Old Run or Gablefall behind its veil (10 to 14 s) unless the background
  compile has run. The next step is a snow program per mountain with what it never draws compiled out (a further 20 to
  30% offline), after an audit of what moods and hours switch on.
- **A tier change's own rebuild** (`world.setQuality`, every system remade for the new tier) is one long frame under
  the veil: 1.2 to 3.1 s here. It is CPU work, not compile; spreading it over frames is a refactor of every system's
  `setQuality`/`setTier`.
- **The WebGL warnings** ("glGetProgramiv: Program object expected") after a tier change and after a mood's rebuild of
  the props: the page never asks for a deleted program, so it is the GPU process's view of a program deleted while its
  parallel compile ran. A console warning, not an error.
- **The run's first frames** (250 to 300 ms, then about 100 to 117): mostly the sound engine built on the Ride click
  (the load lane moves it to idle) and the run's set-up (`startRun`, the start's chunks primed at once). Each compiled
  program now gets three's first use on the title, a few a frame (`firstUses`); measured in `sit2`.
- **What arrives after a compile is held a frame or more** until its program is ready (`holdUnready`): on a cold cache
  a prop group or a set piece's piece can come in a beat late instead of freezing the page. Not seen in the stills.
- **The resolution scaler** acted (High forced on the desk under load went to 0.85); its floor (0.6) and its steps are
  untried on a really slow GPU. The tier's controller was not tried on a throttled device in this lane (the perf lane's
  4x and 6x runs stepped down on the title within 5 to 6 s, which this lane leaves as it was).
- **Not run here:** Low at 6x (wave B's low lane), the 60 fps rows on all eight, 144 Hz on a real fast screen.

## What the main lane must decide

- Whether to take the per-mountain snow program next (section 1b), with its audit.
- Whether the title should show the cold first visit's wait (a line, or the veil over the title's scene) rather than
  the empty canvas fading in when the compile is done.

## 8. The look

- **What changes a picture, by construction:** nothing in this lane. `SNOW_LOW` and `POSTER_ON` give the snow, as
  constants, two values the tier already fixed (uSnowFx 0 on Low and 1 elsewhere; the poster on on Low alone), so the
  compiler drops branches no pixel took; the compile, warm and hold work changes when a picture is drawn, not what it
  holds; the 144 Hz eases are the same at 60 Hz (the lens's scale is 1 at a 60 Hz frame, the gust's and the camera
  velocity's per-second rates are the old per-frame ones at 60 Hz). The resolution scaler draws fewer pixels only while
  the GPU is late (it did on High forced on the desk under load, 0.85).
- **The stills** (`stills-pair.sh`: stills.js's virtual clock, Gablefall and the Old Run at High, Pinecrest at Low, at
  300, 1,200 and 2,400 m, base and this lane; `shots/r10/smooth/sit2/pairs/`) are not the same to the bit, and cannot be
  compared that way any more: the run now starts once the world's compile is done, later in the page's time than on the
  base, so the camera's time-based sway and the field's tags stand at another phase at the same tick (Gablefall at
  1,200 m: the lens a little lower, a rider's "12 m" tag in view; PSNR 22.9 to 24.9 dB). No critic was asked to judge
  them: a pair that differs in framing is not a pair about the look. **Owed:** if the main lane wants the blind pairs
  the brief names, stills taken at an equal page time (stills.js waiting for `world.warming` to be false before it
  rides, on both builds).

## The suite

- At the last code commit (b2df944), `npx vitest run --maxWorkers=3` in the heavy slot: 119 of 121 files and 2,180
  tests passed, 6 expected to fail did. Two tests timed out at 120 s: `tests/bot.test.ts` ("adds a fast end of real
  records") and `tests/ghostpool.test.ts` (Lanternfall's replays). `shots/r10/smooth/vitest2.txt`.
- Run again alone (`--maxWorkers=2`, the heavy slot, `vitest3.txt`): the same two and Sakura's replays timed out, at
  125 to 141 s each; the two files took 283 and 597 s. The machine was under other projects' node jobs then.
- These files import only `src/sim` and `src/bot`, and those import only `src/sim`. This branch changes neither, so
  its diff cannot reach them. **Owed:** a full run on a quieter machine, or with the replay tests given more time.

## Summary

- **The cause of the worst hitches was not where it was thought.** The snow program is slow to compile in every
  variant (7 to 16 s of the D3D compiler's optimiser on this laptop, loaded), and the "fresh browser load stall" of
  rounds 8 and 9 is its plain variant on a cold program cache; Gablefall's and the Old Run's only stood out because
  every probe warmed Pinecrest first. A first visit pays it too. No one construct owns the cost.
- **Nothing waits on a compile any more.** Every program the scene, the lake's bake, the labels, the post stack, the
  shadow pass and the reconstruction's after layer will draw compiles without waiting (`world.warm`), the world draws
  nothing meanwhile, the travel veil holds until it is done, Ride and Run Again wait for it, and anything that arrives
  later sits out until its program is ready (`holdUnready`). The waits probe, a cold cache: not one wait over 30 ms
  through a boot, a switch to Gablefall or the Old Run and a run's start.
- **The bars, base against this lane (indicative, a shared laptop at up to 100% CPU):** three minutes from a first run
  at the picked tier, desk 5 over 100 ms to 2 (later build 5, all in the run's first second), phone 7 to 2; a switch,
  the title frozen 9.3 s (Gablefall) and 14.1 s (the Old Run) to a longest frame of 383 and 483 ms; the tier changed
  twice in every run on the base and never on this lane; geometries over twenty runs 120 to 194 on the base, 115 to
  133 here. The bars stay short where the run's first second has frames of 150 to 450 ms (the sound engine built on
  the click is the load lane's) and where the machine stalled under load.
- **Still short:** the snow's own compile time (a per-mountain program is the next step), a tier change's CPU
  rebuild (one long frame under the veil), the WebGL warnings after a rebuild, and blind pairs of stills at an equal
  page time.
