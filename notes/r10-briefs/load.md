You are the `load` lane of round 10 of Ghost Sled. Your job is milestone 1's P2 and the sound engine's start: **the
title loads only what the title needs, and a click on Ride starts the run at once.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-load` on branch
`r10-load`, port 4920. Read `notes/r10-lanes.md` first (its build-lane rules hold), then DECISIONS 409 to 413, then
`notes/r10-perf.md` sections 3 (the bundle by module, V8 coverage, the P2 cut plan), 1 (the first click) and 7. Then
the brief `prompts/round-10-ready-for-crazygames.md` sections 2 ("Smooth"), 3 and 4 (P2).

## The bars (DECISIONS 413)

- The JavaScript fetched before the title is 2.5 MB minified or less (3.52 MB today).
- A click on Ride starts the run within 0.25 s at 1x and 1 s at 4x CPU throttle; Ride works within 2 s of load at 4x.
- The first frame is no slower than the round's base build, at 1x and 4x.

## Yours

- **The `import()` seams** from the perf lane's plan: the ghost pools per mountain behind a small index (today loaded
  eagerly twice: `app.ts`'s glob and `twelve.ts`); the sound engine; the sim (loaded during the title, before Ride is
  pressed); the later screens (rooms, books, garage UI, reel, clip, photo mode, jukebox, the dev harness); the older
  mountains' worlds; the director. Each seam starts its load at the right moment (idle after the first frame, or the
  hover of the button that needs it) so nothing waits on a click. Measure each seam's saving and its cost.
- **The sound engine** is built on the first click today (`AudioEngine.create`, 477 ms in the `pointerdown` handler).
  Build it on idle after the title's first frame, so the click only resumes the context. Audio still unlocks in a user
  gesture (the cg lane adds `touchend` and `pointerup` to the unlock; coordinate through notes).
- **The ghost workers.** Defer the Cup's bot pool and its second worker until after the first run.
- **The deck's screen files** (`src/ui/deck/<screen>.ts`) are imported by their screens: keep them on the screen's side
  of a seam.
- **`vite.config.ts`**: chunking only. Keep the build's file count and the release package's caps (`scripts/package.ts`).

Not yours: shader compile and the auto tier (the smooth lane), the inside of any screen, the HUD (the hud lane), the
platform layer (the cg lane). In `app.ts` touch only imports and their call sites, and list every hunk.

## Prove it

The perf lane's tools (`scripts/playtest/r10-bundle.mjs`, `r10-coverage.mjs`, `r10-smooth.sh`'s load mode) on your
release build beside the base build, interleaved, several passes after a warm-up, 1x and 4x, desk and phone. Every
screen still opens: run `scripts/playtest/r9-truth.sh` on a mid-50 fixture and read the console. Hold the heavy slot
for builds and sittings.

## Deliver

Commits on `r10-load`; `notes/r10-load.md` (the chunk table before and after, each seam's saving, the bars before and
after, every hunk in a shared file); your final message with the figures and what is still short.
