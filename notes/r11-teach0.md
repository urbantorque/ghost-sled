# Round 11, teach0 (T0): what a new player learns, and the teaching map

Status: in progress. Written as the lane goes; the latest section is the most recent work.

Milestone 0 changes nothing a player sees. This lane adds capture scripts under `scripts/playtest/` (`r11-teach-*`),
prototype pages under `prototypes/r11/` (the game never imports from there) and these notes. Nothing under `src/` or
`tests/` changes, so a release built from this branch is the round's base byte for byte.

## 1. Where everything is

- **The sheet:** `notes/r11-sheet.md` (the questions a critic sees; the answers and the marking kept apart).
- **The capture:** `scripts/playtest/r11-teach-capture.sh <name> keys touch` (the slot, polled every half second; one
  headless browser; the dev server on 4910) runs `r11-teach-capture.js`: runs 1 to 6 of a fresh save, on one save, no
  reload between runs. Raw JSON and frames in the main checkout's `shots/r11/teach0/<name>/`.
- **The board:** `node scripts/playtest/r11-teach-board.mjs <capture.json> <frames dir> <out dir>` turns a capture into
  what a critic reads: frames in order and `words.md`, the words on screen run by run with their times.
- **The bot probe:** `npx tsx scripts/playtest/r11-teach-botskill.ts` (headless, no browser): how a new player's
  lantern lights and wards on Pinecrest's first run.

## 2. How a new player was ridden (the pilot)

A capture must ride as a new player does: steer, crouch, jump, boost once a lantern is lit, fall now and then, and ride
through a charm arch. Round 10's capture held a pinned rider on the safe line (it never fell, never flew, never took a
light off the line) and reloaded the page after run 1, which emptied the save, so its runs 2 to 5 were a second first
run each time (notes/r10-first.md 7).

This capture sets the game's own human model (`src/bot/bot.ts`, the model the ghost pools were ridden by) on the run
as its input source, at a new player's skill (0.15 on runs 1 and 2, 0.2 on 3 and 4, 0.25 on 5 and 6), with what a new
player has not been told held back:

- **Steer:** on run 1 nothing until the steer lesson has been up a second; then a real arrow key (or a real drag on
  the left of a touch screen) and the bot steers.
- **The button:** never pressed until the crouch lesson shows; held 0.7 s after "Hold to crouch" shows and kept held
  (a crouch is faster) until "Release to jump", let go 0.35 s after that shows.
- **The boost:** never pressed until the boost lesson shows; then a real E (or a real tap on the lantern's button)
  0.8 s after it shows. After that the bot spends lanterns as its temperament says (it keeps some as wards).
- **Everything else** (lines, falls, tricks, which arch) is the bot's. The game's own input is still sampled, so a
  real key or touch counts as the game reads it. Ride and Run Again are clicked (keys) or tapped (touch).

What the pilot is not: a person. It does not read. It reacts to a lesson by the lesson's kind, not its words, so the
captures say what the game shows and when, not whether the words are understood: that is the critic's sheet (section
5).

## 3. A new player's lantern on run 1 (the bot probe, headless)

`r11-teach-botskill.ts`: the bot at skills 0.1, 0.2 and 0.3, four seeds each, on Pinecrest's first run (the first
run's own config), never boosting (a player not yet taught E).

| What | When, run 1 (seconds of riding) |
| --- | --- |
| The first charm gate | 5.2 to 5.7 s (then about 50 s and about 100 s) |
| The first combo banked | 7.8 to 17.2 s (9 to 15 banked a run) |
| The first lantern cell lit | 13.4 to 29.5 s (most 23 to 27 s) |
| The first ward | 16.8 to 118 s; 1 to 4 wards a run, in all 12 rides |
| A run's end | 137 to 163 s |

- Every one of the twelve rides lit all three cells and wasted charge at the cap (300) for part of the run.
- Lights and style fill it about half and half (lights 100 to 342, skill 135 to 306 of the charge taken).
- So a new player meets the lantern's whole story on run 1: it fills from the first seconds, it lights about 25 s in,
  and it saves them from a fall at least once. Today run 1 keeps the lantern off the HUD (DECISIONS 413, 420), and the
  boost waits for run 2.

## 4. Today's teaching, as a player meets it

(Being written: the captures of runs 1 to 6 by keys and by touch.)

### An incident

The first keys capture lost its runs 4 to 6: the page reloaded at run 3's finish, when this lane created
`prototypes/r11/tsconfig.json` under the running dev server (a tsconfig change makes Vite reload every page), and the
reload brought back the fixture's fresh save. Its frames of runs 1 to 3 are kept (`shots/r11/teach0/cap1/keys/`); the
keys capture was ridden again. The capture now brings the page's log over after every run, so a reload loses at most
the run it happens in, and says so. Lanes sharing a dev server with a capture: no tsconfig or HTML edits while it runs.
