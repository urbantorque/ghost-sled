# Round 11, clear3: nothing in the first five minutes contradicts the run

Status: done, the bar not met. The new-player critic ended at 7.0 against 8 after the four readings the brief allows
(6, 6, 6, 7); the sheet held on keys (9.1) and half a point under on touch (8.9); the blind pairs met (the old frame
picked in 5 and 7 of 26, the bar 1 in 3). The brief is `notes/r11-briefs/clear3.md`: nothing a new player reads in the first five minutes
contradicts the run, or names a thing they cannot see or were never told. The proof is the new-player critic at 8 of
10 or more (two fresh critics a reading, mean 8), with the sheet held at 9 on both forms. The sim is closed: nothing
here changes a ride, a record, a ghost or a charm's rule. Output is under the main checkout's `shots/r11/clear3/`.

## 0. Method

- The worktree is `.claude/worktrees/r11-clear3` on `r11-clear3`, from d8f160de on `round-11`. Port 4912.
- The base for the blind pairs is d8f160de itself, served from a `git archive` copy outside the worktree, so the
  worktree can change while the base is captured (first2 and course2 both lost captures to Vite reloading mid-run).
- The capture scripts are first2's, copied under this lane's name: `scripts/playtest/r11-clear3-capture.sh`,
  `r11-clear3-capture.js` and `r11-clear3-batch.sh`. The board is `r11-clear3-board.mjs`: teach1's, with Details
  scrolled as a player scrolls it, and a callout whose figure rolls up ("Combo +484" to "+1,936") said once at its last
  figure even with the combo's and the score's lines between (the first reading's critics read one rolling line as three
  combos).
- A reading is runs 1 and 2 by keys, at most 32 frames a run, the words file, and ART.md 10 as it stands (lines 488 to
  788 of the worktree's ART.md), given to two fresh critics with first2's question. Nothing else.

## 1. The brief's items, each fault and its fix, worst first

The faults are as the base capture showed them (d8f160de, keys and touch, runs 1 to 3: `shots/r11/clear3/base/`), and
then as the readings found them (section 3).

### Item 1. The results never contradict the run (42083d8c, 5faf3fb4, 935484bf, 87558e25)

- **Overtook.** Run 1 by keys read "6th of 6" beside "You overtook 3 ghosts"; run 2 by touch "5th of 9" beside
  "overtook 6". The count was every pass, kept or not. 42083d8c made it the ghosts passed this run that were still
  behind at the end. The first reading then had "4th of 6" beside "0 of 4 ghosts to open it": two riders beaten, none
  counted, because both had been behind from the start and never passed. Now (5faf3fb4) the end count is every ghost
  behind you in the race's order (time, then distance: the order the results show), so 4th of 6 is 2. One count serves
  the words, Details, the next mountain's ghosts and the missions (app.ts keptPass, keptPasses). Live, for the missions'
  pop, it is still a ghost passed this run and behind the rider now, and never more than the passes the HUD said.
- **Beat, not passed.** The second reading saw "You passed Old Wren" on the way down, then 6th of 6 with "0 of 4 ghosts"
  and "Overtake 4 more", and took the passes made for what should have counted. The count is now said as what
  it is (935484bf): "You beat 3 ghosts to the line", "Beat 2 more ghosts to open Frostfang", "2 of 4 ghosts beaten to
  open it", and Details' "You beat 3 ghosts to the line." The title's "Overtake ghosts to open new mountains" is
  title.ts, not this lane's (section 5).
- **A new best.** "A new best" beside "11,020 to your best score" read as a contradiction: it was the time. It says "A
  new best time" (and "A new best time, 2.9 s quicker").
- **Gold.** "1.0 s from gold in stage 2" on run 3, before any stage's gold was shown. The gold line waits for the ladder
  (reached.ts, run 11) and never asks for gold on a stage ridden under it (a gap of 0 or less). goals.ts and the race
  line in app.ts read the same reach.
- **Level and contracts.** "Level 4 / The Spirit Album" on run 3, "Daily contracts" on run 2. A prize whose system is
  not yet named is not turned over (sequence.ts storyReward, through books.ts prizeWords), and the contracts wait for
  their run (goals.ts).
- **One name for a mountain.** "Frostfang" on run 1, "New mountain Frostfang Glacier" on run 2. The new mountain's card
  says the short name; its aria keeps the full one. The first reading found Details' "Overtake 2 more ghosts to open
  Frostfang Glacier" beside "Frostfang opened": Details now says the short name too, and its Opened line (results.ts).
- **The finish's points.** The HUD's last score read 12,000 to 17,000 short of the results'. The finish now pops
  "Finish" with its bonus and the score stays up 4 s, to its total (beatsui.ts, hud.ts showScore).
- **Details' gifts.** "+100 gifts for your medals here" on run 2 named a medal no screen had shown (the ladder's, named
  at run 11): it says "for your times here". "233 gifts in all" read as the wallet: "233 gifts this run in all".
- **One gap; Your Run.** The capture now scrolls Details and reads what its sheet shows; "Your Run" was below the fold,
  not empty. The stage card and Details are judged by the critics on the new captures.

### Item 2. The lantern's two jobs in order (42083d8c, 87558e25)

- On run 1 the boost's tip waits for two lit cells (hints.ts BOOST_CELLS_RUN1, the frame's cells), so the game's own
  advice never spends the only save. From run 2 one cell will do.
- The combo's card reads "Moves fill your lantern" (437).
- On run 1 the boost's tip goes once a save takes the spare cell (87558e25). The third reading had "Press to boost" at
  two cells, a crash saved 0.4 s later, the boost spending the last and "Wipeout: lantern empty" 4 s on: both readers
  took it that boosting gets you hurt.

### Item 3. The charms read as different things (7ac63727, ef3c2592, 5faf3fb4, 935484bf, 87558e25)

- Gists: Second Wind "unlimited falls", Guardian Wisp "first crash free", Comet's Tail "boosts, no saves", the Kite
  String "big wake boosts". Their books say the same at length (names.ts). The second reading met the arches' gists in
  words no lesson had used ("trail for light", "quick tucks", "boosts refill", "no fall limit" before the fall limit had
  been said), so they are now in the lessons' words: "follow for light", "faster crouching", "refill after boosts",
  "unlimited falls" (935484bf).
- A fall under Comet's Tail with a cell lit says "Comet's Tail: no saves" in place of the wipeout line (the director's
  tumble beat carries noSave; beatsui.ts).
- A hit a charm took says the charm: "Guardian Wisp saved you", where "Your charm saved you" and the lantern's card a
  second later (two hits) read to the first reading as one crash saved twice (director.ts, deck hud.call.charmSavedBy).
- The arches' tags show from 90 m (fully from 80 m) where 60 m gave about a second and a half at a run's pace, and a
  rider's tag never covers one: each tag drawn at 0.3 alpha or more is kept as a box, and the riders' tags treat the
  last frame's boxes as the HUD's (archtags.ts join, world.ts).
- A row of tags under the HUD's words (a callout line, a card) steps down clear of them by up to 12 px, its lift and a
  little of its pointer, and is hushed only where that will not do (archtags.ts dropClear). The second reading met the
  second gate's tags as a trace under a combo's line.
- The gate's tip says "Ride through a charm" (87558e25): both third-reading critics met the word first in "Second Wind
  charm", after the choice.

### Item 4. No style word before its time (7ac63727, 5faf3fb4, 935484bf, b440c8a1, 87558e25)

- A wake's callout and a drift's wait for their lessons to have shown (HudTeach wake and drift, teach.ts; beatsui.ts).
  So does a wake's boost ("Wake boost" was said on run 1 in the first reading).
- A paid combo is said by name ("Combo +840") only once the combo's card or its tip has shown on the save (HudTeach
  combo); before that the score shows under the time, and a lost combo's figure just goes. The first reading had "Combo
  +840" 20 s before the card that says what a combo is.
- Before run 3 a clean landing says "Landed", under "Good landing": one ladder.
- Plain words for the style moves: "Close call" for Near miss and Very near miss ("Just missed it" and "Only just missed
  it" read in the first reading as a jump or a gate the rider had failed to reach; then "Very close call +84" beside
  "Close call +120" read to the second as the closer one paying less), "Jumped over it" for Cleared, "Wake boost" for
  Slingshot. A wake boost waits for the wake's lesson, as the wake does.
- The fall limit is a first-time card on the save's first fall: "2 falls left / After that, you're out", or "Next fall,
  you're out" (notices.ts first, FirstKind falls). The callout that said the limit bare gives way to it. It shows on a
  free fall too, its count whole (935484bf): run 1's one fall was a free one, and run 2's arches named a fall limit no
  card had said.
- The combo's tip says "Chain moves, don't fall" where "Keep moving, don't fall" read as a rule about the sled. On run 1
  it waits 3 s after the first lessons are done (hints.ts COMBO_AFTER_S): the second reading met "Steer", "Jump" and the
  combo's tip in one pile at 14 s.
- The gift's tip says "Pass close for light" (b440c8a1), so "Light from Old Wren" a moment later answers it.
- The fall limit's card is taken at the get-up even when the tumble's last frame was off the snow (87558e25): refused
  in the air, the third reading met "2 falls left" bare. Under Second Wind a fall is free and says no count, and the card
  waits for a fall that counts: "2 falls left" stood beside "unlimited falls".
- The combo's tip says "Keep jumping for combos" (87558e25): "Chain moves" asked "what moves?" of a player taught to
  steer, crouch and jump, and the word combo came first on a callout.
- A wake or a drift done by chance is named from its lesson's run (the wake's run 2, the drift's run 4), or at once once
  its tip has shown (teach.ts hudTeachOf): "Max drift +700" on run 2 named a move taught on run 4.
- The wake's tip, "Stay in their wake", stays up its hold (1.2 s) when the wake breaks at once: the first reading saw it
  for 0.1 s (hints.ts).

### Item 5. Run 2's set pieces read (51a76b06, 87558e25)

- A race's order and the falling bridge's wait for the piece's first beat (the machine moving, the bridge underfoot)
  and are said in place of the start chip (beatsui.ts TELL_VERBS, held).
- Every count reads as a count, figure first: "0 of 7 gates". After a gate missed, the count from nought again is not
  said (the piece is lost).
- Plain words: The Ice Bridge (its stage The Ice Gate, so a stage card is named for its stage), The Cable Cars, "cable
  car" for ropeway, "ride through" for thread, "Pass the cable car early", "Catch both cable cars", "The cable car
  beat you", "Made it across".
- A count piece lost says so, as the gates' "Not every gate" does: "Not every ring", "Not every bell", "Not every lamp",
  "Not all perfect". The First Drop ended on "1 of 3 rings", its last count again, and its card went with no result.

### Item 6. The race's data as the HUD says it (56d547e6, 74afc869, 5faf3fb4, 935484bf)

- "You took the lead" only as the place goes to 1st (the director: already 1st when the 10 s come is not taking it), and
  only once the lead has been held 45 ticks. The first reading had "You took the lead" and then 2nd, 3rd and 4th within
  2 s.
- A place won back from a rider whose pass of you went unsaid (the start's jostle, a duel's) is not said either: the
  first reading had "You passed vik_rides" twice in a second with nothing between.
- A rider a live "passed you" names shows its tag at once and is placed before every tag but the rival's while the line
  runs, so the line names a rider in sight.
- A tag never shows a trick in place of its name (the trick swap is gone).
- The grudge is elected only from riders ahead as the player saw the race as well as on their real run. A rider
  reading you whom you beat to the line rode the next run as "beat you", 6 s faster. Its run is untouched. Its tag now
  reads "beat you last run": mid-race, "Old Wren BEAT YOU" read to the first reading as the race already lost.
- The edge chip never points at a rider ahead from the lower half of the screen, which reads as behind you. 74afc869
  moved it up the screen; the first reading then saw Juno named three times at once (her tag pulled in at the bottom
  edge, the chip at the top, the pill). Now there is no chip for her there: the tag and the pill say where she is.
- A hat's room over the rider's head (6 px and a sixth of the rider's height, at most 26 px) is kept clear of other
  riders' tags, so a ghost hidden in the rider's pixels no longer hangs its name on the player's hat.
- The race pill waits for the run's clock to pass 0.6 s (hud.ts PILL_SETTLE_S). The game's first frames of a run still
  carry the last run's rider: run 2 opened on "avalanche29 146 m behind you" for a frame. A 300 ms wait from the HUD's
  coming up was tried first and the capture still had stale pills at 0.2 to 0.4 s on the clock. The lantern's cells
  are emptied as the HUD comes in, so run 2 no longer opens on run 1's last light.
- A rider who passes you is said once until a pass of yours is said, or 10 s have gone (director.ts SAID_BY_TICKS): the
  second reading had "Juno passed you" three times in 20 s with nothing of the player's between.

### Item 7. A stage card never under the lantern (fad42768, 022fa34f)

- The HUD measures the room between its top corners at the notice slot's height into `--band-room` on `.gs-ui` (as
  `--band-h`), and `.gs-card`'s max-width takes it, so at 907 px the second line wraps. It is measured after the HUD's
  other reads (022fa34f), so the write never forces a layout mid-measure.

### Item 8. The first lesson with the rider in sight (7db482c2, 5faf3fb4)

- A run opens with the lens flying in from the title's shot, the rider a speck, and "Steer" was up at 0.1 s. The camera
  reports its distance to the rider (riderGapNow); no lesson comes up until the lens has first come within 10 m, kept
  for the run, or 2.5 s at most. A lesson learned meanwhile still counts.
- The distance is unknown until the lens has moved in the new run (camera.ts resetFeel): run 2's first frame read the
  results' lens, beside the rider, and its first tip came up over the opening shot.

## 2. Shared files, each hunk

- **app.ts**: the hints import (LENS_NEAR_M); reachAt for the race line's gold; keptPass and keptPasses after
  youStanding (the end count: every ghost behind); summary()'s ghostsPassed; missionInputs' ghostsPassed; the results
  ghosts' passed; grudgeOutcome's seen-ahead check; the beat loop's tumble end (the falls card, on any fall's end but
  one under Second Wind);
  updateHints' lensNear and cells.
- **director.ts**: the CHARM, LANTERN and charmName imports; the tumble beat's noSave and unlimited (and free under
  Second Wind); the lead (first, lead,
  leadArmed, LEAD_HOLD_TICKS, leadFor); unsaidBy (the pass and passedBy blocks); saidBy and SAID_BY_TICKS (the same
  blocks, and the per-run reset); the ward's callout naming its charm.
- **beats.ts**: the tumble beat's noSave and unlimited fields.
- **contract.ts**: FirstKind 'falls'; HudTeach wake, drift and combo; the doc comment on the first-time tips' words.
- **goals.ts**: the gold loop's reach and gap; the contracts' reach.
- **sequence.ts**: storyReward's prize filter; the new mountain's short name.
- **render/ghosts.ts**: the passer's saidT and its prio; the trick swap removed; the edge chip for a rider ahead (off in
  the lower half); the hat's room (HAT_MIN_PX, HAT_SHARE, HAT_MAX_PX).
- **render/camera.ts**: riderGap and riderGapNow; resetFeel clears riderGap.
- **render/world.ts**: archTagsOn, archTags.clear and join around ghosts.update.
- **ui/style.css**: `.gs-card`'s max-width takes `--band-room`.

## 3. The readings

The critic is a fresh general-purpose agent (opus, effort xhigh) given only the frames and words of runs 1 and 2 by
keys, and ART.md 10. Its question is first2's (`shots/r11/clear3/critic/first5-question.md`): a 12-year-old new to
the game goes through the two runs, says what they think is happening, and scores from 1 to 10 how clearly the game
shows what to do and what things mean without getting in the way, with the five worst problems and the moments that
helped. Two critics a reading; the bar is a mean of 8.

| Reading | Build | Critic A | Critic B | Mean |
| --- | --- | --- | --- | --- |
| 1 | 022fa34f | 6 | 6 | 6.0 |
| 2 | 5faf3fb4 | 6 | 6 | 6.0 |
| 3 | b440c8a1 | 6 | 6 | 6.0 |
| 4 | 87558e25 | 7 | 7 | 7.0 |

### Reading 1 (022fa34f, `shots/r11/clear3/first5-keys1/`)

Both at 6. Their worst, merged, with the frames they named and what was done (5faf3fb4):

1. **The unlock count against the place.** "0 of 4 ghosts to open it" after 4th of 6 and several "You passed" lines
   (run 1's results and Details). Fixed: every ghost behind at the end counts.
2. **The top centre overloaded.** "You took the lead", then 2nd, 3rd and 4th in 2 s; "You passed vik_rides" twice in a
   second; three combo lines in 0.2 s (run 2, 2 to 8 s). Fixed: the lead's hold, the place won back from an unsaid pass
   not said. The three combo lines were the board's (one line rolling up its figure); the board now says it once.
3. **One crash, two saves.** "Your charm saved you", then the lantern's card a second later (run 2, 31 s). They were
   two real hits. Fixed in the words: the charm is named.
4. **Words before their meaning.** "Wake boost" on run 1; "Only just missed it"; "Combo +840" 20 s before the combo's
   card; "Stay in their wake" up 0.1 s. Fixed as in item 4. Also named, not changed: "Keep moving, don't fall" (the
   combo's tip; whose fall?), "Light from Old Wren", "Level 3" from nowhere on run 2's results (the level is the
   reached ladder's, by design), the mission "Land 2 jumps perfectly" (deck/missions.ts, not this lane's), "medals".
5. **The labels.** Juno named in three places at once (frame 008): fixed, no chip. "Old Wren BEAT YOU" mid-race: fixed,
   "beat you last run". A stale pill at run 2's 0.1 s: fixed, the pill's 300 ms. Old Wren's rose colour unexplained:
   not changed.

Seen as fixed by the reading's frames: run 1's first lesson at 0.6 s with the rider close; run 2's tags and "Guardian
Wisp charm: first crash free"; "Finish +17,040"; The Ice Bridge, The Ice Gate and The Cable Cars; "0 of 7 gates".

### Reading 2 (5faf3fb4, `shots/r11/clear3/first5-keys2/`)

Both at 6 again, with different faults: the first reading's were seen as gone (one lead, one "You passed", one combo
line, the charm named). Their worst, merged, and what was done (935484bf, b440c8a1):

1. **"Passed" against "overtake".** Run 1 said "You passed Old Wren" and "You passed Pip Thistle" on the way down, then
   finished 6th of 6 with "0 of 4 ghosts to open it" and "Overtake 4 more ghosts": both readers took the passes made as
   what should have counted. The count was right (no ghost behind at the line); its word was not. Fixed: "Beat"
   throughout the results and Details. The title's "Overtake ghosts" is not this lane's.
2. **Run 2's arches.** The gists in words never taught ("trail for light", "quick tucks"); "No fall limit" with no
   limit ever said; Guardian Wisp "first crash free" and then two saves; the second gate's tags faint under the stage
   card. Fixed: the gists in the lessons' words; the falls card on a free fall. Not changed: the Wisp's gist (three
   words cannot say "first crash each run, and again once refilled"), the tags under the card (section 6).
3. **2nd to 6th in the last minute with no reason.** The pilot rode off the corridor into the trees (raw frames at 105
   to 112 s); the board had no frame there. The capture's pilot is not the game: the board now takes 40 frames a run.
4. **Results against the run.** "A new best" beside "11,020 to your best score"; "Very close call +84" paying less than
   "Close call +120"; the mission "Land 2 jumps perfectly" against "Good landing" (missions.ts, not this lane's).
   Fixed: "A new best time"; one "Close call". The mission is in section 5.
5. **The pile-up at 14 s.** "Steer", "Jump" and "Keep moving, don't fall" in a second. Fixed: "Chain moves, don't
   fall", 3 s after the lessons on run 1.

Also fixed from this reading: run 2 opening on the last run's pill and lantern (the clock's guard, the cells emptied);
"Juno passed you" three times (said once until a pass of yours); the gift's tip in the light's own word. Named, not
changed: "Level 3" from nowhere on run 2's results; run 1's gold rings with no words; The First Drop ending at "2 of 3"
with no word after; a rider ahead's tag low on the screen; the pill and the line naming different riders at once; the
finish's last score about 64 short of the results'.

### Reading 3 (b440c8a1, `shots/r11/clear3/first5-keys3/`, 40 frames a run)

Both at 6 a third time; both put the first 30 seconds at about 9 (the lessons in the player's own keys, ticked as they
are done) and the middle of each run, where the lantern, the falls and the charms meet, below. Seen as fixed: the
results and Details agree with the place ("You beat 1 ghost to the line", "1 of 4 ghosts beaten to open it" at 5th of
6); "A new best time, 1.3 s quicker" beside the score's own line; run 2 no longer opens on run 1's pill or light; one
"Close call"; the charm that saved you named. Their worst, merged, and what was done (87558e25):

1. **The boost's tip led to a wipeout.** Run 1 at 74.6 s: "Press to boost" at two lit cells, a crash saved 0.4 s later
   (one cell), the boost spending the last, "Wipeout: lantern empty" 4 s on, then "2 falls left". Both readers learned
   that boosting gets you hurt, and both runs ended with a full lantern unspent. Fixed: on run 1 the tip goes once a save
   takes the spare cell (hints.ts).
2. **The crash rules did not fit.** "2 falls left" from nowhere: the fall limit's card was refused, asked at the get-up
   while the last frame of the tumble was off the snow (notices.ts' air guard). "Unlimited falls" then "Wipeout": under
   Second Wind a fall said its count. Fixed: the card is taken at a get-up in the air; under Second Wind a fall is free
   (no count) and the card waits for a fall that counts (director.ts, app.ts, beats.ts). Not changed: the lantern, Second
   Wind and the Wisp are three things that save you, which is the game.
3. **Run 2's arches.** Tiny, low and among the ghosts' glow at the start; "charm" first met in "Second Wind charm".
   Fixed: the gate's tip says "Ride through a charm". Not changed: the start's camera (smooth3's start; section 5).
4. **The results against the run.** "Overtake" on the title against "beat ... to the line"; the mission "Land 2 jumps
   perfectly" against "Good landing"; "Level 3" from nowhere; "+100 gifts for your medals here" (no medal shown);
   "233 gifts in all" read as the wallet. Fixed: Details says "for your times here" and "233 gifts this run in all".
   The title and the mission are not this lane's (section 5); the level is section 6.
5. **The top centre and the race words.** "Beat Juno in 300 m / Reach the banner first" just after passing her, the
   banner not seen as one; "thabo.swoosh passed you" twice a second apart (the callout line's own step-back: a race word
   cut short by a fall comes back once, fx.ts, not this lane's); the place not moving to 1st on a pass; a stage card's
   "4.2 s ahead of vik_rides" in the grudge's red. Not changed (section 6).

Also fixed from this reading: "Chain moves, don't fall" ("what moves?") is "Keep jumping for combos", which names the
combo before its first "Combo +" line; "Max drift +700" on run 2 (a drift done by chance named the move): a wake and a
drift done by chance are named from their lesson's run; The First Drop ended on its last count with no result: a lost
count piece says "Not every ring" as the gates' says "Not every gate"; and the arches' tags step down clear of a
callout line by up to 12 px where they were hushed under it.

### Reading 4 (87558e25, `shots/r11/clear3/first5-keys4/`, 40 frames a run)

Both at 7, the fourth and last reading the brief allows; the bar of 8 is not met. Seen as working: the lessons in the
player's own keys, ticked as done; the boost's tip at the "E Boost" cap after the save, not before it; "2 falls left /
After that, you're out" at the first fall that counts; "Guardian Wisp saved you" keeping the charm's word; The First
Drop's count to "All three rings · Lantern lit"; both results screens ("You beat 2 ghosts to the line", "2 of 4 ghosts
beaten to open it", one button with the next goal) and Details' "You lost 7.7 s to Old Wren in the last stretch".
Their worst, merged (none fixed: the readings are spent):

1. **The lantern is learnt by losing it.** It appears with no word on what it is for; "Lantern lit / Gold lights
   fill it" says how it fills, not why; the first save is only a callout and the card that says it comes on the
   second crash; "Wipeout: lantern empty" shows while a cell is still part gold; nothing says a boost spends a save;
   and run 1 ends with the lantern full while the player drops from 2nd to 4th, with no reminder to boost.
2. **The crash pile-up at 34 to 40 s of run 1.** Three crashes in about 5 s and about nine lines in 6 s (two saves,
   "1 km", two combo lines, two "passed you", the wipeout, the falls card). A x8 combo of 14,928 banked by the save
   with no "Combo +" line, then "Combo +120" just after the combo read x3 1,905, so the crash looked to eat the points.
   "After that, you're out" does not say out of what, and no fall count shows afterwards.
3. **Run 2's first 4 s.** The last results still fading over the new run (the clock over "4th"); the lens low behind
   the start among the ghosts' glow, the rider a speck as the tags come up; the tags read in about a second; "boosts,
   no saves" read two opposite ways and "refill after boosts" not saying what refills.
4. **"Reach the banner first" with no banner seen.** Six new things in 1.3 s at 15 to 17 s of run 1 (the race card,
   two "passed you", the place to 4th, the lantern's first showing, the combo tip); the first race ends at a gold ring
   between green beams, the second at orange pillars, and neither reads as a banner.
5. **Words and numbers that do not match.** "Land 2 jumps perfectly" against "Good landing"; "Level 4" from nowhere;
   "2,161 to your best score" beside a win; "+150" beside "x2 900 points"; the title's "Overtake"; Gablefall and a charm
   opened only in Details; the score still counting after the finish (49,903, 49,919, then 49,963 on the results).

Smaller: "Survived X" right after a crash at X, and the stage names before their graveyard tags; "Stay in their wake"
while 1st; "Don't fall" on a calm stretch; the split cards against Old Wren behind, not Juno ahead; "Light from Pip
Thistle"; "Legend / The Lantern Fleet" before the lanterns show; a flag across the lens at 8 s; an unnamed ghost beside
the rider at 1.6 s.

### The sheet (87558e25, the r4 capture)

Runs 1 to 6 on each form, a board of 168 frames (`shots/r11/clear3/sheet-keys/`, `sheet-touch/`), two fresh readers a
form given only the board, its words and the sheet's questions; each answer set marked by two fresh markers given only
the answers and the sheet's sections 2 and 3 (`shots/r11/clear3/sheet/`). No two markers differed by more than half a
point on a question, so a reader's mark is the mean of its two (the lower in brackets).

| Form | Reader | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | Markers | Mark |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Keys | A | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0.5 | 1 | 0.5 | 9, 9 | 9.0 |
| | B | 1 | 1 | 0.5 / 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0.5 | 9, 9.5 | 9.25 (9.0) |
| Touch | A | 1 | 1 | 1 | 1 | 1 | 0.5 / 1 | 1 | 1 | 0.5 | 1 | 9, 9.5 | 9.25 (9.0) |
| | B | 1 | 1 | 1 | 1 | 0.5 | 0.5 | 1 | 1 | 1 | 0.5 | 8.5, 8.5 | 8.5 |

**Keys 9.1 of 10 (9.0 on the lower markers): held. Touch 8.9 (8.75): half a point under 9.** first2 left the sheet at
keys 9.25 and touch 9.0 to 9.25. No question was lost outright on either form; every half mark is a right answer
marked a guess. Touch reader B's three: the bright ring as "ready" (5), the combo's clock (6), what "Clean, no boost"
rules out (10). Questions 6 and 10 are first2's half marks too; question 5 on touch was first2's reader A's. Nothing in
this lane's changes touches what those three answers rest on (the lantern's ring, the combo's bar, the lamplit line's
card), so I read the touch figure as one reader's caution, not a loss; but the bar is 9 and it stands at 8.9.

- What taught most: on both forms, run 1 from about 40 to 52 s ("Lantern lit / Gold lights fill it", "Combo + / Moves
  fill your lantern", the boost's tip ticked as a cell is spent), then the first save.
- Question 4 on keys: both readers saw Second Wind and Comet's Tail change a crash ("Comet's Tail: no saves", then
  "2 falls left"), the rules item 2 of the third reading fixed.

### The blind pairs (d8f160de against 87558e25)

Fourteen moments a form from runs 1 to 3 (the first lesson, a stage card, a close call, the falls, the boost's tip, a
charm's save, The First Drop, run 2's tags, The Ice Cavern's gates, the finish, run 1's results and Details, runs 2
and 3's results), 26 pairs in all (on touch the base's runs 1 to 3 had no falls line and the new's no charm's save), shuffled by
`blind-pairs.mjs` with the key outside the folder (`shots/r11/clear3/pairs/`, sources `pairsrc/`). Two fresh critics,
each given the pairs, ART.md 10 and the question in `critic/pairs-question.md`.

**Met: the old frame picked in 5 of 26 and 7 of 26 (the bar is 1 in 3, 8 of 26).** Both critics picked the new side
for every results, Details and finish pair, the first lesson on both forms, the falls card, The First Drop and run 2's
tags on keys. The old picked by both:

- **Keys, the stage card (run 1, 47 and 57 s).** The old frame shows "E Boost" beside two lit cells: the base taught
  the boost before the save. The new teaches it at two whole cells lit and takes the tip back if a save leaves fewer
  (item 2); at 57 s it has one cell part lit and no key cap (looked at). Kept: the readings found the base's order led
  to a wipeout.
- **Keys, the close call.** The picker took different moments (old at 72 s, new at 129 s with the line gone, looked
  at); not a like pair.
- **Keys, the boost's tip.** The new tip shares the top with a race pill and a running combo; the old's at 40 s had
  only a paid combo. Timing of the run, not the tip.
- **Keys, a charm's save.** "Guardian Wisp saved you" lost to "Your charm saved you" judged blind, as a name never
  taught. In the readings, where the reader saw the gate's "Guardian Wisp charm: first crash free", the named save was
  listed among what helped most (reading 4). Kept.
- **Touch, run 2's tags.** The new frame was taken at 4.2 s, 0.1 s after a pass line ("You passed MarmotMateo") hushed
  the tags as the rider reached the arches; at 3.0 s the same run shows all three tags clear above the arches
  (`r4/touch/r2-003.0s.jpg`, looked at). A real fault in the last half-second, not fixed (section 6).

The second critic alone picked the old touch boost's tip (the old's "Tap here to boost", ticked, against the new's
"Combo + / Moves fill your lantern" card at the same moment) and the old touch gates (the old's "Gate 3 of 7" against the
new's "Missed a gate").

## 4. ART.md 10 text for the main lane

Proposed lines for ART.md 10, in its own voice. Each replaces or joins the line named.

- **The callout line, a landing** (replaces "a landing ("Good landing" on runs 1 and 2, "Perfect landing" from run 3)"):
  a landing ("Landed" and "Good landing" on runs 1 and 2, the clean one a step under the good; "Perfect landing" from
  run 3).
- **The callout line, the style words** (new): a move is named only once its lesson has shown on the save. Until then
  the wake, a wake's boost and the drift say nothing (their points still count), and a paid combo shows the score under
  the time without "Combo +n" until the combo's card or tip has shown (a lost one's figure just goes). The others say
  what was done in plain words: "Close call" (one name, however close), "Jumped over it", "Wake boost".
- **The callout line, a save** (joins the ward's line): a hit a charm took says the charm ("Guardian Wisp saved you"),
  never "your charm", so two saves in a row read as two.
- **The callout line, a fall** (new): a fall under Comet's Tail with a cell lit says "Comet's Tail: no saves", so the
  trade is said where it costs. The save's first fall, a free one too, is a first-time card at the get-up, "2 falls
  left / After that, you're out" (or "Next fall, you're out"), in place of the bare count. Under Second Wind a fall is
  free and says no count, and the card waits for a fall that counts.
- **The callout line, the race** (joins the race's lines): "You took the lead" once the lead has been held three
  quarters of a second, never for a lead lost at once. A place won back from a rider whose pass was not said is not said
  either. A rider who passes you is said once, until a pass of yours is said or 10 s have gone.
- **The finish** (joins the finish card): the finish pops its points ("Finish +13,000") and the score stays under the
  time to the run's total until the results, so the HUD's last score is the results' score.
- **The card slot** (joins "The sky's centre stays clear"): the card slot never runs under the HUD's corners on its row.
  The room between them is measured into `--band-room`, as the card's height is into `--band-h`, and a card's second line
  wraps to it.
- **A set piece's card** (joins the set pieces' cards): an order that names a thing coming into sight only as the piece
  starts (a race's machine, a falling bridge) waits for the piece's first beat and is said then, in place of its start
  chip. A count reads as a count, the figure first ("3 of 7 gates"); after a gate missed the count from nought is not
  said. A stage card is named for its stage, not its set piece. A count piece lost says so ("Not every ring", as "Not
  every gate"), never its last count again.
- **The first lesson** (joins the lessons): no lesson comes up over a run's opening shot. It waits until the lens has
  come within 10 m of the rider, or 2.5 s at most. A tip stays up its hold even when its moment passes at once. On run 1
  the combo's tip, "Chain moves, don't fall", waits 3 s after the first lessons are done, so three lessons never stand
  in one second; it says "Keep jumping for combos", the combo named before its first "Combo +" line. The gift's tip
  names its light: "Pass close for light". The gate's tip names the thing: "Ride through a charm". A wake and a drift
  done by chance are named from their lesson's run (the wake's run 2, the drift's run 4), or once their tip has shown.
- **The boost's tip** (joins the boost's tip): on run 1 it waits for two lit cells and goes once a save takes the spare
  one, so the game's own advice never spends the last save.
- **Riders' tags** (joins the tags): a hat's room over the rider's head is kept clear of other riders' tags, so no name
  sits on the player's hat. A rider a live "passed you" names shows its tag at once, placed before every tag but the
  rival's. A tag never shows a trick in place of a name. An arch's tag is never covered by a rider's: a rider's tag over
  it becomes a dot. The grudge's kind word is "beat you last run".
- **The edge chip** (joins C1): a rider ahead is never pointed at from the lower half of the screen, which reads as
  behind. Below the frame it has no chip: its tag at the edge and the pill say where it is.
- **The race pill** (joins the pill): not before the run's clock passes 0.6 s, and the lantern's cells are empty as the
  HUD comes in, so a run never opens on the last run's rider or light.
- **The arches' tags** (round 11, teach1's line): from 90 m, fully from 80 m. A charm's gist uses only the lessons'
  words ("follow for light", "faster crouching", "refill after boosts", "unlimited falls"). A row of tags under a
  callout line or a card steps down clear of it by up to 12 px, and is hushed only where that will not do.
- **The results** (joins the results): the ghosts counted are the ghosts beaten to the line, every ghost behind you at
  the end in the results' order, and the word is "beat": "You beat 2 ghosts to the line" at 4th of 6, "Beat 2 more
  ghosts to open Frostfang", "2 of 4 ghosts beaten to open it". "Passed" is for the live line alone. The next mountain's
  count and the pass missions read the same number. A new best is "A new best time". Details says a medal's gifts as
  "for your times here" before the ladder names medals, and the run's total as "this run in all". The gold waits for the ladder (run 11) and never asks gold of a stage already ridden under it. A
  level, contracts and a prize whose system is not yet named are not shown before their run. A mountain has one name on
  every card and in Details (its short name).

## 5. What the main lane must decide

Each with this lane's recommendation.

1. **One count, "beat", for the results, the unlocks and the pass missions.** The results, Details, the next mountain's
   ghosts and the missions now count every ghost behind you at the end (the place's count: 4th of 6 is 2), and say it
   as "beat ... to the line". Before this lane it was every pass made, kept or not ("6th of 6" beside "overtook 3"); the
   lane's first try, the passes kept, gave "0 of 4 ghosts" beside 4th of 6; and the second reading took "You passed"
   and "Overtake 4 more" for the passes made on the way down. No ride, record or ghost changes, but the pace does: the next mountain opens
   on the riders beaten, so a player finishing mid-field opens Frostfang about a run sooner than on passes kept, and
   "Pass 3 ghosts" is met by finishing 4th of 6 or better. *Recommend: keep it.* It is the one count a player can check
   against the place they read; say in DECISIONS that the count is the ghosts beaten to the line, and its word "beat".
2. **The grudge's election.** It now needs the rider ahead as the player saw the race as well as on its real run. Which
   ghost is the grudge (and so who joins the next field) changes in that case; no ride, record or ghost's run does.
   *Recommend: keep it*, and say in DECISIONS that the field's grudge is a fact of the race as seen.
3. **The fall limit as a first-time card** ("2 falls left / After that, you're out"), shown once a save, on the first
   fall that counts. *Recommend: keep.* It is the only place the limit is said with what it means.
4. **The style words renamed** (Near miss and Very near miss to one "Close call", Cleared to "Jumped over it", Slingshot
   to "Wake boost"), and the wake's, a wake boost's, the drift's and the combo's callouts held back
   until their lessons. *Recommend: keep the plain words for good*, not only before the moves are taught: a later name
   for the same thing is a second word to learn.
5. **"Landed" under "Good landing" on runs 1 and 2.** *Recommend: keep*, with ART.md 10's landing line as in section 4.
6. **A stage named apart from its set piece**: The Ice Bridge (the piece) in The Ice Gate (the stage). *Recommend: keep*,
   and hold the rule for every later mountain (ART.md 10, section 4).
7. **The trick swap on a ghost's tag removed.** A tag no longer shows "Backflip" for a moment in place of its name.
   *Recommend: keep.* The trick still shows on the ghost's body.
8. **The first lesson waits for the lens** (10 m, 2.5 s at most). *Recommend: keep*; if the main lane would rather the
   opening shot were shorter, that is the camera's and smooth3's start, not this lane's.
9. **The race pill's 0.6 s at a run's start, on the run's clock.** It hides a stale frame the game sends: the first
   frames of a run carry the last run's rider (app.ts' run start, smooth3's lines). *Recommend: keep the guard, and have smooth3 or round 12
   find why the director's first frame reads the last run's rider and view.*
10. **The title's "Overtake ghosts to open new mountains"** (deck/title.ts, not this lane's). The results and Details now
    say "beat ... to the line"; the title is the one place left with "overtake", and the second reading took "Overtake
    4 more" for passes still to make. *Recommend: the title says "Beat ghosts to open new mountains".*
11. **The mission "Land 2 jumps perfectly" on run 2** (deck/missions.ts and the missions' pick, not this lane's). The
    HUD says "Good landing" for that landing until run 3, so a reader met "perfectly" with nothing on screen to match
    it and asked whether their good landings counted. *Recommend: until run 3 the mission says "Land 2 good landings",
    or the perfect-landing missions wait for run 3.*
12. **Guardian Wisp's gist, "first crash free".** The charm takes the first crash of every stage, so a run can show
    two saves under a gist that says one. Two rules bind it (tests/r8play.test.ts, DECISIONS 425): a gist is two or
    three words, and the gate's offers line, the longest gist of each family with the ask, fits one line at 15 px on a
    1280 px desktop. That line stands at 15.0 px now, and "first crash each stage" takes it to 14.4; but the offers line
    is no longer drawn (charmcopy.ts offersGistLine has no caller since teach1's arch tags replaced it), so the rule
    guards a line no player sees. *Recommend: let a gist run to four words, retire the offers line's width check with
    the line, and say "first crash each stage".* The Wisp is a starter charm, offered on run 2, so its gist is among
    the first a new player reads.
13. **Run 2's opening shot.** The lens flies in from the title's shot, low among the ghosts' glow, as the run's first
    gate comes up 110 m out: both third-reading critics could not find their rider or match the tags to the arches at
    1 to 3 s. *Recommend: smooth3 or round 12 settles the lens behind the rider before a run's first gate is in reach
    (the first lesson already waits for the lens, hints.ts LENS_NEAR_M).*
14. **A race word comes back once after a line cuts it short** (fx.ts, not this lane's): "thabo.swoosh passed you",
    "Wipeout", then "thabo.swoosh passed you" again a second later, read as being passed twice. *Recommend: a rider
    passing you does not step back; your own pass may.*
15. **A stage card's ghost line in its kind's colour**: "4.2 s ahead of vik_rides" in the grudge's red read as bad news.
    *Recommend: the name in its kind's colour, the gap in the card's own ahead or behind tone* (notices.ts stageLine and
    its CSS; this lane left it, as it changes a card every run shows).
16. **"Level 3" from nowhere on run 2's results.** The level joins the card on the second run at the level the save
    has reached (by design since round 10); all three readings asked when they had been levels 1 and 2. *Recommend: the
    first results that show it say what fills it in its row ("Level 3, from your runs"), or the bar joins on run 3 with
    the landing's name.*
17. **The lantern's first job said before its first save** (both fourth-reading critics' worst). The lantern comes onto
    the HUD with no word on what it is for; "Lantern lit / Gold lights fill it" says how it fills; the first save is
    a callout, and its card comes on the second crash. The card is this lane's, but its words were DECISIONS 437's
    ("Moves fill your lantern" and the save's card), so the change is the main lane's call. *Recommend: round 12's
    lantern card says the job first, "Lantern lit / It takes a crash for you", with what fills it left to the lights'
    tip and the combo's card, and the save's card on the first save even when another card is up.*

## 6. What is still short

- **The new-player critic: 7.0 against 8, after the four readings the brief allows** (6, 6, 6, 7). The first three
  readings each found a different worst set and each was fixed (sections 1 and 3); the fourth's are not, and are where
  the last point is: the lantern's job before its first save (decision 17), the crash pile-up at 34 to 40 s of run 1,
  run 2's first 4 s (decision 13), the banner the race tip names, and the results' small mismatches (decisions 10, 11
  and 16).
- **The sheet on touch: 8.9 against 9** (keys 9.1, held). Half marks only; see section 3.
- **Not fixed, this lane's files:**
  - A pass line hushes the arches' tags in the last half-second before the arches (archtags.ts' occluders; touch run
    2 at 4.2 s). The step-down clears a line a few pixels off; a line across the tags' row still hushes them. Round 12:
    a pass line waits while the arches' tags are up, or the tags hold their row and the line steps.
  - The crash pile-up: three crashes in 5 s say about nine lines; a combo banked by a save says no "Combo +" line
    ("Combo +120" came for a later, smaller combo); "After that, you're out" says not out of what, and no fall count
    stays on the HUD after the card.
  - "Reach the banner first": the race's end is a gold ring between beams or orange pillars, never shown as a banner.
  - The score still counting after the finish card (49,903, 49,919, then 49,963 on the results).
  - "Survived X" just after a crash at X; "Stay in their wake" while 1st; "Don't fall" on a calm stretch.
- **Checks on the last tree (36faf0bb, src as at 87558e25):** tsc clean; the full vitest (`--maxWorkers=3`, the heavy
  slot, no browser open) 139 files, 2469 tests, all passing (`shots/r11/clear3/vitest-full.txt`); both r4 captures'
  consoles clean (keys and touch, runs 1 to 6, no errors, no warnings).
- **Not fixed, other lanes' files:** the title's "Overtake" (decision 10), the missions' "perfectly" (11), run 2's
  opening shot and the last results fading over its first frame (13, smooth3's start), the callout line's step-back
  (14), "Level" from nowhere (16).
