# Round 10, the first lane (D1 and the first results)

Status: done for wave A. Built, shot at four sizes three times, read by three fresh critics, and green: `npx tsc
--noEmit -p .` clean, the full suite (`npx vitest run --maxWorkers=3`, heavy slot) 122 files, 2,173 passed, 6
expected failures (the round's plain bars, unchanged). Every bar this lane owns is met at every size shot (section 5).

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
- **The first finish sends you back down.** One button, Run Again, its reason the next mountain's ghosts ("Overtake 2
  more ghosts to open Frostfang"). The card is the next mountain (its picture and short name), the ghosts overtaken
  toward it as mint pips with their words ("2 of 4 ghosts overtaken") and the gifts ("+54 gifts"). Under it Home and
  Details, both quiet. No level bar, no prize, no Photo on a first finish. The fact under the place: "Your first
  finish".
- **The Daily waits for run 3** as the results' button (and a contract on the Daily no longer makes it the button
  before then). A rematch can be the button from run 2.
- **The screen grows as systems arrive.** From run 2 the level's bar (shown from 1), a prize by its level ("Level 6"),
  the garage and Photo as secondaries; the offers ride first. A mountain opened is the button, "Ride Frostfang" (not
  "Ride It"), whatever else the button would have ridden. A race with one of The Twelve is "Race Suki Ember", not
  "Next Duel: Suki Ember". The Twelve's quips wait for run 3 in Details. A done crouch says "Crouching is faster".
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
- Scripts: `scripts/playtest/r8career.ts` (its next-mountain goal in reach on a first finish, so round 8's "one run away" bar
  reads a first finish's Run Again as naming a goal), `scripts/playtest/r10-play.js` (the responder holds on "Hold to crouch" and lets go on "Release to jump";
  the sampler keeps the save's lesson counts; an opt-in soft pin) and `r10-play-bars.mjs` (the teaching bar reads when steer, crouch and
  the jump were done, and any lesson back within 6 s; the results bar says whether the primary is Run Again).

## 3. Shared files: every hunk

- `src/game/app.ts`
  - after `KICK_SIDE_M`: `LIP_LOOK_S`, `LIP_LOOK_M` (how far the lessons look for a lip).
  - `showResults`, the results model: `runs: d.runs`.
  - `showResults`, just after the model: the line that sets `againTo` to a mountain just opened now does so whenever
    the button's label is the spine's own (it did only for a plain Run Again), outside a Trial and the Long Night.
  - `markHint`: `this.ui.hint(null, mode, undefined, k)`, so a lesson done flashes its check.
  - after `markHint`: a new method `lineAhead(sim)` (the next lip in seconds, the line straight or bending; reads the
    course only).
  - `updateHints`: `const line = this.lineAhead(sim)` and four frame fields (`lipIn` whether or not that frame is on
    the snow, `straight`, `bend`, `setPiece` from `sim.mo.active`); `this.ui.lessonState?.(...)` each frame (the touch zones used); `hint.done` passed to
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

**A fault the first official capture found.** At 907 x 510 the play script's pinned rider showed the crouch only at
18 s and neither crouch nor the jump counted. Its pin sets the sled's vertical speed to nothing every frame, and on a
downhill the game reads that as leaving the snow; my coach asked to be on the snow at the exact frame. A real rider on
Pinecrest's rollers is lifted for a frame at a time too, so the fault was real: the coach now counts a hop of 0.12 s or
less as the snow (`HOP_S`, tested). The script gained an opt-in soft pin (`softPin`, the rider's height left to the sim;
the default pin unchanged for the other lanes), and every capture below rides with it. That first capture is kept apart
in `shots/r10/first/play/old/`.

**An incident.** Stopping that capture's queued loop left its slot take orphaned; stopping the take by its process id
let the script go on to open a browser without the slot, beside another lane's, for about a minute before this lane
closed it and stopped its processes by their ids (`r10-first-play`'s daemon and Chrome only). Nothing crashed. The
lesson for the scripts: `r10-play.sh` treats a killed `take` as taken; stop the loop's whole shell, never its take.

**Before** (today's game, the play lane's milestone 0 captures in the main checkout's `shots/r10/play/raw/`, read by
this branch's `r10-play-bars.mjs`; the pinned rider with the responder on run 1):

- *The teaching.* Steer at 0.1 to 0.4 s on every form. Crouch never asked for. "Release to pop" never shown; the lip
  lesson once (phone, 8.0 s, no words read). The landing ring six times between 8.3 and 14.4 s on five of six forms
  ("Tap as the ring closes"), then spin, dash ("Dash: spend a lantern, or keep it as a ward") and drift inside 27 s. The
  first hold and release came 9.4 to 28.6 s in, unasked.
- *The first results.* The primary "Ride today's Daily" on all six forms (Run Again: no), five controls (with Watch
  Ad: Double Gifts and Photo). It names Rider Rank, gifts, the flame, a charm and a charm gate, and the Daily; not met
  before: Rider Rank, the flame, the charm, the charm gate, the Daily (and gifts too at 1080 and 1920).

**After** (this branch on the dev server at 4930, `scripts/playtest/r10-play.sh <form> first="{ part: 'first', runs: 5,
softPin: true }"` at 907 x 510 and 1280 x 720 on keys, 800 x 450 and the phone upright on touch; the pinned rider with
the responder on run 1, the pool's replay after; raw JSON, frames and `bars.txt` in the main checkout's
`shots/r10/first/play/`, read by `scripts/playtest/r10-play-bars.mjs`). Shot before the second critic's fixes below.

| Form | Steer done | Crouch done | Jump done | All within 20 s | A lesson again within 6 s | First finish's primary | Terms not met before |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 907 x 510, keys | 1.5 s | 4.3 s | 9.5 s | yes | none | Run Again ("Pass 1 more ghost to open Frostfang") | none |
| 800 x 450, touch | 1.9 s | 3.9 s | 9.5 s | yes | none | Run Again | none |
| 1280 x 720, keys | 2.0 s | 6.0 s | 9.6 s | yes | none | Run Again | none |
| 390 x 844, touch | 2.3 s | 4.3 s | 10.3 s | yes | none | Run Again | none |

- Lessons on run 1, every form: steer (0.0 to 0.4 s), crouch (1.9 to 3.2 s), "Release to jump" (8.5 to 9.1 s), and
  nothing else in the ride's 40 s. Today: steer, then the landing ring six times, spin, dash and drift.
- The first finish: four controls (Run Again, Home and Details quiet, and the dev mock's Watch Ad: Double Gifts, which
  the cg lane takes off a first finish), 34 words without the mock's offer (round 9's bar 35), naming gifts (met in the
  ride) and nothing unmet. Today: "Ride today's Daily", five controls, five unmet terms.
- Runs 2 to 5 (the pool's replay; the page reload after run 1 brings back the empty save, as the play lane found, so
  "run 2" is a second first finish): run 3 is the first race with one of The Twelve ("Race Bram Oakhollow / On
  Pinecrest"), the level's bar with it ("Level 4"), Photo in the foot; the Daily is the button on the fifth (the save's
  third finish: "Today's Daily / A new mountain every day"). The lessons there: the jump again where the replay held
  through a lip, the drift on run 5 (the save's fourth run).
- Every screen at the four sizes: nothing cut, nothing overlapping, every primary in view on this lane's screens; type
  under 12 px only on the title and the Daily room (11 px keycaps and day labels), one cut name in the phone's garage,
  and the small targets in the garage and settings: none of them this lane's.
- No console errors over the four jobs.
- The quick look (`shots/r10/first/look/`, the lane's own script, a rider that rides the snow): steer, crouch and the
  jump counted by 10.4 s on a desk, 9.6 s at 800 x 450 and about 10 s upright; nothing else taught in the next 12 s.

## 6. The critic

How it ran: a fresh general-purpose agent (opus, extra effort) per round, given only a folder of frames numbered in
order, the device each group was shot on, and a neutral question (as a 12-year-old opening a sled game on CrazyGames for
the first time: what each screen means, what you would do next, what you cannot read, a score of 1 to 10; then whether
you would have steered, crouched and jumped by 20 s, what you would press after the first finish, and the three worst
problems). It was not told what changed, what any term means or what the makers hoped.

**Round 1** (`shots/r10/first/critic1/`, the quick look's frames: a desk on keys, 800 x 450 on touch, the phone upright).

| Frames | Scores |
| --- | --- |
| The title | 9 |
| The lessons on a desk (steer, its check, crouch, jump, Good jump) | 6, 6, 7, 7, 8 |
| The lessons on touch at 800 x 450 (steer, crouch, jump, Good jump) | 6, 5, 6, 8 |
| The lessons upright (steer, jump) | 6, 6 |
| The first results (desk, 800 x 450, upright) | 5, 5, 5 |
| Details | 3 |

- *By 20 s:* steered, crouched and jumped, yes for each, on keys and on touch ("Hold Space to crouch shows at about
  4 s", "Release to jump shows right at the ramp and Good jump confirms it").
- *After the first finish:* Run Again ("the biggest, brightest button and promises a new mountain").
- *Worst, as it named them, and whose:*
  1. "1st of 6" beside "2 of 4 ghosts passed" read as a contradiction: which ghosts did I not pass? (this lane: now "2
     of 4 ghosts passed so far"). Its Details complaints are the capture's (the script carries the rider to the line,
     so a 28.6 s run beside rivals at 2:00 and "48.4 s faster in Stage 2"); a real first ride is about two minutes.
  2. Words before their time on the HUD: "WISP STOLEN" at 1 s, "924 AT STAKE", "x2", the bare score, the three icons
     over a rider, the lantern pill and its E (the hud lane: today's HUD in these frames).
  3. On a phone the glowing lantern button read as the button to press, and the hold ring under it as smaller (the
     lantern button is the hud lane's, off screen on run 1 in its design; this lane made the lesson's ring a step
     larger and deeper).
- Also fixed after it: The Twelve's quip in a first Details ("Fair. Shiny run.") waits for run 3.

**Round 2** (`shots/r10/first/critic2/`, the official captures: 907 x 510 on keys to the third finish, 800 x 450 and
the phone upright on touch; a fresh critic, the same question).

| Frames | Scores |
| --- | --- |
| The title | 8 |
| The lessons at 907 x 510 (0, 3, 6, 9 s) | 6, 5, 7, 7 |
| The first results, Details, the third results (907 x 510) | 5, 5, 4 |
| The lessons at 800 x 450 (0, 3, 9 s) and its first results | 6, 6, 7; 5 |
| The lessons upright (0, 3, 9 s) and its first results | 4, 6, 7; 5 |

- *By 20 s:* steered, crouched and jumped, yes for each ("Hold to crouch shows up at 3 s ... Release to jump shows up
  while I'm already holding"), with one doubt: "nothing says it makes me faster".
- *After the first finish:* Run Again.
- *Worst, and whose:*
  1. "1st of 6" beside "3 of 4 ghosts passed, pass 1 more" again (this lane: a ghost is now "overtaken": "3 of 4
     ghosts overtaken", "Overtake 1 more ghost to open Frostfang"; the count is of ghosts that started ahead, which a
     winner read "passed" as not saying).
  2. After the third ride Frostfang was opened on the card, but the button sent the player to race Bram Oakhollow on
     Pinecrest (this lane: a mountain just opened is the button now, "Ride Frostfang", as the sketch's run 5 has it).
  3. The first second is noise ("+510", "WISP STOLEN", a score of 9) and upright the camera is on the sky with the
     rider below the frame at 0 s (the hud lane's HUD and the camera, not this lane's).
- Also fixed after it: the crouch's check says "Crouching is faster".

**Round 3** (`shots/r10/first/critic3/`, a third capture after round 2's fixes, `shots/r10/first/play3/`: 1280 x 720
on keys to the third finish, 800 x 450 on touch; a fresh critic, the same question). The bars there: steer, crouch and
the jump done at 1.7, 4.5 and 9.3 s (desk) and 1.9, 4.5 and 9.7 s (touch); the first finish's primary Run Again
("Overtake 1 more ghost to open Frostfang"), nothing unmet; the third finish's "Ride Frostfang / Glass ice and big
drops"; no console errors.

| Frames | Round 1 | Round 2 | Round 3 |
| --- | --- | --- | --- |
| The first finish (desk; touch) | 5; 5 | 5; 5 | 6; 6 |
| The third finish (desk) | | 4 | 8 |
| Details | 3 | 5 | 4 |
| The lessons, mean (11, 10 and 7 frames) | 6.5 | 6.1 | 5.9 |

- *By 20 s:* steered, crouched and jumped, yes for each (the jump "probably yes. The ramps plus Release to jump make it
  obvious").
- *After the first finish:* Run Again. *After the third:* "RIDE FROSTFANG. New mountain, and big drops sounds cool."
- *Worst, and whose:*
  1. "1st of 6" against "3 of 4 ghosts overtaken" a third time (this lane: a save's first finish now says the ghosts it
     overtook under the place, "You overtook 3 ghosts", so the card's count reads as the same three; tested, and looked
     at on a desk after). Its Details complaints are again the capture's carry to the line.
  2. The charm arches' icons and "1,346 AT STAKE" at 3 s with no words (the hud lane).
  3. "WISP STOLEN +510" at 0 s, and the lantern meter lit with no instruction on run 1 (the hud lane: its design keeps
     the lantern off run 1; this lane's boost lesson starts on run 2).
- The lessons' scores (5 to 7) are held down by the HUD around them in every round; the critics' notes on the lessons
  themselves were the reason to crouch (fixed after round 2) and, once, "release what?" where the frame caught the
  lesson as the held button was let go.

## 7. What is still short

- **Only scripts and critics have seen it.** No person has played the lessons; no real touch screen, pad or AZERTY
  keyboard was used (the layout map is read from the browser; the captures ran on a US layout, so Q and D were never
  shown). The pad's glyphs and the mouse's words were drawn but not captured.
- **"You overtook 3 ghosts" under the place** came after the third critic: tested and looked at, not read by a fourth.
- **Run 2 to run 4's lessons in play.** The captures' later runs are the pool's replay on a save the reload empties,
  so the boost (run 2) and the landing (run 3) were not seen on screen; the coach's tests hold them.
- **"Race The Hollow King"** is a button of four words (his name is three); every other race is three.
- **Words outside this lane's files a first ride still shows:** "WISP STOLEN", "AT STAKE", "x2", the bare score, the
  three charm icons over a rider, the lantern pill and its E, "neck and neck" (the hud lane); the upright camera on the
  sky at 0 s (the camera); the dev mock's Double Gifts on a first finish (the cg lane).
- **The HUD's own touch lantern button** read as the button to press beside the hold ring in both critics' rounds on a
  phone. The hud lane's design keeps it off run 1; this lane made the lesson's ring a step larger and deeper.
- **Old CSS to delete after the merge:** `style.css`'s `.gs-hint` and `.gs-zone` rules and `phone.css` 10 to 33.
- **The main lane decides:** whether the Daily's "from run 3" should count the save's runs at the results (this lane:
  the Daily may be the button once three runs have settled, `DAILY_FROM_RUNS`), and the text for ART.md 10: "A lesson
  stands at the foot of the screen, one at a time, three words or fewer, its glyphs first; on touch over its thumb's
  ring (upright, hanging from the edge with a line to it); a lesson done flashes its check."
