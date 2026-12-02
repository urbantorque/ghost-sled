# Round 11, teach1 (T1 to T5): the teaching map, built and proved

Status: done for wave A. Built (T1 to T4, the word list) and proved on captures of the game (T5: section 7). What the
main lane must decide is section 9; what is still short, section 10.

This lane builds teach0's teaching map (`notes/r11-teach0.md` 7) as DECISIONS 435 has it. Nothing here touches the sim:
every number the map shows is already in the sim's events or its state, and run 1's charm pool is a game-layer mask the
record carries.

## 1. What a player now meets

### Run 1

- Steer, crouch and jump as round 10 taught them, one at a time.
- **The lantern comes onto the HUD** once those three are done (or the moment a cell first lights), from its corner,
  still four things on the HUD: the place, the time, the lantern, pause. From run 2 it is there from the start.
- **Motes:** every spirit light taken sends a soft marigold mote from the rider to the cell it fills; a style move's
  share of charge flies from the combo's own small lantern cell (or from the rider with no combo up). The filling cell's
  top edge is the lantern's white-hot core. Only charge that landed sends a mote (`sim.stats.litBySkill`, a light's
  `gain`): a full lantern takes nothing and shows nothing.
- **A cell lights** with a ring over it (and the existing lit sound, `sfx.ts lanternLit`). The save's first lit cell
  brings the middle card "Lantern lit / Gold lights fill it".
- **The boost tip** at the first quiet lit moment once run 1's lessons are done or spent: on the snow, out of a set
  piece, no rider within 10 m, no danger, set piece or first-time card in the slot (and 1.2 s after one has gone), in
  the player's own key. Keys, the mouse and a pad: it hangs under the lantern with a caret up at its key cap ("E Press
  to boost"); touch: beside the lantern button, "Tap here to boost". The key cap "E Boost" stays from then on, on any run.
- **A boost** sends the spent cell's light back to the sled (a white mote).
- **The first ward** of the save is the middle card "Your lantern saved you / It took the crash"; every ward cracks the
  cell it spent for a moment, arcs its light to the rider and rings round the sled. **Every later ward's line** ("Your
  lantern saved you", marigold) never loses the slot: it waits at most 0.6 s behind a race word, and the combo the ward
  banks waits 1 s behind it (in round 10 that combo's line took the slot in 5 of 6 missed wards).
- **The combo** wears a small lantern cell beside "points" (once the lantern is on the HUD) that fills with the charge
  its moves have sent. The first combo worth keeping (three moves), once run 1's lessons are done, has its tip "Keep
  moving, don't fall" with the combo's own chip as its glyph. The save's first paid combo (worth 1,500 or more, once run
  1's lessons are done) is the middle card "Combo +4,296 / Moves fill your lantern" in place of its callout.
- **A set piece that asks for a move not yet learned teaches it as it plays** (T3's "a set piece"): Mirror Lake's long
  slide brings the drift's lesson, Old Town's and Petal Steps' landings the landing's cue ("Tap when landing"), the
  Blossom Leap's trick the spin's, on any run, three times a run at most, until learned. (On the first build the
  new-player critic's worst fault was exactly this: run 1's set pieces asked for a drift and perfect landings nobody had
  taught.)
- **The arches** give only Long Stride or Owl's Breath, the middle arch empty (see 3).

### Run 2 on

- **"Ride through one"** (an arch's glyph first) as a run's first charm gate comes up, 60 m out, until it is ridden.
  Each arch wears its charm's gist as a tag over its medallion ("a deep crouch", "longer combos", "a free hit"), ink with
  its family's colour as hairline and pointer, in the riders' tags' one batched draw. **The offers line is gone.**
- **"Stay in their wake"** (a ghost's glyph first) the first time in a ghost's wake from 10 s into a run (the start
  is the mood's reveal, a race card and the first gate); held 1.5 s, it is done. (It left round 10's run 4 lessons,
  where a player met it on run 7 at the earliest.)
- **Each arch's tag** steps back to a trace under any of the HUD's boxes (a callout line, a card), as a rider's tag does.
- **The results** say where a paid combo's points went, once, under the fact: "Points 15,942 · your best here" or
  "Points 15,942 · 2,000 to your best".
- **"How to ride"** from the pause card (beside Settings) and from the foot of Settings: a sheet of the rows this save
  has been taught, in the words and glyphs it was taught in.
- **The lamplit line and the ghosts' gift** have tip slots (see 4).

## 2. The tips' rules (T3)

One system, in the lesson lane, with the lessons (`src/game/hints.ts`):

- One lesson or tip at a time, glyphs first; a tip four words or fewer (a lesson stays three).
- Quiet moments only: on the snow (a hop counts), out of a drift and a set piece, the card slot quiet (`Notices.tipQuiet`:
  no danger, set piece or first-time card on it or waiting, none gone in the last 1.2 s; a race card may stand), the
  avalanche not chasing, not tumbling; for the boost and the line also no rider within 10 m.
- 1.2 s after any lesson (`GAP_S`), never in the 6 s after itself (`REST_S`).
- A tip waits for its moment and drops when it passes: the boost while a cell is lit (a ward spends it: it goes and
  waits for the next); the gate until it is ridden; the wake while in it; the combo while it runs; the line and the
  gift up to 6 s after. A tip steps aside at once when a first-time card, a set piece or a danger takes the card slot.
- Up 6 s, twice a run, three runs at most (`TIP_RETIRE_RUNS`); done once its act is done (a boost, a charm taken from
  run 2, a wake held, the line's or gift's tip read 2 s).
- Control Hints off turns every tip off; the first-time cards' news stays.
- Each first-time card once a save, kept in the lesson counts (`save.hints['card.lantern']` etc.: no new save field). A
  save past its first ten runs has met them all; a round 10 save past run 2 that has boosted has met the lantern's card.

**One rule bent, with the reason:** the gate's tip stands with a rider within 10 m. A run's first gate is 110 m from the
start (`START_GATE_Z`), about 5 s in, with the field still together; with the rule kept the tip would almost never show,
and a new save has one gate a run until the Almanac's first page.

## 3. Run 1's arches (435)

`src/game/charmpool.ts`: a save's first run offers `FIRST_RUN_POOL`, Long Stride and Owl's Breath, the two starters that
leave the lantern's rules alone (Comet's Tail never wards, Second Wind empties it on a fall, Guardian Wisp fills it
slower and takes the first hit, Hearthstone gives it back after a boost). With no survival charm the sim deals the middle
arch empty (`offersFor`), so the safe line rides through with nothing taken; the two side arches each give a charm, and
run 1 still says nothing of charms (413). The record carries the pool, so the run replays as dealt; the sim is untouched.

- **Noted for the main lane:** Long Stride steers at 60% while crouched (`sim.ts` 1423), on the run that teaches "Hold to
  crouch". It leaves the lantern alone, so 435 allows it; if a capture shows a new player struggling on it, Owl's Breath
  alone (two empty arches) is the fallback.

## 4. The mech1 lane's slots

`hints.ts` has three tips keyed on mech1's events, `{ type: 'mech', what: 'lamp' | 'lineOut' | 'lineLit' | 'gift' }`
(`game/teach.ts` reads them), in mech1's words from `src/ui/deck/mech.ts`. This branch carries a byte-for-byte copy of
round-11's `src/ui/deck/mech.ts` (the main lane keeps mech1's at the merge; the two are one blob, so the merge is clean):

- `line` (`tip.line`, "Ride all five lamps"): at the save's first lamp of a lamplit line; within 6 s; it may stand with
  the line's own card and chip in the slot and with riders near (the line is its own moment); done once read 2 s.
  Glyph: the lantern.
- `lineMissed` (`tip.lineMissed`, "Thread the lamps clean"): after the save's first `lineOut` (kept in the save's
  lesson counts as `line.out`), at the first lamp of the next line (a lamp 4 s or more after the last); the same rules.
- `gift` (`tip.gift`, "Pass ghosts close"): at the save's first gift; it may stand with a rider near (a gift is a ghost
  close by). Glyph: a ghost.
- "How to ride": the line's and the gift's rows read mech1's `sheet.line.*` and `sheet.gift.*`, shown once their tip has.

mech1's notes put `tip.line` "if the card has gone and the first lamp is still ahead": a moment the events do not name.
The first lamp says the rule as the line is ridden; see 9.

## 5. The word list

- "Combo" and the lamplit line count; **XP waits until run 11** (`game/reached.ts` `XP_RUN`, `xpNamed`): the title's aim
  line says "Level 2 opens the Kite String charm" or "Ride on for level 3", the results' reason "Ride on for level 3",
  the read-out "Level 2.", Details pays gifts alone, the Progress room says "Next: ..." and "Level 3 is next.", the
  Daily room's goals show Done alone, and the goals' intro says "Each one moves you toward your next level". The XP is
  earned and counted as before; only its word waits.
- The plain test's bar is 13 (`scripts/playtest/r10-plain.ts` `TERM_BAR`, tested in `tests/r10plain.test.ts`), with the
  lamplit line a term of its own (the `lamplitLine` line written byte for byte as mech1 wrote it on round-11, so the
  merge meets one line).

## 6. Every hunk in a shared file

Shared by the lane rules (my own lines only, added, nothing reordered or reformatted):

- `src/game/app.ts` (11 hunks): the imports of `Teacher`, `taughtRows` and `FIRST_COMBO_POINTS`; the `teach` field; the
  settings model's `taught` rows; `teach.begin` just before `showHud` at a run's start; the results' `comboPaid`; in the
  frame's beat loop, two cases (a ward's callout and a bank ask for their first-time cards); `teach.frame` after the sim
  events; the HUD model's `combo.charge`; in `onSimEvent`, a charm taken from run 2 marks the gate's tip and a lantern lit
  asks for its card; `riderNear` (a new method) and the hint frame's five new fields; `teach.sync` after the lessons are
  counted.
- `src/game/director.ts` (3): the `offersGistLine` import dropped (now unused); the ward's callout becomes
  `source: 'ward'`, tone `big`; the gate's 'near' beat carries no `say` (its sound stays).
- `src/game/beats.ts` (1): `'ward'` added to the callout beat's `source` union.
- `src/render/world.ts` (3): the `ArchTags` import, its field, and one line drawing the tags between the two
  `mirrorView` calls round `ghosts.update` (into the labels' batch, so no new draw call).
- `src/ui/contract.ts` (5, all added): `TipKind` in `HintKind`, `FirstKind`, `HudTeach`, `HowToRow`;
  `HudModel.combo.charge`; `ResultsModel.comboPaid`; `SettingsModel.taught`; `GameUI`'s optional `teach`, `first`,
  `lanternGain` and `tipQuiet`.
- `src/ui/ui.ts` (6): the imports; the `taught` field; the `hud.onFirst` wiring removed (the HUD no longer raises the
  lantern's card) and `hud.teach` applied on mount; `performed` no longer hides the wake's tip while in a wake; the four
  new methods.

Not on the shared list (another lane's or nobody's), touched for this work, listed so the merge can check them:

- `src/ui/notices.ts`: `first(what, n)` for three kinds, returning whether the slot took it; `hasFirst`; `tipQuiet`;
  the `firstGoneAt` stamp in `advance`; `TIP_GAP_MS`; the `fmt` import.
- `src/ui/fx.ts`: `ward()`, `WARD_WAIT_MS`, `WARD_HOLD_MS`, the `ward` flag on a line, `cashIn` waiting behind a ward's
  line, the timers cleared in `clear`.
- `src/ui/beatsui.ts`: the ward's route (its card, or its line said politely too) and a first paid combo's card in place
  of its line.
- `src/ui/menus.ts`: How to Ride on the pause card and at the foot of Settings, `openHowTo`, `closeTop` closing it first,
  `hidePause` closing it.
- `src/ui/icons.ts`: the `arch` glyph.
- `src/ui/sequence.ts`, `src/ui/story.css`, `src/ui/deck/results.ts`: the results' points line and its read-out; the
  level read out without XP before run 11.
- `src/ui/title.ts`, `src/ui/deck/title.ts`, `src/ui/rooms.ts`, `src/ui/deck/rooms.ts`, `src/ui/results.ts`,
  `src/game/goals.ts`: XP's words gated on `xpNamed` (game/reached.ts) with their XP-free forms; the goals' intro line.
- `scripts/playtest/r10-plain.ts`: `TERM_BAR` and the lamplit line's term.
- Tests: `hints`, `hudlogic`, `director`, `beatsui`, `pacing`, `r10first`, `r10plain`, `deckscreens` brought to the map;
  `tests/r11teach.test.ts` new.

Owned, new: `src/game/teach.ts`, `src/ui/motes.ts`, `src/ui/teach.css`, `src/ui/howto.ts`, `src/ui/howto.css`,
`src/ui/deck/howto.ts`, `src/render/archtags.ts` (the arches' tags are drawn there; the arches themselves are
`src/render/charmgates.ts`, untouched). Owned, changed: `hud.ts`, `hint.ts`, `hint.css`, `hints.ts`, `reached.ts`,
`charmpool.ts` and the `hint`, `hud` and `results` decks.

## 7. The proof (T5)

How it ran: teach0's capture (`scripts/playtest/r11-teach1-capture.js`, its copy with the arches' tags read as words)
rides runs 1 to 6 of a fresh save on the dev server, the game's own bot at a new player's skill with what it has not been
told held back; it presses E (or taps the lantern) 0.8 s after the boost's tip shows. `r11-teach1-board.mjs` makes what a
critic reads: up to 22 frames a run and `words.md`. Two fresh critics a form (opus, extra effort) answered the sheet's
section 1 from the board alone; two fresh markers marked both critics' answers from sections 2 and 3 alone (never the
frames). Question 10 is not asked here (the new mechanic is the mech1 lane's): scores are out of 9, and out of 10 as the
share times 10. Everything under the main checkout's `shots/r11/teach1/`: `cap1/` (raw, frames, digests), `board-keys/`,
`board-touch/`, `sheet/` (the key, the answers), `pairs-*` and `pairkeys/` (the keys outside the pairs' folders),
`first5-*`.

### The captures

- **Keys** (`cap1/keys`, 907 x 510, High, 05:15 to 05:30): runs 1 to 6 (Pinecrest, Frostfang twice, Ember, the Daily, The
  Old Run), 0 console errors. Run 1: the lantern lit at 7.5 s with "Lantern lit / Gold lights fill it" at 8.0 s; the boost
  tip "E Press to boost" under the lantern at 13.3 s, pressed at 14.1; the first ward at 14.0 s, its card "Your lantern
  saved you / It took the crash"; a later ward's line at 58.2 s; the first paid combo's card "Combo +2,448 / Moves fill
  your lantern" at 82.9 s with that ward's line beside it. Every ward said (3 of 3; round 10's keys capture: 1 of 6). Run
  2: "Stay in their wake" at 2.3 s (held, done), "Ride through one" at 3.5 s over three tagged arches ("long boosts",
  "falls are free", "lantern back"). The run 1 arch: the middle, empty (nothing taken). Two lessons or tips at once: none.
  - This capture predates two fixes made from it: the lantern's name on the HUD from its arrival (run 1 showed the cells
    without "Lantern" until the boost tip, 7.5 to 13.3 s), and a tip stepping aside when a first-time card comes (the
    boost tip and the first ward's card shared 1.5 s).

- **Touch** (`cap1/touch`, 800 x 450, Medium, 05:41 to 05:55): runs 1 to 6 (Pinecrest twice, Frostfang, Ember, The Old Run,
  Pinecrest), 0 console errors. Run 1: "Lantern lit / Gold lights fill it" at 12.5 s, the first paid combo's card at
  14.9 s, "Tap here to boost" beside the button at 24.6 s, the first ward's card at 28.2 s. Every ward said (4 of 4: the
  first as its card, three lines; round 10's touch capture: 2 of 3). No fall without a ward in six runs, so no combo was
  lost on screen.

### The sheet, keys

| | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Marker 1 | Marker 2 | This lane |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Critic A | 1 | 1 | 1 | 1 | 1 | 0.5 | 1 | 1 | 1 | 8.5 | 8.5 | 9 |
| Critic B | 1 | 1 | 1 | 1 | 1 | 0.5 | 0.5 | 1 | 1 | 8 | 8 | 8.5 |

- **Keys: 8.25 of 9 by the markers' mean, 9.2 of 10** (critic A 9.4, critic B 8.9). The bar is 9. Round 10's keys
  capture scored 8.3 on the same sheet (teach0 6).
- Both markers agreed on every question. What held it back: question 6 (both critics sure moves grow a combo, the bar
  under it "a timer" a guess) and, for critic B, question 7 (the lantern half "a strong guess" from the card "Moves fill
  your lantern" and the combo's small cell). The lantern's questions (1 to 5) were sure on both, every one.
- What the critics found unclear: why a full lantern did not save a fall in run 3 (that run held Second Wind, "falls are
  free": a fall empties the lantern; its tag said so, its rule was not); "Light stolen" (round 8's steal, which the mech1
  lane replaces with the gift); how long a charm lasts; and the Old Run's frozen first 9 s after the Daily (teach0's
  finding 10, perf's).
- What taught them most, both: run 1 at 13 to 14 s, the boost tip under the lantern, then the first ward's card with a
  cracked cell.

### Blind pairs, keys

Eight moments, the map's frame against round 10's at the same kind of moment from teach0's keys capture of the round's
base (`cap2/keys`), sides by a seeded hash (`pairkeys/keys.json`); a fresh critic who read ART.md 1 and 10 first was
asked which side would better help a new player understand what is going on and what to do, without getting in the way.

- **The map picked in 6 of 8** (the bar 2 of 3): the quiet ride with the lantern, the boost tip, the first ward's card, a
  later ward's line, the first paid combo, the arches' tags with "Ride through one" ("each arch has a short label saying
  what it does").
- Lost: the first lit cell (its card stacked under the race card, the combo and a landing line: "a card, the combo and a
  landing line in the top centre") and a combo moment (round 10's frame had a race to a line with its distance; the map's
  a clean ride: content, not HUD).
- Its fixes that were this lane's: a first-time card and a tip on screen together (fixed: a tip yields to the card at
  once); the boost tip under the lantern repeats the key cap's "E" (kept: it points at it). Its others are not this
  lane's or are the map's on purpose (the first ward and first paid combo as cards, later ones as lines).

### The sheet, touch

| | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Marker 1 | Marker 2 | This lane |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Critic A | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0.5 | 1 | 8.5 | 8.5 | 8.5 |
| Critic B | 1 | 1 | 1 | 1 | 0.5 | 1 | 1 | 0.5 | 0.5 | 7.5 | 7.5 | 7.5 |

- **Touch: 8.0 of 9 by the markers' mean, 8.9 of 10** (critic A 9.4, critic B 8.3); the bar is 9. Round 10's touch
  capture scored 8.9 on the same sheet. The markers agreed on every question (and, more leniently than the keys markers,
  gave question 6 its point for "sure" on moves one after another with the clock a guess).
- What held it back: question 8 (both critics: falling, "a guess: I never actually saw one lost": no combo was lost in
  six touch runs), question 5 for critic B (unsure whether one lit cell is enough; the boost tip came when all three were
  lit), question 9's why for critic B.
- What taught them most, both: run 1 at 24 to 28 s, "Tap here to boost" pointing at the button, then the first ward's
  card, the gold bubble and a crossed cell.
- Answer to question 8: the first combo worth keeping now has a tip, "Keep moving, don't fall", with the combo's chip as
  its glyph (T2 and T3 cover the combo's first moment; teach0 found the same gap in its storyboards). Re-measured on a
  second touch capture below.

### Blind pairs, touch

The same eight kinds of moment against teach0's touch capture of the base (`cap1/touch`), sides by a seeded hash
(`pairkeys/touch.json`), a fresh critic, the same question: **the map picked in 6 of 8.** Lost: a quiet ride (round 10's
frame had a pass line explaining a place lost: content) and the boost (round 10's run 2 frame had the lit card and the
lesson together, "says what the meter is and how it fills"). Its worst fix that was this lane's: a callout line printed
over the arches' tags (08-A). Fixed: an arch's tag steps back to a trace under any HUD box, as a rider's tag gives way.

### The first five minutes, keys

A fresh critic as a 12-year-old on a games website, runs 1 and 2 (58 frames and their words): **6 of 10** on the first
build (the bar is 8; round 10's 6.1 was over frames at every size). Its worst: set pieces asking for moves nobody had
taught (Mirror Lake's long drift and Old Town's perfect landings on run 1); the ward's card then a "Wipeout" two seconds
later (a second crash with the lantern spent); "Light stolen" and piles of combo figures; run 2's start (the mood's
reveal, a race card and the arches inside five seconds); the blizzard hiding what set pieces named. It named the
title's promise, the steer and crouch lessons, the race pill and "Lantern lit / Gold lights fill it" with the save's
bubble as what helped most.

T3 lists "a set piece" among the first moments the tip system covers, and the map had left it out: so a set piece
asking for a move not yet learned now teaches that move as it plays, on any run (see 2).

### The sheet, touch, second capture (the combo tip in)

`cap2/touch` (06:52 to 07:07): runs 1 to 6 on the build with the combo's tip, the set pieces' lessons and the wake's wait
(Pinecrest, Pinecrest, Frostfang, Ember, Pinecrest, The Old Run), 0 console errors. Run 1: "Lantern lit" at 12.6 s, the
first paid combo's card at 15.0 s, the first ward's card at 16.0 s, "Keep moving, don't fall" at 25.2 s, "Tap here to
boost" at 27.6 s, the drift's lesson as Mirror Lake asked for one at 60.5 s. Every ward said (7 of 7). Two fresh critics
(`board-touch2/`), two fresh markers (`sheet/touch2-answers.md`):

| | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Marker 1 | Marker 2 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Critic A | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0.5 | 1 | 8.5 | 8.5 |
| Critic B | 1 | 1 | 1 | 1 | 1 | 1 (0.5) | 1 | 0.5 | 1 | 8.5 | 8 |

- **Touch: 8.375 of 9 by the markers' mean, 9.3 of 10** (the bar 9; the first touch capture 8.9). Question 5 is now sure
  on both ("ready when it's solid gold to the top"); question 8 still "a strong guess" on both: neither saw a combo lost
  (every crash in a combo was warded), though both cited "Keep moving, don't fall" for it.
- Both named run 1's 12 to 16 s as what taught them most: "Lantern lit / Gold lights fill it", "Combo +3,942 / Moves fill
  your lantern" and "Your lantern saved you / It took the crash" in four seconds, then "Tap here to boost". One noted they
  came while race lines flashed, "so they were easy to miss".

### The first five minutes, third reading (the final build)

`cap3/keys` (08:10 to 08:15), runs 1 and 2 on the final build: no two tips at once on either run, Mirror Lake's drift
lesson 0.8 s before its card, the boost tip at 30.0 s on a straight (13.4 s before, into a bend), 0 console errors. The
same question to a fresh critic: **6 of 10**. Its worst five: a race against Juno Vale said "You beat Juno Vale" twice
and then "Juno Vale beat you", with the first ward's card and then a "Wipeout" two seconds later between them; run 2's
start (the mood's reveal over the old finish, a blizzard whiting out the arches as "Ride through one" came, "What's a
charm?"); the lantern's words ("Light stolen" before anything, "Gold lights fill it" then "Moves fill your lantern" read
as two answers to one question, a light storm's "Caught 15 of 48"); the set pieces' asks and fails; too much at once
(seven things at 12.9 s, one of them the combo's tip). What helped it most: the first lessons, the race pill into "You
took the lead", "E Press to boost" pointing at the meter, Serac Gate's falling bridge.

Three readings on three builds scored 6 each; the faults it names have moved off this lane's pieces (the second
reading's three were fixed) onto the race's lines, the moods' reveal, the set pieces and the gift's predecessor. One
remains this lane's to weigh: the lantern card's line and the combo card's line answer "what fills it" one source each,
and this reader took them as contradicting; the sheet's six critics all read them as two sources.

**Both forms now meet the bar by the markers' mean: keys 9.2, touch 9.3.**

### The first five minutes, second reading

The same critic's question on runs 1 and 2 of `cap2/keys` (the set pieces' lessons and the combo's tip in): **6 of 10**
again. It named the steer and crouch lessons, the race and "Your lantern saved you" with the save's bubble as what helped
most. Its worst: the set pieces' own asks on run 1 (rings it could not see how to reach, "Drift both ways" whose lesson
came two seconds after its card, "Perfect landings in a row" before "perfect" is taught); a boost followed by a crash
("it felt like boosting made me crash": the tip had come before a bend); run 2's first five seconds (the mood's reveal, a
race card, the arches, and two tips on top of each other); "Light stolen"; "Lantern lit" not saying what the lantern is
for until it saved them. Fixed from it in this lane: never two tips at once (no lesson hands straight to another), the
boost's tip only on a straight, a set piece's lesson from as its card comes up.

## 8. ART.md 10 text for the main lane (replacing the sentences named)

- In "The HUD is four things": "Top right the lantern (from run 2, the moment it is first lit; ..." becomes: "Top right the
  lantern (on run 1 once steer, crouch and jump are done or its first cell lights, from the start of every later run;
  "Lantern" stays under its cells, and once the boost's tip has shown the key cap beside it says the act in the player's
  own layout, "E Boost"; on touch a round button over the right thumb with its word under it)".
- New, after "Everything else comes when it matters and goes": "**Charge is seen reaching the lantern (round 11).** A
  spirit light taken sends a soft marigold mote from the rider to the cell it fills; a style move's share flies from the
  combo's own small lantern cell beside "points" (it fills with the charge the combo's moves have sent), or from the rider
  with no combo up; a full lantern takes nothing and shows nothing. The filling cell's top edge is the lantern's
  white-hot core; a cell that lights rings once. A boost sends the spent cell's light back to the sled; a ward cracks the
  cell it spent for a moment, arcs its light to the rider and rings round the sled. A dozen motes at most, transform and
  opacity only; reduced motion sends none."
- In "One callout line": add "a lantern's save ("Your lantern saved you", marigold), which never loses the slot: it waits
  at most 0.6 s behind a race word, and the combo it banks waits behind it".
- In "One card at a time", the middle card: "middle, with its glyph on a marigold disc (ink on it), for a thing met for
  the first time on the save: the first lit cell ("Lantern lit / Gold lights fill it"), the first ward ("Your lantern
  saved you / It took the crash"), the first paid combo ("Combo +4,296 / Moves fill your lantern", in place of its line)".
  A first time refused while a set piece holds the slot is said at the next one.
- In "A lesson stands at the foot of the screen": add "**First-time tips (round 11)** share the lesson lane, one at a time,
  four words or fewer, glyphs first, only in a quiet moment (on the snow, out of a set piece, the card slot clear of a
  danger, a set piece and a first time; for the boost no rider within 10 m) and dropped when their moment passes: the
  boost at the first quiet lit cell from run 1 (keys and a pad: under the lantern with a caret up at its key cap; touch:
  beside its button, "Tap here to boost"), "Ride through one" as a run's first charm gate comes up from run 2, "Stay in
  their wake" in the first wake from run 2, and the lamplit line's and the gift's first moments. Each up 6 s, twice a run,
  three runs at most, once a save."
- New: "**The charm arches wear their gists (round 11).** From 60 m out until ridden, each arch has a tag over its
  medallion in the riders' tags' style: ink, its family's colour as hairline and pointer, the gist in off-white ("a deep
  crouch", "longer combos", "a free hit"). Far off they stand in a row in the arches' order and part as the gate comes
  close; never on a save's first run. No line on the callout names the offers."
- In the results: "...then one fact on an ink chip ...": add "and, where a combo paid, one quiet line under the word
  saying where its points went ("Points 15,942 · your best here", or "· 2,000 to your best")".
- New: "**How to ride (round 11)** is a sheet from the pause card (beside Settings) and the foot of Settings, Back to
  where it was opened: a row for each thing the save has been taught, its glyphs in the player's way of playing, its
  name and its words as they were taught. Nothing on it is new to the player."
- In "Words (round 10)", the word list: "The first ten runs name thirteen things: ghosts, charm, perfect landing,
  lantern, boost, combo, medal, gifts, level, missions, the Daily, The Twelve and the lamplit line. XP waits until run
  11, as the later systems do."

## 9. What the main lane must decide (with this lane's recommendation)

1. **Merge the teaching map as built.** The sheet on captures of the game, two critics and two markers a form: keys 9.2
   of 10, touch 8.9 and then 9.3 with the combo's tip (round 10's captures: 8.3 and 8.9); blind pairs 6 of 8 on each
   form against round 10's frames. Recommend merging; the one miss left on every reading is how a combo is lost, which
   a capture where every crash in a combo was warded cannot show, and which the combo's tip now says.
2. **mech1's words in the tip slots** (its `deck/mech.ts`: `tip.line`, `tip.lineMissed`, `tip.gift`, `sheet.*`). This
   branch carries a byte-for-byte copy of round-11's `src/ui/deck/mech.ts` as its placeholder, so the merge meets it
   cleanly, and keys the slots on mech1's events: `line` at the save's first lamp, `lineMissed` at the first lamp of the
   line after the save's first `lineOut`, `gift` at the first gift. mech1's notes put `tip.line` "if the card has gone
   and the first lamp is still ahead", a moment the events do not name; recommend keeping the first lamp (it says the
   rule as the line is ridden) unless mech1's sim adds a "line in sight" event. The line's own tips may stand with its
   card and chip in the slot.
3. **The word list's term line** (`scripts/playtest/r10-plain.ts`): mech1 added the same `lamplitLine` term; this branch
   now writes it byte for byte as mech1 did, and adds `TERM_BAR = 13`. At the merge keep one line.
4. **Run 1's arches:** Long Stride and Owl's Breath, the middle empty (435's call, built). Long Stride steers at 60%
   while crouched on the run that teaches crouching; recommend Owl's Breath alone if the main lane's own capture shows a
   new player fighting it.
5. **The new-player critic's 6 of 10** (three readings, three builds; the bar is 8). Recommend treating it as the
   round's, not this lane's alone: by the third reading every fault it named was another system's (a race said won and
   then lost, a ward and a wipeout two seconds apart, run 2's start under the mood's reveal, the set pieces, "Light
   stolen"), and the second reading's three that were this lane's are fixed. If the main lane wants this lane's last
   lever, the combo card's line could say "too" ("Moves fill it too") so the two cards read as two sources. Its worst
   faults on the first two readings were the set pieces' own asks (rings flown at a kicker, "Perfect landings in a row" named on run 1 before
   perfect landings are, a falling bridge the camera does not show, a ropeway not seen in the blizzard), run 2's crowded
   start (the mood's reveal, a race card and the first gate inside five seconds) and "Light stolen" (mech1's gift
   replaces it). This lane's part (set pieces teaching their move, one tip at a time, the boost on a straight) is built.
   Recommend course1 and the main lane give run 1's set pieces a tell before the card and their own word for "perfect"
   before run 3 (`Old Town: Perfect landings in a row` on run 1), and that the reveal on run 2 waits until the first gate
   has been ridden.
6. **XP waiting for run 11** touches the title's aim line, the results' reason and read-out, Details, the Progress and
   Daily rooms and the goals' intro (listed in 6). Recommend keeping it: XP was the only one of the first ten runs'
   twelve terms a new player never needed.
7. **The pause card's fourth button.** How to Ride stands beside Settings and the four share two even columns; recommend
   keeping it on the card (T4 asks for both ways in).

## 10. Still short

- **No person has played it.** The pilot is the game's own bot with what it has not been told held back; the critics
  are models reading frames and words. The sheet measures what the screens make it possible to know.
- **The measure moves by about a point on the same frames** (as teach0 found): the two keys markers gave question 6
  half where the touch markers gave it whole on near-identical answers.
- **The new-player critic stayed at 6 of 10** on three builds (see 9.5 for why and whose).
- **Motion is judged from frames:** the motes, the lit ring, the crack and the arc were seen in captures as single
  frames and read by critics as such; nobody has judged them in motion at 60 fps against a race.
- **Frame cost:** the motes are a dozen pooled DOM nodes animated on the compositor (transform and opacity), the tags a
  handful of quads in the labels' existing draw; neither was timed on Low (smooth1's sitting should include a run with
  the lantern filling).
- **The phone held upright** was looked at for How to Ride only; the HUD's pieces there were not captured.
- **A pad** was not captured; its glyphs follow the keys' (X for the boost).
- **The mouse** reads the keys' glyphs on How to Ride (the UI root has no mouse class).
- **The first lit cell's card** is refused while a set piece holds the slot and asked for again every half second while
  a cell is lit; on a run that lights its first cell in a set piece and spends it before the piece ends, the card waits
  for the next lit cell.
- **The first-time cards were not shown to a first-time reader in a round 10 save past run 10** (they are skipped there
  by design).
