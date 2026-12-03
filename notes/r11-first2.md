# Round 11, first2: the first five minutes

Status: in progress. The faults are fixed in code (section 1); the proof is being captured (section 5).

The brief is `notes/r11-briefs/first2.md`: make a new player's first five minutes read as one clear lesson, with nothing
contradicting itself and nothing asked before it is taught, and prove it with the new-player critic at 8 of 10 or more
and the sheet held at 9. The sim is closed (DECISIONS 436): nothing here changes a ride. Every change is words, the HUD,
the card slot, or when the game says a thing.

## 1. Each fault and its fix, worst first

### 1.1 The race's words never contradict

**Found.** On the merged tree a race against one rider had four outcomes that all said "beat". A duel won (two riders
neck and neck until one pulls 4 m clear, `race.ts DuelTracker`) said "You beat Juno Vale" (`hud.ts flashPass`, word
`duelWon`). A grudge settled by a pass said the same (`beatsui.ts grudgeSettled`). A race to a line of light (the
showdown) won said "You beat Juno Vale" and its points line "Race won +1,000"; lost, "Juno Vale beat you"
(`director.ts` ~2023, `beatsui.ts` ~380). The duel and the showdown run at once with the same rider, so teach1's third
reading saw "You beat Juno Vale" at 14.8 s and 16.0 s, then "Juno Vale beat you" at 21.7 s, with the race still on.

**Fixed.** Each part of the race has its own words, and "You beat" and "beat you" are the finish's alone:

| Moment | Was | Now |
| --- | --- | --- |
| A pass | You passed Juno Vale | (kept) |
| Being passed | Juno Vale passed you | (kept) |
| A duel won | You beat Juno Vale | You left Juno Vale behind |
| A duel held off | You held off Juno Vale | (kept) |
| A duel lost | Juno Vale pulled away / finished first | (kept) |
| A race to the light, won | You beat Juno Vale, then Race won +1,000 | First to the light +1,000 (one line) |
| A race to the light, lost | Juno Vale beat you | Juno Vale got there first |
| A duel with that rider while the race to the light runs | its own line | nothing: the race to the light's result is the one said |
| The grudge settled by a pass | You beat Mila | You passed Mila |
| ... by a duel | You beat Mila | the duel's words |
| ... by a wipeout behind you | You beat Mila | Mila crashed behind you |
| ... beaten to the line (the finish) | You beat Mila | You beat Mila |

The card that starts a race to the light ("Beat Juno in 310 m / Reach the light first") is an ask, not an outcome, and
stays; its results answer its own line ("got there first"). Checked across modes: every mode routes the race through the
same director and beat router, so the words hold in a Daily, a Cup, a Trial, a Long Night leg and a duel with The Twelve
(whose start toast, "Suki Ember, head to head", is unchanged). The results' race lines ("Mila beat you by 1.2 s") are of
the finish and stay. Files: `deck/hud.ts` (`hud.call.leftBehind`, `lightLost`, `lightWon`; `raceLost` gone),
`deck/names.ts` (`style.showdown`), `hud.ts` (`flashPass`: `duelWon`, `lineWon`), `beatsui.ts` (`showdown`, `duel`,
`grudge`), `director.ts` (one hunk).

### 1.2 "Light stolen" gone

**Found.** On the merged tree every run rides the new rules, so a pass close by is the ghosts' gift ("Light from Mila",
said in the pass's place, `beatsui.ts`). The steal's style line ("Light stolen", `names.ts` 442, read by `director.ts`
~1093) could still show on any run without the record's bit 28: a round 10 record watched again, the dev demo, `?r10rules`.
(teach1's captures showed it at 0.1 s on every run 1 because its branch predated mech1's gift.)

**Fixed.** The director says no line for a steal, as for a gift, and the beat router says every wisp taken the gift's
way ("Light from Mila"): it is the same light from the same ghost. `style.steal` now reads "Ghost light" (nothing reads
it). No string in the deck says "stolen" (`tests/r11first.test.ts`).

### 1.3 A ward and a wipeout two seconds apart

**Found.** The first ward's card ("Your lantern saved you / It took the crash") and then "Wipeout" two seconds later read
as the lantern lying. The ward spends the lit cell; the sled is untouchable for 50 ticks (0.83 s, `sim.ts WARD_INVULN`);
a second hit after that, with no cell lit, is a fall.

**Fixed, in words and in the lantern's own picture.** A fall while the lantern is on the HUD with no cell lit says
"Wipeout: lantern empty" (then "1 fall left" as before), and the lantern's empty cells flicker an off-white rim twice
while the box gives a short shake (`hud.ts lanternSpent`, `teach.css .is-empty-hit`; opacity and translate only; reduced
motion keeps the rim without the flicker or the shake). No new thing on the HUD. A fall with a cell lit (Comet's Tail
never wards) says plain "Wipeout", which is true.

**The sim change, written up and not built.** A longer grace after a ward (say 120 ticks, 2 s, in place of 50) would stop
the second fall itself. It is a sim change (a ride changes, every record's replay with it), so DECISIONS 436 closes it.
*Recommendation:* not this round. The words now say why the second fall happened, which is the lesson (a lit lantern
saves you once); a grace would hide that the lantern was spent. Revisit only if the sitting shows players falling twice
in two seconds often.

### 1.4 Run 2's start uncrowded

**Found.** Run 2's first five seconds held the mood's reveal (0 to 2.2 s), a race card ("Catch Old Wren" at the reveal's
leave + 0.3 s), "Ride through one" (60 m before the gate) and the first gate itself (110 m, about 5 s).

**Fixed.** On every run after a save's first, when the run's first charm gate stands within 200 m of the start and offers
something (`teach.ts startGateZ`), the mood's reveal and the start-line call wait until the gate has been ridden and its
take line has had 1.5 s (`app.ts liftStart`, `START_AFTER_GATE_TICKS`); then the reveal plays (its sounds with it), and the
call comes 0.3 s after it leaves (`director.ts liftStart`, `DirectorRun.callHeld`, `callFromS`). A run that crashes or
finishes first, or is still held at 20 s, lets them go. The music's count-in belongs to a start reveal only, so a held
run has none. **The mood's reveal is in `src/game/app.ts` (`startRun`, `liftStart`), drawn by `src/ui/reveal.ts`.**

A first capture on this build (stopped: see 5) showed two more things in run 2's first seconds: a race to a line of light
starting at 2.6 s ("Beat Old Wren in 310 m / Reach the light first") and the combo's tip ("Keep moving, don't fall") beside
the arches and their tags. So while the start is held, a showdown that starts has its start beat (its race card, its
pill line, the world's marker) said once the hold lifts (`director.ts heldShowdown`; if it ends while held, its start is
said just before its result), and the gate's "Ride through one" is the only tip (`hints.ts`, `HintFrame.gateFirst`). A
start lesson still owed from run 1 (steer, crouch, the jump) may still show: it is the lesson the start is for.

### 1.5 Nothing asked before it is taught

**Found.** Run 1's set pieces asked for moves run 1 does not teach: Old Town "Perfect landings in a row" or "Land each
jump perfectly" (perfect landings are named from run 3, DECISIONS 413; runs 1 and 2 say "Good landing"), Mirror Lake
"Drift both ways" or "Hold one long drift" (the drift is taught from run 4).

**Fixed.** Run 1 asks no set piece at all (`reached.ts PIECE_FIRST_RUN`): it is the run that teaches steer, crouch,
the jump, the lantern and the boost, round 10's "nothing else is taught on a first ride". (The first reading on this
branch still met The First Drop's "Fly the high rings" 20 s into run 1, in the seconds a race to a line of light had the
card slot: the race's card was replaced and never said who got there, and no reader saw how to reach the rings.) From
run 2, a set piece whose ask needs a move the first two runs do not teach is not asked on run 2 either
(`reached.ts PIECE_ASK_RUN`, `pieceAsked`): slide (a drift), steps and awnings (perfect landings), flourish (a spin and a
flip), glaze (a wall ride). It plays with no card, chip or result (`beatsui.ts`), and the lesson its move would bring
waits too (`app.ts pieceLesson`). The piece itself, its camera, its light and its sounds are the world's and stay. From
run 3 it is asked and teaches its move as it plays (teach1's `PIECE_LESSON`), when "Tap when landing" is run 3's lesson
anyway.

Run 1's and run 2's set pieces, their asks and what the player has been taught by then (runs 1 and 2 ride Pinecrest,
then Pinecrest again or Frostfang, which opens at 4 ghosts passed; Gablefall at 8 and Ember at 12 are possible for a run 2
only after a run 1 that passes that many):

| Run | Set piece | Its asks (one a run, by the roll) | Taught by then | Asked on runs 1 and 2? | A tell before the card (course2) |
| --- | --- | --- | --- | --- | --- |
| 1, 2 | The First Drop (rings) | Fly all three rings / Fly the far rings / Fly the high rings | steer, crouch, jump ("Release to jump", about 10 s in) | run 2 only (run 1 asks none) | **yes**: the rings and the lip that reaches them in sight before the card (teach1's critic: "rings it could not see how to reach") |
| 1, 2 | Mirror Lake (slide) | Hold one long drift / Drift both ways | no drift | no: from run 3, its drift lesson with its card | (from run 3) the ice's edge as the place to drift |
| 1, 2 | Old Town (steps) | Land each jump perfectly / Perfect landings in a row | "Good landing" said, "perfect" not named | no: from run 3, with "Tap when landing" | (from run 3) each landing's mark in sight |
| 2 | Serac Gate (collapse) | Outrun the falling bridge / Outrun the surging fall / Cross before it falls | crouch is faster; the boost (its tip on run 1) | yes | **yes**: the span falling behind the rider in the lens (teach1's critic: "a falling bridge the camera does not show") |
| 2 | The Crevasse Fields (race) | Catch the ropeway / Run down the ropeway / Catch both cars | crouch, the boost | yes | **yes**: the ropeway's car seen through the blizzard before the card ("a ropeway not seen in the blizzard") |
| 2 | The Ice Cavern (gates) | Thread every lantern gate / Thread the far-side gates / Thread the paired gates | steer | yes | the first gate lit before the card |
| 2 (rare) | Gablefall: The Roof Run (chain), Market Day (awnings), The Washing Lines (washing) | Land 5 roofs in a row / Land 3 awnings perfectly / Ring 4 washing lines | jump | the roofs and the lines yes; Market Day no (from run 3) | the roofs' row and the lines in sight |
| 2 (rare) | Ember: Cinder Gate (race), The Caldera Leap (surge), Ash Market (gates) | Beat the ore train / Jump at 44 m/s, Boost to 47 m/s / Thread the swinging lanterns | crouch, the boost, steer | yes | the train, the speed's mark, the baskets |

**For the course2 lane (through the main lane):** run 1 now asks no set piece; The First Drop is first asked on run 2, and
it needs its tell before the card: the rings and the lip that reaches them in sight (two readers missed all three rings
on runs 1 and 2, and one read the showdown's chequered banner under the rings as the finish). On run 2, the Serac Gate's falling span and
the Crevasse Fields' ropeway need to be seen before their cards (the camera and the blizzard hid them on teach1's
readings).

### 1.6 The combo card says "Moves fill it too" (DECISIONS 436)

`deck/hud.ts card.combo.line`: "Moves fill your lantern" became "Moves fill it too". The card wears the lantern's glyph,
so "it" is the lantern, and "too" makes it a second source beside the lantern card's "Gold lights fill it".

### 1.7 Long Stride on run 1

**The capture** (`shots/r11/first2/stride/`, keys, 907 x 510, High): run 1 of a fresh save with teach1's pilot riding for
Long Stride's arch (`r11-first2-capture.js`, `stride: [1]`; the bot's own first-timer keeps to the empty middle three
times in four, so the switch steers it to the arch and nothing else). It took Long Stride at the start gate (about 5 s
in, after "Hold to crouch" at 2.6 s and "Crouching is faster" at 3.7 s). Then "Release to jump" at 10.1 s and "Good jump"
at 10.5 s, the combo's tip, "E Press to boost" at 27 s; no ward, no fall, no wreck in 148 s; 5th of 6 in 2:24.9. The same
run with nothing taken (`cap1/keys`, run 1, the same pilot's seed, Pinecrest, plain): no ward, no fall, 4th in 2:17.7.
Nothing in the run's words or frames shows the rider fighting the crouch.

The lab first (`scripts/playtest/r11-first2-stride.ts`, raw `shots/r11/first2/stride.json`): Pinecrest's first run, the
game's own bot at the capture pilot's skill (0.15 and 0.25), the same 60 seeds ridden three ways, through Long Stride's
arch, Owl's Breath's and the empty middle; once with the bot's own hands, once with a new player who holds the crouch
on the snow from 3 s in as the lesson says (about 49 s crouched a run).

| Pilot | Arch | Hits a run (falls + saves) | Bumps a run | Bumps while crouched | Time |
| --- | --- | --- | --- | --- | --- |
| bot 0.15 | Long Stride | 2.22 | 1.06 | 0.08 | 146.7 s |
| bot 0.15 | Owl's Breath | 1.69 | 1.08 | 0.02 | 146.7 s |
| bot 0.15 | none | 2.28 | 1.27 | 0.08 | 146.3 s |
| tuck 0.15 | Long Stride | 5.54 | 5.27 | 2.06 | 155.2 s |
| tuck 0.15 | Owl's Breath | 5.23 | 4.32 | 1.36 | 158.3 s |
| tuck 0.15 | none | 5.55 | 5.73 | 2.28 | 160.6 s |
| tuck 0.25 | Long Stride | 5.52 | 4.54 | 1.58 | 155.3 s |
| tuck 0.25 | Owl's Breath | 5.41 | 4.41 | 1.92 | 157.1 s |
| tuck 0.25 | none | 4.73 | 4.38 | 2.55 | 151.0 s |

Over 47 to 60 rides an arm the three are within about half a hit a run of each other, which is the noise between seeds:
the lab's hands do not show Long Stride fighting the crouch. What it does show is that holding the crouch as the lesson
says more than doubles a new player's hits on any arch.

**Judgement:** Long Stride does not fight the crouch lesson in anything measured here. The lesson comes before the gate
(the crouch is learned at about 3 s, the arch is ridden at about 5 s), the rider still steers at 60% while crouched, and
the pilots' hits do not move. Run 1 names no charm (DECISIONS 413), so a player who takes it is not told why the tuck feels
deeper. *Recommendation:* keep Long Stride and Owl's Breath on run 1 (435's call). The evidence is the game's own bot, not
a person; the quiet sitting's human run is the one to watch for a rider who steers into the trees while tucked.

### 1.8 The line on run 6 and the gift in the proof

The sheet's question 10 now has its answer and its marking (`notes/r11-sheet.md` 2 and 3, written before this lane's
critics read a capture): the lamplit line (five lamps ridden in a row, clean, light a whole lantern cell; a hit, a boost
or a lamp missed puts it out) for the point, the gift alone for half. Scores are now out of 10.

## 2. Every hunk in a shared file

- `src/game/director.ts` (8): `DirectorRun.callHeld` and `callFromS` (added); `liftStart` (a new method before
  `beginRun`); the style line's steal said by its pass, as the gift's (`else if (e.kind === 'gift' || e.kind ===
  'steal') break`, one line changed); the start-line call held and its `at` read from `callFromS`; the showdown lost
  says `hud.call.lightLost` (one line changed); the `heldShowdown` field, its reset in `beginRun`, and in
  `rivalsAndGates` a held showdown's start said once lifted, a start while held kept, and a held start said before its
  result.
- `src/game/app.ts` (8): the `teach` import widened (`START_AFTER_GATE_TICKS`, `START_HOLD_MAX_TICKS`, `startGateZ`);
  the `reached` import widened (`pieceAsked`); the `startHold` field; in `startRun`, the hold decided before the
  director begins, and the reveal held for the gate (its model and its sounds kept for `liftStart`); in
  `beginDirector`, `hasReveal`, `revealLeaveS` and `callHeld` read the hold; in the frame, `liftStart` before the
  director's step; `liftStart` itself (a new method before `pieceLesson`), and `pieceLesson` returning null for a piece
  not asked; the hint frame's `gateFirst`.
- `src/game/beats.ts`, `src/ui/ui.ts`: none.

Owned and changed: `src/game/hints.ts` (`gateFirst`), `src/ui/deck/hud.ts`, `src/ui/deck/names.ts` (two entries), `src/ui/hud.ts`, `src/ui/beatsui.ts`,
`src/ui/teach.css`, `src/game/reached.ts`, `src/game/teach.ts`. Tests: `tests/beatsui.test.ts`, `tests/director.test.ts`,
new `tests/r11first.test.ts`. Scripts: `scripts/playtest/r11-first2-stride.ts`, `r11-first2-capture.js`, `.sh`,
`r11-first2-batch.sh`. The sheet: `notes/r11-sheet.md` question 10.

## 3. ART.md 10 text for the main lane

- In "One callout line", after the pass example: "**The race says each of its parts in its own words (round 11):** a pass
  ("You passed Old Wren", "Old Wren passed you"); a duel, two riders neck and neck until one pulls clear, won ("You left
  Mila behind"), held off ("You held off Mila") or lost ("Mila pulled away"); a race to a line of light won ("First to the
  light +1,000", its points' line) or lost ("Mila got there first"), and while it runs a duel with that rider says
  nothing of its own. "You beat Mila" and "Mila beat you" are the finish's alone (the grudge beaten to the line; the
  results)."
- In the same paragraph, the fall: "a fall ("Wipeout", then "2 falls left"; with the lantern on the HUD and no cell lit,
  "Wipeout: lantern empty", its empty cells flickering an off-white rim twice and the box giving a short shake)".
- In "One card at a time", after the order: "**A run's start belongs to its first charm gate (round 11).** From a save's
  second run, the mood's reveal and the start-line race card wait until the run's first gate has been ridden and its
  take line has had its moment; then the reveal, then the race card. Nothing else shares the slot with the gate."
- In "Words (round 10)", after "No term before its time": "**Nothing asked before it is taught (round 11).** A set piece
  whose ask needs a move the first two runs do not teach (a drift, a perfect landing, a spin and a flip, a wall ride) is
  not asked on runs 1 and 2: no card, chip or result, though the place, its camera, light and sounds stay. From run 3 it
  is asked and teaches its move as it plays."
- In the first-time card's line (teach1's text): the first paid combo is "Combo +4,296 / Moves fill it too".
- In "Every figure keeps its word": a light storm's count is "15 of 48 gifts".


## 4. What the main lane must decide

(Section 7, at the end.)

## 5. The proof

(Being captured.)
