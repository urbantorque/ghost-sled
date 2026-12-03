You are the `smooth3` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is wave C's smoothness, after perf2: **no start, switch or set piece holds a
frame a player can feel, on any tier, mode or leg, on a cold visit or a warm one.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-smooth3` on branch
`r11-smooth3`, cut from `round-11` with wave B merged (the main lane names the commit when it starts you). Read
`notes/r11-lanes.md` first (all of it; its machine rules are hard limits: one browser on the machine through the slot,
shared with the clear3 lane, so batch; no heavy job while any browser is open, and a build or a long probe takes the
heavy slot; CRLF, so edit with the Edit tool or node, never `sed -i`; the trailer; output under
`C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/smooth3/`; your port 4922). Then DECISIONS 435 to 438,
`notes/r11-perf2.md` (all of it: sections 1b, 6 and 7 and "What the main lane must decide" are your list, and its probes
`scripts/playtest/r11-perf2-*` and `r11-matrix.js` are yours to reuse), `notes/r11-smooth1.md`, and the memory notes the
lanes' file cites (headless GPU captures, Low's loss can be page work, probe hygiene, the fresh browser's load stall).

## What you own

`src/render/landmarks.ts`'s build path (how a set piece is made, not how it looks), `world.ts`'s warm, prime and
`beginRun`, `src/game/later.ts`, the boot, `app.ts`'s `startRun`, `newNight`, `ride` and the switch (your own lines,
each hunk listed), the sound's core build and the take bank (`src/audio/engine.ts`'s boot, `takes.ts`, the crowd's
cheer recipe), and the rider's shadow on High and Ultra. The clear3 lane owns the words, the results, the HUD and the
teaching: stay off those lines. **The sim is closed** (437). A visual change for speed is measured both ways: the time it
saves and a blind pair.

## The items, worst first

1. **A set piece is never made in one frame.** smooth1's start piece made in a held frame of its own (224 to 235 ms on
   High and Ultra at a Run Again after a moody run), and the same build at once wherever a site comes within three
   chunks unmade (119 to 272 ms on a cold visit's title, 211 to 266 at a carry). Make it one of its steps a frame, in
   frames that draw nothing at a run's start and on the idle path elsewhere (`makeNow` runs them all at once).
2. **A cold first visit's run start** (the run's first picture 100 to 133 ms on both builds: three's first uploads of
   the run's geometry, the programs it links in that frame, its new render targets). Draw the run's scene once, out of
   sight, in the frames between `startRun` and its first picture, so the uploads and links land on frames that draw
   nothing.
3. **The Long Night's start** (Ride's click builds the first leg's course, 83 to 85 ms inside the click, then a 117 to
   133 ms frame, on every tier and the phone). Set the night's first leg when the night is picked on the title, behind
   the switch's veil as a title chip does, so Ride starts on the next frame (438).
4. **The sound's first press** holds a task of 177 to 357 ms on a cold visit that the methods it calls do not
   account for. Profile it (a CPU profile of the press), then build what need not be in the gesture on the first idle
   after it, keeping the first press's sound; and give the crowd's cheer
   take the take bank's plain-function treatment (about 50 MB of garbage as it is made).
5. **The rider's shadow on High and Ultra** (perf2 2b): the rider is drawn again with no lights and takes no cast
   shadow, where Medium's and Low's do. A blind pair of High frames under a tree's or a gate's shadow, lit against
   today's; take the lit one if it is picked, with its frame cost.
6. **Frostfang's collapse on Low** (3 to 24 ms of frame callback at 6x): trace it and cut what is its build or its
   per-frame cost, with the look held (a blind pair if anything shows).

## The proof

On the release build (`vite build` in the heavy slot, then `vite preview`), with perf2's probes: each item's frame
before and after, cold and warm, at 1x and 4x or 6x where perf2 measured it, on High, Ultra, Medium and Low and the
phone config. The bar: no frame over 50 ms at a run's start, a Run Again, a switch, a night's start or a set piece's
approach on any tier at 1x, and the matrix's cells held. Frame rates from a lane are indicative (the quiet sitting's
count); the causes and the frames' contents are yours to settle. The console clean on a cold start in every capture;
a first visit's console with nothing touching the page before the press.

## Deliver

Commits on `r11-smooth3` (green at each: tsc and the tests you touched; the full suite in the heavy slot, with no
browser open, before your last); `notes/r11-smooth3.md` with each item's before and after, each hunk in a shared file or
one another lane owns, the blind pairs, and what is still short. Stop your server and close your browser at the end.
Your final message: each item against its bar, and what the main lane must decide (each with your recommendation).
