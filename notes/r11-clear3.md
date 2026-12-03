# Round 11, clear3: nothing in the first five minutes contradicts the run

Status: under way. The brief is `notes/r11-briefs/clear3.md`: nothing a new player reads in the first five minutes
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

### Item 1. The results never contradict the run (42083d8c, 5faf3fb4, 935484bf)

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
- **One gap; Your Run.** The capture now scrolls Details and reads what its sheet shows; "Your Run" was below the fold,
  not empty. The stage card and Details are judged by the critics on the new captures.

### Item 2. The lantern's two jobs in order (42083d8c)

- On run 1 the boost's tip waits for two lit cells (hints.ts BOOST_CELLS_RUN1, the frame's cells), so the game's own
  advice never spends the only save. From run 2 one cell will do.
- The combo's card reads "Moves fill your lantern" (437).

### Item 3. The charms read as different things (7ac63727, ef3c2592, 5faf3fb4, 935484bf)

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

### Item 4. No style word before its time (7ac63727, 5faf3fb4, 935484bf, b440c8a1)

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
- The wake's tip, "Stay in their wake", stays up its hold (1.2 s) when the wake breaks at once: the first reading saw it
  for 0.1 s (hints.ts).

### Item 5. Run 2's set pieces read (51a76b06)

- A race's order and the falling bridge's wait for the piece's first beat (the machine moving, the bridge underfoot)
  and are said in place of the start chip (beatsui.ts TELL_VERBS, held).
- Every count reads as a count, figure first: "0 of 7 gates". After a gate missed, the count from nought again is not
  said (the piece is lost).
- Plain words: The Ice Bridge (its stage The Ice Gate, so a stage card is named for its stage), The Cable Cars, "cable
  car" for ropeway, "ride through" for thread, "Pass the cable car early", "Catch both cable cars", "The cable car
  beat you", "Made it across".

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
  ghosts' passed; grudgeOutcome's seen-ahead check; the beat loop's tumble end (the falls card, on any fall's end);
  updateHints' lensNear and cells.
- **director.ts**: the CHARM, LANTERN and charmName imports; the tumble beat's noSave; the lead (first, lead,
  leadArmed, LEAD_HOLD_TICKS, leadFor); unsaidBy (the pass and passedBy blocks); saidBy and SAID_BY_TICKS (the same
  blocks, and the per-run reset); the ward's callout naming its charm.
- **beats.ts**: the tumble beat's noSave field.
- **contract.ts**: FirstKind 'falls'; HudTeach wake, drift and combo; a doc comment on the combo's tip.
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

## 4. ART.md 10 text for the main lane

(Written as each lands.)

## 5. What the main lane must decide

(Written as each lands.)

## 6. What is still short

(Written as each lands.)
