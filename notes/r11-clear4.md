# Round 11, clear4: the last point of the first five minutes

Branch `r11-clear4`, cut from round-11 at 67e3a759 (clear3 merged, DECISIONS 439). Brief: `notes/r11-briefs/clear4.md`.
The bars: the new-player critic at 8 of 10 (two fresh critics a reading, mean 8 or more), the sheet at 9 on both forms
(touch stood at 8.9), blind pairs for each changed HUD, card or results frame (the old frame picked in at most 1 of 3).
Three readings at most.

## 1. The faults and their fixes

Worst first, as the brief lists them (clear3's fourth reading and DECISIONS 439's calls).

### Item 1: the lantern's job before its first save

- **The card said how it fills, not why.** "Lantern lit / Gold lights fill it" becomes "Lantern lit / It takes your
  crash". DECISIONS 439 wrote "It takes a crash for you"; that is six words on the card slot, and the HUD's four-word
  bar (tests/r10plain.test.ts, "short lines: HUD callouts, hints and cards 4 words or fewer") holds. "It takes your
  crash" says the same in four, and the save's own card answers it: "Your lantern saved you / It took the crash".
- **What fills it is a tip now.** A new first-time tip, `lights`: "Gold lights fill it", a gold light's glyph first,
  hung under the lantern on keys, a mouse and a pad (as the boost's tip is) and by its button on touch. It comes at a
  gold light taken once the lantern is on the HUD (game/teach.ts `lightsSince`), within MOMENT_TIP_S of it, before the
  combo's tip, and is done once read TIP_READ_S. So the order a new player meets is: the lantern on the HUD, how it
  fills (the tip), what it is for (the card at the first lit cell), the save's card, the combo's card ("Moves fill your
  lantern"). The sheet's question 2 rested on the old card's words; the tip carries them now.
- **Run 1's lantern came onto the HUD with the combo's tip**, at 16.5 s beside the race card and two passes: the HUD
  heard the lessons were done only when the next tip showed (the jump is counted by the app, so no sync followed it).
  On run 1 the lantern now comes in on its own beat, LANTERN_IN_S (1.5 s) after the three lessons are done, or at once
  when a cell lights first (teach.ts `frame`); `sync` no longer brings it in on run 1.
- **The save's card came on the second crash.** The first save's card was refused (in the air, or another card up)
  and the save was a callout in the pile-up. The save's card now goes up on the first save in the air, and over a race
  card, a stage or another first-time card, which go back and wait (notices.ts `first`, `push(b, first)`); only a set
  piece, a danger or the reveal still refuse it.
- **"Wipeout: lantern empty" over a part-gold cell.** It reads "Wipeout: lantern not lit", which is what the cell shows.

### Item 2: the crash pile-up (run 1, 34 to 40 s)

- **A crash's burst says fewer lines, the worst news kept** (beatsui.ts, BURST_MS 3.5 s from a save or a fall, started
  again by each one in it). Kept: the saves (the first is its card), the wipeouts, the falls left and the falls card, a
  combo lost, a combo of 1,500 or more, the first rider past you. Left to the HUD: a smaller combo (the score shows it),
  the kilometres, "Survived", landings and close calls, others' news, the later riders past you (the place says them).
- **The save's 14,928 combo was never said**, and "Combo +120" for a later, smaller one looked like the crash eating the
  points: fx.ts kept one waiting bank behind the save's line and a later one replaced it. The biggest waiting is the one
  said now, and a smaller one after it shows the score alone.
- **"After that, you're out" did not say out of what.** "2 falls left / Then your run ends"; at the last, "No falls left
  / Another ends your run" (four words each, the HUD's bar).

### Item 3: run 2's first 4 s

- **The gists.** "boosts, no saves" (read two opposite ways) becomes "faster boosts, no saves"; "refill after boosts"
  becomes "lantern refills after boosts"; Guardian Wisp's "first crash free" becomes "first crash each stage"
  (DECISIONS 439). A gist may run to four words: the rule in tests/r8play.test.ts says two to four, and the offers
  line's width check retired with the line (charmcopy.ts `offersGistLine` removed; it had no caller since the arch
  tags). The deck's `charm.offers` and `charm.offer` words are left for the main lane to retire with the books.
- **The opening shot:** a cut behind the rider from run 2 on; section 1a (the probe and the fix).

### Item 4: the race's end and its first seconds

- **"Reach the banner first"** names a banner no reader saw; what is seen at the end is two tall posts of light in the
  rival's colour. "Reach the pillars first", and its result "First to the pillars", and the director's "Race to the
  pillars".
- **Six new things in 1.3 s at 15 to 17 s.** The lantern now comes in at about 10 s (item 1); the lights' tip follows
  it at a gold light; and no tip starts under a race card in its first 1.5 s, or while one waits (notices.ts
  `raceCard`, hints.ts `quiet`), so the combo's tip no longer comes up beside the race card.

### Item 5: words and numbers that do not match

- The title's "Overtake ghosts to open new mountains" reads "Beat ghosts to open new mountains", and its other
  "Overtake ... to open / to unlock" lines say "Beat", as the results count (DECISIONS 439).
- "Land 2 jumps perfectly" reads "Land 2 good landings" in Details before run 3, the HUD's words for it then
  (missions deck `mission.perfect.early`, results.ts).
- "Level 3" on run 2's results reads "Level 3, from your runs" the first time it shows (sequence.ts, the second run's
  results).
- "2,161 to your best score" beside a win reads "Points 47,802 · your best score 49,963": your best's figure, not a gap.
- "+150" beside "x2 900 points": the line that starts a combo gives its points to the combo's figure as the combo comes
  up (fx.ts `foldIntoCombo`, hud.ts `onComboIn`), so "Jumped over it" stands beside "x2 900 points".
- The score counting after the finish: from the finish (its bonus in, 0.3 s) to the results the HUD's figure holds
  (hud.ts `holdScore`). The sled coasting past the line still adds its metres to the run's points (sim.ts `score`
  counts `maxZ`), so the results' figure is a few dozen points over the HUD's last; that is the sim's, closed this
  round (section 7).
- Gablefall and a charm opened only in Details: a new mountain's card says the rest under its name, "Also opened:
  Gablefall, The Ember Step charm" (sequence.ts `alsoOpened`).

### Item 6: smaller

- **A rider passing you is not stepped back** into the callout line after a line of yours cuts it short (fx.ts `side`:
  a passed-by word is marked stepped, so the next line retires it). Your own pass may still step back once.
- **A stage card's ghost line**: the rider's name in its kind's colour, the gap in the card's own off-white when ahead
  and a step dimmer when behind or level (notices.ts, style.css `.gs-line-gap.is-split`).
- **"Survived X" just after a crash at X**: left out in a crash's burst (item 2).
- **"Stay in their wake" while 1st**: the wake's tip waits while you lead the race (hints.ts `leading`, from the
  frame's standings).

### 1a. Run 2's opening shot (camera.ts)

The probe: `scripts/playtest/r11-clear4-lens.js` (`r11-clear4-lens.sh <name>`, keys form, one browser under the slot). A
fresh save rides run 1 from the title, is crashed out (the sim's crash and the app's, as r10-play.js does), presses Run
Again; run 2 is set down 60 m short of the line, finishes, and Run Again again. Each opening is sampled every frame for
6 s from the run's first tick (the lens's mode, its distance to the rider, where it stands behind, up and aside, the
rider's place on the screen, the first gate's distance), with a player's steer at 0.3 to 0.9 s and 1.4 to 1.9 s, and
frames at set times. Raw output: `shots/r11/clear4/lens3/` (before, no steer), `lens4/` and `lens5/` (after).

- **The fault.** A run's start set the lens's mode to the chase but did not move it: it stood where the results left
  it (the hero frame by the wreck, or the finish town's swing 4.4 km down) and flew up the course at the chase's
  follow rate, low over the snow (its height follows faster than its distance). Worse, the hold (round 10's carve
  distance, `holdDistance`) learned the fly-in's distance while it flew, and the first steer held the lens there: in
  lens3's finish case the rider rode its first second and a half with the lens 270 m off (b -257 to -130 m, a -88 to
  -239 m, the gap pinned at 272.6 m). With no steer the lens came in within 0.4 s, then the run-start reveal rode it
  1.1 m further back, 1 m up and 1 m aside until 1.8 s and pushed in until 3.4 s: the push-in came as the first gate's
  tags came up (the gate stands about 108 m out; its tags show from 90 m, at about 1.2 s, and are whole from 80 m).
- **The fix.** A run's start from anything but the title's shot (run 2 on: the results' hero frame, the finish's swing,
  a narrow screen's chase or crash lens; also a restart from the pause) is a cut: the lens stands at the chase's own
  framing on the run's first frame, at the follow's lag behind its set point (so the rider does not shrink over the
  first quarter second), its travel direction the rider's, the hold unlearned. On those runs the high-back reveal is
  not ridden: since first2 the mood's reveal waits for the first gate, so it only pushed in as the gate came. The hold
  neither learns nor keeps a distance more than 4 m past the set point and the follow's lag (`HOLD_FLY_M`), so no
  fly-in can be held, run 1's included. Run 1 from the title keeps its fly-in and its reveal.
- **After** (lens5): run 2 from a crash and run 3 from a finish open with the lens 3.2 m behind and 1.7 m over the
  rider on the first frame, and it stays within 2.8 to 3.6 m behind through the steers and the gate (the aside is the
  steer's own lean, under 1.3 m). Looked at: `lens5/keys-fromFinish-0.1s.png` (the rider under the start banner, the
  chase framing) and `-1.2s.png`; `lens4/keys-fromCrash-3.2s.png` (settled behind, the three tags clear over the
  arches).
- **Seen, not this lane's:** run 1's fly-in from the title passes beside the rider at 0.6 to 0.9 s (the lens comes
  from down the course, ahead of the rider; the rider is off the screen's edge for a few frames, with or without a
  steer: lens3 and lens4 `fromTitle`). And the finish's Run Again waited 4.6 to 4.8 s before its run began: the mock
  platform's midgame ad (platform/mock.ts), not a fault.

## 2. Hunks in shared files

(Listed against 67e3a759.)

The lane's own files (the deck's words, results.ts, beatsui.ts, hud.ts, notices.ts, hints.ts, teach.ts, charmcopy.ts,
the gist rule in r8play.test.ts, fx.ts's step-back, camera.ts's opening shot) are not listed. Every hunk outside them:

- `src/game/app.ts` @@ -3706 (the ghosts' unlock loop, +1 -1 and a comment line): its `unlockedMountains` entry
  gains `ghosts: m.unlockGhosts`. @@ -5195 (updateHints' frame, +4): `lightsSince: this.teach.lightsSince`,
  `raceCard: this.ui.raceCard?.() ?? false` and `leading: this.frameStandings?.rank === 1`, with a comment line. Nothing in `startRun`, `ride`, the switch or
  `ui.showHud`'s call site.
- `src/ui/contract.ts` @@ -345 (`UnlockedMountain` gains the optional `ghosts?: number`, with its doc line), @@ -594
  (TipKind gains `'lights'`, a comment line) and @@ -669 (GameUI gains the optional `raceCard?(): boolean`, with its
  doc line).
- `src/ui/ui.ts` @@ -622 (+5): `raceCard()`, which asks the notices.
- `src/ui/fx.ts` (its step-back is the lane's; the rest listed): @@ -77 `COMBO_FOLD_MS`; @@ -224 and -239 the
  `bankWait` field, `hud.onComboIn` set in the constructor and `foldIntoCombo`; @@ -298 the step-back (a passed-by word
  marked stepped); @@ -568 `clear` empties `bankWait`; @@ -722 `cashIn` keeps the biggest waiting bank and says a smaller
  one by the score alone.
- `src/ui/hint.ts` @@ -31, -61, -80, -209, -242, -253, -304: the lights' lesson (its words, a gold light's glyph, no
  thumb), placed and laned as the boost's tip is (`AT_LANTERN`); @@ -124 and -136 the boost's done words and their
  1.6 s (`BOOST_DONE_MS`). `src/ui/hint.css` @@ -103 (+5): the gold glyph.
- `src/ui/sequence.ts` @@ -121 (`pointsLine` passes `best`), @@ -279 (`alsoOpened`, +8), @@ -473 (the mountain card's
  kicker with the ghosts beaten, and its "Also opened" line), @@ -514 (the level's ", from your runs" on run 2's
  results).
- `src/ui/style.css` @@ -1535 and -1548: the place's down arrow (0.86 em, an ink edge) and the places lost at 0.92
  white; @@ -2197 (+10) the stage card's number (`.gs-line-n`); @@ -2213 (+14) the stage card's split ghost line
  (`.gs-line-gap.is-split`, `.gs-line-who`).
- No hunk in `director.ts`, `race.ts`, `beats.ts`, `world.ts` or `hud.ts show()` (smooth3's line there is untouched).

## 3. The readings

A reading is clear3's: runs 1 and 2 by keys (907 x 510, High), at most 40 frames a run (`r11-clear4-board.mjs`), the
words file, ART.md 10 with this build's words (`shots/r11/clear4/critic/art-10.md`) and clear3's question
(`critic/first5-question.md`), two fresh critics (opus, extra effort), each told only the folder.

### Reading 1 (612d2ab4 and 4e4f56bf, `shots/r11/clear4/first5-keys1/`): 7 and 7, mean 7.0

The capture is runs 1 to 6 by keys and by touch (`shots/r11/clear4/r1/`, console clean on both). Both critics' worst,
in their words and order:

- **The lantern's story out of order** (both: first or third). It came onto the HUD at 9.7 s with no words; "Gold
  lights fill it" came at 28.4 s, after the meter was already full (the tip waited for a gold light taken in a quiet
  moment, and the race card, its 1.5 s and the combo's tip held the lane); "It takes your crash" at 31 s; then "Press to
  boost" spent a cell and nothing said a boost spends a save. Both called the save's card the moment it clicked.
- **Run 2's crash protection** (critic B's worst): "unlimited falls" taken on a save that had never fallen (run 1 had
  no fall, so no falls card), then the lantern and Guardian Wisp saving it as well. "first crash each stage": no card
  ever says "stage" (the stage card reads "Timberline Glades 0:45.2", taken for a checkpoint).
- **The races** (A's second): "Beat Juno in 300 m" as you pass her; the pillars out of sight when the card says them;
  two riders past in 1.5 s; lost with no word of how to win.
- **The top centre stacked** (both), **words before meaning** (both: "Light from Pip Thistle", "Jumped over it", "Level
  3, from your runs", "The Ember Step charm", "The First Drop / Fly the high rings"), and **numbers that disagree**:
  the HUD's last score 58 under the results on both runs (the coast past the line; the sim's), "Old Wren passed you"
  for 0.2 s before the place and the pill moved, Old Wren's time 2:09.0 and 2:09.6 on two runs.
- **Run 2's first frame** (both): the last results showing through the START banner at 0.0 s. That is the fault
  smooth3 fixed on round-11 (`ui.cutResults`); this branch predates it. From reading 2 the boards leave out a run's
  frames before 0.1 s, and say so here.
- **The pale "▼"** by the place ("3rd 2", critic B, frames 011 and 057).

Helped most (both): the three lessons with their ticks, the save's card with its bubble, the results' one button with
its reason, the ghosts' personality and the rivalry tag, the charm tags and the line naming the charm taken.

**Fixed after reading 1** (worst first):

- The lantern's story in order: on run 1 its arrival on the HUD is itself the lights' tip's moment (`teach.ts`,
  `lightAt` set as the lantern comes in, when the lights' tip has not been read), so the meter never comes in without
  "Gold lights fill it". The boost's lesson, once done, says what it cost: "Boosting spends a save" (`hint.boost.done`,
  held 1.6 s where the other done words hold 0.9 s). A boost costs a full lantern, as a save does (sim.ts startDash).
- Second Wind's gist "unlimited falls" becomes "falls never end runs": it said what happens at a fall, not a count.
- A stage card carries its number, "STAGE 2", small over its name (`card.stage.k`, `notices.ts` `.gs-line-n`), so the
  word "stage" is met before a gist uses it. Its own line: "Stage 2: The Hotel Straights 1:12.4" ran past the four
  words.
- The down arrow by the place: 0.86 em with an ink edge, and the places lost at 0.92 white (it was 0.7).

Not fixed, and why: the race card's "Beat Juno in 300 m" as you pass her is the director's call on when a race starts
(director.ts, race.ts), and the pillars are the world's; "Jumped over it" is clear3's words, kept; the score's coast is
the sim's (section 7); the stacking at the top centre is the notices' queue, which smooth4 now owns before the first
picture.

### Reading 2 (224035b1, `shots/r11/clear4/first5-keys2/`): 6 and 6, mean 6.0

The capture: `shots/r11/clear4/r2/`, console clean on both forms (no errors, no warnings). The board leaves out run 2's
frames before 0.1 s (`BOARD_FROM=0.1`, above). Run 2 here met more than reading 1's did: nine riders, The First Drop's
rings, a Clear Skies reveal with the Spirit Train event, and four crashes. Both critics' worst, in their order:

- **The set pieces asked for what the screen never showed** (B's worst, A's second): "Fly the high rings" with the
  rings over the rider's head and nothing said of how to reach them, failed in 4 s (059 to 061); "Spirit train: ride
  behind it" with no train in any frame, then "Train ridden: 5.9 s" (051, 062, 069); the race's pillars out of sight
  until it was lost (010 to 015); the wide, washed-out shots at the lantern's gold ring (016 to 018).
- **The top of the screen at the busy moments** (A's worst): the race card, the combo, a pass line, the danger's sign
  and the lights' tip in one frame (010), three passes in a second; run 2's first 3 s with the tags, the gate's tip,
  the pill, the combo, a pass line and the "Your best" chip (046 to 048).
- **The race contradicting itself** (B's second): "You passed Juno Vale" and "Beat Juno in 300 m" in one frame; two
  riders past in a second; "Juno Vale got there first" with no word of her coming back.
- **"save" met unexplained** (both): "Boosting spends a save" after a card that said "It takes your crash"; "faster
  boosts, no saves"; and "first crash each stage" read as half a sentence. The tip box over the combo's "points" (023,
  024). "Gold lights fill it" then "Moves fill your lantern" read by B as two answers.
- **Words before meaning and numbers that disagree** (both): "Jumped over it" (nothing seen), "Landed" in the air,
  "Survived Last Orders", "Normal snow", "Level 3, from your runs", the HUD's last score under the results' (the coast),
  a rider's tag on the rider's hat, "Your best passed you" with another rider on the pill, run 2's results not saying
  why Frostfang opened.

Helped most (both): the lessons with their ticks, the lantern taught a step at a time ("Gold lights fill it", "Lantern
lit / It takes your crash", "Press to boost", the save's card), the results' one button and its reason, the wake's tip
and its tick, "Guardian Wisp saved you", the "Your best" ghost, "You lost 8.8 s to Old Wren in the last stretch".

**Fixed after reading 2:**

- One word for what the lantern does: its card says "It saves you once", so "save" is met at the first lit cell, before
  the boost's done words, now "Costs one save" (shorter: "Boosting spends a save" ran over the combo's figure at 907 px,
  `first5-keys2/023`), and before the gists that say it ("no saves", "cheap saves", "a last save"). Guardian Wisp's gist
  "a save each stage" (DECISIONS 439's "first crash each stage" read as half a sentence; section 7).
- The gate's tip, "Ride through one charm": "one", so three arches read as a pick.
- A pass said steps the place on its own frame, as a wreck's always did (beatsui.ts, `hud.rankNow` on any pass not
  muted): "Old Wren passed you" stood 0.2 s beside a place it had not yet taken.
- A mountain the ghosts opened says so on the results card: "New mountain · 4 ghosts beaten" (contract.ts
  `UnlockedMountain.ghosts`, set in app.ts where the ghosts open it; a page or The Twelve's keeps "New mountain").

Not fixed, and whose: the set pieces' asks and their shots (the rings' height, the train's being seen, the pillars) are
the world's, the director's and the shots'; the race starting as you pass its rider and the passes' pace are the
director's (`race.ts`); "Jumped over it" is clear3's words for a real obstacle passed under the sled (sim.ts
`cleared`), unseen behind the lens; "Normal snow" is the reveal's (round 10's mood lines); the tags on the rider's hat
are the riders' tags'; the coast is the sim's.

### Reading 3 (8dd4ab6a, `shots/r11/clear4/first5-keys3/`): 6 and 6, mean 6.0

The capture: `shots/r11/clear4/r3/`, console clean on both forms (no errors, no warnings). The build read here is the
lane's last: nothing in `src` changed after it, so the sheet and the blind pairs read the same build. Both critics'
worst, in their order:

- **Run 2's fall from 1st to 9th, never explained** (both: worst). After "Guardian Wisp saved you" the lens turned to
  face the rider, the sled flew out over the forest off the course, and seven "X passed you" lines followed with
  nothing to say it was off the course or how to get back (064 to 071). The sim's and the world's: there is no
  off-course word in the game; the lens's turn is the crash's orbit.
- **The lantern's sums** (both: second or third). "Lantern lit / It saves you once" came at 29.4 s with all three cells
  already full (019): the card waits for its first quiet moment, and the meter filled from one cell to three in
  the four seconds before it. "Once" over three lit cells read as one save or three. This one is the lane's words
  (section 7, decision 1). Then "Gold lights fill it", "Moves fill your lantern" and "Light from Pip Thistle" as three
  sources, "Costs one save" as a fourth use, and Guardian Wisp's save in the same bubble with no cell spent.
- **"Pass a ghost 0 of 1"** (both): the mission counts ghosts beaten to the line; the HUD said "You passed ..." a dozen
  times that run. The missions' words (section 7).
- **The race lines against the picture** (B): "First to the pillars +1,100" at 11.7 s of run 2 with no race card and no
  "Beat ... in" line before it (the capture's rows from 0 to 11.7 s hold neither; the pill showed "Your best" from 2.5 to
  6.1 s, then the riders passed). Not found this round; the card's least distance (`LIGHT_CARD_MIN_M`, 100 m) and the
  first gate's hold on a run's start are where to look, "Stay in their wake" still
  up after taking the lead, a ghost's tag on the rider's hat.
- **The first race's frame** (A): the race card, a pass line, the place, the lights' tip and a tag in one frame (010),
  and the combo's "×2" met before its tip.
- Smaller, both: the second gate's tags under the stage card (075 to 077); run 2's results' "Level 3 / The Ember Step
  charm" over a half-filled bar and "Race Bram Oakhollow" with no reason; the HUD's last score 52 and 48 under the
  results'; "Survived Quiet Drop".

Helped most (both): the lessons; the save's card at the crash; "Press to boost" then "Costs one save" ("that stretch
taught the whole fill, save and spend loop"); run 1's results; The First Drop's "Fly the far rings" to "All three
rings · Lantern lit"; the "Your best" ghost and the stage cards against it; "Ride through one charm" with the tags.

**Three readings: 7.0, 6.0, 6.0. The bar (8) is not met.** Section 8 says what stands in the way.

## 4. ART.md 10 text for the main lane

Proposed lines for ART.md 10 (lines 488 to 829 at 67e3a759), in its own voice. Each replaces the words named.

- Line 531: "a race to the banner won ("You got there first", and its points' line "First to the banner +1,000")"
  becomes "a race to the pillars won ("You got there first", and its points' line "First to the pillars +1,000")".
- Line 534: "says "Wipeout: lantern empty"" becomes "says "Wipeout: lantern not lit" (what its cells show, a part-gold
  one included)".
- After line 528 ("the combo it banks waits behind it."), add: "Of two combos banked behind a save, the bigger is said
  and a smaller one after it shows the score alone. **A crash's burst says fewer lines (round 11).** From a save or a
  fall, for 3.5 s, started again by each one in it, the callout says the save (its card the first time), the wipeout,
  the falls left, a combo lost and a combo of 1,500 or more, and the first rider past you; the kilometres, "Survived",
  landings and close calls, others' news, a smaller combo and the later riders past you are left to the HUD."
- Line 528, "While the combo shows, a trick's points go into its figure." gains: "The line that starts a combo gives its
  points to the combo's figure as the combo comes up, so its words stand alone beside "×2 900 points"."
- Line 539 ("a rider who passes you is said once ...") gains: "A rider passing you cut short by a line of yours is not
  said again; your own pass may step back once."
- Lines 546 to 547 ("The finish pops its points ... so the HUD's last score is the results'.") become: "The finish pops
  its points ("Finish +13,000") and the score under the time holds its figure from then to the results; the sled
  coasting past the line still adds its metres to the run, so the results may stand a few dozen over it."
- Line 550: "the first lit cell, "Lantern lit / Gold lights fill it"" becomes "the first lit cell, "Lantern lit / It
  saves you once"" (or the main lane's choice, section 7, decision 1); line 551 is kept ("Your lantern saved you / It took the crash"), and gains: "which goes up on the
  first save, in the air and over a race card, a stage or another first time (they go back and wait); only a set piece,
  a danger or the mood's reveal refuse it". Lines 552 to 553: "2 falls left / After that, you're out" becomes "2 falls
  left / Then your run ends", and at the last "No falls left / Another ends your run".
- Line 560: "("Beat Juno in 300 m / Reach the banner first")" becomes "("Beat Juno in 300 m / Reach the pillars
  first")"; "while a race to the banner runs" becomes "while a race to the pillars runs" (and on line 704).
- A stage card (line 548's "small for a stage"): "its split against a rider names the rider in its kind's colour, the
  gap in the card's off-white ahead and a step dimmer behind or level."
- Lines 697 to 704, the first-time tips, gain the lights': ""Gold lights fill it" under the lantern (a gold light's glyph
  first; on touch by its button) at a gold light taken once the lantern is on the HUD, before the combo's tip, done once
  read 2 s." And: "No tip starts under a race card in its first 1.5 s, or while one waits. The wake's waits while you
  lead the race." On run 1 the lantern comes onto the HUD 1.5 s after the first three lessons are done (at once if a
  cell lights first), never with the combo's tip.
- Line 712: the gists' examples become ""follow for light", "faster crouching", "lantern refills after boosts",
  "falls never end runs", "a save each stage"", and the rule "two to four words".
- A stage card (line 548): "its number over its name, small and in capitals ("STAGE 2"), so the word is met before a
  charm's gist uses it."
- The lessons (line 690 on): "The boost's done words say what it cost, "Costs one save", for 1.6 s." And on run 1,
  "Gold lights fill it" comes as the lantern comes onto the HUD. The gate's tip reads "Ride through one charm".
- Line 539's passes gain: "A pass said steps the place on its own frame, as a wreck's always did."
- A run's opening shot (lines 400 to 420's camera, or here): "From a save's second run, and from the pause's restart,
  a run's start is a cut: the lens stands behind the rider at the chase's own framing on the first frame, with no
  high-back reveal (the mood's reveal waits for the first gate). Run 1 flies in from the title's shot."
- The results (section 10's results lines): the points' line beside a run under your best says "Points 47,802 · your
  best score 49,963"; run 2's results say the level the first time it shows ("Level 3, from your runs"); a new
  mountain's card says the rest of what the run opened under its name ("Also opened: Gablefall, The Ember Step charm"),
  and one the ghosts opened says how many over its name ("New mountain · 4 ghosts beaten").
  The title says "Beat ghosts to open new mountains". Details says "Land 2 good landings" before run 3.

## 5. The sheet (8dd4ab6a)

`notes/r11-sheet.md`'s method on the lane's last build: reading 3's capture (`shots/r11/clear4/r3/`), runs 1 to 6, a board a
form of 28 frames a run with the results and Details (`shots/r11/clear4/sheet-keys/`, `sheet-touch/`, 192 frames each,
run 2 on from 0.1 s), the brief and the ten questions (`critic/sheet-brief.md`, `sheet-questions.md`). Two fresh readers
a form, each answer set (`shots/r11/clear4/sheet/answers-*.md`) marked by two fresh markers given sections 2 and 3 of
`critic/sheet-answers-and-marking.md` and the answers, never the frames (`sheet/mark-*`).

| Form | Reader | Marker 1 | Marker 2 | Stands |
|---|---|---|---|---|
| Keys | A | 10 | 10 | 10 |
| Keys | B | 10 | 10 | 10 |
| Touch | A | 8.5 | 8.5 | 8.5 |
| Touch | B | 7.5 | 8.5 | 8.0 |

No question's two marks differ by more than half a point, so no lower mark was forced; a reader's mark is the two
markers' mean. **Keys 10.0, touch 8.25** (it stood at 8.9). The bar, 9 on both forms: keys met, touch short.

Where touch lost its points, and why:

- **Question 8, how a combo is lost** (both touch readers: a guess). No touch run lost a combo: every crash in one was
  caught by the lantern or the Wisp and the combo paid. On keys, run 3 rode Comet's Tail and lost one at a fall, and
  both keys readers were sure. What the runs happened to show.
- **Question 10, the lamplit line** (both: its rule a guess). Both read "Clean, no boost" on its card; neither saw a
  line put out. On touch the third line counted no lamps and nothing on screen said why.
- **Question 6** (one marker each) and **question 5** (reader B): the combo's clock a guess; the lantern's gold rim
  "stayed dark through run 3". Run 3 took Comet's Tail at its first gate (the capture's charm event, id 1, at 4.5 s; why the rim
  stayed dark under it was not looked into: hud.ts sets `is-ready` on any full cell), and that take was never said: three passes ("You passed hugo.zooms", "You passed Kaito Mori", again) held the callout line from
  4.0 to 5.1 s, and the charm's line did not come. Found here, not fixed (section 8).

## 6. The blind pairs

This branch at 8dd4ab6a (reading 3's capture, `shots/r11/clear4/r3/`) against round 11's 67e3a759 (a copy of that tree
served on 4913, three runs a form, `shots/r11/clear4/base/`; console clean on both forms). The two plays went
differently (the base's run 1 had a wipeout and its falls card, no race on keys, and its first save on run 2), so a
pair is the same card, lesson, tag or screen coming up, each at its own second, picked by hand from the captures'
timelines. Where one build has no such moment (the keys' race card, the combo's first line folding into its figure)
there is no pair. 28 pairs: 15 keys (907 x 510) and 13 touch (800 x 450). `scripts/playtest/blind-pairs.mjs --ext jpg`
put the new frame on a side by a seeded hash and kept the key outside the folder. Three fresh critics (opus, xhigh)
were given only the folder: `question.md` (`critic/pairs-question.md`: "which side would better help a new player
understand what is going on and what to do, without getting in the way") and the rule book's section 10 with every
quote that differs between the builds taken out (`critic/art-10-neutral.md`). Picks: `critic/pairs-picks-{1,2,3}.json`.
The new frame was picked in 21, 20 and 20 of 28.

| Pair | Form | Moment | New (`r3/`) | Old (`base/`) | Old picked |
|---|---|---|---|---|---|
| 01 | keys | Lantern lit card | r1-030.0s | r1-038.3s-c | 0 of 3 |
| 02 | keys | the lantern arrives (the lights' tip) | r1-015.0s | r1-034.6s | 0 of 3 |
| 03 | keys | the boost taught, just fired | r1-038.4s-c | r1-051.1s-c | **2 of 3** |
| 04 | keys | first save card | r1-034.5s | r2-012.5s-c | **3 of 3** |
| 05 | keys | falls card | r3-016.6s | r1-024.1s | 0 of 3 |
| 06 | keys | stage card | r1-053.8s-c | r1-055.6s | 1 of 3 |
| 07 | keys | run 2's opening shot, 0.7 s | r2-000.7s-c | r2-000.7s-c | 0 of 3 |
| 08 | keys | run 2's charm gate tags | r2-003.1s | r2-003.0s | 0 of 3 |
| 09 | keys | a charm's take line | r2-005.9s-c | r2-005.2s-c | 0 of 3 |
| 10 | keys | finish card (the score held) | r1-144.1s | r1-147.9s-c | **2 of 3** |
| 11 | keys | the place's arrow, run 1 | r1-001.6s | r1-002.7s-c | **3 of 3** |
| 12 | keys | results, Frostfang opened | r3-results-4.5s | r2-results-4.5s | 0 of 3 |
| 13 | keys | run 1's results | r1-results-4.5s | r1-results-4.5s | **3 of 3** |
| 14 | keys | run 2's Details | r2-details-2 | r2-details-2 | 0 of 3 |
| 15 | keys | title | title | title | 0 of 3 |
| 16 | touch | race card | r1-015.2s-c | r1-015.6s-c | 1 of 3 |
| 17 | touch | the lantern arrives (the lights' tip) | r1-013.8s-c | r1-030.0s-c | 0 of 3 |
| 18 | touch | Lantern lit card | r1-037.6s | r1-034.6s | 0 of 3 |
| 19 | touch | the boost taught, just fired | r1-048.9s-c | r1-042.1s | **3 of 3** |
| 20 | touch | first save card | r2-013.6s-c | r1-073.2s-c | 0 of 3 |
| 21 | touch | stage card | r1-054.0s-c | r1-051.0s | 0 of 3 |
| 22 | touch | run 2's opening shot, 0.7 s | r2-000.7s-c | r2-000.7s-c | 0 of 3 |
| 23 | touch | run 2's charm gate tags | r2-003.0s | r2-003.0s | 0 of 3 |
| 24 | touch | Second Wind's take line | r2-005.5s-c | r2-006.2s | **3 of 3** |
| 25 | touch | finish card (the score held) | r1-138.7s-c | r1-166.5s-c | **2 of 3** |
| 26 | touch | results, Frostfang opened | r2-results-4.5s | r2-results-4.5s | 0 of 3 |
| 27 | touch | run 1's results | r1-results-4.5s | r1-results-4.5s | 0 of 3 |
| 28 | touch | title | title | title | 0 of 3 |

The bar (the old frame picked in at most 1 of 3) is met in 20 of 28 pairs: every pair of the lantern's card ("It saves
you once" over "Gold lights fill it", 0 of 3 on both forms), the lights' tip, the falls card, the stage card's number,
the run 2 opening shot, the arch tags and "one charm", the keys' charm take, the results' "4 ghosts beaten", Details,
the title's "Beat", and the touch race card's "pillars". The eight short, by cause:

- **The boost's done line, 03 and 19 (2 of 3 keys, 3 of 3 touch): this lane's change losing.** "Costs one save" in
  place of the instruction kept up with its tick ("E Press to boost", "Tap here to boost"). The critics: the cost
  "never says that the button boosts", and on touch the button's only word is "Lantern". One keys critic took the
  cost's side ("the key cap already says E Boost"). A still does not show the instruction read a second before, but
  the pairs are the bar. Section 7, decision 13.
- **The same screen, picked on the picture: 04, 10, 13, 25.** 04 is the same save card and words; the critics picked
  on the scene (on the new side the rider is behind two trees, and on run 1 at 34 s the boost's key cap is not yet
  taught, as on the old build's run 1 before its lesson). Its touch pair, 20, is 0 of 3. 10 and 25 are the same
  finish card; the critics picked on how the lens framed the rider ("very close", "a coin toss"). The change there,
  the score's figure holding from the finish's bonus to the results, does not show in a still. 13 is the same results
  screen ("a coin toss", picked on the backdrop); its touch pair, 27, is 0 of 3.
- **A pair badly matched by me: 11.** The frames fell at 1.6 s and 2.7 s, so the old showed "Space Hold to crouch"
  and a pill on a rider 6 m ahead, the new the ticked steer lesson and "Juno Vale 31 m ahead". No critic mentioned the
  place's figure or its arrow, so the pair did not read the arrow.
- **A charm's take line cut short, 24 (3 of 3).** The new frame came 0.8 s after Second Wind's take line, and by then
  "Light from Old Wren" had taken the line back: the take (4.7 s) had cut that race word inside its 600 ms, so the
  word stepped back into the queue and returned at 5.5 s, over the take (fx.ts `stepBackAt`, HOLD_MS 600). On the old
  build the take's line held 0.9 s and then cleared, and its frame came while it was up. On both builds the take is up
  under a second; the keys pair (09, held 1.7 s on that run) is 0 of 3. The same callout plumbing lost run 3's Comet's
  Tail take on touch entirely (section 5). Section 7, decision 14.

## 7. What the main lane must decide

1. **The lantern card's line.** DECISIONS 439 wrote "It takes a crash for you" (six words). Reading 2 read "It takes
   your crash" well and then met "save" unexplained in the boost's done words and the gists. Reading 3 read "It saves
   you once" and both critics asked whether three lit cells were one save or three: the card waits for a quiet moment,
   and the meter had filled to three before it. *Recommendation:* "Each cell saves you" (four words; the card's glyph
   and the meter beside it show the cells), unread by this lane; or make the card come at the first lit cell even when
   the slot is busy, as the save's card now does.
2. **Guardian Wisp's gist.** DECISIONS 439 and the brief: "first crash each stage". Reading 2's critics read it as half a
   sentence; the lane built "a save each stage", in the lantern's word ("no saves", "cheap saves", "a last save"), and
   reading 3's readers and sheet readers took it as meant. *Recommendation:* keep "a save each stage".
3. **The four-word versions** of DECISIONS 439's lines (the lantern card's, decision 1, for "It takes a crash for you";
   "Then your run ends"; "Another ends your run"). *Recommendation:* keep the HUD's four-word bar; take these.
4. **The score's coast** (the sim's, closed this round). All three readings' critics read the HUD's last figure 48 to 58
   under the results'. *Recommendation:* next round, the run's points stop at the line (sim.ts `score` counts `maxZ` past
   it); the HUD's hold (hud.ts `holdScore`) then matches to the point.
5. **"Pass a ghost"**, the mission, counts ghosts beaten to the line; the HUD says "You passed ..." for an overtake. Both
   reading-3 critics read "Pass a ghost 0 of 1" after a dozen passes. *Recommendation:* the missions deck says "Beat a
   ghost to the line", as the results do.
6. **No word when off the course** (reading 3's worst): 1st to 9th in ten seconds with only "X passed you". The sim's and
   the director's. *Recommendation:* a round's item: a line (or an arrow back) once the sled leaves the course.
7. **The race's start**: a race card naming a rider you are passing (readings 1 to 3), and reading 3's race won with no
   card or "Beat ... in" line. The director's and `race.ts`'s. *Recommendation:* look into the second as a fault; for
   the first, start the race only with its rider ahead, or let the card say "Stay ahead of Juno".
8. **PILL_SETTLE_S (0.6 s), kept** as a choice. With smooth3's empty name it hides no stale rider; it keeps a run's
   first half-second to the lens and the first lesson. *Recommendation:* keep.
9. **"Don't fall" on a calm stretch** (DECISIONS' words, kept): reading 3's critic called it "a clear warning", and the
   sheet's readers used it to answer question 8. *Recommendation:* keep.
10. **`charm.offers` and `charm.offer`**, deck words with no caller since the arch tags. *Recommendation:* retire them
    with the books.
11. **A pass line hushes the arch tags in the gate's last half-second** (not fixed; the tags' and the callout's
    plumbing), and reading 3's second gate's tags under the stage card. *Recommendation:* the tags win over a stage card
    and a pass line inside 60 m of the gate.
12. **Run 1's fly-in passes the rider** (the lens comes from down the course; section 1a). *Recommendation:* start the
    fly-in behind the rider, next round.
13. **The boost's done line** ("Costs one save", `hint.boost.done`, 1.6 s as the taught boost fires). The blind pairs
    chose the old build's instruction kept up with its tick over it, 2 of 3 on keys and 3 of 3 on touch (section 6).
    The sheet's four readers all answered the lantern's spend from it (section 5). *Recommendation:* keep the cost and
    keep the instruction too: the tick on "Press to boost" / "Tap here to boost" as before, and "Costs one save" after
    it, once the ticked instruction has had its moment. One line more in the hint's own slot. Unbuilt and unread.
14. **A charm's take line against a stepped-back race word.** A take line cutting a race word younger than 600 ms
    sends that word back to the queue, and it returns 0.6 s later over the take (section 6, pair 24). Passes can also
    hold the line until the take is never said (section 5, run 3's Comet's Tail). The callout's plumbing (fx.ts).
    *Recommendation:* a charm's take line holds its full life. A race word it cuts is retired, not stepped back.

## 8. What is still short

- **The new-player critic: 6.0 against 8** (7.0, 6.0, 6.0; three readings). What stands in the way, by the critics'
  worst items: the set pieces' asks unseen (the rings' height, the Spirit Train, the pillars out of sight: the world,
  the director and the shots), the sled off the course with no word (the sim and the director), the race starting as
  you pass its rider (the director, `race.ts`), the passes' pace and the riders' tags on your own rider (the ghosts),
  the wide and orbit shots (the shots and the crash lens), and the score's coast (the sim). The HUD's own words moved
  the lantern's loop from the critics' worst to their best ("that stretch taught the whole fill, save and spend loop")
  but left one: the lantern card's "once" (section 7, decision 1). Each reading's run 2 is a new ride by the pilot, so
  the readings did not read the same content: reading 1's run 2 met none of the set pieces' failures, readings 2 and 3
  met The First Drop, a Spirit Train and a sled off the course.
- **The sheet on touch: 8.25 against 9** (keys 10). What the six touch runs showed: no combo lost, no lamplit line put
  out with a word; and a charm taken on run 3 never said (section 5). The charm's line lost to the passes is the
  callout lane's (fx.ts), found here and not fixed.
- **The blind pairs: 20 of 28 meet the bar** (section 6). One of this lane's changes lost: the boost's done line, on
  both forms (decision 13). Four pairs show the same screen and were picked on the picture (the save card's scene, the
  finish's framing twice, run 1's results). One pair was badly matched by me (the place's arrow, never judged). One
  lost a charm's take line to a stepped-back race word, the callout's plumbing (decision 14).

## 9. Checks

- tsc clean and the touched tests green at each commit; the full suite in the heavy slot before the last commit,
  with the browser slot held and no browser open. Its first run (at 8dd4ab6a) failed two tests this lane had not run.
  `deckscreens.test.ts` caught "New mountain · {n} ghosts beaten" with a plain space between figure and word.
  `twelve.test.ts` still read the title's "Overtake". Both were fixed at cc4d6f57: a no-break space as the deck's
  figures have, and the test reading "Beat". The second run is 144 files and 2,496 tests, all passing. The frames
  read the same, so no capture was redone for it.
- The console: no errors and no warnings in any capture (readings 1 to 3, both forms, and the base's).
- web-design-guidelines against the changed UI files (notices.ts, style.css, hint.ts, hint.css, sequence.ts, hud.ts):
  passed. The later changes (the stage card's number, the place's arrow, the mountain card's kicker) add no control;
  the number is 12 px or more and in the card's dimmer off-white (about 8:1 on the ink panel).
