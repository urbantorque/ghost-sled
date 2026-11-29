You are the `first` lane of round 10 of Ghost Sled. Your job is milestone 3's D1 and the first results: **a new player
steers, crouches and jumps within 20 s without reading, and a first finish sends them back down the hill.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-first` on branch
`r10-first`, port 4930. Read `notes/r10-lanes.md` first (its build-lane rules hold), then DECISIONS 409 to 413, then
`notes/r10-sketch.md` (the first minute and the first results: the design you build), the pages
`prototypes/r10/first-minute/` and `prototypes/r10/results/` (serve the worktree, open `/prototypes/r10/index.html`),
`notes/r10-play.md` 4 and 5 (today's teaching and results, measured), and `notes/r10-words.md` 1 to 3 (the word list,
the voice, the sample). Then the brief `prompts/round-10-ready-for-crazygames.md` sections 2 ("Clear", "Plain"), 4 (D1,
W2's results and hints) and 6.

## Yours

- **The teaching** (`src/game/hints.ts`, `src/ui/hint.ts`, `src/ui/touch.ts`'s lesson drawing): steer at the gate,
  "Hold to crouch" on the first straight, "Release to jump" a second before the drop, one prompt at a time, three
  words or fewer, keyboard, touch and pad glyphs, skippable (the Control Hints switch) and never blocking. Run 2 teaches
  the lantern and boost; run 3 perfect landings; then one lesson a run, from the word list. A lesson never repeats in a
  burst (the stomp lesson shows six times in 6 s today). Keycaps print the player's own layout where the browser says
  it (`navigator.keyboard.getLayoutMap()`), so AZERTY reads Q and D.
- **Run 1's words.** The charm arch stays but is not named on run 1. Nothing on run 1 names a system the word list
  holds back (DECISIONS 413).
- **The first results** (`src/ui/sequence.ts`, `src/game/goals.ts`, `src/ui/results.ts`): one button, Run Again, with
  the next goal under it ("2 more ghosts open Frostfang"); the card names the next mountain and the ghosts passed, and
  the gifts; Home and Details quiet. The primary's rule changes so a new player's first finishes never lead to the
  Daily (it is offered from run 3). The same screen grows as systems arrive (the sketch's run 5 and run 50).
- **Details** (`src/ui/results.ts` or wherever Details is drawn): "What it paid" becomes a sum and one line. The
  screen-reader line's double full stop, "You took 48.4 s from Old Wren", and the other faults `notes/r10-words.md` 7
  lists for these screens.
- **The level from 1.** A fresh save reads level 1, so a first finish says level 2. Display only: the save's rank is
  unchanged.
- **Your deck files:** `src/ui/deck/hint.ts`, `results.ts`, `details.ts`. Move these screens' strings into them as you
  rewrite them.

Not yours: the ad offers' rules (the cg lane changes when they show; leave their buttons' wiring in place), the HUD
and the in-run cards (the hud lane), other screens' words (the deck lane), anything under `src/sim` or `src/bot`.

## Prove it

Shoot a first visit to the fifth finish at 907x510, 800x450 (touch) and 1280x720, and the phone, with
`scripts/playtest/r10-play.sh` (and `r10-play-bars.mjs` for the teaching and first results bars). The bar: steer, crouch
and jump done within 20 s by a player who does what each prompt says; the first finish's one button is Run Again; its
cards name only what run 1 showed. Then a fresh critic (opus, extra effort) reads your frames as a new 12-year-old
player: what does each screen mean, and what would they do next. Fix the worst, then again. Round 9's screen bars and
tests hold.

## Deliver

Commits on `r10-first`; `notes/r10-first.md` (what changed, the bars before and after, the critic's scores, every hunk
in a shared file); your final message with the bars and what is still short.
