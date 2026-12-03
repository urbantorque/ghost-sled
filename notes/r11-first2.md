# Round 11, first2: the first five minutes

Status: the faults are fixed in code (sections 1 and 2); the final build is being captured for the last readings
(section 6). What the main lane must decide is section 9.

The brief is `notes/r11-briefs/first2.md`: make a new player's first five minutes read as one clear lesson, with nothing
contradicting itself and nothing asked before it is taught, and prove it with the new-player critic at 8 of 10 or more
and the sheet held at 9. The sim is closed (DECISIONS 436): nothing here changes a ride. Every change is words, the HUD,
the card slot, the lessons' lane, or when the game says a thing. Output is under the main checkout's
`shots/r11/first2/`.

## 1. The brief's items, each fault and its fix, worst first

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
| The showdown's card | Beat Juno in 310 m / Reach the light first | Beat Juno in 310 m / Reach the banner first |
| The showdown won | You beat Juno Vale, then Race won +1,000 | First to the banner +1,000 (one line) |
| The showdown lost | Juno Vale beat you | Juno Vale got there first (its own line: a pass of the same rider waits behind it) |
| A duel with the showdown's rider while it runs | its own line, and "pulled away" news | nothing: the showdown's result is the one said |
| The grudge settled by a pass | You beat Mila | You passed Mila |
| ... by a duel | You beat Mila | the duel's words |
| ... by a wipeout behind you | You beat Mila | Mila crashed behind you |
| ... beaten to the line (the finish) | You beat Mila | You beat Mila |

"The banner" (from the second reading): the showdown's marker is a chequered banner between two posts of light
(`render/charmgates.ts`); "the light" was the fourth thing called light on one screen, beside the gold lights, a ghost's
light and a lantern lit, under a big sun. Checked across modes: every mode routes the race through the same director and
beat router, so the words hold in a Daily, a Cup, a Trial, a Long Night leg and a duel with The Twelve (its start toast is
unchanged). The results' race lines ("Mila beat you by 1.2 s") are of the finish and stay.

### 1.2 "Light stolen" gone

**Found.** On the merged tree every run rides the new rules, so a pass close by is the ghosts' gift ("Light from Mila",
said in the pass's place). The steal's style line ("Light stolen", `names.ts` 442, read by `director.ts` ~1093) could
still show on any run without the record's bit 28: a round 10 record watched again, the dev demo, `?r10rules`. (teach1's
captures showed it at 0.1 s of every run 1 because that branch predated mech1's gift.)

**Fixed.** The director says no line for a steal, as for a gift, and the beat router says every wisp taken the gift's
way ("Light from Mila"): it is the same light from the same ghost. `style.steal` reads "Ghost light" (nothing reads it).
No string in the deck says "stolen" (`tests/r11first.test.ts`). In the final captures "Light from" shows on runs 1 and 2;
"stolen" nowhere.

### 1.3 A ward and a wipeout two seconds apart

**Found.** The first ward's card ("Your lantern saved you / It took the crash") and then "Wipeout" two seconds later read
as the lantern lying. The ward spends the lit cell; the sled is untouchable for 50 ticks (0.83 s, `sim.ts WARD_INVULN`); a
second hit after that, with no cell lit, is a fall.

**Fixed, in words and in the lantern's own picture.** A fall while the lantern is on the HUD with no cell lit says
"Wipeout: lantern empty" (then "1 fall left" as before), and the lantern's empty cells flicker an off-white rim twice
while the box gives a short shake (`hud.ts lanternSpent`, `teach.css .is-empty-hit`; opacity and translate only; reduced
motion keeps the rim without the flicker or the shake). No new thing on the HUD. A fall with a cell lit (Comet's Tail
never wards) says plain "Wipeout", which is true. Seen in a capture of this build (`shots/r11/first2/cap1/keys`, the first
attempt, run 1): "Your lantern saved you" with the cracked cell at 1:05.0, then "Wipeout: lantern empty" at 1:06.0 with
the cells rimmed.

A second contradiction of the same kind, from the second reading: a hit taken by a charm (Guardian Wisp's free hit, Last
Lamp's) with no cell spent said "Your lantern saved you" and cracked a cell while the lantern stayed full. Now it says
"Your charm saved you" (never the lantern's card), and the HUD cracks no cell for it (`director.ts`, `beats.ts`
`'charmWard'`, `beatsui.ts`, `hud.ts`).

**The sim change, written up and not built.** A longer grace after a ward (say 120 ticks, 2 s, in place of 50) would stop
the second fall itself. It changes a ride and every record's replay with it, so DECISIONS 436 closes it.
*Recommendation:* not this round. The words now say why the second fall happened, which is the lesson (a lit lantern
saves you once); a grace would hide that the lantern was spent.

### 1.4 Run 2's start uncrowded

**Found.** Run 2's first five seconds held the mood's reveal (0 to 2.2 s), a race card ("Catch Old Wren" at the reveal's
leave + 0.3 s), "Ride through one" (60 m before the gate) and the first gate itself (110 m, about 5 s). A capture of the
first fix showed two more: a showdown starting at 2.6 s ("Beat Old Wren in 310 m") and the combo's tip beside the arches.

**Fixed.** On every run after a save's first whose first charm gate stands within 200 m of the start and offers
something (`teach.ts startGateZ`), the start is held for that gate:
- the mood's reveal waits until the gate has been ridden and its take line has had 1.5 s (`app.ts liftStart`,
  `START_AFTER_GATE_TICKS`), then plays with its sounds; the music's count-in belongs to a start reveal only;
- the start-line call comes 0.3 s after the reveal leaves (`director.ts liftStart`, `DirectorRun.callHeld`, `callFromS`),
  and names only a rider still ahead by then (the second reading met "Catch Old Wren" with Old Wren behind a rider in
  1st);
- a showdown that starts in those seconds says its start (its card, its pill line, the world's marker) once the reveal has
  gone (`director.ts heldShowdown`), with no card if under 100 m is left (`beatsui.ts LIGHT_CARD_MIN_M`: a card waiting
  behind the reveal went stale, "180 m" with the banner 90 m off); if it ends while held, its start is said just before
  its result;
- the gate's "Ride through one" is the only tip until the hold lifts (`hints.ts`, `HintFrame.gateFirst`); a start lesson
  still owed from run 1 may show.

A run that crashes or finishes first, or is still held at 20 s, lets it all go. **The mood's reveal is in
`src/game/app.ts` (`startRun`, `liftStart`), drawn by `src/ui/reveal.ts`.** Seen in the second capture's run 2 (keys):
3.8 s the arches, their tags and "Ride through one" alone; 6.6 s "Haunted Hollow / Passes pay double"; 8.6 s the race card.

### 1.5 Nothing asked before it is taught

**Found.** Run 1's set pieces asked for moves run 1 does not teach: Old Town "Perfect landings in a row" or "Land each
jump perfectly" (perfect landings are named from run 3, DECISIONS 413; runs 1 and 2 say "Good landing"), Mirror Lake
"Drift both ways" or "Hold one long drift" (the drift is taught from run 4). The first reading on this branch also met
The First Drop's "Fly the high rings" 20 s into run 1, in the seconds a showdown held the card slot: the showdown's card
was replaced and never said who got there, and no reader saw how to reach the rings.

**Fixed.** Run 1 asks no set piece (`reached.ts PIECE_FIRST_RUN`): it is the run that teaches steer, crouch, the jump,
the lantern and the boost, round 10's "nothing else is taught on a first ride". From run 2, a set piece whose ask needs a
move the first two runs do not teach (`reached.ts PIECE_ASK_RUN`, `pieceAsked`: slide, steps, awnings, flourish, glaze)
waits until run 3. A piece not asked plays with no card, chip or result (`beatsui.ts`), and the lesson its move would
bring waits too (`app.ts pieceLesson`). The piece itself, its camera, its light and its sounds are the world's and stay.
From run 3 a piece is asked and teaches its move as it plays (teach1's `PIECE_LESSON`), when "Tap when landing" is run
3's lesson anyway.

Run 1's and run 2's set pieces, their asks and what the player has been taught by then. Runs 1 and 2 ride Pinecrest,
then Pinecrest again or Frostfang (open at 4 ghosts passed); Gablefall (8) and Ember (12) can come on run 2 only after a
run 1 that passed that many.

| Run | Set piece | Its asks (one a run, by the roll) | Taught by then | Asked? | A tell before the card (course2) |
| --- | --- | --- | --- | --- | --- |
| 1 | The First Drop (rings) | Fly all three rings / Fly the far rings / Fly the high rings | steer, crouch, the jump (about 8 to 10 s in) | no (run 1 asks none) | (run 2) |
| 1 | Mirror Lake (slide) | Hold one long drift / Drift both ways | no drift | no | (run 3) |
| 1 | Old Town (steps) | Land each jump perfectly / Perfect landings in a row | "Good landing" said, "perfect" not named | no | (run 3) |
| 2 | The First Drop (rings) | as above | steer, crouch, the jump, the boost | yes | **yes**: the rings and the lip that reaches them in sight before the card; two readers missed all three rings on runs 1 and 2, one read the showdown's banner under the rings as the finish, and one saw no rings in the fog |
| 2 | Mirror Lake, Old Town | as above | as above | no: from run 3 | (run 3) the ice's edge; each landing's mark |
| 2 | Serac Gate (collapse) | Outrun the falling bridge / Outrun the surging fall / Cross before it falls | crouch is faster; the boost | yes | **yes**: the span falling behind the rider in the lens (teach1's critic: "a falling bridge the camera does not show") |
| 2 | The Crevasse Fields (race) | Catch the ropeway / Run down the ropeway / Catch both cars | crouch, the boost | yes | **yes**: the ropeway's car seen through the blizzard before the card |
| 2 | The Ice Cavern (gates) | Thread every lantern gate / ... far-side ... / ... paired ... | steer | yes | the first gate lit before the card |
| 2 (rare) | Gablefall: The Roof Run, Market Day, The Washing Lines | Land 5 roofs in a row / Land 3 awnings perfectly / Ring 4 washing lines | the jump | the roofs and the lines yes; Market Day from run 3 | the roofs' row and the lines in sight |
| 2 (rare) | Ember: Cinder Gate, The Caldera Leap, Ash Market | Beat the ore train / Jump at 44 m/s, Boost to 47 m/s / Thread the swinging lanterns | crouch, the boost, steer | yes | the train, the speed's mark, the baskets |

**For the course2 lane (through the main lane):** run 1 now asks no set piece. The First Drop is first asked on run 2,
and needs its tell before the card. On run 2, the Serac Gate's falling span and the Crevasse Fields' ropeway need to be
seen before their cards. The events need the same: a reader in the second reading was told "Spirit train: ride behind
it" in a blizzard and saw no train, then "Train ridden: 5.0 s".

### 1.6 The combo card says "Moves fill it too" (DECISIONS 436)

`deck/hud.ts card.combo.line`. The card wears the lantern's glyph, so "it" is the lantern. The first reading on this
branch met "Combo +5,064 / Moves fill it too" 13 s before "Lantern lit / Gold lights fill it": "too" pointed at nothing.
The combo's card now waits for the lantern's (`teach.ts first`), so "Moves fill it too" always follows "Gold lights fill
it". In the final build's run 1 (keys): "Lantern lit / Gold lights fill it" at 24.2 s, "E Press to boost" at 30.8 s,
"Combo +6,732 / Moves fill it too" at 32.2 s; both sheet readers of the second build named those nine seconds as what
taught them most.

### 1.7 Long Stride on run 1

**The lab** (`scripts/playtest/r11-first2-stride.ts`, raw `shots/r11/first2/stride.json`): Pinecrest's first run, the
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

Over 47 to 60 rides an arm the three are within about half a hit a run of each other, the noise between seeds. What it
does show is that holding the crouch as the lesson says more than doubles a new player's hits on any arch.

**The capture** (`shots/r11/first2/stride/`, keys, 907 x 510, High): run 1 of a fresh save with teach1's pilot riding for
Long Stride's arch (`r11-first2-capture.js`, `stride: [1]`; the bot's own first-timer keeps to the empty middle three
times in four). It took Long Stride at the start gate, about 5 s in, after "Hold to crouch" at 2.6 s and "Crouching is
faster" at 3.7 s. Then "Release to jump" at 10.1 s, "Good jump" at 10.5 s, the combo's tip, "E Press to boost" at 27 s;
no ward, no fall, no wreck in 148 s; 5th of 6 in 2:24.9. The same run with nothing taken (`cap1/keys`, run 1, the same
pilot's seed, Pinecrest, plain): no ward, no fall, 4th in 2:17.7.

**Judgement:** Long Stride does not fight the crouch lesson in anything measured here. The lesson comes before the gate,
the rider still steers at 60% while crouched, and the pilots' hits do not move. *Recommendation:* keep Long Stride and
Owl's Breath on run 1 (435's call). The evidence is the game's own bot, not a person; the quiet sitting's human run is
the one to watch for a rider who steers into the trees while tucked.

### 1.8 The line on run 6 and the gift in the proof

The sheet's question 10 now has its answer, its marking and its pointer (`notes/r11-sheet.md` 1 to 3, written before
this lane's critics read a capture): "What does the new mechanic do? (The lamplit line: the row of lamps, if you saw
one.)" The lamplit line (five lamps ridden in a row, clean, light a whole lantern cell; a hit, a boost or a lamp missed
puts it out) for the point; the gift alone, or the lamps lighting the lantern with nothing of what puts the line out, for
half. Scores are now out of 10.

The second build's sheet readers both answered question 10 "don't know" or a guess: the capture's pilot (the game's own
bot) never aims for a lamp, so run 6 rode past three lines with only their cards ("Lamplit line / Clean, no boost"). The
capture's pilot now rides a line once its card is up, as mech1's lab novice hands do (`r11-first2-capture.js`, a port of
`scripts/r11/mechlib.ts aimOf` and `steerFor`, with a little wobble; no crouch and no boost while lining up). The gift
showed on runs 1 and 2 of every capture ("Light from Old Wren", then "Pass ghosts close").

## 2. What else the readings found that was this lane's, and what was done

From the first new-player reading (6 of 10) and the second (6 and 6):

- **The combo's tip** ("Keep moving, don't fall") showed a fixed "×2" chip beside a combo at ×4, then (as "Combo") read as a
  key to press, and once stood 0.3 s before its combo paid. It now wears the combo's clock (`hint.ts`, the `timer` glyph)
  and starts only with 60% of the combo's clock to run (`hints.ts COMBO_TIP_CLOCK`, `HintFrame.comboClock`).
- **"Stay in their wake"** stood under "Beat Old Wren in 310 m / Reach the banner first": it waits while a showdown runs
  (`HintFrame.racing`, `director.ts bannerRace`).
- **The gift's tip** ("Pass ghosts close") came 9 s into run 1 with no lantern on the HUD: it waits for run 1's lessons,
  as the boost's does.
- **The results' points line** ("Points 53,731 · 23,949 to your best") stood beside "A new best, 7.9 s quicker": it says
  "your best score" (`deck/results.ts`).
- **Details' "0.3 s from Brave Rhea and 42nd place"** named the ladder on run 1: it waits until the ladder is reached (run
  11, `reached.ts`).
- **Details' "You lost 6.0 s to Old Wren in Stage 3"** named a number the run never used: it says the stage's name, "in
  Mirror Lake" (`ladder.ts decidedLine`, `deck/details.ts`).
- **A light storm's "Caught 15 of 48"** was read as the lantern's lights: "15 of 48 gifts" (a figure keeps its word).
- **The capture's pilot** jumped before "Release to jump" could be read and did a double backflip 10 s into run 1. It now
  holds the button through the jump's lesson's first 0.35 s and does no air trick before its lesson
  (`r11-first2-capture.js`; teach0's rule, "what a new player does not know held back", had missed the air). It also
  survives a run made twice at its start (runs 4 and 5 of the first full capture kept no frames).

## 3. Every hunk in a shared file

- `src/game/director.ts` (11): `DirectorRun.callHeld` and `callFromS` (added); the `heldShowdown` and `cellsSeen` fields
  and the `bannerRace` getter; `liftStart` (a new method before `beginRun`); their resets in `beginRun`; in the style
  events, a steal said by its pass as the gift's (one line changed); in the sim events, the ward's line told from a
  charm's save by the lit cells, and `cellsSeen` kept after the loop; in `raceCall`, held, its `at` read from `callFromS`,
  and a held call naming only a rider ahead; in `rivalsAndGates`, a held showdown's start said once the reveal has gone, a
  start while held kept, a held start said before its result, and the lost showdown's words (one line changed).
- `src/game/app.ts` (11): the `teach` import widened (`START_AFTER_GATE_TICKS`, `START_HOLD_MAX_TICKS`, `startGateZ`);
  the `reached` import widened (`pieceAsked`, `reachAt`); the `startHold` field; in `startRun`, the hold decided before
  the director begins and the reveal held for the gate (its model and its sounds kept); in `beginDirector`, `hasReveal`,
  `revealLeaveS` and `callHeld`; the results' rung hook gated on the ladder's reach; in `decided`, the stage names passed
  to `decidedLine`; in the frame, `liftStart` before the director's step; `liftStart` (a new method before
  `pieceLesson`); `pieceLesson` returning null for a piece not asked; the hint frame's `gateFirst`, `comboClock` and
  `racing`.
- `src/game/beats.ts` (1): `'charmWard'` added to the callout beat's `source` union.
- `src/ui/ui.ts`, `src/ui/contract.ts`, `src/render/world.ts`: none.

Owned and changed: `src/ui/deck/hud.ts`, `names.ts` (three entries), `hint.ts`, `details.ts` (two added), `results.ts`
(two), `src/ui/hud.ts`, `src/ui/beatsui.ts`, `src/ui/hint.ts`, `src/ui/teach.css`, `src/game/hints.ts`,
`src/game/reached.ts`, `src/game/teach.ts`. Not on the brief's list, touched for this work: `src/game/ladder.ts`
(`decidedLine` takes the stage names, optional). Tests: `beatsui`, `director`, `hints`, `ladder`, `r11teach`, and new
`r11first`. Scripts: `scripts/playtest/r11-first2-stride.ts`, `r11-first2-capture.js` and `.sh`, `r11-first2-batch.sh`,
`r11-first2-find.mjs`. The sheet: `notes/r11-sheet.md` question 10.

## 4. ART.md 10 text for the main lane

- In "One callout line", after the pass example: "**The race says each of its parts in its own words (round 11):** a pass
  ("You passed Old Wren", "Old Wren passed you"); a duel, two riders neck and neck until one pulls clear, won ("You left
  Mila behind"), held off ("You held off Mila") or lost ("Mila pulled away"); a race to the banner won ("First to the
  banner +1,000", its points' line) or lost ("Mila got there first"), and while it runs a duel with that rider says
  nothing of its own. "You beat Mila" and "Mila beat you" are the finish's alone (the grudge beaten to the line; the
  results)."
- In the same paragraph, the fall and the save: "a fall ("Wipeout", then "2 falls left"; with the lantern on the HUD and
  no cell lit, "Wipeout: lantern empty", its empty cells flickering an off-white rim twice and the box giving a short
  shake); a hit a charm took with no cell spent, "Your charm saved you", on the ward's line, with no cell cracked".
- In "One card at a time", the race card: "A race starting ... ("Beat Juno in 300 m / Reach the banner first")". After the
  order: "**A run's start belongs to its first charm gate (round 11).** From a save's second run, the mood's reveal and
  the start-line race card wait until the run's first gate has been ridden and its take line has had its moment; then the
  reveal, then the race card, naming only a rider still ahead. Until then the gate's tip is the only tip."
- In "Words (round 10)", after "No term before its time": "**Nothing asked before it is taught (round 11).** Run 1 asks
  no set piece. From run 2 a set piece is asked once its move is taught: a drift, a perfect landing, a spin and a flip and
  a wall ride wait for run 3. A piece not asked has no card, chip or result, though the place, its camera, light and
  sounds stay. From run 3 it teaches its move as it plays."
- In the first-time cards (teach1's text): the first paid combo is "Combo +4,296 / Moves fill it too", and it comes after
  the lantern's card.
- In "A lesson stands at the foot of the screen" (teach1's tips): the combo's tip wears the combo's clock.
- In "Every figure keeps its word": a light storm's count is "15 of 48 gifts".

## 5. What was not this lane's, as the readers met it (for the main lane)

- **Run 2's blizzard and the start's lens:** a whiteout drop-in with the rider a speck far behind the ghosts, the arches'
  tags grey on grey and covered by riders' tags (course2: the camera and the mood; the arches' tags are teach1's
  `render/archtags.ts`).
- **The ends of runs:** in both runs the pilot lost two or three places in the last 25 s with no crash, and a full lantern
  unused at the line; one reader read a ghost 6 s faster than the run before as rigged (the ghost pools; the pilot).
- **The results:** "You overtook 3 ghosts" beside 4th of 6 (round 10's reader rounds kept "on the way down"); the HUD's
  last score and the results' points differ (the finish's points); "Level 4" and "+117 gifts" before either is explained;
  "Frostfang" on run 1's results and "Frostfang Glacier" on run 2's.
- **A ghost's tag shows its trick ("Backflip", "Triple Backflip") in place of its name** (render, the riders' tags).
- **The grudge's red** on "Old Wren 14 m behind you" read as bad news (ART.md 1's kind colour).
- **The showdown on run 1** comes about 15 s in, while the lessons are still going. It is the field's rule (a token the
  sim applies when won), so gating it changes rides; *recommendation for a later sim-open window:* no showdown before run
  1's lessons are done.

## 6. The proof

How it ran: teach1's capture (its pilot and method, `r11-teach1-capture.js`) in this lane's copy
(`r11-first2-capture.js`, with the fixes in 1.8 and 2), runs 1 to 6 of a fresh save on this lane's dev server (4911), by
keys (907 x 510, High) and by touch (800 x 450, Medium); teach1's board (`r11-teach1-board.mjs`). The new-player critic
was asked teach1's neutral question, written down for this lane in `shots/r11/first2/critic/first5-question.md` (as a
12-year-old on a games website for the first time: each part, what you would do next, what you cannot read or that
contradicts; then a score of 1 to 10, the five worst problems with their frames, what helped most), given only the frames
and words of runs 1 and 2 and ART.md 10. The sheet's readers were given only a board of runs 1 to 6 and the sheet's
section 1; its markers only sections 2 and 3 and the answers. Each a fresh opus agent at extra effort.

### The readings on the way

| Build | Capture | New-player critic |
| --- | --- | --- |
| The brief's items fixed (d8d0ce8, ccca1b7) | `cap1/keys` runs 1 and 2 | 6 |
| Run 1 asks nothing, the combo's card after the lantern's, the showdown held past the reveal (0e7f4df, 551efb6) | `cap2/keys` runs 1 and 2 | 6, 6 |

(The final readings follow.)

### Blind pairs, first set (`shots/r11/first2/pairs1/`, the key in `pairkeys/pairs1.json`)

Eight pairs, each the second build's frame (`cap2`, the looks unchanged since) against round 11's base (`base`: 42279cb,
served from an archive of it, captured with the same pilot) at the same place down the run, sides by
`blind-pairs.mjs` (seed 23). One fresh critic, teach1's question: which side would better help a new player understand
what is going on and what to do, without getting in the way.

| Look | Pairs | New picked | Old picked | Bar (old at most 1 of 3) |
| --- | --- | --- | --- | --- |
| Run 1's set pieces not asked (The First Drop on touch, Mirror Lake and Old Town on keys) | 3 | 1 | 2 | **short** |
| Run 2's start held for its gate (keys 2.6 s, touch 2.9 s, keys 6 s) | 3 | 1 | 2 | **short** |
| The combo's first card ("Moves fill it too" after the lantern's card) | 2 | 1 | 1 | **short** (1 of 2) |

What the critic said, and what it means:
- *Run 1's set pieces:* a frame with "The First Drop / Fly the high rings" over the ring ahead "tells a new player what
  that thing is"; a frame of Old Town with no card "explains nothing". A single frame cannot show the order of teaching:
  the first-five readers, who see the run, named run 1's untaught asks among their worst (teach1's three readings and
  this lane's first), and with run 1 quiet the second reading praised run 1 instead ("the first 35 seconds teach steer,
  crouch, jump and boost really well"). The two measures pull opposite ways on this look.
- *Run 2's start:* both pairs the old won were confounded by the run's own weather: the second build's run 2 rolled a
  blizzard ("whiteout washes everything out"), the base's a clear night. The second set pairs weather with weather.
- *The combo card:* "Moves fill your lantern makes sense on its own"; "Moves fill it too depends on context". The card
  now follows the lantern's, which a single frame does not show. DECISIONS 436's wording.

### The sheet on the second build, keys (`shots/r11/first2/board-keys2/`, answers in `sheet/keys2/`)

| | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Marker 1 | Marker 2 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Reader A | 1 | 1 | 1 | 1 | 1 | 0.5 | 1 | 1 | 1 | 0 | 8.5 | 8.5 |
| Reader B | 1 | 1 | 1 | 1 | 1 | 0.5 | 1 | 0.5 | 0.5 | 0 | 7.5 | 7.5 |

**8.0 of 10 by the markers' mean** (out of 9 without question 10, as teach1 counted: 9.4 and 8.3, mean 8.9). The markers
agreed on every question. Question 10 is the whole gap: the capture's pilot rode past every lamplit line, so neither
reader saw one lit (both read the card's "Clean, no boost" right and the reward as unknown). The pilot now rides a line
once its card is up (1.8). Question 6 lost half on both: that a combo's moves must come before its clock runs out stayed
a guess. Both readers named run 1's 24 to 33 s as what taught them most: the lantern's card, the boost's tip under the
lantern, and "Combo +6,732 / Moves fill it too".
