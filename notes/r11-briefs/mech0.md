You are the `mech0` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is milestone 0's N0: **design three candidate mechanics that add depth and fun,
prototype them in the headless lab on the real sim, measure them, and recommend one or two.** Milestone 3 builds the
chosen ones from your notes, so make each design complete: rules, numbers, look, sound, words, teaching, and cost.

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-mech0` on branch
`r11-mech0`. Read `notes/r11-lanes.md` in your worktree first; its rules hold (the heavy slot for lab sweeps; one browser
on the machine through the slot if you need one at all; CRLF; the trailer; no edits to DECISIONS, README or ART; output
under `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/mech0/`; your port 4930). Then read the brief
`prompts/round-11-learn-by-riding.md` (all; section 1 "Depth", section 2 "A little more depth", section 3's sim rule,
section 4 N0 and N1 to N4, section 6 and section 8 items 1 to 5 closely), DECISIONS 433 (the owner has handed the calls
to the main lane: section 8's defaults are starting positions), the round 9 sim opening (DECISIONS 392 to 403 and
`notes/r9-ground.md` section 0), and the code: `src/sim/sim.ts` (the lantern, `charge`, the dash, the ward, the
charms' hooks, `SIM_VERSION`), `src/sim/scoring.ts`, `src/sim/charms.ts`, `src/sim/moments.ts`, `src/sim/course.ts`
and `courseparts.ts`, `src/sim/replay.ts`, `src/sim/prng.ts`, `src/game/race.ts` and `ghosts.ts` (how the field of
ghosts is placed and passed), `src/bot/` (how the pools are ridden), `tests/five.test.ts` and
`scripts/r9/fivedigest.ts`, and the lab: `scripts/playtest/r9-courses.ts`, `r9-courselib.ts` and the pilots it rides.

## The items

1. **Three candidates.** Start from the brief's (spirit pickups with three short powers; a ghost's offering when you
   pass one close; a risk line through hazards that fills a lantern) and replace any you can better. For each:
   - what it does, how you get it, how long it lasts, and how it plays with the lantern, the dash, the ward, the combo
     and the charms (no two systems doing the same job);
   - its balance rule: for a roll, weighted by your place, deterministic by the course seed, the tick and the place, so
     a Daily and a Cup give every player the same and a replay replays;
   - how it meets the field: ghosts are recordings that nothing touches. If a power should act on the rider ahead,
     design it as the recording played differently (held back a moment, deterministically) and say what that costs a
     race's meaning;
   - its look and sound in Ghost Sled's own world (spirits, lanterns, snow; no other game's items, names or looks),
     where it sits on a four-thing HUD, and its words (deck-ready, round 10's voice);
   - how it is taught (a first-time tip) and when it arrives.
2. **Prototype them on the real sim.** In your worktree, behind a `SimConfig` flag that is off by default, with
   placements from a seeded stream of their own so no existing roll moves. With the flag off `tests/five.test.ts` and
   the whole suite stay green: prove it. Ride the lab's pilots and the bot with each on, on all eight mountains.
3. **Measure.** For each candidate against round 10: finish time and its spread across the field, the clumsy pilot's
   finish rate, how often the mid pilot uses it, how often it changes a race's order, whether a clean rider without it
   still beats a sloppy rider with it, how much it moves a Daily's results between pilots, and its cost per tick. Write
   the figures as a table (`scripts/r11/` for the lab scripts, raw output under `shots/r11/mech0/`).
4. **Fun, judged.** You cannot play it, so do the next best: storyboards of each candidate's moment (frames from the
   game with the prototype's effect sketched over them, as pages under `prototypes/r11/mech/`), and a fresh critic who
   plays racers judges them blind against each other and against the game without them: which adds the most fun, which
   reads at speed, which feels like it belongs to this game.
5. **The combo's payoff** (section 8 item 5): measure, in the same lab, what a banked combo paying a part of a lantern
   would do (how often a mid pilot lights a lantern, how it moves the race), so the main lane can call it on evidence.
6. **What opening the sim costs.** `SIM_VERSION` bumps once; the ghost pools are generated again (how long, how
   large); saved bests and ghosts from round 10 stay as the save code keeps old versions (check `save.ts` and
   `challenge.ts`, and say exactly what a player sees); the five's ride digests are captured again once. List each step
   milestone 3 must take.

## Deliver

Commits on `r11-mech0`; `notes/r11-mech0.md` with the three designs in full, the lab's tables, the critic's blind
verdicts, the combo payoff's figures, the sim opening's steps, and your recommendation of one or two with the reasons.
The prototype stays behind its flag; say which files it touched. Your final message: the three candidates in a line
each, the figures that decide between them, your recommendation, and what the main lane must decide.
