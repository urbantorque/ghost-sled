You are the `smooth2` lane of round 10 of Ghost Sled: the smooth lane's next job, from where it stopped. **A
first visit rides within 10 s of navigation, with a cold program cache, and the look held.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-smooth2` on branch
`r10-smooth2`, port 4910, cut from `round-10` at its tip, which now holds the load and smooth lanes merged
(DECISIONS 415 and 416). Read `notes/r10-lanes.md` again (its build-lane rules hold), DECISIONS 415 to 417, and your
own `notes/r10-smooth.md` (now on `round-10`). The load lane's `notes/r10-load.md` says what moved out of the first
script and when the idle queue brings it.

## The bar (DECISIONS 417)

- On a cold program cache (a fresh headless browser and a fresh GPU cache; say how you make one), on this laptop as
  quiet as you can get it: the title shows its picture and Ride rides within 10 s of navigation, and a switch to the
  Old Run or Gablefall waits at most 5 s behind its veil.
- Every still matches today's in a blind pair: a fresh critic (opus, extra effort) picks the old in at most 1 of 3.
  Take the stills at an equal page time (stills.js waits for `world.warming` to be false on both builds before it rides).
- Round 10's frame bars hold: no frame over 100 ms in a run or a switch, and the tier never changes mid-run.
- If 10 s cannot be met, say what you reached, what stood in the way, and what the next step would cost.

## Leads from your own lab (try the cheap ones first, in the lab, before building)

- Does `#pragma optimize(off)` in a GLSL source reach ANGLE's D3D compile as `D3DCOMPILE_SKIP_OPTIMIZATION`? Offline,
  skipping the optimiser took STREET's snow from 13 to 2.4 s. If it does, time the GPU cost of the bigger bytecode in a
  run: the driver's own compiler may win most of it back.
- A quick program first. Draw the title (and a run that starts early) with a cheap snow program, either unoptimised or
  Low's (2.5 times quicker), and swap in the full program once it is ready. The GPU process is one queue, so the run's
  own programs go ahead of the full snow in it. A swap must not show. Prove that with a pair across the swap.
- Start the snow's compile first, the moment the renderer exists, so it overlaps the main script's evaluation and the
  world's construction.
- A snow program per mountain, with what that mountain never draws compiled out (the other rock kinds, the aurora off
  Frostfang, the lake and the pond where there are none), after an audit of what every mood and hour may switch on.
  This saves 20 to 30% offline. Each program then wants compiling on idle before a switch, without holding up a Ride.
- The sky (`CLOUD_Q SEA_Q`, 2.6 s, and its `SEA_Q` variant, 1.5 s) is next after the snow.

## Also yours

- **The "glGetProgramiv: Program object expected" warning** after a tier change and after a props rebuild. You
  suspect a program deleted while its parallel compile is in flight. If so, defer the dispose until its
  `COMPLETION_STATUS_KHR` is true. The console stays clean through a tier change, a mood change and twenty runs.
- **The scaler beside the base.** Run desk High and phone Medium forced, interleaved with the base build, in one
  sitting. Find out whether a scale step costs a long frame (the buffer and the passes' targets are reallocated) and
  whether the scaler oscillates under load. Fix what you find.
- **A hook for the title's wait:** something the UI can read (warming, and how far through). The words and their
  place are the main lane's, at the deck lane's merge. Do not edit `title.ts`'s words: the deck lane is rewriting them.

Not yours: anything the four running lanes own (first: the teaching and results; hud: HUD, camera, trails, labels,
ghosts; deck: every screen's words; cg: platform, ads, `engine.ts`'s unlock), and Low's per-system cuts (wave B).

## Deliver

Commits on `r10-smooth2`, with `notes/r10-smooth2.md` written as you go: each lead tried, with its figure; what was
built; the bars, cold and warm, against `round-10` at your cut; each blind pair's verdict; every hunk in a shared file.
Then your final message.
