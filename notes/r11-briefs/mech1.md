You are the `mech1` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is milestone 3, N1 to N4: **build the lamplit line and the ghosts' gift into the
game, as DECISIONS 435 has them, from mech0's prototype: the sim opened by the record's bit, the look and sound, the
words, the balance.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-mech1` on branch
`r11-mech1`, cut from `round-11`. Read `notes/r11-lanes.md` first (all of it, the build lanes' section above all; the
heavy slot for lab sweeps and suites; one browser on the machine through the slot, shared, so batch; CRLF; the trailer;
output under `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/mech1/`; your port 4930). Then DECISIONS 434 and
435, `notes/r11-mech0.md` (all; sections 1, 3, 6 and 7 are your spec), the storyboards in `prototypes/r11/mech/` and
the critics' verdicts in `shots/r11/mech0/critic/`, the brief `prompts/round-11-learn-by-riding.md` (section 2 "A
little more depth", 3's sim rule, 4 N1 to N4), and the code mech0 touched (`src/sim/mech.ts`, the hooks in `sim.ts`,
`src/sim/rivals.ts`, `replay.ts`, `src/game/ghosts.ts`, `race.ts`).

## What you own

`src/sim/mech.ts`, `src/sim/sim.ts`'s mech hooks, `src/sim/rivals.ts` (the steal becomes the gift), `src/sim/replay.ts`
(the record bit), the lab scripts under `scripts/r11/`, a new render file for the line's lamps and its broken state, the
ghost's light brightening in gift range (the ghosts' render; say which file), the sounds of both (a hunk in the audio
you name; the course1 lane owns `sfx.ts`'s set-piece cues, so add yours beside them), and a new deck file
`src/ui/deck/mech.ts` for every word of both. Shared (your own lines only): `director.ts` and `beats.ts` (the line's
card and callouts through the existing card slot and callout line), `app.ts` (turning the rules on), `world.ts` (one
hook for your render file). The teach1 lane owns `hud.ts` and the first-time tips: its tip system has slots keyed on
your sim events `{ type: 'mech', what: 'lamp' | 'lineOut' | 'lineLit' | 'gift', n, gain }`; keep those names, and
write the tips' words in `deck/mech.ts` for teach1 to read.

## The items

1. **N1 The sim, opened once (435).** Remove the moths and the combo payoff from the prototype. The line and the gift
   are on in every run that carries the record's bit 28; the format byte is 4 when it is set; round 10's records and
   pools replay exactly (`tests/five.test.ts` holds, and a test replays an old record against the new code). The line
   arrives on run 6, the gift from run 1 as the steal's visible replacement. Tests: the same Daily seed gives every
   player the same lines; a replay with the line replays it; the three newer mountains get lines laid from their own
   ground (the Old Run's glaze, Gullhaven's gully lips, Gablefall's roofs).
2. **N2 The look, sound and HUD.** The five lamps and the dark gap in Ghost Sled's colours (marigold is the lantern's),
   readable at 35 m/s at 800x450; a lamp taken, a line broken ("Bumped: line dark", named), a line lit (a whole lantern
   lighting at once, its own sound). The gift: the ghost's light brightening as you come in range, a soft chime as it
   lights your lantern. Through the existing card slot and callout line: "Clean, no boost" on the line's card, the
   card off the gap, one callout at a time. No new draw per frame on Low beyond the line's own (measure it).
3. **N3 Balance.** mech0's lab against the depth bars on all eight with the final numbers (only hard hits break a line;
   the line worth its detour), and a fresh critic watching captures of real runs with and without them.
4. **N4 Words and teaching.** Every word in `deck/mech.ts` in round 10's voice; the tips' words for teach1's slots; the
   names joining the word list (the lamplit line counts, 435).

## Deliver

Commits on `r11-mech1` (green at each; the full suite in the heavy slot before your last); `notes/r11-mech1.md` with
what you built, each hunk in a shared file, the lab's final tables, the critic's verdict, ART.md text for the line and
the gift, and what is still short. Stop your server and close your browser at the end. Your final message: what a
player now meets, the lab's figures, the critic's verdict, and what the main lane must decide.
