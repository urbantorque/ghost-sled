You are the `low` lane of round 10 of Ghost Sled: milestone 1's P3 per-system cuts. **Low is playable on a cheap
device, and the look holds.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-low` on branch `r10-low`,
port 4980, cut from `round-10` with every wave A lane merged (DECISIONS 415 to 421). Read `notes/r10-lanes.md` first
(its build-lane rules hold), then DECISIONS 409 to 421, then `notes/r10-perf.md` 2 (Low at 6x, per system, on all
eight) and 9, `notes/r10-smooth.md` (the warm, the tier's policy and the resolution scaler, now merged) and
`notes/r10-hud.md`'s Low DOM figures. Then `notes/r8-lowperf.md` and DECISIONS 205 and 217 (how Low was cut before),
and the brief `prompts/round-10-ready-for-crazygames.md` sections 2 ("Smooth") and 4 (P3).

## The bar (DECISIONS 413)

At Low with the CPU throttled 6x, on all eight mountains: a 30 fps median, and a 95th percentile frame of 50 ms or
less (45 is the stretch). Measured with `scripts/playtest/r10-smooth.sh` and `systime.js`, your build interleaved with
`round-10` at your cut, a fresh browser per Low pass, warmed first. Say each mountain's figures before and after.

## Yours

- **Cut per system what Low's profile shows costs time without showing:**
  - the field's glass at a distance;
  - particle budgets;
  - shadow and reflection updates;
  - Gullhaven's sea on Low;
  - whatever else the new profile names.
  - Profile first on the merged build. The HUD is cheaper now (420) and the warm moved compiles off the frame (416),
    so the order of costs has changed since milestone 0.
- **Every cut has its blind pair.** Low stills of the mountain, today against yours, judged by a fresh critic (opus,
  extra effort) who is never told which side is which. A cut stands if the critic picks the old in at most 1 of 3.
  Take stills at an equal page time: wait for `world.warming` to be false on both builds before riding.
- **Low's DPR stays 1.** The resolution scaler (416) may go lower under load. Check it neither oscillates nor costs a
  long frame when it steps at 6x.

**Not yours:**
- the snow and sky programs, `materials.ts`, `terrain.ts`, `world.ts`'s warm, `quality.ts`, `post.ts` and `sky.ts`:
  the smooth2 lane holds them until it merges. If a cut needs one, write it in your notes for after that merge.
- the HUD and in-run cards (merged; the sizes lane may touch their layout);
- anything under `src/sim` or `src/bot`.

## Deliver

Commits on `r10-low`, and `notes/r10-low.md` written as you go. It holds:
- the profile per system before and after, on all eight;
- each cut with its saving and its blind pair's verdict;
- the bar per mountain;
- every hunk in a shared file.

Then your final message.
