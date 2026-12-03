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
- `r11-matrix.js` (perf2's) gains `rideBy`: code run in the page in place of the Ride click (an Almanac page's Ride for
  the Long Night, as its button calls it).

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

Found on the way, not mine: **Sakura's pagoda is not the same piece made twice** (2,376 colours differ between two
`pieceFor` calls on the same site; every other kind on the five mountains is). Something in its build reads the shared
random stream without reseeding, so a pagoda evicted (`KEEP_BUILT`) and made again can come back in other colours.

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
3 to 4. Measured on a release build: below.

## 4. The sound's first press, and the crowd's cheer

**The cheer take** (`takes.ts cheerSlice`, committed 8d253c78): the cheer's samples in a plain function a slice at a
time, its eleven voices' fields in a Float64Array, its filters as they were. V8's sampling heap profiler (node, the
take made in one go three times, old and new in turn): 19.5, 44.7 and 46.0 MB of garbage for the take as it was; 9.5,
6.0 and 6.6 MB now (the first pass is the cold one, before the slice function is optimised; warmed, 0.6 MB, all of it in
`cheerSlice`). Its making 107 to 194 ms, now 54 to 71. All 17 takes hashed before and after (sha256 of each take's
bits): none moved. `tests/takecheer.test.ts` holds the cheer's hash as the per-sample loop made it.
