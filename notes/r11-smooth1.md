# Round 11: the smooth1 lane (wave A: milestone 2's P1 and P4)

Written as I go. The run's start, the scaler, the first load, the switch, the pools, the spray. DECISIONS 435 orders the
work; `notes/r11-perf.md` (perf0) is the spec. The summary for the main lane is at the end.

## Method

- **Builds.** The base is `round-11` at b42ecab, built once before any change (`dist/r11-smooth1-base`); this branch is
  built into `dist/r11-smooth1` before each batch. Both with `npx vite build --sourcemap hidden` (hidden maps add `.map`
  files only: the JavaScript is the release's). Both are served by one `vite preview --outDir dist` on 4920, each by its
  path, so every batch runs the two side by side in one browser, interleaved.
- **Probes.** perf0's `r11-matrix.js` (every frame's interval, the GPU's time for the frame, the frame callback's,
  methods timed by path) through `r11-smooth1-batch.sh`, which takes the browser slot (every half second) and then the
  heavy slot, and gives both back. `r11-ff.mjs` reads a run's first frames, `r11-gap.mjs` the first-run gap in 5 s
  buckets. The first load by `r11-smooth1-load.sh` (round 10's `cold-probe.js`, a fresh browser each, and
  `r10-smooth.js load` at 4x).
- **The GPU's time, now the game's own.** This branch times its own frames (`src/render/gputimer.ts`, for the scaler), and
  WebGL's timer queries cannot nest, so `r11-matrix.js` reads the game's results when it has them instead of opening
  its own query around the frame (the same span: the whole `App.frame`). The base keeps the probe's own query.
- **The machine** was shared with three other lanes throughout. Frame rates are indicative; causes and counts are
  settled. Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/smooth1/`.

## 1. The run's start built before Ride (P1)

Three parts.

- **Made ahead.** The run's ground (`terrain.ts prepareStart`: chunks -2 to 4, a row at a time, 1.5 ms of a title or
  results frame) and the start's set pieces (`landmarks.ts prepareStart`: every site the first run frame would make
  there and then, queued for idle time and pinned so the title's far-off view never drops them) are made while the title
  and the results stand elsewhere on the course. The terrain also keeps the start's chunks when a run's view leaves them,
  so Run Again on the same mountain finds them.
- **The field's bodies made as the run starts** (`ghosts.ts makeBodies`), not on each ghost's first pose in the run's
  first picture.
- **Two frames, not one.** A run asked for (Ride, Run Again, a night's next leg, after an ad) starts on the next frame's
  callback, which draws nothing, and the run's first picture is the frame after (`app.ts startNext`). The click's own
  work and the first run frame were one frame; now each is a frame of its own.

**Before and after** (`shots/r11/smooth1/ff1/`, a fresh save on Pinecrest, Ride 4 s after the title, two passes each,
interleaved; the frame interval):

| tier | base: the long frame | this branch: the two frames |
|---|---|---|
| Medium (picked) | 133, 150 ms | 50 + 33, 50 + 50 |
| High | 117, 133 | 50 + 50, 50 + 50 |
| Low | 67, 150 | 50 + 33, 33 + 50 |

What is left in them (Medium): the start frame is `startRun` 48 ms (the field's bodies 18, the HUD 8, `beginRun` 8, the
field 5, the midground 4); the run's first picture 34 ms (`world.frame` 20, the post 6, the ground's streaming 4).

## 9. The spray by the second (P4)

`world.ts` added `rate * dt * 60 * 1.6` to an accumulator each frame and threw `min(2, acc)` once it reached 1. The
accumulator now steps on a 60 Hz clock of its own (`src/render/sprayclock.ts`): a 60 Hz frame is one step (its jitter
of a millisecond either way included), a 144 Hz frame one about every 2.4 frames, a 30 Hz frame two, at most three a
frame. `tests/sprayclock.test.ts` holds it: at 60 Hz exactly what round 10 threw, frame for frame; at 144 and 165 Hz
the same sprays a second (within one in 20 s) and the same mean amount, for a light carve, a drift, a hard carve and a
drift at speed, and the Honey Plume. Nothing a 60 Hz player sees changes.

## 3. The sled portraits off the title (P1)

Drawn when the garage first opens (`openGarage`, one at a time while it stays open), not 1.2 s after the title. A
portrait asked for before its turn is drawn on demand, as before (`menus.ts sledPic`).
