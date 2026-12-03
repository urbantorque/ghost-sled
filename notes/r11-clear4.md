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

- `src/game/app.ts` @@ -5197 (updateHints' frame, +4): `lightsSince: this.teach.lightsSince`,
  `raceCard: this.ui.raceCard?.() ?? false` and `leading: this.frameStandings?.rank === 1`, with a comment line. Nothing in `startRun`, `ride`, the switch or
  `ui.showHud`'s call site.
- `src/ui/contract.ts` @@ -597 (TipKind gains `'lights'`, a comment line) and @@ -671 (GameUI gains the optional
  `raceCard?(): boolean`, with its doc line).
- `src/ui/ui.ts` @@ -622 (+5): `raceCard()`, which asks the notices.
- `src/ui/fx.ts` (its step-back is the lane's; the rest listed): @@ -77 `COMBO_FOLD_MS`; @@ -224 and -239 the
  `bankWait` field, `hud.onComboIn` set in the constructor and `foldIntoCombo`; @@ -298 the step-back (a passed-by word
  marked stepped); @@ -568 `clear` empties `bankWait`; @@ -722 `cashIn` keeps the biggest waiting bank and says a smaller
  one by the score alone.
- `src/ui/hint.ts` @@ -34, -64, -82, -212, -216, -256, -307: the lights' lesson (its words, a gold light's glyph, no
  thumb), placed and laned as the boost's tip is (`AT_LANTERN`). `src/ui/hint.css` @@ -103 (+5): the gold glyph.
- `src/ui/sequence.ts` @@ -123 (`pointsLine` passes `best`), @@ -281 (`alsoOpened`, +8), @@ -476 (the mountain card's
  "Also opened" line, +2), @@ -516 (the level's ", from your runs" on run 2's results).
- `src/ui/style.css` @@ -2215 (+14): the stage card's split ghost line (`.gs-line-gap.is-split`, `.gs-line-who`).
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
  takes your crash""; line 551 is kept ("Your lantern saved you / It took the crash"), and gains: "which goes up on the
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
  "falls never end runs", "first crash each stage"", and the rule "two to four words".
- A stage card (line 548): "its number over its name, small and in capitals ("STAGE 2"), so the word is met before a
  charm's gist uses it."
- The lessons (line 690 on): "The boost's done words say what it cost, "Boosting spends a save", for 1.6 s." And on
  run 1, "Gold lights fill it" comes as the lantern comes onto the HUD.
- A run's opening shot (lines 400 to 420's camera, or here): "From a save's second run, and from the pause's restart,
  a run's start is a cut: the lens stands behind the rider at the chase's own framing on the first frame, with no
  high-back reveal (the mood's reveal waits for the first gate). Run 1 flies in from the title's shot."
- The results (section 10's results lines): the points' line beside a run under your best says "Points 47,802 · your
  best score 49,963"; run 2's results say the level the first time it shows ("Level 3, from your runs"); a new
  mountain's card says the rest of what the run opened under its name ("Also opened: Gablefall, The Ember Step charm").
  The title says "Beat ghosts to open new mountains". Details says "Land 2 good landings" before run 3.
