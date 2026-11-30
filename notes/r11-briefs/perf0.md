You are the `perf0` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is milestone 0's P0: **find where the frames go in every mode and at every
setting, name the cause of every frame over 50 ms, and pin down the gaps round 10 left open.** Milestone 2 (P1 to P5)
builds from your notes, so name causes precisely enough that a fix can be aimed at each.

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-perf0` on branch
`r11-perf0`. Read `notes/r11-lanes.md` in your worktree first; its rules hold (one browser on the machine through the
slot, shared with two other lanes, so batch; the heavy slot for builds and long probes; CRLF; the trailer; no edits to
DECISIONS, README or ART; output under `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf0/`; your port 4920).
Then read the brief `prompts/round-11-learn-by-riding.md` (all; section 1 "Performance", section 2 "Smooth
everywhere", section 4 P0 and P1 to P5 closely), DECISIONS 416, 424, 426, 427, 428 and 430, `notes/r10-perf.md`,
`notes/r10-smooth.md`, `notes/r10-smooth2.md`, `notes/r10-low.md`, and the headers of `scripts/playtest/r10-smooth.sh`,
`r10-smooth.js` and `r10-smooth-bars.mjs`. Read `src/game/quality.ts` (the tiers, the auto tier, the resolution
scaler), `src/game/later.ts`, `src/render/world.ts` (the warm and the preheat) and `App.beginRun`'s path before you
profile. The round 10 sitting's raw output is in the main checkout's `shots/r10/main/sit/` (`look/` and `hold/` are the
High gap's checks).

Always on the release build (`npx vite build --outDir dist/r11-perf0 --emptyOutDir` in the heavy slot, then `vite
preview` on 4920). A build with hidden source maps is fine for attribution; say which build each figure is from.

## The items

1. **The matrix.** Extend `r10-smooth.js` (or add a sibling) so it can reach every mode on the release build: the Daily,
   a Cup leg, the weekly Trial, a Long Night leg after the first (the carry), a duel and a legend of The Twelve, each of
   the 21 set-piece verbs at its busiest second, a mirrored course, the chaos moods (a blizzard above all), photo mode,
   the highlight reel, the results with their fireworks, and the garage scene. A save set by the probe stands in for the
   dev fixtures (they don't load in a release build). Run each at the tier the game picks, desk and phone, and the
   heaviest at each forced tier. A table: frames over 100, 50 and 33 ms, p95, fps, the longest frame and its cause.
2. **Every frame over 50 ms, with its cause.** A devtools trace and Long Animation Frames for the worst of the matrix:
   shader compile, texture or buffer upload, garbage collection, script (module and function), audio, layout and style,
   or the GPU. Causes ranked by time lost, with where in the run each fell.
3. **High's first-run gap** (DECISIONS 430): 55.7 to 58.1 fps on a run ridden 2 s after the title against 58.3 to 58.9
   after a 20 s look, slow frames single missed vsyncs with no script over 50 ms. Not the idle queue (a hold measured
   nothing). Find it: a GPU trace (`chrome://tracing`-style categories through CDP, the GPU process's busy time), the
   scaler's log (it steps to 0.85 about 4 s into every High run and back 3 s later: try it held at 1 by a debug switch),
   the warm's and preheat's background compiles, GC, the audio thread. Say what it is, with the figure that proves it.
4. **The run's first frame** (100 to 167 ms on every tier, no compile in it): a trace of `beginRun` and the first
   render, what each part costs, and what could be built behind the veil or Ride's moment instead.
5. **The first load at 4x and cold.** Ride works 2.5 s after the load at 4x (bar 2 s); a cold first visit rides at
   about 9 s, and a fresh browser stood under the veil at 15 s. Where the time goes now, and what would cut it.
6. **Low and Ultra.** Why Low's 6x figures vary pass to pass (5 of 8, then 8 of 8): its own work by Long Animation
   Frames against the frame. Ultra 56 to 60: what costs it, and whether the auto tier ever picks it where it can't hold.
   The snow spray's per-frame cap at 144 Hz.
7. **Memory over forty runs** across modes (a switch, a Daily, a Long Night leg): the heap, the GPU objects, the DOM,
   and allocations in a run's frame (a sampling heap profile): what a pool could hold.
8. **Check section 1 "Performance" line by line:** right, wrong, missed, with the figure for each. Propose section 2's
   perf targets as you would set them, and argue for any change.

## Deliver

Commits on `r11-perf0`; `notes/r11-perf.md` with the matrix, the causes ranked, the High gap's cause, the first frame's
parts, the first load's, Low's variance and Ultra, memory, the line-by-line check, the targets you'd set, and a ranked
list of fixes for milestone 2 with each one's expected gain. Write the matrix into your notes as soon as it exists.
Keep traces under `shots/r11/perf0/` (keep the ones you cite). Frame rates are indicative (other lanes share the
machine); the main lane's quiet sitting takes the round's figures. Stop your server and close your browser at the end.
Your final message: the causes ranked, the High gap's cause, the fixes ranked by gain, and what the main lane must
decide.
