# Round 10, the first lane (D1 and the first results)

Status: built and committed; captures and critics in progress (sections 6 and 7 fill in as they run).

## 1. What changed, for a player

- **The first ride teaches three things, one at a time.** "Steer" at the gate (keys: A, left, Steer, right, D; touch
  "Drag to steer" over the left thumb; a pad's stick). "Hold to crouch" on the first straight once the steer lesson has
  gone. "Release to jump" from about a second before a lip while the button is held. Each goes the moment it is done,
  with a check; the jump's check says "Good jump". Nothing else is taught on a first ride: no landing ring, no boost,
  no drift, no slipstream, no spin.
- **Later runs teach one thing each.** Run 2 the boost ("Press to boost", E; touch "Tap to boost" pointing at the
  lantern button), once a lantern is lit, on the snow, out of a set piece. Run 3 the landing ("Tap when landing"), a
  beat before touchdown on a flight of over 1.2 s. From run 4, one new lesson a run in this order: the drift on a bend
  ("Hold and turn"), a spin ("Steer to spin"), a flip ("Hold to flip"), riding behind a ghost ("Ride behind ghosts").
- **No lesson in a burst.** A lesson that went waits 6 s before it may show again; any lesson waits 1.2 s after
  another. Today's stomp cue showed six times in 6 s; now the landing shows at most three times a run, 6 s apart.
- **Keycaps print the player's own layout** where the browser says it (`navigator.keyboard.getLayoutMap()`): on an
  AZERTY keyboard the steer lesson reads Q and D. In an iframe without the keyboard-map permission the defaults stand.
- **Touch draws two thumb rings at fixed places** (landscape 15% and 85% across, 9% up; upright 24% and 76%, 7% up).
  Each wears its word and a soft pool until its zone has been used ("Drag to steer", "Hold to crouch"). A lesson stands
  over its ring with a tail (landscape) or hangs from the screen's edge over its thumb with a line down to the ring
  (upright, its foot at 23% of the height, clear of the thumbs' band).
- **Skippable and never blocking.** Settings' Control Hints switch turns every lesson and ring off. Nothing pauses.
- **The charm arch says nothing on a first ride.** The arches stand and answer with light; the offers line and the
  take line wait for run 2.
- **The first finish sends you back down.** One button, Run Again, its reason the next mountain's ghosts ("Pass 2
  more ghosts to open Frostfang"). The card is the next mountain (its picture and name), the ghosts passed toward it
  as mint pips with their words ("2 of 4 ghosts passed") and the gifts ("+54 gifts"). Under it Home and Details, both
  quiet. No level bar, no prize, no Photo on a first finish.
- **The Daily waits for run 3** as the results' button (and a contract on the Daily no longer makes it the button
  before then). A rematch can be the button from run 2.
- **The screen grows as systems arrive.** From run 2 the level's bar (shown from 1), a prize by its level ("Level 6"),
  the garage and Photo as secondaries; the offers ride first. A mountain opened is "Ride Frostfang", not "Ride It". A
  race with one of The Twelve is "Race Suki Ember", not "Next Duel: Suki Ember".
- **Details.** "What it paid" is a sum and one line: "+77 gifts +401 XP" and "Most of it for your new best." A first
  finish says the gifts and "Gifts buy sleds and hats in the garage." Rows for systems not reached wait: the ladder,
  stars, stickers and the league from run 11; today's goals from run 3; the streak from day 2. "Style score" is
  "Points", "Best combo" is "Best trick chain", "Stomp streak" is "Perfect landings in a row". "You took 48.4 s from
  Old Wren in Stage 2." is "You were 48.4 s faster than Old Wren in Stage 2." The read-out line's double full stop is
  gone ("11 of 12 down..").
- **The level from 1.** A fresh save reads level 1, so a first page is level 2. Display only (`levelOf` in
  `game/goals.ts`); the save's rank is unchanged.

## 2. Where it is, by file

- `src/game/hints.ts`: the coach, rewritten. The rules above, as constants with their reasons. Pure.
- `src/ui/hint.ts`, `src/ui/hint.css`: the lesson layer, drawn new (class names `gs10-*`). Today's `.gs-hint` and
  `.gs-zone` rules in `style.css` are no longer drawn and are left there: the hud lane owns that file this wave, so the
  main lane can delete them after the merge (about 260 lines, `style.css` 3695 to 3958 and 4959, 5172, 5378, 5392, and
  `phone.css` 10 to 33).
- `src/ui/deck/hint.ts`: every lesson's words, by way of playing (keys, mouse, touch, pad).
- `src/game/goals.ts`: the first finish, the Daily from run 3 (`DAILY_FROM_RUNS`), the next mountain as a goal
  (`'open'`), the level from 1 (`levelOf`), `shortMountain`, `firstFinish`. Its words come from the results deck.
- `src/ui/sequence.ts`: the first finish's card (`StoryReward` kind `'next'`), the level's bar from run 2, the button
  words, the foot by what the save has met. `src/ui/story.css`: the pips and the paid sum (appended).
- `src/ui/results.ts`: Details (`paidFor`, `LATER_RUNS`), the garage hook for the foot.
- `src/ui/deck/results.ts`, `src/ui/deck/details.ts`: the results' and Details' words.
- `src/game/ladder.ts`: `decidedLine` takes its words from Details' deck.
- `src/game/director.ts`: two hunks, the charm lines dropped on a first ride.
- Tests: `tests/hints.test.ts` (rewritten), `tests/r10first.test.ts` (new), and the cases in `pacing`, `ladder`,
  `sequence`, `r9words`, `r10plain` and `director` named in the commit.
- Scripts: `scripts/playtest/r10-play.js` (the responder holds on "Hold to crouch" and lets go on "Release to jump";
  the sampler keeps the save's lesson counts) and `r10-play-bars.mjs` (the teaching bar reads when steer, crouch and
  the jump were done, and any lesson back within 6 s; the results bar says whether the primary is Run Again).

## 3. Shared files: every hunk

- `src/game/app.ts`
  - after `KICK_SIDE_M`: `LIP_LOOK_S`, `LIP_LOOK_M` (how far the lessons look for a lip).
  - `showResults`, the results model: `runs: d.runs`.
  - `markHint`: `this.ui.hint(null, mode, undefined, k)`, so a lesson done flashes its check.
  - after `markHint`: a new method `lineAhead(sim)` (the next lip in seconds, the line straight or bending; reads the
    course only).
  - `updateHints`: `const line = this.lineAhead(sim)` and four frame fields (`lipIn`, `straight`, `bend`, `setPiece`
    from `sim.mo.active`); `this.ui.lessonState?.(...)` each frame (the touch zones used); `hint.done` passed to
    `this.ui.hint`.
- `src/ui/contract.ts`
  - `ResultsModel.runs?: number`.
  - `LessonState` (new type after `HintKind`).
  - `GameUI.hint` gains an optional `done`; `GameUI.lessonState?` (optional).
- `src/ui/ui.ts`
  - the `LessonState` import.
  - `hideHud`: `this.hints.ride(false)`.
  - `hint()` passes `done` on; a new `lessonState()` beside it.
- `src/game/director.ts` (not on the shared list, but the hud lane may edit it): the charm gate's `near` beat and the
  charm `take` beat carry no `say` when `sim.config.firstRun`.

## 4. For the other lanes

- **hud lane:** the thumb rings and the lesson lane are drawn by the hint layer (above). The touch boost lesson points
  at the box of `[data-lesson-anchor="boost"]` if one is on screen, else `.gs-lantern`: put that attribute on the touch
  lantern button wherever it ends up. Keep the callout line and card slot out of the bottom 16% on a desk. The words of
  run 1's callouts (stomps, the rival call, showdowns, "Survived Tumbler's Gate") are yours; this lane gated only the
  charm lines.
- **deck lane:** `levelOf(page)` and `shortMountain(name)` are exported from `src/game/goals.ts` for the title, rooms
  and books. The Daily is offered as the results' button from `DAILY_FROM_RUNS` (3); the title's door "from run 3"
  should use the same constant.
- **cg lane:** the offers still ride in the results' foot exactly as passed in (`results.ts` render's first lines are
  untouched). They now come first in the foot, before Garage, Photo, Home and Details.

## 5. The bars, before and after

(Filled in from the captures.)

## 6. The critic

(Filled in.)

## 7. What is still short

(Filled in.)
