You are the `teach0` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is milestone 0's T0: **find out exactly what a new player learns in their first six
runs, and design the teaching map that makes the lantern, the ward, the combo and the charm gate clear while riding.**
Milestone 1 (T1 to T5) builds from your map, so make it concrete enough to build.

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-teach0` on branch
`r11-teach0`. Read `notes/r11-lanes.md` in your worktree first; its rules hold (one browser on the machine through the
slot, shared with two other lanes, so batch; CRLF; the trailer; no edits to DECISIONS, README or ART; output under
`C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/teach0/`; your port 4910). Then read the brief
`prompts/round-11-learn-by-riding.md` (all; section 1 "What a new player is taught", section 2 "Learn it by riding",
section 4 T0 and T1 to T5 closely), DECISIONS 413, 420, 421 and 425, `notes/r10-first.md`, `notes/r10-hud.md` and
`notes/r10-sketch.md`, ART.md 10, and the code that teaches today: `src/game/hints.ts`, `src/ui/hint.ts`,
`src/ui/deck/hint.ts`, `src/ui/hud.ts` (the lantern, the combo, the callout line, the card slot), `src/game/reached.ts`,
and in the sim what lights the lantern (`src/sim/sim.ts` `charge` and its callers), the dash, the ward and
`src/sim/scoring.ts`.

## The items

1. **Today's teaching, as a player meets it.** Capture runs 1 to 6 of a fresh save at 907x510, once by keys and once
   by touch (800x450 touch config), on the dev server: frames every second or two plus every lesson, callout, card and
   HUD change with its time and words (a capture like round 10's first lane's; reuse its scripts where they fit). Ride
   as a new player would: the pilot or real input that steers, crouches, jumps, boosts once a lantern is lit, crashes now
   and then (a ward must happen at least once), and takes a charm gate.
2. **The mechanic table.** For each mechanic (steer, crouch, jump, the lantern and what fills it, the boost, the ward,
   the combo and what it pays, the perfect landing, the charm gate, drafting, the race pill's gap, set pieces): where it
   is first usable, where it is first taught, where its purpose is first said (if ever), and what the HUD shows of it.
   From the captures and the code; say which.
3. **Today's score.** Write section 2's question sheet as a fixed file (`notes/r11-sheet.md`: the questions, and the
   right answers kept apart from what a critic sees). A fresh new-player critic (opus, extra effort, given only the
   captures' frames and words, nothing about the game's code or your views) answers it for keys and for touch. That is
   the baseline the round must beat.
4. **The teaching map.** Propose, run by run and moment by moment, what is taught, where and how, in the ride and on
   the HUD: the lantern's fill made visible (sparks and charge flying to it), its lit state and the boost tip in the
   player's own key on the first lit lantern, the first ward said plainly, the combo's charge and its banked worth, the
   first charm gate, drafting, and a slot for the new mechanic. One lesson at a time, four words or fewer, never in a set
   piece's busiest second or with a rider within 10 m. Include a "How to ride" reference sheet's contents. Say what
   moves from round 10's teaching and why.
5. **Prototypes, judged blind.** Sketch the lantern's states (filling, a cell lit, ready, spent on a boost, spent on a
   ward), the combo's charge and its bank, and two first-time tips, as pages under `prototypes/r11/` over captured
   frames, at 907x510 and on a phone. A fresh critic judges blind pairs against today's frames (the new picked in at
   least 2 of 3 is section 2's bar), and a fresh new-player critic answers the sheet from a storyboard of the map. Fix
   and judge again until the map scores 9 of 10 on the sheet or you can say what stands in the way.
6. **Argue past the brief where it helps.** The owner has handed the calls to the main lane (DECISIONS 433). If the
   four-thing HUD, the 12-term budget, the run order of lessons or the combo's lack of an in-run payoff stands in the way
   of a player understanding, say so with evidence and a recommendation.

## Deliver

Commits on `r11-teach0`; `notes/r11-teach0.md` with the captures' timeline, the mechanic table, the sheet and today's
scores, the teaching map with each moment's trigger and words (deck-ready, in round 10's voice), the prototypes and
their blind results, and what the main lane must decide with your recommendation. Keep frames under
`shots/r11/teach0/`. Stop your server and close your browser at the end. Your final message: today's sheet scores, the
teaching map in brief, the prototypes' blind results, and your recommendations.
