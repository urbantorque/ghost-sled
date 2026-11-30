# Round 11: the smooth1 lane (wave A: milestone 2's P1 and P4)

Written as I go. The run's start, the scaler, the first load, the switch, the pools, the spray. DECISIONS 435 orders the
work; `notes/r11-perf.md` (perf0) is the spec. The summary for the main lane is at the end.

## Method

- **Builds.** The base is `round-11` at b42ecab, built once before any change (`dist/r11-smooth1-base`); this branch is
  built into `dist/r11-smooth1` before each batch. Both with `npx vite build --sourcemap hidden` (hidden maps add `.map`
  files only: the JavaScript is the release's). One `vite preview --outDir dist` on 4920 serves both, each by its path,
  so every batch runs the two side by side in one browser, interleaved.
- **Probes.** perf0's `r11-matrix.js` (every frame's interval, the GPU's time for the frame, the frame callback's,
  methods timed by path) through `scripts/playtest/r11-smooth1-batch.sh`, which takes the browser slot (every half
  second), waits until no other lane's browser is open, takes the heavy slot, and gives both back. `r11-ff.mjs` reads a
  run's first frames, `r11-gap.mjs` the first-run gap in 5 s buckets. The first load by `r11-smooth1-load.sh` (round
  10's `cold-probe.js`, a fresh browser each, and `r10-smooth.js load` at 4x). The stills by `r11-smooth1-stills.js`.
- **The GPU's time is now the game's own.** This branch times its own frames (`src/render/gputimer.ts`, for the
  scaler), and WebGL's timer queries cannot nest, so `r11-matrix.js` now reads the game's results when it has them
  instead of opening its own query around the frame (the same span: the whole `App.frame`). The base keeps the probe's.
- **The machine** was shared with three other lanes throughout. Frame rates are indicative; causes and counts are
  settled. Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/smooth1/`.

## Incidents (for the main lane)

- **Two browsers, 1 December 04:28.** This lane held slot 1 from 04:24:17 (its batch's owner line written, both slots
  held). At 04:28:36 an `r11-course1` Playwright browser opened beside it (its `cliDaemon` with a chrome child, slot 1's
  owner line still `r11-smooth1`). I stopped my batch and closed my browser at 04:30, so the machine had one again. The
  probes from 04:28 to 04:30 (`gap2/m-high-A2`: 36.5 fps, the GPU 30 to 37 ms a frame even at 0.6) are thrown away. My
  scripts now wait until no other lane's browser is open before they open one, whatever the slot says.
- **My own fault, 04:20 to 04:23:** my first wrapper took the heavy slot before the browser slot and held it while
  another lane had the browser. Stopped and rewritten: browser slot first, then heavy.

## 1. The run's start built before Ride (P1)

Three parts.

- **Made ahead.** The run's ground (`terrain.ts prepareStart`: chunks -2 to 4, a row at a time, 1.5 ms of a title or
  results frame) and the start's set pieces (`landmarks.ts prepareStart`: every site the first run frame would make
  there and then, queued for idle time and pinned so the title's far-off view never drops them) are made while the title
  and the results stand elsewhere on the course. The terrain also keeps the start's chunks when a run's view leaves them,
  so Run Again on the same mountain finds them built.
- **A start in three frames.** A run asked for (Ride, Run Again, a night's next leg, after an ad) starts on the next
  frame's callback, which draws nothing (`app.ts startNext`); the field's ghost bodies are made on the frame after,
  which draws nothing either (`ghosts.ts makeBodies`, not on each ghost's first pose in the first picture); the run's
  first picture is the third. The click's own work and the run's first frame were one frame.
- **Nothing a player sees changes** but the title's picture held for one or two frames under the HUD as it comes in.

**Before and after** (`shots/r11/smooth1/ff1/`, a fresh save on Pinecrest, Ride 4 s after the title, two passes each,
interleaved; frame intervals, with the start and the first picture as two frames, before the bodies had a frame of
their own):

| tier | base: the long frame | this branch: start + first picture |
|---|---|---|
| Medium (picked) | 133, 150 ms | 50 + 33, 50 + 50 |
| High | 117, 133 | 50 + 50, 50 + 50 |
| Low | 67, 150 | 50 + 33, 33 + 50 |

What was left in them (Medium): the start frame `startRun` 48 ms (the field's bodies 18, the HUD 8, `beginRun` 8, the
field 5, the midground 4); the first picture 34 ms (`world.frame` 20, the post 6, the ground's streaming 4). The bodies
now have their own frame. The modes (a night's legs, Ultra on the Old Run, a moody run): section 1b below.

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
