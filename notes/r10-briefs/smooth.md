You are the `smooth` lane of round 10 of Ghost Sled. Your job is milestone 1's P1 and P4, and the auto tier from P3:
**a player never feels the game catch.** No frame over 100 ms in a run, first run included, and none on a mountain
switch, title included.

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-smooth` on branch
`r10-smooth`, port 4910. Read `notes/r10-lanes.md` first (its build-lane rules hold), then DECISIONS 409 to 413, then
`notes/r10-perf.md` all of it: it names every cause, with traces in the main checkout's `shots/r10/perf/`. Then the
brief `prompts/round-10-ready-for-crazygames.md` sections 2 ("Smooth"), 3 and 4 (P1, P3, P4).

## Yours

- **The new mountains' terrain shader.** `makeSnowMaterial`'s `TRACK` and `STREET` variants (`src/render/materials.ts`)
  take 5.6 to 6.1 s to link on ANGLE/D3D11. Find which instructions make D3D's compiler slow (loops, dynamic indexing,
  branches over textures, large unrolled noise) and make the program cheap to compile with the look held. Then a blind
  pair of each mountain's High stills (`scripts/playtest/stills.sh`).
- **Compile before the run.** Each mountain's programs compile before its run, with `renderer.compileAsync` (and
  `KHR_parallel_shader_compile`) behind the title's travel veil, so neither the title nor the run freezes on a switch.
  The run's first frame (0.6 to 0.8 s today) and its first-use programs (50 to 150 ms each) move behind the veil too.
- **The auto tier** (`src/game/quality.ts`, `world.setQuality`, `prewarm`): never change tier during a run; step down
  within seconds on a slow device, on the title or between runs; never step up by itself on an integrated GPU (step up
  only between runs, if at all). A tier change between runs compiles behind the veil. DPR stays capped by tier (Low 1,
  Medium 1.5, High and Ultra 2). Add a resolution scaler on every tier that holds a frame-time target by changing the
  drawing buffer's scale, never by recompiling. Fix the WebGL warnings seen after a tier change on the title.
- **Garbage and leaks.** Geometries grow from 120 to 194 over 20 runs and are never freed: name them and free them.
  Pool what is made each frame in the run. Move album frames, sticker captures and clip buffers off the frame (to the
  results or idle time) if they cost a frame.
- **144 and 165 Hz.** The lens's speed blur and the weather's gust ease step per frame: make them per second. The trail
  ribbons' ease is the hud lane's (it owns `trails.ts`). Check the 100 ms frame cap against the music.
- **Resume cleanly.** Tab switches and ad pauses resume with no hitch and no clock jump.

Not yours: the sound engine's start and every `import()` seam (the load lane), the HUD, camera and trails (the hud
lane), Low's per-system cuts (wave B's low lane), anything under `src/ui` apart from wiring.

## Prove it

`scripts/playtest/r10-smooth.sh` on your release build beside the round's base build (`round-10` at its tip when you
were cut), interleaved, the switch bar extended to the title (frames over 100 ms from the click on a mountain to its
run's 10th second). Report the bars for the first ride at the picked tier and each forced tier, desk and phone, every
switch, and 20 runs' memory. Frame rates from a lane are indicative; say what you measured on which build. Hold the
heavy slot for a sitting.

## Deliver

Commits on `r10-smooth`; `notes/r10-smooth.md` (each cause, the fix, the figure before and after, each blind pair's
verdict, every hunk in a shared file); your final message with the bars before and after and what is still short.
