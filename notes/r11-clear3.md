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
  `r11-clear3-capture.js` and `r11-clear3-batch.sh`. The board is `r11-teach1-board.mjs`, unchanged.

## 1. The brief's items, each fault and its fix, worst first

The faults are as the base capture showed them (d8f160de, keys and touch, runs 1 to 3: `shots/r11/clear3/base/`).

### Item 1. The results never contradict the run (42083d8c)

- **Overtook.** Run 1 by keys read "6th of 6" beside "You overtook 3 ghosts"; run 2 by touch "5th of 9" beside
  "overtook 6". The count was every pass, kept or not. Now one count serves the words, Details, the next mountain's
  ghosts and the missions: a ghost passed this run that is still behind at its end (app.ts keptPass, keptPasses). Live,
  for the missions' pop, it is a ghost passed and behind the rider now, and never more than the passes the HUD said.
- **Gold.** "1.0 s from gold in stage 2" on run 3, before any stage's gold was shown. The gold line waits for the ladder
  (reached.ts, run 11) and never asks for gold on a stage ridden under it (a gap of 0 or less). goals.ts and the race
  line in app.ts read the same reach.
- **Level and contracts.** "Level 4 / The Spirit Album" on run 3, "Daily contracts" on run 2. A prize whose system is
  not yet named is not turned over (sequence.ts storyReward, through books.ts prizeWords), and the contracts wait for
  their run (goals.ts).
- **One name for a mountain.** "Frostfang" on run 1, "New mountain Frostfang Glacier" on run 2. The new mountain's card
  says the short name; its aria keeps the full one.
- **The finish's points.** The HUD's last score read 12,000 to 17,000 short of the results'. The finish now pops
  "Finish" with its bonus and the score stays up 4 s, to its total (beatsui.ts, hud.ts showScore).
- **One gap; Your Run.** The capture now scrolls Details and reads what its sheet shows; "Your Run" was below the fold,
  not empty. The stage card and Details are judged by the critics on the new captures.

### Item 2. The lantern's two jobs in order (42083d8c)

- On run 1 the boost's tip waits for two lit cells (hints.ts BOOST_CELLS_RUN1, the frame's cells), so the game's own
  advice never spends the only save. From run 2 one cell will do.
- The combo's card reads "Moves fill your lantern" (437).

### Item 3. The charms read as different things (7ac63727, ef3c2592)

- Gists: Second Wind "no fall limit", Guardian Wisp "first crash free", Comet's Tail "boosts, no saves", the Kite
  String "big wake boosts". Their books say the same at length (names.ts).
- A fall under Comet's Tail with a cell lit says "Comet's Tail: no saves" in place of the wipeout line (the director's
  tumble beat carries noSave; beatsui.ts).
- The arches' tags show from 90 m (fully from 80 m) where 60 m gave about a second and a half at a run's pace, and a
  rider's tag never covers one: each tag drawn at 0.3 alpha or more is kept as a box, and the riders' tags treat the
  last frame's boxes as the HUD's (archtags.ts join, world.ts).

### Item 4. No style word before its time (7ac63727)

- A wake's callout and a drift's wait for their lessons to have shown (HudTeach wake and drift, teach.ts; beatsui.ts).
- Before run 3 a clean landing says "Landed", under "Good landing": one ladder.
- Plain words for the style moves: "Just missed it", "Only just missed it", "Jumped over it", "Wake boost" for Near
  miss, Very near miss, Cleared and Slingshot.
- The fall limit is a first-time card on the save's first fall that counts: "2 falls left / After that, you're out",
  or "Next fall, you're out" (notices.ts first, FirstKind falls). The callout that said the limit bare gives way to it.

### Item 5. Run 2's set pieces read (51a76b06)

- A race's order and the falling bridge's wait for the piece's first beat (the machine moving, the bridge underfoot)
  and are said in place of the start chip (beatsui.ts TELL_VERBS, held).
- Every count reads as a count, figure first: "0 of 7 gates". After a gate missed, the count from nought again is not
  said (the piece is lost).
- Plain words: The Ice Bridge (its stage The Ice Gate, so a stage card is named for its stage), The Cable Cars, "cable
  car" for ropeway, "ride through" for thread, "Pass the cable car early", "Catch both cable cars", "The cable car
  beat you", "Made it across".

### Item 6. The race's data as the HUD says it (56d547e6, 74afc869)

- "You took the lead" only as the place goes to 1st (the director: already 1st when the 10 s come is not taking it).
- A rider a live "passed you" names shows its tag at once and is placed before every tag but the rival's while the line
  runs, so the line names a rider in sight.
- A tag never shows a trick in place of its name (the trick swap is gone).
- The grudge is elected only from riders ahead as the player saw the race as well as on their real run. A rider
  reading you whom you beat to the line rode the next run as "beat you", 6 s faster. Its run is untouched.
- The edge chip never points at a rider ahead from the bottom of the screen: below the frame it sits as far up, on its
  side, and behind the lens it is not shown.
- A hat's room over the rider's head (6 px and a sixth of the rider's height, at most 26 px) is kept clear of other
  riders' tags, so a ghost hidden in the rider's pixels no longer hangs its name on the player's hat.

### Item 7. A stage card never under the lantern (fad42768)

- The HUD measures the room between its top corners at the notice slot's height into `--band-room` on `.gs-ui` (as
  `--band-h`), and `.gs-card`'s max-width takes it, so at 907 px the second line wraps.

### Item 8. The first lesson with the rider in sight (7db482c2)

- A run opens with the lens flying in from the title's shot, the rider a speck, and "Steer" was up at 0.1 s. The camera
  reports its distance to the rider (riderGapNow); no lesson comes up until the lens has first come within 10 m, kept
  for the run, or 2.5 s at most. A lesson learned meanwhile still counts.

## 2. Shared files, each hunk

- **app.ts**: the hints import (LENS_NEAR_M); reachAt for the race line's gold; keptPass and keptPasses after
  youStanding; summary()'s ghostsPassed; missionInputs' ghostsPassed; the results ghosts' passed; grudgeOutcome's
  seen-ahead check; the beat loop's tumble end (the falls card); updateHints' lensNear and cells.
- **director.ts**: the CHARM and LANTERN imports; the tumble beat's noSave; the lead (first, lead, leadArmed).
- **beats.ts**: the tumble beat's noSave field.
- **contract.ts**: FirstKind 'falls'; HudTeach wake and drift.
- **goals.ts**: the gold loop's reach and gap; the contracts' reach.
- **sequence.ts**: storyReward's prize filter; the new mountain's short name.
- **render/ghosts.ts**: the passer's saidT and its prio; the trick swap removed; the edge chip for a rider ahead; the
  hat's room (HAT_MIN_PX, HAT_SHARE, HAT_MAX_PX).
- **render/camera.ts**: riderGap and riderGapNow.
- **render/world.ts**: archTagsOn, archTags.clear and join around ghosts.update.
- **ui/style.css**: `.gs-card`'s max-width takes `--band-room`.

## 3. The readings

(Written as each lands.)

## 4. ART.md 10 text for the main lane

(Written as each lands.)

## 5. What the main lane must decide

(Written as each lands.)

## 6. What is still short

(Written as each lands.)
