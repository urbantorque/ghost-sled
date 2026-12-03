# Round 11, the smooth3 lane

Wave C's smoothness, after perf2 (DECISIONS 438): no start, switch or set piece holds a frame a player can feel, on any
tier, mode or leg, cold or warm. Started at 9e79fd1f on `round-11`. Worktree `.claude/worktrees/r11-smooth3`, port 4922.
Raw output in `shots/r11/smooth3/` (one folder a batch: `s1`, `s2` and on). Release builds served by `vite preview` from
`dist/`: `dist/r11-smooth3-base` is 9e79fd1f, `dist/r11-smooth3` this branch. Every probe here ran headless, one browser
on the machine through the slot. Frame rates from a lane are indicative; the frames' contents are what this file
settles.

Probes (all in `scripts/playtest/`):

- `r11-smooth3-batch.sh`: a jobs file of run-code probes in one headless browser through the slot (`name|script|cfg`).
- `r11-smooth3-build.sh`: a release build into `dist/<name>` in the heavy slot, the browser slot held, no browser open.
- `r11-smooth3-steps.js`: what each part of every set piece's build costs on a release build (its flight, its layout,
  each step, its merge), every mountain, twice.
- `r11-smooth3-press.js` and `r11-smooth3-prof.cjs`: a first visit's first press CPU-profiled with nothing touching the
  page before it, and the profile read back to the source through the build's hidden source map.
- `r11-smooth3-dig.cjs`: perf2's `r11-matrix.js` probes read for every frame over a bar from the click on Ride on, with
  the timed calls in it and the long animation frame that held it.
- `r11-smooth3-far.js`: the far shadows' idle job's stats over a run's start.
- `r11-smooth3-hero.js`: stills of a held run, today's and with the sun on the after layers (and, with `receive`, the
  rider's meshes taking the shadow map), at set seconds or metres.
- `r11-smooth3-again.js`: a Run Again's first frames one by one: the director's input and rival, the HUD model, the
  draws, the results card and the pill as the page shows them.
- `r11-matrix.js` (perf2's) gains `rideBy`: code run in the page in place of the Ride click (an Almanac page's Ride for
  the Long Night, as its button calls it).

Against the bar, in short (each section has its frames):

1. A set piece made in one frame: met. Each is made a share a frame; no carry frame over 50 ms on any tier (`s8`).
2. A cold first visit's run start: not met. The first picture is 117 ms cold and 50 to 83 warm, on both builds; the
   click's frame 39 to 62. Round 12 (decisions 1 and 2).
3. The Long Night's start: Ride's click under 3 ms (was 84); the leg's `setCourse`, 66 ms, under the travel veil.
4. The sound's first press: met after the title's first seconds (29 to 39 ms); within them it is the device opening,
   136 to 380 ms (decision 4). The Core's long idle build after it is gone.
5. The rider's shadow on High and Ultra: today's kept; lit changes nothing seen (decision 7).
6. Frostfang's collapse on Low: traced; nothing in it is the collapse's to cut.
7. A run's start reading the new run (the main lane's item): the results card and the pill's last rider gone before
   the first picture; the HUD's own frames before it left to clear4 (decision 9).

## 1. A set piece is never made in one frame

**What a piece costs** (`s1/steps-high.json`, `s1/steps-low.json`: every mountain's title on the base, warmed, the set
pieces' own update held; ms, the second pass). Old Run, Gullhaven and Gablefall plan no landmark sites. The steps are
already small; the whole piece is not:

| kind (High) | steps | longest step | all its steps | merge | layout | vertices |
|---|---|---|---|---|---|---|
| finish town | 68 | 18.4 | 109 to 158 | 24.5 | 8.5 | 442k |
| village | 38 | 10.4 | 35 to 77 | 15.7 | 1.7 | 186k |
| start | 12 | 9.7 | 28 to 43 | 5.1 | 0.8 | 124k |
| ice tunnel, lava tunnel | 9, 10 | 7.5, 9.0 | 45, 47 | 4.1, 4.8 | 0.3 | 182k |
| torii row | 7 | 6.8 | 35 | 4.1 | 0.3 | 94k |
| viaduct | 11 | 13.4 | 11 to 29 | 2.2 | 0.1 | 69k |
| the rest (lifts, lips, gates, bridges, huts, arches...) | 1 to 4 | under 9 | under 12 | under 1.2 | under 0.3 | |

On Low the finish town is 37 steps (69 to 84 ms, merge 14.5), the longest step any piece has is a viaduct's 21.5.

**The change** (`landmarks.ts makeSome`, replacing `makeNow`): a piece needed now is made a share at a time. Its
layout is a job of its own; then its steps run until the frame's share is spent (one at least); its merge only as a
call's first job, never on top of steps. A drawn frame gives the nearest unmade site within three chunks `NOW_MS` = 6 ms
(`update`; the rest of such sites wait in the queue); a frame of a run's start that draws nothing gives the start piece
`START_PIECE_MS` = 16 (`makeStartPiece`, app.ts's chain unchanged: it asks again while a piece is due). The idle path
keeps its jobs, its merge now only as an idle period's first job. What is made is the piece made at once, to the bit
(`tests/setpiecesteps.test.ts`: with no time to spare a piece is its layout, one call a step, then its merge alone; the
geometry equal byte for byte to the piece's steps merged at once; a run's start pieces all made through
`makeStartPiece`).

**Before and after** (`s2`: Run Again three times on a mid-50 save, Pinecrest, High and Ultra, base and branch in turn,
twice; the rider carried to the line each run, through the finish town; the probe's carry frames shown here, since the
carry is where perf2 found it):

| | base | branch |
|---|---|---|
| the carry past the finish town (`setPieces.update`) | `makeNow` 181, 211, 218, 242, 267 ms; frames 233 to 333 | `makeSome` 6 to 35 ms a frame; no carry frame over 67 (that one `makeSome` 6, its long frame's time in render) |
| a moody start piece (Run Again onto the Daily, its light remade) | `makeNow` 49, 49, 58, 114, 178 ms in held frames of 50 to 167 | none over 40 ms |

`s3` (a moody first run on Pinecrest, `&mood=N`, High, Ultra, Medium and Low, base and branch in turn, carried to the
line): the base's start piece `makeNow` 44 to 53 ms in a frame of its own, its finish town 91 to 230 ms on the carry;
the branch's start piece `makeSome` 19 ms at most, and on the carry one frame over 50 on every tier: Ultra's, 57 ms by
its long animation frame, 36 of them an idle callback of the set pieces' own (`landmarks.ts` pump, the finish town's
merge). Medium's carry had a 50 ms frame, `makeSome` 32 in it.

**The merge, sliced** (`piecemerge.ts`, committed 8dbdd752). The merge was the one job of a piece nothing could cut. What
it is (node, `vitest`, a finish town three times, ms): 10,606 parts and 442k corners on Pinecrest; the cloth's weights
given to the 9,007 parts without 7 to 8, three's `mergeGeometries` 14 to 16, the bounding sphere 12 to 33 (its spread is
the collector). Now the same work in slices: the parts scanned, the weights given, each attribute's array made and its
parts copied in, 256 parts a slice; the bounding box and then the radius, 16,384 corners a slice; the clock read between
slices. `makeSome` gives it what is left of its share, the idle pump what is left of the idle period (`NOW_MS` with no
deadline). What comes out is `mergePiece`'s geometry to the bit: its attributes in the same order, their arrays byte for
byte, the same bounding sphere, for every kind of piece on the five mountains that have them, a slice a call and all at
once (`tests/setpiecesteps.test.ts`). A piece that is not plain (an index, morph targets, an interleaved attribute,
parts that do not match) goes to `mergePiece` whole, as before, with its errors. Measured on a release build: below.

`s8` (the same moody runs on the branch with the merge sliced, built 04:25): the start piece `makeStartPiece` 16 to 18
ms on a frame that draws nothing; on the carry past the finish town `makeSome` 7 to 9 ms a frame on every tier, no
idle callback of the set pieces' over 10, and no carry frame over 50 (High, Ultra and Medium each had one or two of 50,
three vsyncs, their `world.frame` 15 to 33).

Found on the way, not mine: **Sakura's pagoda is not the same piece made twice** (2,376 colours differ between two
`pieceFor` calls on the same site; every other kind on the five mountains is). Something in its build reads the shared
random stream without reseeding, so a pagoda evicted (`KEEP_BUILT`) and made again can come back in other colours.

## 2. A run's start: its click's frame, its chain and its first picture

Each start is one frame that draws nothing (`startRun`), then smooth1's chain of frames that draw nothing (the field's
bodies, the start's pieces), then the first picture. Every one over 50 ms, per probe (`s3`, `s8`; ms, the frame by
vsyncs and the timed calls in it):

| | base | branch (`s8`) |
|---|---|---|
| a moody start's click (`startRun`) | 46 to 55 in frames of 50 | 56 to 61 in frames of 50 to 67 (`setMood` 12 to 17) |
| the bodies (`makeBodies`, run 1 only) | 35 | 31 to 42 |
| the start piece | `makeNow` 44 to 53 | `makeStartPiece` 16 to 19 |
| the first picture (`frameRun`) | 54 to 61 in frames of 50 to 67 | 42 to 93 in frames of 50 to 117 |

**The click's frame** (`s7`, a CPU profile of a moody Ride on High): `startRun` 55.8 ms, of which `world.setMood` 14.8
(the props 9.1 and the rails 3.8 remade in the mood's light), the HUD's `show` 10.0 (clear3's), `world.beginRun` 8.3
(its `updateChunks`), `world.setGhostField` 6.8, `beginDirector` 4.2. **A mood's rebuild on a frame of its own**
(`world.ts setMood(mood, late)`, `settleMood`; `app.ts` startRun): a run's start lays the mood's palette, grade, sky
and sun at once and leaves the props, the rails and the set pieces, which bake it into their meshes, to the first frame
of the chain, before the bodies; a plain start (the same mood) has no such frame. A rebuild owed is paid by any later
`setMood` call, late or not (the demo's, a relight). Measured (`s9`, built 05:16: the same moody first runs, base and
branch in turn; ms, the frame by vsyncs):

| | base | branch |
|---|---|---|
| the click's frame: `startRun` (frame) | High 54.2 (67), Ultra 54 (50), Low 63 (67) | High 45.2 (50), Ultra 50.7 (50), Low 62.3 (67), Medium 57.7 (50) |
| in it, `setMood` | 10 to 16 | under 3 (not recorded) |
| the mood's frame (`settleMood`) | | 7.4 to 11.9, in a frame of 16.5 to 16.9 |
| the start piece | `makeNow` 36 to 62 | `makeSome` 17 to 19 |
| the first picture (`frameRun`, frame) | 55 to 63 (67 to 83) | 53 to 72 (50 to 83) |

The click's frame is 10 to 12 ms lighter where its mood changed. What is left in it on every tier: `setGhostField` 9
to 12, `beginRun`'s `updateChunks` 8 to 11, the HUD's `show` about 10 (clear3's), the director's plan 4: 45 to 62 ms,
so High, Ultra and Medium sit at three vsyncs and Low at four. The first picture is over the bar on every tier, both
builds.

**The first picture's programs compiled out of sight** (tried): `world.prepareRunPicture` compiled the scene as
`startRun` left it, the casters' depth and the pass after the reconstruction in a chain frame (`compileLate`,
`compileAfter`), then `useProgramsNow` gave their first uses 16 ms a frame, waiting up to `PICTURE_WAIT_MS` = 300.
`s8`: it compiled 21 to 23 programs in that frame (`compileLate` 21 to 40 ms, `shaderSource` 33 of it in the
profile), and the first picture still cost 41 to 73 in `world.frame`: what is left in it is not compiles (0 to 4 there)
but the first draws, 177 to 227 buffers sent, and the post stack's first pass (`post.render` 10 to 40). On High the
wait ran its 300 ms, the title's last picture held the while. Cold first visits (`s5`, perf2's cold probe, Ride the
moment it shows, Medium, twice each):

| | base | branch with the precompile |
|---|---|---|
| the run's first picture | 117, 117 ms | 100, 133 ms |
| in it: compiles and links | 8 and 4, 4 and 2 | 2 and 1, 2 and 1 |
| in it: `renderer.render`, buffers sent (`bufferData`) | 64; 302 to 330 calls, 15 ms | 60 to 84; 329 to 343 calls, 13 to 15 ms |
| from the run's start to its first picture | 137 to 156 ms | 467 to 514 ms |

It took the compiles out of the first picture and left that picture as long, and it held the run's first picture a
third of a second longer. **Dropped** (committed nowhere). What holds the first picture, warm or cold, is three's first
draw of the run's own geometry: 300-odd buffers sent and the draws' first set-up, 60 to 84 ms of `renderer.render` on a
cold visit, the lake's mirror 9 to 14 more. A draw out of sight would carry that; it needs the run's camera, which the
first `world.frame` places (`camera.update`), and the set pieces and the field placed as that frame places them, so it is
a frame's work split in two, not a compile moved. Not done here: see the decisions.

The branch without the precompile, cold (`s11`, built 05:16, the same probe, twice): the click's frame (`startRun`) 40.4
and 39 ms; the run's first picture 117 and 117 ms (`renderer.render` 71.5 and 65.1, `bufferData` 20.6 in the first,
the lake's mirror 7.4); from the run's start to its first picture 158 and 152 ms, as the base's. The console clean.

**The far shadows' idle job at a start** (`s7`): the profile showed `stepFine` at 74 to 104 ms of its own in one
callback after a moody Ride. Read sample by sample it is not: its 14 samples span 108 ms, 40.6, 16.9 and 19.9 ms apart
(the profile samples every 0.5 to 0.7 ms elsewhere), and the idle samples after it are 15 to 18 ms apart too. The
sampler was starved, the machine busy with the run's programs compiling in the GPU process; a slice's own clock
(`stats.maxJobMs`) is the measure. `s4/far-*` (`r11-smooth3-far.js`: the title left to settle 6 s, the far shadows'
stats cleared, Ride, 5 s; Pinecrest at High, plain and moody, base and branch, and Frostfang at Low, moody): the
longest slice over a run's start 2.3 to 3.0 ms, one or two over 2 ms, none over 4, on both builds. Nothing to cut.
The same starved sampler put 60.6 ms on the sound's first scheduler pass in one press profile (`s6/press-m-1`, 6
samples); a profile's long own time with few samples is to be read sample by sample before it is believed.

## 3. The Long Night's start, and every setCourse

**The night's first leg** (`app.ts rideNight`, committed e2d4260b). The Almanac page's Ride picks the night and rides
it. When its first leg stands on another mountain, the title's travel veil now crosses to it (`ui.titleVeil`, as a
chip's switch does), the leg's course is set under the veil (`prepareCourse`), and once the world has compiled it and
its start's ground is made (`world.whenStartReady`, below) the veil sweeps off over the leg's mountain and the run starts
on the frame after (`ride`, `startNext`). Under reduced motion the veil is not drawn and the run starts once ready.
Ride's own click is now a few milliseconds.

**A run onto a course set a moment before** (`world.ts whenStartReady`, `AHEAD_MS`, the same commit): Run Again onto the
Daily or the results' next rung, and a night's next leg, set the course behind the results card or the night's beat
(smooth1's `prepareCourse`); its start's seven chunks were still made in the run's first frame (`startRun`'s
`updateChunks` 28 to 43 ms). `prepareCourse` now resolves once its ground is made too: `prepareAhead` gives it 8 ms of
each results frame that draws nothing (was 1.5), the title's frames their 1.5, with `START_WAIT_MS` = 1.5 s at most.

`s3/*-night-*` (a mid-50 save, `&night&legs=2`, the Almanac's Ride by `rideMode`, both legs, every desk tier, ms):

| | base | branch |
|---|---|---|
| Ride's click | `rideNight` 84 (`setCourse` 83 in it) | under 3 |
| the frame after it | 84 to 117 (Medium 84) | the veil's frame: its timer 79 to 88 (`setCourse`), 83 to 133 in all |
| leg 1's `startRun` | 60 to 82 (`updateChunks` 11 to 38) | 53 to 62 (`updateChunks` 7 to 8) |
| leg 1's start piece | `makeNow` 33 to 53, a frame of its own | made ahead under the veil |
| leg 2's `startRun` (after the beat) | 58 to 78 (`updateChunks` 27 to 43) | 28 to 34 |

**What is left over the bar here**: the frame that sets the course, under the veil (a chip's switch has the same frame)
or under the night's beat and the results card (leg 2, Run Again onto another mountain: its `setCourse` in a timer of
the beat or in Run Again's click). `setCourse` was 70 to 100 ms on every tier, and 40 to 54 of it the stages' dressing
(`stagedress.ts`, all three stages built at once). **The stages' dressing a stage at a time** (committed df5ca869): the
start's stage at `setCourse`, the other two on idle time after, or on the frame one comes in reach if no idle period has
come, each at the chamfer level standing at `setCourse` (the same geometry: `tests/stagedress.test.ts`). The rest of
`setCourse`, by its timers: the props 6 to 12, the marquee 7 to 9, the set pieces 6, the warm's first pass 7, the rails
3 to 4. Measured on a release build (`s8/m-night-ultra`, one night, the leg's `setCourse` under the veil): the stages'
dressing 21 ms where `s3` had 43, `setCourse` 66 where it had 83. The other tiers' first leg was set when picked, in the
probe's own call, before its timers. A chip's switch (`s8/*-switch-*`, `selectMountain('frostfang')` called by the
probe, so with no veil and before its timers): its frame 100 to 183 ms on both builds, High and Low, one each; a lane's
frame rates cannot split that further.

## 4. The sound's first press, and the crowd's cheer

**The first press, profiled** (`s6`: a fresh headless browser with the real autoplay policy, nothing touching the page
before the press, `r11-smooth3-press.js`; a CPU profile from just before the press to 2.5 or 7.5 s after, read back to
the source):

| the press | base | branch (`s6`, before the change below) |
|---|---|---|
| Ride 25 s after the page loaded | the press 29.0 ms: `unlock`, the Core built into the early context (`buildCore` 28.4; the master chain's `Graph` 12.8 of it, 10.6 its own, mostly its reverb's impulse set) | 30.6 ms, the same parts |
| a tap on the canvas 25 s after | 29.6 ms, the same | 39.2 ms, the same |
| Ride the moment it shows (3.5 s) | the press 324.9 ms: `create`, `newContext` 309.8 of its own (the context's making); then the Core built in one idle callback after the chunk came, 240 ms by its long animation frame, a second into the run | 324.1 (`newContext` 324.1); the Core's idle callback 249 ms |

So perf2's 177 to 357 ms is the context's making: `new AudioContext()` opens the audio device and waits on it, one call
nothing slices. Made in the idle time before a press (`earlyContext`, the load lane), the press only builds the Core (29
to 39 ms, under the bar, and the first press keeps its sound). The early context waited on the samples, made a slice at
a time after five other chunks of the title's queue, so a press in the title's first seconds came first. And a press
before the samples had its Core built with none, the Core making its own (`createBank`, its noises 30 ms each) in one
idle moment.

**The change** (`engine.ts prepare`, `create`, `earlyContext`): the early context is made first, then the samples;
its Core, and a press's Core when the press made the context, wait on `prepareAudio`'s slices (the chunk asked for again
after, as before, should its fetch have failed). A press that comes while the samples are being made still finishes
them in its gesture, as before, so its sound plays. The context's making is the same 310 to 324 ms, earlier, in an idle
moment of the title. `tests/audioengine.test.ts`: the context made before the samples, no Core until a gesture.

Measured (`s10`, built 05:16, the same probe):

| the press | base | branch |
|---|---|---|
| Ride 25 s after the page loaded | | 35.0 ms (`buildCore`, the `Graph` 18.7 of it) |
| Ride the moment it shows (3.8 to 4.1 s) | 158.5 ms (`newContext` 153.3) | 379.7 and 138.2 ms (`newContext` 372.4 and 135.7) |
| after it, the Core's idle build | an idle callback of 148 ms | none over 50 ms: built from the samples once they were made |

The Core's long idle callback in the run's first second is gone. The press itself is not: at 3.8 to 4.1 s the title's
idle queue (`later.ts`) has not yet come to the sound, five chunks ahead of it, so the press still makes the context,
and the device opening is 136 to 372 ms on this laptop, the same call on both builds. Making the context first within
the sound's own preparation moves it only by the samples' time. Met for a press after the title's first seconds (29 to
39 ms); not met for a press within them: see the decisions.

**The cheer take** (`takes.ts cheerSlice`, committed 8d253c78): the cheer's samples in a plain function a slice at a
time, its eleven voices' fields in a Float64Array, its filters as they were. V8's sampling heap profiler (node, the
take made in one go three times, old and new in turn): 19.5, 44.7 and 46.0 MB of garbage for the take as it was; 9.5,
6.0 and 6.6 MB now (the first pass is the cold one, before the slice function is optimised; warmed, 0.6 MB, all of it in
`cheerSlice`). Its making 107 to 194 ms, now 54 to 71. All 17 takes hashed before and after (sha256 of each take's
bits): none moved. `tests/takecheer.test.ts` holds the cheer's hash as the per-sample loop made it.

## 5. The rider's shadow on High and Ultra

perf2 (2b) found the rider drawn again after the reconstruction on High and Ultra with no lights, so taking no cast
shadow, where it took Medium's and Low's to. **Lit** (54984cfe, dev only, `?debug&herolit=1`): the sun put on the
after and hero layers too, and that pass's programs compiled with it (`after.ts host.lights`).

**The stills** (`r11-smooth3-hero.js`: a run on the safe line held, the UI hidden, the frame taken as today's and then
lit, each settled 700 ms): `s4` 24 pairs; `s12` 75, every 1.25 s from 3 to 33 s of Pinecrest and Frostfang on High and
Sakura on Ultra; `s13` 72, held at the metres where something stands over or beside the line (Pinecrest's lift line,
its tree run and its gate, Sakura's torii, Frostfang's arch and gate in its ravine). In the rider's region (the frame's
lower middle) a pair differs by 3.1 grey levels in 255 at most. I looked at the nine most different pairs of `s12` and
`s13`, the frames and their differences amplified eight times: edges only, the reconstruction's jitter, all over the
frame; the rider is in no cast shadow in any of them, and no pair differs anywhere on the rider.

**Why**: none of the rider's meshes takes the shadow map, on any tier. three's `receiveShadow` is false unless set,
and `rider.ts` never sets it; the toon material reads the sun's shadow through three's `getShadowMask()`, which gives 1
to a mesh that does not take it. So Medium's and Low's rider takes no cast shadow either. The one shade any tier's
rider takes is the terrain's and the far shadows' (`farShadow`, uniforms of its own, which the pass after the
reconstruction keeps). At run time (`s14`, the probe counting the rider's meshes in each held frame): 0 of its 7
take the shadow map, on High, Medium and Ultra. Made to take it (the probe's `receive`, the sun on the after layers
too; 15 pairs, Pinecrest on High and Medium, Sakura on Ultra, 4 to 9 s into the run), the rider takes its own shadow:
the body's on the sled's deck and on its own back, 0.5 to 1.0 grey levels in 255 over the rider's region on High and
Ultra, 0.1 to 0.4 on Medium, speckled along the deck's slats (the shadow map's acne). Seen side by side it is a
slightly darker deck, no more.

**Its cost** (`s13/cost-*`: Pinecrest, 20 s of the safe line, the scaler held at 1, today's and lit in turn, twice, High
and Ultra; the game's own GPU timer): the GPU's p50 today's 14.2 to 15.1 ms, lit 13.6 to 15.8; the frame callback's
p50 5.5 to 5.9 and 5.7 to 6.0. Within the noise. (The first pass's 22.9 ms of GPU was the machine warming.)

**Kept today's.** Lit changes nothing a player sees, so a blind pair of it is two copies of one frame: none was put to
a critic. The dev switch is taken out again (world.ts and after.ts as they were at 9e79fd1f). Whether the rider
should take cast shadows at all, on every tier, is a look question for the rider's owner: see the decisions.

## 6. Frostfang's collapse on Low

perf2's 3 to 24 ms of callback at 6x was the collapse's stretch against the same stretch before wave A: everything the
wave put there, not the collapse alone. **Traced** (`s4/*-collapse-low6x-*`: Frostfang on Low, the CPU slowed 6x, the
rider carried from 240 m before the collapse's span to its end, base and branch twice each; every system's update timed,
calls under 0.3 ms not recorded, so the means below are floors; ms a frame at 6x):

| | the 240 m before the span | inside the span |
|---|---|---|
| the frame's callback, p50 | 29.6 to 37.2 | 24.6 to 41.3 |
| `world.frame`, mean | 29.5 to 37.2 | 21.2 to 32.9 |
| `post.render` (the draws), mean | 11.8 to 14.5 | 11.4 to 17.9 |
| the set pieces (`setPieces.update`), mean | 4.7 to 5.9 | 0.2 to 0.4 |
| the marquee (`marquee.update`), mean | 0.7 to 1.2 | 0.9 to 1.7 |
| the collapse's own look (`verbs.collapse`), p50 and max | | 0.4 to 0.6, 4.6 to 5.8 |
| draws, p50 | 42 to 44 | 46 to 47 |

The collapse itself is half a millisecond a frame at 6x (a tenth of one at 1x). What its stretch adds is the set piece
coming into reach before it, made a share a frame (`makeSome`, `NOW_MS` = 6 ms of the frame however slow the CPU,
section 1), and four or five draws. Nothing in it is the collapse's to cut. Tried: its lamps' places worked out once a
play, not 40-odd course calls a frame (`verbworld.ts`): p50 0.5 to 0.4, inside the noise between the two trials, so not
kept. The look is untouched.

## 7. A run's start reads the new run (the main lane's item, from clear3)

clear3 found run 2 opening on the last run's rider in the race pill ("Bram Oakhollow 91 m behind you", stale to 0.2 to
0.4 s on the run's clock), guarded by a 0.6 s wait on the pill (`hud.ts PILL_SETTLE_S`), and the last results still
fading over the new run's first frame (the clock over "4th"). The bar: the last results gone, and the director and the
HUD reading the new run, before the run's first picture; the camera's opening shot unchanged.

**Traced** (`r11-smooth3-again.js`: a run on the safe line carried to its line, the results 4 s, then Run Again; every
frame from the press, with the director's input and rival, the HUD model, whether the world drew, the results card's
state and the pill as the page shows it; Pinecrest on High, plain and moody; `s15` on the 05:16 build, which has no
clear3 guard):

- **The director was never stale.** Its first frame after a Run Again reads the new run: the rider at 2.0 to 2.2 m, the
  new field's poses (0 to 3 of 5 to 8 riders ready), and a rival of the new field 1 m away ("Speedy Nils, 1",
  "Ravi_on_Fire, 1"). The game sent the HUD the right rider from the first picture.
- **The pill kept the last run's name.** `hud.ts show()` forgot the name it had shown (`nameShown`) but left it in the
  pill, and a new name has to hold `RANK_SETTLE_MS` (180 ms) before it replaces the one in the pill, unless the pill is
  empty. So from the run's first picture the pill was up with the last run's rider and gap ("Juno Vale 9 m ahead",
  "tove_runs 5 m behind you") for 10 to 12 frames, to 0.2 or 0.25 s on the run's clock, then the new rider.
  **Fix** (one line in `show()`): the pill's name is emptied as the HUD comes up, so the run's first rider is named at
  once.
- **The results card's 200 ms fade outlasts the start.** Run Again's click frame hides the card (`is-out`, 200 ms);
  the run's first picture comes two frames later (more when the start piece is made in the chain), so it and the nine
  to eleven after it came up under the fading card, hidden at 0.18 to 0.2 s on the run's clock. **Fix**: a run's start
  cuts the card (`ui.cutResults`, `dom.ts Layer.cut`: hidden at once, its exit not played); every other way out of the
  results keeps its fade.

`s16` (the same probe on the branch, built 06:22): the card hidden from the click frame on, in every run started; the
pill up from the run's first picture naming the new field's rider ("Speedy Nils side by side", "Ravi_on_Fire side by
side"), never the last run's. The console clean. `tests/runstartclean.test.ts`: the cut (at once, from open or fading,
nothing of the fade left to land later), the other ways out keeping their fade, and the two lines in place.

**Not changed, and what is left** (from the code, not seen in a capture): the HUD comes up in the click frame
(`ui.showHud` in `startRun`, not my line) and is first written in the run's first picture's frame. Over the frames
between (33 to 150 ms in `s16`) it fades in (240 ms) still holding what the last run left in it: its place's flag and
its clock (the clock may be on the figures' canvas, which nothing draws in those frames). See the decisions. The
camera's opening shot is untouched.

## Every hunk in a shared or another lane's file

`src/game/app.ts` (shared):

1. The imports: `TRAVEL_TIMING` from `../ui/title` (one line added).
2. `rideNight`: its one line made 17. A first leg on another mountain goes under `ui.titleVeil`, its course set by
   `prepareCourse` there, and `ride()` once ready and the veil's `HOLD_MS` and `OUT_MS` are spent (e2d4260b).
3. `startRun`: `this.world.setMood(chaos.mood)` becomes `setMood(chaos.mood, true)` (one line, 2d97f62d).
4. `startRun`'s chain (smooth1's): the bodies' step named `bodies`, and a first step before it that gives the mood's
   rebuild its own frame when one is owed (six lines added, one changed, 2d97f62d).
5. `prepareCourse`: `whenStartReady()` in place of `whenWarm()`, with its comment (e2d4260b).
6. `startRun`: `this.ui.cutResults();` after `this.hideResults();`, with its comment (three lines added, section 7).

`src/ui/ui.ts` (shared): `cutResults()` after `hideResults()` (seven lines added, section 7).

`src/render/world.ts` (shared):

1. `AHEAD_MS` and `START_WAIT_MS` after `START_MS` (e2d4260b).
2. `setMood(mood, late = false)`: its three `if (!same) ...setCourse` lines are two, owing or making the rebuild
   (2d97f62d).
3. After `setMood`: `moodDue`, `settleMood()`, `buildMood()` (20 lines added, 2d97f62d).
4. `prepareAhead` gives `AHEAD_MS` (was `START_MS`); `whenStartReady()` after it (22 lines, e2d4260b).

(The dev switch `?debug&herolit=1` in the constructor, 54984cfe, is taken out again: section 5.)

Other lanes' files:

- `src/render/landmarks.ts` (the set pieces, course2's and smooth1's): `makeSome` in place of `makeNow` (a piece's
  layout, its steps and its merge each a job of a share), `NOW_MS` and `START_PIECE_MS`, `Build.merging`, the idle pump
  giving the merge what is left of its period, `finish(b, g)` (9c87a177, 8dbdd752).
- `src/render/piecemerge.ts`: new (8dbdd752).
- `src/render/stagedress.ts`: the stages dressed one at a time (`dressStage`, `dressAll`, `later`, `update` dressing a
  stage in reach) (df5ca869).
- `src/render/postfx/after.ts` (perf2's): as it was at 9e79fd1f (54984cfe's `host.lights` taken out again).
- `src/audio/engine.ts`: `prepare()` makes the early context before the samples; `create()`'s and `earlyContext()`'s
  Core wait on `prepareAudio()` (a8effc08).
- `src/audio/takes.ts`: the cheer take a slice at a time, `cheerSlice` (8d253c78).
- `src/ui/hud.ts` (clear3's): in `show()`, after `this.nameShown = '';`, `this.nextName.str('');` with its comment
  (three lines added, section 7). clear3's own `show()` change, the lantern's cells, is six lines above it.
- `src/ui/dom.ts`: `Layer.cut()` after `hide()` (nine lines added, section 7).
- `scripts/playtest/r11-matrix.js` (perf2's): `rideBy` (five lines).
- Tests: `tests/setpiecesteps.test.ts`, `tests/takecheer.test.ts` and `tests/runstartclean.test.ts` new;
  `tests/stagedress.test.ts` and `tests/audioengine.test.ts` added to.

Nothing a save holds is touched. No set piece gains a draw on Low. The sim is untouched (`tests/five.test.ts` green).

Checks on the last tree (15b0b271): tsc clean; the full vitest (`--maxWorkers=3`, the heavy slot, no browser open) 145
files, 2476 tests, all passing (`shots/r11/smooth3/vitest-full.txt`); `tests/five.test.ts` alone 19 of 19. The release
build `dist/r11-smooth3` (06:22) is that tree.

## What the main lane must decide

1. **The run's first picture is over the bar on every tier, warm or cold** (section 2): 50 to 83 ms frames warm, 100 to
   133 ms on a cold first visit, both builds. It is three's first draw of the run's own geometry (300-odd buffers sent,
   the draws' first set-up) and the lake's mirror, not compiles. *Recommend:* a round 12 item for the world's owner:
   split the first picture's `world.frame` in two, its updates (the camera placed, the field and the set pieces shown)
   on a frame that draws nothing, then the scene drawn out of sight into the scene pass's target on the next, so the
   first picture shown is an ordinary frame. Not a compile moved: the precompile was tried and held the first picture a
   third of a second longer for nothing.
2. **The click's frame is 45 to 62 ms** (section 2): High, Ultra and Medium at three vsyncs, Low at four. What is left
   is the HUD's `show` (about 10, clear3's), `setGhostField` 9 to 12 and `beginRun`'s `updateChunks` 8 to 11.
   *Recommend:* clear3 or the main lane show the HUD on the first picture's frame or the bodies' frame, and
   `setGhostField` moves into the bodies' frame (smooth1's chain); either brings Low to three vsyncs.
3. **A switch's, a night leg's and Run Again's `setCourse`** (section 3): 66 to 83 ms, under the travel veil, the
   night's beat or the results card. *Recommend:* take as masked this round (the veil and the card animate on the
   compositor); round 12 slices `setCourse` over the veil's frames if a switch is to meet the bar outright.
4. **A press in the title's first seconds still opens the audio device in its gesture** (section 4): 136 to 372 ms,
   one browser call. The sound's own preparation now makes the context first, but the title's idle queue reaches the
   sound sixth (`app.ts`, `later(() => this.audio.prepare())` after the director, the run's worlds, the lights, the
   menus and the run's UI), past 4 s. *Recommend:* move that line to the head of the queue (one line in `app.ts`, a
   reorder I was not to make in a shared file); the device opening then lands on the title's first idle moment, where
   it already lands for every later press, and a quick Ride finds the context made. The Core's idle build after such a
   press (148 to 249 ms in the run's first second) is gone either way (a8effc08).
5. **Sakura's pagoda** (section 1): not the same piece made twice. *Recommend:* course2 reseeds its build.
6. **The results' long frames** (`s8`, every tier): idle callbacks and frames of 67 to 350 ms on the results, the
   album's sticker encoded there (`keepShots`, photoshoot.ts `encodeThumb`). Not mine. *Recommend:* its owner encodes
   off the main thread (`OffscreenCanvas.convertToBlob` in a worker) or after the results' timeline.
7. **The rider takes no cast shadow on any tier** (section 5), not on High and Ultra alone as perf2 read it: none of
   its meshes takes the shadow map. Lit (the sun on the after layers) changes nothing seen, costs nothing measurable,
   and was not taken. *Recommend:* keep today's look this round. If the rider is to sit in the trees' and the gates'
   shadows, it is the rider owner's look item for every tier at once (`receiveShadow` on its parts, and the sun on the
   after and hero layers for High and Ultra), with its own blind pair at places it does pass through a shadow (none of
   the 186 held frames on the safe line found one) and the deck's acne seen to first.
8. **The race pill's 0.6 s guard** (clear3's `PILL_SETTLE_S`, section 7). What it covered was the pill's own last name,
   not the game: the director reads the new run from its first frame, and with the name emptied in `show()` the pill
   names the new field's rider from the first picture. *Recommend:* clear4 decides on the guard as a choice of when
   the pill first shows, not as cover; nothing stale is left for it to hide.
9. **The HUD's frames before the first picture** (section 7): it comes up in the click frame and is first written in
   the first picture's, fading in over the 2 to 7 frames between with the last run's place and clock still in it.
   *Recommend:* clear4 (the HUD's owner after clear3) either shows the HUD on the first picture's frame (the line
   `ui.showHud` moved from `startRun` to the run's first `frameRun`) or has `show()` clear what the last run left (the
   place's flag, the clock and its canvas figure). I did not move another lane's line.

## Text for the owned files

For DECISIONS.md (the main lane's to place and number):

> smooth3 (round 11, wave C). A set piece is never made in one frame: its layout, each step and its merge (sliced,
> `piecemerge.ts`, the same geometry to the bit) are jobs of a share, 6 ms of a drawn frame, 16 of a start's frame that
> draws nothing. The stages' dressing is built a stage at a time. A Long Night's first leg on another mountain is set
> under the title's travel veil; a run onto a course set a moment before waits for its start's ground. A moody start's
> props, rails and set pieces are remade in its light on a chain frame of their own. The sound's early context is made
> before its samples, and no Core is built without them. Not met: the run's first picture (50 to 83 ms warm, 100 to 133
> cold) and the click's frame on Low (62 ms): round 12. Tried and dropped: the first picture's programs compiled out of
> sight (it held the picture longer for nothing), and a cache of the collapse's lamps (nothing measurable). The rider's
> shadow on High and Ultra: today's kept. The rider takes no cast shadow on any tier (none of its meshes takes the
> shadow map), so the sun on the after layers changes nothing seen. A run started from the results cuts the card at
> once, and the race pill forgets the last run's rider as the HUD comes up: run 2 no longer opens under the last
> results or on the last run's rider (the director was reading the new run all along).

For LISTENING.md: nothing heard changes. The sound's early context is made before its samples and its Core waits on
them; a press before the samples are made still finishes them in its gesture, so its sound plays as before.

For ART.md, README.md and ASSETS.md: nothing. (The rider's shadow on High and Ultra: section 5.)
