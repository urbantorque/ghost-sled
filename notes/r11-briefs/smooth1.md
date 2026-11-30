You are the `smooth1` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is milestone 2's P1 and P4, as DECISIONS 435 orders them: **no long frame when a
run starts, a first run as smooth as a later one, a faster first load, and no second veil after a switch.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-smooth1` on branch
`r11-smooth1`, cut from `round-11`. Read `notes/r11-lanes.md` first (all of it, the build lanes' section above all; one
browser on the machine through the slot, shared, so batch; take both slots for a timing probe; the heavy slot for
builds; CRLF; the trailer; output under `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/smooth1/`; your port
4920). Then DECISIONS 430, 434 and 435, `notes/r11-perf.md` (all; its sections 3, 4, 5 and the ranked fixes are your
spec), the brief `prompts/round-11-learn-by-riding.md` (section 2 "Smooth everywhere", section 4 P1 and P4),
`src/game/quality.ts`, `src/render/world.ts`, `src/render/terrain.ts`, the boot and `startRun` paths in
`src/game/app.ts`, `src/ui/portraits.ts` and the title's travel veil.

## What you own

`src/game/quality.ts`, `src/render/terrain.ts`, `src/render/materials.ts` (the snow), `src/ui/portraits.ts`, the
particles' spray emitter, `src/game/later.ts`, and the warm, prime and `beginRun` parts of `src/render/world.ts`. Shared
(your own lines only): `app.ts` (startRun, ride, the switch, the Daily's wait), `world.ts`'s other parts, `ui.ts`,
`title.ts`'s travel. Words (the Daily's wait) go in the deck's own screen file. The course1 lane changes set-piece props
in `verbworld.ts`, `momentkit.ts` and the pieces files, and the mech1 lane adds the lamplit line's render in a new file:
keep out of those.

## The items, in perf0's order

1. **The run's start built before Ride:** the ground primed, the start's landmark and the ghosts' bodies made, the HUD
   built hidden, `startRun` split, so the run's first frame is under 100 ms on every tier, in every mode, every Long
   Night leg and every Run Again (perf0 4b: 183 ms Medium, 250 High, 100 Low today).
2. **The scaler judged on the GPU's own time** (a timer query where the browser has one, its frame time where not),
   never locked after one try, and no tier step in the first 10 s after a switch. High's first run: at least 58 fps in
   its first 10 s and 59.5 after, ridden 2 s after the title (perf0 3f and 3g).
3. **The sled portraits made when the garage first opens,** not on the title.
4. **A cold first visit draws Low's snow first** and swaps the full snow in when it is compiled, with no visible pop
   (a blind pair): Ride within 8 s cold on this laptop (9.5 to 11.5 today).
5. **Ride at 4x within 2 s:** the run's chunks asked for as the first frame lands, the rider's and ghosts' geometry
   cached.
6. **No second veil after a switch** (the Old Run's step to Low on the title; teach0's 15.8 s frozen picture on the
   Old Run after a Daily).
7. **A tier's programs freed when it is left** (109 to 213 and kept).
8. **The bot pools never beside a run,** and the Daily's Ride saying it is making rivals while it waits.
9. **The spray by the second,** the same at 60, 144 and 165 Hz.
10. **A GPU warm-up draw behind the veil,** if 2 leaves the first seconds short.

Measure each against `round-11`'s base with `scripts/playtest/r10-smooth.sh` (its `look` option holds the title before
Ride), both builds interleaved, holding both slots for the timing runs. Indicative figures; the main lane's sitting
takes the round's. Blind pairs for anything a player could see.

## Deliver

Commits on `r11-smooth1` (green at each; the full suite in the heavy slot before your last); `notes/r11-smooth1.md` with
each fix's before and after, every hunk in a shared file, the blind pairs, and what is still short. Stop your server and
close your browser at the end. Your final message: each item's figure before and after, what is still short, and what
the main lane must decide.
