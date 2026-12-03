# Round 11, the smooth4 lane

Wave D's smoothness, after smooth3 (DECISIONS 440): the results' long frames, Ride's click, a press in the title's first
seconds, Sakura's pagoda and, if there was time, the run's first picture. Started at c90c27bf on `round-11`. Worktree
`.claude/worktrees/r11-smooth4`, port 4923. Raw output in `shots/r11/smooth4/` (a folder a batch: `a1`, `a2` and on).
Release builds served by `vite preview` from `dist/`: `dist/r11-smooth4-base` is c90c27bf; `-a`, `-b` and `-c` the
click's three splits tried (item 2), `-a` with the sound's device opened on the boot veil's turn and `-head` at the idle
queue's head (item 3's placements tried); `-d` this branch as it stands. Every probe ran headless, one browser on the
machine through the slot. Frame rates from a lane are indicative; what is in each frame is what this file settles.

Probes (all in `scripts/playtest/`):

- `r11-smooth4-build.sh`: a release build into `dist/<name>` in the heavy slot, the browser slot held and no browser
  open; `CHECK="<tests>"` runs tsc and those tests first.
- `r11-smooth4-dig.cjs`: perf2's `r11-matrix.js` probes read for this lane: every run start from its click's frame to
  two frames past its first picture (each frame's interval, draws and timed calls), then the results' frames over a
  bar, their idle callbacks and encodes, and the long animation frames that held them.
- `r11-smooth4-clickprof.js` and `r11-smooth4-split.cjs`: Ride's click and Run Again's CPU-profiled on a release
  build, split for smooth3's `r11-smooth3-prof.cjs`.
- `r11-smooth4-thumbeq.js`: a sticker's frame encoded on the page (`toBlob`) and by the built worker, byte for byte.
- `r11-smooth4-boot.js`: a first visit's first seconds untouched (nothing evaluated before the end: Playwright's
  evaluate is a gesture), then the return visit: the first frame, the boot screen gone, the veil's classes, the
  AudioContext's making timed, every frame over 33 ms and every long animation frame; `press`/`pressOn` press Ride
  with the mouse, found through the DevTools protocol. `r11-smooth4-bootdig.cjs` reads it whole,
  `r11-smooth4-boottable.cjs` a row a load.
- `r11-smooth4-hudframes.js` and `r11-smooth4-hudread.cjs`: a run's first frames of the HUD, frame by frame, for Ride
  and Run Again (shown or not, its text, the model the frame wrote), and a screenshot after.
- `r11-smooth4-table.cjs`: a row a matrix probe (each start's click, chain and first picture; the results' longest).
- Reused: smooth3's `r11-smooth3-batch.sh`, `r11-smooth3-prof.cjs`, `r11-smooth3-read.cjs`; perf2's `r11-matrix.js`.

Against the bar, in short (each section has its frames):

1. The results' long frames: met for the stickers. The page reads no sticker back and encodes none: the base's
   `toBlob` frames (up to 117 ms, a read of up to 135) are gone, the files the same bytes. Two results frames are left
   on every build, stickers or none (the card's making, and a frame with no script): still short, not the stickers.
2. Ride's click: met on run 2 everywhere (16.5 to 16.7 ms) and on run 1 in 14 of 16 starts (`a9`, `a11`: 16.6 to 33.6;
   the base 33 to 83). Two run-1 clicks in `a9` were 50 ms with `startRun` 43 and 45, neither the field nor the HUD in
   them, not seen again in six timed starts (`a11`). The HUD's first shown frame holds the new run, Ride and Run Again.
3. A press in the title's first seconds: met for the device. It opens in the compile's last frame under the veil, the
   base's held frame of 83 to 583 ms as the title comes into sight is gone, the veil's time unchanged, the first press
   keeps its sound and the console is clean. The first press's own frame is still 67 ms (the base 100): still short.
4. Sakura's pagoda: met. Made twice, it is the same to the bit; the test holds every kind on every mountain.
5. The run's first picture: written up, not built (33 to 150 ms, both builds). Round 12.

## 1. The results' long frames

**Where they came from** (`a1`, the base, every tier and the phone config, plain and moody, the results held 8 s).
Each run keeps up to a dozen album stickers, and `keepShots` encoded them on the results, one an idle callback, with
`canvas.toBlob`. A sticker's frame is a 320x200 2D canvas drawn from the game's picture, so it lives on the GPU, and
`toBlob` reads it back on the page's thread first; the read waits for the GPU to finish the frames queued ahead of it.
The WebP encode itself already ran off the page. Each `toBlob`'s own time on the page (ms):

| config | stickers' `toBlob`, each | the frame that held the worst |
|---|---|---|
| High plain | 10.8 to 12.9, eight in a row | 33 |
| High moody | 19.7 and 46.9 | 83.4 |
| Ultra plain | 24.9 and 51.0 | 66.8 |
| Ultra moody | 15.2 | 33 |
| Low plain | 4.6 | 33 |
| Phone plain, moody | 1 to 6.5; 7.9 and 14.3 | 33 |

**The change** (`photoshoot.ts encodeThumbOff`, new `src/workers/thumb.worker.ts`, `app.ts keepShots`). The page takes
an `ImageBitmap` of the sticker's frame (a snapshot on the GPU, no read back) and hands it to a worker, which draws it
at its own size into an `OffscreenCanvas` and writes it with `convertToBlob`: the same WebP at the same quality, or the
same JPEG where WebP cannot be written. The read back and the encode both happen on the worker's thread. Where there is
no `OffscreenCanvas.convertToBlob`, no `createImageBitmap` or no `Worker`, or the worker fails, the page's own encoder,
as before. The idle scheduling in `keepShots` is kept as it was.

**The stickers are the same files** (`a3/thumbeq.json`): sixteen frames, twelve cut from the game's picture as
`thumbOf` cuts them (six mirrored) and four made up (gradients, noise, text), each encoded by the page's `toBlob` and
by the built worker (`dist/r11-smooth4-a/assets/thumb.worker-*.js`): all sixteen the same bytes (8.9 to 9.3 kB each
from the game, 2.7 to 14.2 kB the made ones).

**Before and after** (`a3`: the base and this branch in turn, each tier plain and moody, then the phone config; the
results held 8 s; Run Again's own click left out, it is the next run's). The results' longest frame, ms, and the
page's `toBlob` calls there (their longest):

| config | base: longest, `toBlob` | branch: longest, `toBlob` |
|---|---|---|
| High plain | 50.0; 12 (27.4) | 33.3; none |
| High moody | 33.4; 3 (26.5) | 33.3; none |
| Ultra plain | 83.3; 1 (81.4) | 83.4; none (below) |
| Ultra moody | 33.4; 1 (49.6) | 33.4; none |
| Medium plain | 50.1; 1 (39.2) | 33.4; none |
| Medium moody | 33.4; 1 (16.2) | 17.5; none |
| Low plain | 16.9; none | 33.3; none |
| Low moody | 33.3; 2 (10.1) | 33.2; none |
| Phone plain | 17.0; 12 (15.6) | 17.0; none |
| Phone moody | 33.2; 3 (20.1) | 17.0; none |

The page no longer reads a sticker back anywhere. One long frame is left on Ultra, on both builds: the results' first
frames (see "What is still short").

Again with the branch as it stands (`a9`, the base and `d` in turn, the same cells): the base's longest 17 to 117 ms,
with 0 to 12 `toBlob` calls of up to 135 ms (High moody's 117 ms frame and Ultra plain's 100 are a sticker's read);
`d`'s 17 to 50 ms and no `toBlob`. The 50 is High plain's card on its timer (`showResults`, 45 ms).

## 2. Ride's click

**What the click's frame held** (`a1`: every tier, plain and moody, a fresh save, Ride then Run Again; `a2`: Ride's
click CPU-profiled on Low and Ultra plain and Medium moody). The click's frame is the one `startRun` runs in (it draws
nothing; smooth1's chain). On the base it was 33 to 67 ms on run 1. Inside `startRun` (profile, ms):

| | Low plain | Ultra plain | Medium moody |
|---|---|---|---|
| `startRun`, all | 38.9 | 41.5 | 51.0 |
| `world.setGhostField` (the field's meshes, materials, trails) | 9.1 | 10.2 | 11.3 |
| `ui.showHud` (its layer's entrance replayed: a forced layout) | 8.6 | 11.7 | 11.9 |
| `world.beginRun` (its ground primed, `updateChunks`) | 8.3 | 8.2 | 8.4 |
| the rest, none over 3 (the director, the field's pick, the light, graveyards, the sim) | 12.9 | 11.4 | 19.4 |

The HUD also stood over the last picture for the chain's frames before the run's first picture, written by nothing
until the first `frameRun`.

**Three splits tried** (`a7`: Ride's click on a fresh page, 3.5 s after the title was up, one or two runs a cell; a
release build each; ms of the page's own work, `r11-smooth4-dig.cjs`):

- `a`: the HUD brought up on the first picture's frame; the ghosts set on the chain's first frame, with a moody
  start's rebuild.
- `b`: as `a`, and the start's ground (`beginRun`'s `updateChunks`) built on the chain's first frame too, the mood's
  rebuild on a frame of its own.
- `c`: as `b`, and the HUD laid out once on the title, out of sight, so its first coming up is cheap (`ui.warmHud`).

| | `a` | `b` | `c` |
|---|---|---|---|
| the click's frame | 16.5 to 33.5 ms (`startRun` 15 to 28) | 16.4 to 50.0 (13 to 28) | 16.6 to 33.4 (7 to 21) |
| the chain's first frame | 16.7 to 50.0 (the field 5 to 28, and the mood's rebuild 15 to 19) | 16.6 to 33.5 (the field and the ground, 15 to 41) | 16.6 to 50.0 (15 to 36) |
| `ui.showHud` in the first picture's frame | 6.3 to 15.1 ms | 10.7 to 24.0 | 1.2 to 4.9 |

The HUD's coming up is the first picture's cost once it moves there: 6 to 24 ms, unless it has been laid out before
(`c`). The field's making runs 5 to 28 ms (Ultra the most), the ground's 7 to 15, the mood's rebuild 15 to 19, so no two
of them fit a frame together on Ultra (`a`'s field and rebuild: a 50 ms frame; `b` and `c`'s field and ground: 50 ms
once). Taken: `c`'s HUD and `a`'s ground (left on the click, where it was), the field alone on the chain's first frame,
the mood's rebuild on the next (`d` below).

**The change** (`app.ts`, `ui.ts`): the HUD comes up at the top of the run's first `frameRun`, the frame of its first
picture, which then writes it (`updateHud`) before it is painted: the run's number is kept in `hudDue` until then (and
dropped if the game goes back to the title first). On the title's idle queue, after the run's UI is loaded, the HUD is
laid out once while hidden (`ui.warmHud`: shown, its width read, hidden again in the same task, so nothing is painted
and nothing it holds changes). The world's ghosts are set on the chain's first frame (which draws nothing), and
restarted there as `beginRun` restarted them (`ghosts.resetRun`), so the field stands as it did; a moody start's
rebuild (`settleMood`) has the next frame, and the bodies the one after, as before. Every start's first picture is a
frame later than before (one more frame that draws nothing, 17 ms). A dev demo's own narrowed field (`?demo`) is still
set on the click, and set again by the chain. `tests/runstartframes.test.ts` holds the order.

**Before and after** (`a9`: the base and `d` in turn, each tier plain and moody, Ride then Run Again, the same cells as
`a3`; the mountain is the save's, so a cell's two builds can ride different mountains). The click's frame, ms (its
`startRun`):

| | base, run 1 | `d`, run 1 | base, run 2 | `d`, run 2 |
|---|---|---|---|---|
| High plain, moody | 49.7 (42), 66.8 (50) | 33.3 (27), 16.7 (22) | 16.6, 16.7 | 16.7, none |
| Ultra plain, moody | 50.1 (39), 83.3 (67) | 16.6 (19), 50.0 (43) | 16.6, 16.7 | 16.6, 16.6 |
| Medium plain, moody | 33.4 (37), 50.0 (46) | 16.7 (17), 16.7 (18) | 16.6, 16.7 | 16.6, 16.5 |
| Low plain, moody | 50.1 (42), 50.0 (48) | 50.0 (45), 33.4 (36) | 16.7, 16.7 | 16.7, 16.7 |
| Phone plain, moody | 33.3 (33), 33.3 (31) | 16.6 (15), 16.7 (20) | 16.4, 16.6 | 16.6, none |

(High moody's and the phone's moody second runs on `d` did not start in the probe's window.) The chain's first frame on `d`, the field alone
(4 to 17 ms): one vsync on every cell, both runs. Two run-1 clicks on `d` are still 50 ms, Low plain on Daily (`startRun`
45) and Ultra moody on Pinecrest (43), with neither the field nor the HUD in them; `a9` timed `startRun` whole, not its
parts. The runs' steady frames hold (57 to 60 fps on every cell but High plain, 52 to 54 on both builds; the same frames
over 34 ms).

**Those two again** (`a11`: `d`, run 1, Low plain and Ultra moody on Pinecrest, Frostfang and Ember, `startRun`'s
parts timed). `startRun` 18.7 to 23.2 ms on all six: the ground (`beginRun`) 8, the director 2, the field's pick 1 to 2,
the mood 1 to 1.5, the graveyards 1; nothing else over 0.3. The click's frame 16.6 to 16.8 ms on Low, 33.3 to 33.6 on
Ultra. The 45 ms `startRun` did not come again, Ultra on Pinecrest included (22.5): it is not the field or the HUD, and
a save's own state on run 1 (Daily's, `a9`'s accumulated save) is the likeliest part left. One chain frame of 83 ms in
`a11` (Ultra moody on Ember, the mood's rebuild, `settleMood`, untouched here, a frame later than on the base); 17 to 33
on every other chain frame of every start.

**The HUD's first frame holds the new run** (`a7`, `r11-smooth4-hudframes.js`, read by `r11-smooth4-hudread.cjs`: each
frame from the press, read after the game's frame, as it is painted). On the base the HUD came up on the click's frame
and stood over the title's last picture for the chain's frames, its clock empty ("Time", no figures), for 133 ms on
High before the run's first picture wrote it. On `c` it is hidden through the chain's frames and first shown on the run's
first picture, written in that frame: "Time 0:00.0" and the model's first place, on High plain, Low moody and a
50-run save on Medium. Run Again the same (`a11`, High plain, the results held through the mock ad, 400 frames): on
the base the HUD came up on the chain's first frame holding the last run's place and time ("1st of 6", "Time 0:17.9")
and stood so for six frames, 133 ms, before the first picture zeroed its clock; on `d` it is hidden through the
chain's six frames and first shown on the run's first picture, written in it ("Time 0:00.0", the model's first frame).
(The last run's callout text is in the HUD's DOM on both builds at that frame; the probe reads text, not whether a
callout is faded out, so it is left out here.)
The HUD as it looks is unchanged: its contents and layout are clear4's and the same on both builds once up.

## 3. A press in the title's first seconds

**Where the device's opening landed** (`a4`, `r11-smooth4-boot.js`, read by `r11-smooth4-boottable.cjs`: a first visit
in a fresh browser, untouched, then the same page loaded again as a return visit; the base, the context made at the
idle queue's head (`head`) and made on the veil's own turn (`a`), four first visits each). The device's opening is the
AudioContext's making: its constructor timed. Times from the veil's going (its `is-out`), negative under the veil.

| first visit | the context made | its making | frames of 50 ms or more, the title in sight (3 s) | the veil, first frame to gone |
|---|---|---|---|---|
| base | +62 to +156 | 97 to 112 ms | 83 to 100 on all four | 4965 to 5833 ms (mean 5486) |
| at the queue's head | -4317 to -3951 | 290 to 576 ms | none | 5501 to 6248 (6021) |
| on the veil's turn | -5722 to -5187 | 761 to 1012 ms | none | 5670 to 6213 (6012) |

(The frame the veil starts going in is 50 ms on some runs of every build: not the sound's.)

On a first visit the compile under the veil keeps the idle queue from its turns until it ends, so on the base the five
chunks ahead of the sound and then the context all come in the veil's first 62 to 156 ms of going: a held frame of 83
to 100 ms as the title comes into sight, every time. A press before it (the veil lets a press through to Ride: it
takes no pointer) makes the context in its own gesture, smooth3's 136 to 372 ms. Made earlier, at the queue's head or
on the veil's turn, the context comes in the compile's busiest seconds and its making costs three to ten times as long
(290 to 1012 ms), and the veil stays about half a second longer (means of 6.0 s against 5.5 s from the first frame, four
runs each, a spread of 0.8 s): the compile under it waits on the page. A return visit is the same on all three: the
context under the veil, 43 to 73 ms, the veil's time unchanged (1068 to 1149 ms from the first frame).

**The change** (`app.ts start`): the context is made as the compile under the boot's veil ends, under the veil. The
veil's own wait is on the same promise, asked for later (`whenWorldReady`, at the veil's turn), so the veil goes after
the context is made. Nothing else moves: the queue's turn stays (it finds the context made), and with no veil (no
compile to wait on, or reduced motion, where the veil is not drawn) it is as before.

**Measured** (`a8`: the base, the veil's turn and this placement in turn, first visits and return visits; `a10`: the
base and `d` in turn, first visits only):

| first visit | the context made | its making | frames of 50 ms or more, the title in sight (3 s) |
|---|---|---|---|
| base (`a8`) | +94 to +159 | 121 to 196 ms | 100, 117 and 183 |
| the veil's turn (`a8`) | -5538 and -5516 | 1243 and 1399 ms | none over the veil's last frame |
| as the compile ends (`c`, `a8`) | -205 to -162 | 88 to 109 ms | none (before a press) |

| base (`a10`) | +73 to +159 | 235 to 599 ms | 217 to 583, on all five |
| as the compile ends (`d`, `a10`) | -334 to -259 | 188 to 251 ms | none |

The device opens in the compile's last frame, under the veil, at a fraction of the cost it had in its busiest seconds;
the veil goes 162 to 334 ms after. Its making costs what the machine gives it at the time (88 to 109 ms in `a8`, 188 to
599 in `a10` half an hour later, on both builds alike), and on the base all of it is a held frame as the title comes
into sight: 583 ms once. The veil's time is unchanged: from the first frame to gone, the base 5076 to 6422 ms (mean
5904) and `d` 4411 to 6464 (5814), five each in turn (`a10`). A return visit: under the veil, 29 to 33 ms.

**A press after the veil on a first visit** (`press0-*`, Ride pressed 10.5 s after the load, 2 s after the veil went,
with the mouse; nothing evaluated in the page before it). Both builds find the context made, and the press's frame is
the press's own handler (44 ms on both: `askRide` and the sound's unlock, which builds the Core into the context in the
gesture, smooth3's 29 to 39 ms, by DECISIONS 429 so its sources start in a context the gesture lets run) and the
click's `startRun` together: 100 ms on the base (`startRun` 48), 67 on this branch (23). That frame is over the bar on
both; see "What is still short".

**The press keeps its sound.** Every press probe ends in the run with the context running and the Core built. The
page's console: no error and no warning on any load of any probe, first visits included (the probe keeps both;
nothing is evaluated in the page before the press).

## 5. The run's first picture (written up, not built)

**What the first picture's frame holds** (`a2`, Ride's click profiled; ms of the page's own work in that frame, the
GPU's on top). It is 50 to 83 ms warm on the base (`a1`); on a fresh page 3.5 s after the title (`a7`), 33 to 150 ms,
the world's frame 22 to 108 of it. On this branch the HUD's coming up is in it too, 1 to 5 ms once laid out on the
title (item 2); nothing else here changed it.

| | Low plain | Ultra plain | Medium moody |
|---|---|---|---|
| `frameRun`, all | 43.7 | 42.2 | 57.4 |
| `world.frame` | 28.4 | 30.0 | 43.1 |
| of it, the draw (`post.render`, three's side) | 12.6 | 6.9 | 10.0 |
| of it, holding back what is not compiled (`holdUnready`) | | | 7.8 |
| of it, the rest: the ground, props, marquee, landmarks, lens, life, gates (their first update of the run) | 15.8 | 23.1 | 25.3 |
| the game's side: the sim's first ticks, hints, the director, the HUD, the sound's beats | 15.3 | 12.2 | 14.3 |

No one piece of it is large. It is the first update of every system of the run, each 1 to 5 ms, then the draw. The
frame after it is 20 to 30 ms (the draw again, the far shadows' first update, the ground streaming on).

**Why not built this round.** The brief's split has two halves. A frame of the updates with no draw means calling
`world.frame` twice for one picture: once out of sight and again for real. Its updates are not all idempotent (the
lens's springs, the particles, the moments' clock, the labels' layout, the director's beats on the game's side), so
the first picture could differ from today's, and proving it does not would need every system's state compared frame by
frame. The other half, the scene drawn out of sight into the scene pass's target before the first picture, saves only
three's side of the draw (7 to 13 ms of JS plus the GPU's uploads), and on Low, which draws to the canvas with no
scene target, the programs compiled for the canvas are not the ones a target would use: a draw into a target there
compiles new programs, the opposite of the aim. With the post pass's turns (the reconstruction's two targets take
turns, and the first picture reads the last one's depth) a draw out of sight also has to leave that history as a cut
leaves it. More than a day's work, and a risk to the look: written up for Round 12 (decision 3).

## Blind pairs

None run. No picture changes on this branch: the stickers are the same bytes (item 1), the pagoda the same to the bit
(item 4), and the HUD once up is as it was (its contents and layout are clear4's, the same on both builds). What moved
is which frame the HUD first shows in and when the sound's device opens, both read frame by frame above, and the first
picture one frame (17 ms) later. A judge shown stills has nothing to tell apart there. Item 5, the one change that could
move the look, was not built.

## What is still short

- **The run's first picture** (item 5): 33 to 150 ms, every tier, both builds. Over the bar at the run's start. Written
  up above for Round 12.
- **The results' first half second** (`a7`, `res-*`: this branch with the stickers encoded and with every encode
  stubbed out, High and Ultra, two runs each). Two frames are left there on every build, the stickers or none: the card's
  making (`showResults` on its timer, 43 to 69 ms, a forced layout of 20 to 23 ms in it) and, 0.1 to 0.4 s after it, a
  frame of 100 to 217 ms in which no script runs (its long animation frame has no script, or the game's own 7 ms frame,
  and starts its render 108 to 195 ms in). In `a3` it is this branch's Ultra plain 83 ms (a 92 ms long animation frame,
  no script); on the base a sticker's read (82 ms) came at that moment. Not the stickers: the results' contents
  (clear4's), or the page's own work on the card's first paint. Not chased further here (decision 4).
- **The first press's own frame** (item 3): the press's handler (44 ms, most of it the Core built into the context in
  the gesture, DECISIONS 429: built before a gesture, its sources print an autoplay warning each) and the click's `startRun` share the frame:
  67 ms on this branch, 100 on the base, a first visit after the veil. Only the first press of a visit; later ones find
  the Core built (decision 6).
- **Run Again's own press** (`a3`, `a9`): `runAgain` itself is 25 to 87 ms on the results on both builds (the run's end
  settled and saved, `finalizeRun`), then the mock platform's ad, 4.1 to 5.2 s, before the next run's click. Not this
  lane's; the next run's click and chain are as Ride's.
- **The chain's bodies frame** (`world.ghosts.makeBodies`, smooth1's): 14 to 50 ms on Ultra, once 50.3 (`a7`). It was
  so on the base; this branch does not touch it. A moody start's rebuild (`settleMood`) was 83 ms once (`a11`, Ultra on
  Ember), 17 to 33 elsewhere; untouched here too.
- **Two run-1 clicks of 50 ms** (`a9`: Low plain on Daily, Ultra moody on Pinecrest, `startRun` 45 and 43): not seen in
  `a11`'s six timed starts; the part of `startRun` that made them is not known.

## Hunks in shared and other lanes' files

`src/game/app.ts` (shared):

1. The import of `encodeThumbOff` (photoshoot.ts), and in `keepShots` `encodeThumbOff(frame)` where it was
   `encodeThumb(frame)` (item 1).
2. `start`: after the boot's veil line, `if (this.world.warming) void this.world.whenWarm().then(() => this.audio.prepare());`
   with its comment (item 3).
3. `start`'s idle queue: `later(() => this.ui.warmHud());` after `loadRun`, before the sound's own turn (item 2).
4. `goTitle`: `this.hudDue = null;` after `this.ui.hideHud();` (item 2).
5. The field `hudDue`, after `startNext` (item 2).
6. `startRun`: `this.world.setGhostField(this.ghostField());` taken off the click (a comment in its place); the
   `this.ui.showHud(d.runs + 1);` line made `this.hudDue = d.runs + 1;`; and the chain's first step, the field set and
   `ghosts.resetRun()`, before the mood's step (item 2).
7. `frameRun`: the HUD brought up at its top when one is due (item 2).

`src/ui/ui.ts` (shared): `warmHud()`, after `showHud` (item 2).

`src/game/photoshoot.ts`: `encodeThumbOff` and its worker's plumbing, below `encodeThumb` (item 1). New
`src/workers/thumb.worker.ts` (item 1). `src/render/landmarkKit.ts`: the pagoda's step seeds the stream (item 4).

Tests: `tests/setpiecesteps.test.ts` (every kind made twice, item 4), new `tests/runstartframes.test.ts` (items 2
and 3).

`world.ts`, `director.ts`, `beats.ts`, `contract.ts`: untouched. `hud.ts` (clear4's): untouched.

## The suite and the merge

tsc clean, and the full suite (`npx vitest run --maxWorkers=3`, the heavy slot and the browser slot held, no browser
open on the machine) on 80fae84f: 147 files, 2,501 tests, all pass. `git merge-tree` of this branch with `round-11` at
dc5b50eb (clear4 merged, DECISIONS 441): no conflicts. clear4's hunks touch neither `showHud`'s call nor the chain
(revive's own `showHud()` is the same on both); the suite has not been run on the merge.

## Checks against the guidelines

Vercel's web interface guidelines (the `web-design-guidelines` skill) on the UI hunks: `ui.ts warmHud` reads a layout
(`offsetWidth`) between two writes, which the guidelines flag in a render. It is deliberate and not in a render: one
idle callback on the title, the HUD hidden before and after, nothing painted. `app.ts frameRun`'s HUD: pass (the HUD's
own entrance, its layer's replay, is the existing code's).

## For the main lane

1. **The HUD's coming up moved to the run's first picture** (item 2), with the HUD laid out once on the title. Every
   start's first picture is one frame (17 ms) later than before. *Recommend:* take it; the click's frame meets the bar
   and the HUD is never seen unwritten.
2. **The sound's device opened as the boot's compile ends, under the veil** (item 3). The base's held frame of 83 to 583 ms
   as a first visit's title comes into sight is gone, and the veil's time is unchanged; at the queue's head or on the
   veil's turn the device's opening cost three to ten times as much and the veil held half a second longer.
   *Recommend:* take it.
3. **The run's first picture** (item 5) is written up, not built: 33 to 150 ms on every tier. *Recommend:* Round 12, a
   lane of its own, starting with the scene drawn out of sight into its target on the chain's last frame (High and
   Ultra), measured against a blind pair of the first pictures.
4. **The results' first half second** (still short): the card's making on its timer (43 to 69 ms) and a frame of 100 to
   217 ms with no script in it, with the stickers or without. *Recommend:* clear4 or Round 12 traces it (a DevTools
   trace of the results' first second shows what the page does in that frame).
5. **The browser slot's take can remove a live hold.** `browser-slot.sh` and `slot-take.sh` read the holder's time with
   `since=$(cut ... || echo 0)`: if that `cut` is killed (a stopped background task), `since` is 0, the hold reads as
   four hours old, and the slot directory is removed under the lane holding it. A hold went this way here at 08:31, most
   likely so: stopping my waiting build (its take loop was polling) removed clear4's hold while its capture ran with its
   browser open, and no lane's give was written; my build then took the slot (it never
   ran beside the browser; I stopped it and built once clear4's capture was over). *Recommend:* treat an unread time as
   not stale (`[ -n "$since" ] || continue`), in both scripts.
6. **The first press's own frame** (still short): the Core built in the gesture (44 ms) and `startRun` in one frame,
   67 ms. *Recommend:* Round 12, the sound's owner builds the Core's graph before the gesture with its sources not
   started, and starts them in the gesture (the warnings were for sources started in a held context); or, smaller, a
   press that built the Core starts the run a frame later (`ride`'s `startNext` one step on), a frame of latency on a
   visit's first press only.
7. **A browser the slot does not see.** From 10:09 to 10:25 on 4 December a headless Chrome from outside Ghost Sled
   (`node scripts/retest.mjs` with three .webm files, not this repo's) was open: beside `a11`'s browser for its last
   two minutes and clear5's after. No lane opened it; the slot only counts lanes. *Recommend:* tell the owner, and have
   lanes check for any open playwright browser (a `playwright_chromiumdev_profile` Chrome) before a take, as this
   lane's suite script did before the heavy slot.
