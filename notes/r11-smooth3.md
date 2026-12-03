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

## 4. The sound's first press, and the crowd's cheer

**The cheer take** (`takes.ts cheerSlice`, committed 8d253c78): the cheer's samples in a plain function a slice at a
time, its eleven voices' fields in a Float64Array, its filters as they were. V8's sampling heap profiler (node, the
take made in one go three times, old and new in turn): 19.5, 44.7 and 46.0 MB of garbage for the take as it was; 9.5,
6.0 and 6.6 MB now (the first pass is the cold one, before the slice function is optimised; warmed, 0.6 MB, all of it in
`cheerSlice`). Its making 107 to 194 ms, now 54 to 71. All 17 takes hashed before and after (sha256 of each take's
bits): none moved. `tests/takecheer.test.ts` holds the cheer's hash as the per-sample loop made it.
