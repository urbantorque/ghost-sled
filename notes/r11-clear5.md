# Round 11, clear5: the set pieces' asks, the sled off the course, the race card

Branch `r11-clear5`, cut from round-11 at dc5b50eb (clear4 merged, DECISIONS 441). Brief: `notes/r11-briefs/clear5.md`.
The bars: the new-player critic at 8 of 10 (two fresh critics a reading, mean 8 or more), the sheet on touch at 9 (keys
at 10 to hold), blind pairs for each changed HUD, card, set piece or lens frame (the old frame picked in at most 1 of 3,
a lens change judged in motion as well). Three readings past the baseline at most.

## 0. Run 2 held fixed

The readings must read the fixes, not a new ride. Run 2 is held two ways on every capture (keys and touch), and was
held a third way in reading 1 only:

- **The course and its events.** The capture wraps `gs.startRun` so the run after run 1 takes chaos seed 863172 on
  Pinecrest (`R11_EXTRA="chaos2: 863172"`): mood 0, the Spirit Train with its warning at 955 m, The First Drop with the
  high rings (variants 2, 0, 0). Seeds were searched with `scripts/playtest/r11-clear5-seeds.ts` for a run 2 that meets
  The First Drop, a Spirit Train, a race and a crash with a save. Every capture reports `chaos2Set: true`.
- **The pilot.** The game's own bot at a new player's skill (0.15), seeded 4101 + 17 n for run n.
- **The save (reading 1 only).** At run 1's results the save was replaced by a snapshot of reading 0's keys run 1
  (`shots/r11-clear5-snap.json` in the worktree, a copy at `shots/r11/clear5/snap-r0.json`). It did not hold: the
  build's own run 1 went differently, its results offered another mountain, and run 2 came out reading as a run that
  did not follow run 1 (Frostfang "new" again, another run's best, "2 days in a row"). Both critics put it first. From
  reading 2 the capture keeps the build's own save (`pine: true`): if run 1's button rides another mountain, it goes
  Home and rides Pinecrest from the title, as a player could. In readings 2 and 3 run 1 did not open Frostfang, and
  Run Again rode Pinecrest.

What is not held: the pilot reads the lessons and tips by the wall clock, so its inputs drift by a frame or two between
builds, and the passes and crashes after the first minute differ. Run 2 on keys, by reading: 0, The First Drop, the
Spirit Train ridden, a save at Tumbler's Gate, a race to the line with Old Wren; 2, The First Drop, the train ridden
(8.5 s), a wipeout with no cell lit and no save; 3, The First Drop, a lantern save, the train let go by, two charm gates.
No run 2 met a race to the pillars. Item 3's card was met on run 1 in reading 3 on both forms ("Stay ahead of Juno"),
and on keys run 5 ("Stay ahead of Bram"); a sled off the course after a save was met on touch run 1 (53.0 s).

Reading 0 is the merged tree (dc5b50eb, a copy served on 4913) on that content. It does not count. Every capture of
readings 0 to 3 has no console error and no warning (`errors: []`, `warns: []`).

## 1. The faults, their causes and their fixes

### Item 1: the set pieces' asks seen

- **"Spirit train: ride behind it" with no train in frame.** Cause: the ask's timing. The sim warns at the trigger and
  starts the eight spirits 120 ticks (2 s) later, 22 m and more behind the rider, moving at the rider's speed plus
  6.5 m/s. The card went up at the warning, over an empty course, and its two seconds were over before the first
  spirit came into the lens. The finale came at the sim's end, when the train is 120 m ahead or after 1,500 ticks: in
  reading 0, "Train ridden: 9.1 s" at 56.8 s, 27 s after the card, with nothing of the train seen between. Fix
  (`app.ts trainCard`): the chaos warning for the Spirit Train is held; its card and its sound go up once the train's
  first spirit is 6 m ahead of the rider (`TRAIN_SEEN_M`), so it is in the chase's frame as the card asks. The finale
  (`finales.ts trainOut`) comes once the nearest spirit is 30 m ahead (`TRAIN_GONE_M`), out of reach (the spirits are
  6.5 m/s faster than the rider), and the sim's end says nothing more. The seconds ridden are the draft ticks to that
  moment, so drafting a ghost after the train has gone no longer counts (section 7).
- **"Fly the high rings" with the rings over the rider's head.** Cause: the words. The rings hang over the lip; the
  chase sees them, but "fly" does not say how. Fix: "Jump into the high rings" (`play.rings.high`); from reading 2
  "Jump through the rings" (below). The placement is the world's.
- **The race's pillars out of sight.** Not met in this lane's run 2 (no race to the pillars on either form). The
  pillars stand 300 m on, past what the chase shows on most courses; the card's line names them before they can be
  seen. Not changed here: the line under the pill counts the metres down ("Beat Juno in 240 m"), which is the part a
  player can act on. Where the pillars stand is the world's (`race.ts`, the marker at 300 m).
- **The wide, washed-out shots at the lantern's gold ring** (clear4 reading 2, 016 to 018). Cause: the lens. A flight
  over the vista's threshold steps the chase wide and up over the course's open side (`camera.ts stepVista`); in that
  frame the lake below fills the picture in the mood's haze, and the ring is the lantern's own (a cell that lights rings
  once round the sled). Not changed: no reading in this lane met it, and the vista is round 9's flight shot.

### Item 2: the sled off the course

- **What happened** (clear4 reading 3, `r3/` 064 to 071; reading 0's touch run 2 at 35.8 and 37.7 s). A save keeps the
  sled's heading and most of its speed (`sim.ts`, the ward: `velHeading` kept, `speed *= WARD_KEEP`, a short ghost).
  A save at a tree near the edge leaves the sled heading into the bank; it climbs it, slows to 3 to 10 m/s and sits
  past the edge for seconds while the berm's turn-back and the slope bring it round. The chase lens follows the sled's
  velocity (`world.ts`, `dir` from `vx, vz`), so it swung across the slope with it and then round to the rider's face;
  the course left the frame, and the riders went by with nothing said. No respawn and no crash lens are involved: the
  lens did not turn on the save itself, it turned with the sled.
- **The probe** (`scripts/playtest/r11-clear5-offcourse.ts`, `npx tsx scripts/playtest/r11-clear5-offcourse.ts 30
  0.15`, log `shots/r11/clear5/offcourse-probe.log`): Pinecrest, 30 runs of the bot at 0.15 with the lantern kept lit,
  45 saves. 3 of 45 left the sled off the course for 2 s or more; those rode 82 to 112 m in the 10 s after, against
  273 m for the rest. With the steer centred from the save (the sim alone), one of the three still stalled near the
  edge at 0.1 m/s. **The sim allows it** (round 12): a save could set the sled's heading to the course's line.
- **Fixes, read from the sim, nothing written to it.** A sled more than 0.5 m past the edge, under 15 m/s, not
  tumbling, for 1 s is told the way back: a tip with the steer lesson's keys, "Steer back on course" (mouse "Move back
  on course", touch "Drag back on course"; `hints.ts 'back'`, `app.ts offRunFor`). It stays up while the sled is off,
  and comes again only after 4 s back on (`BACK_REST_S`). Past the edge the chase turns toward the way down the course,
  fully 3 m past it (`world.ts`, `OFF_LOOK_E`), so the course and the way back stay in the frame.

### Item 3: the race card against the race

- **"Beat Juno in 300 m" as you pass her.** Cause: the sim starts a race to the pillars when its rider has been level
  with you (within 3 m) for 2 s; by the card the rider is often a metre behind. Fix: the director passes where the
  rider is at the start (`beats.ts` showdown `ahead`); a rider less than 1.5 m ahead (the pill's "side by side") or
  behind makes the card "Stay ahead of Juno" (`card.race.stay`), and the line under the pill says "Stay ahead for 240
  m" (`hud.pill.raceStay`) while the pill's rider is beside or behind you. A rider ahead keeps "Beat Juno in 300 m".
  When a race exists and what it pays are unchanged.
- **Reading 3's race won with no card** ("First to the pillars +1,100" at 11.7 s of clear4's run 2). Cause: a race
  started during the first gate's hold on the run's start was held (`callHeld`); when the hold lifted its rider was
  17 m back, past `SHOWDOWN_STALE_M` (15 m), so it went quiet as it should. But the style lines are read before
  `rivalsAndGates` marks a quiet win, so the sim's own "First to the pillars" line for it leaked in the frame it was
  won. Fix (`director.ts`): a pre-scan of the frame's rival events marks a quiet or held showdown won this frame
  (`quietWonTick`) before the style lines are read. `LIGHT_CARD_MIN_M` was not the cause.

### Item 4: DECISIONS 441's calls

- The lantern's card: "Lantern lit / Each cell saves you" (`card.lantern.line`).
- The boost's done line: its instruction ticked as before, then "Costs one save" after `DONE_MS`, held
  `BOOST_DONE_MS` (`hint.ts costOf`).
- The pass missions: "Beat a ghost", "Beat {n} ghosts in one run" (`mission.pass`).
- A charm's take line holds its whole life (`fx.ts take`, `TAKE_LIFE_MS`): it comes at once, nothing but a forced line
  cuts it, and a race word it cuts is retired, not stepped back (`beatsui.ts` sends the take there).
- The arches' tags win inside 60 m of the gate (`notices.ts archAhead`, `ARCH_WIN_M`; `fx.ts archNear`; fed each frame
  from `app.ts archAhead` through `UI.archAhead`): a stage card that would not have its two seconds before the window
  waits until the gate is ridden, and goes up then without its rider's split (the race has moved on); one already up
  leaves at 60 m and comes back after only if it had less than its least time; a pass line is not said inside the
  window, and one waiting is dropped (news still is said).
- `charm.offers` and `charm.offer` retired from the deck.

### Item 5: the smaller ones

- **Run 1's fly-in passed beside the rider.** Cause: the lens. Run 1's start from the title keeps the title's lens
  where it stood, beside or ahead of the start, and flies in from there. Fix (`camera.ts`, `FLY_BEHIND_M`): on Ride
  the lens stands as far off as it was, at least 12 m behind the rider and on its own side, and flies in from there.
- **The lantern's gold rim dark under Comet's Tail.** Right as built: the gold rim is the save's ring ("it will save
  you"), and Comet's Tail never lets the lantern save; round 8 drew it without its ring (`style.css`,
  `.gs-lantern.is-noward.is-ready`). Not changed.
- **The touch sheet's question 10, the lamplit line's rule unsaid.** Cause: a line put out before its first lamp said
  nothing, by design, and no lamp is taken while boosting, so a boost through the first lamp read as a line that
  counted nothing for no reason. Fix: a line whose card went up says why it stayed dark even with no lamp taken
  (`beatsui.ts lineCard`), and a first lamp missed while boosting is the boost's (`director.ts`, `sim.s.dash`):
  "Boosted: line dark".
- **A ghost's tag on the rider's hat.** Clear3 keeps a hat's room clear of other riders' tags; clear4 reading 2's 017
  still shows a rider's tag just over and beside the hat in a wide flight frame (the rival's, which may slide a whole
  width and is never hidden). Not changed here; see section 8.

### Found in reading 0 and fixed

- **"You took the lead" twice in a second** (run 1 at 105.5 and 106.7 s, run 2 at 56.5 and 57.6 s). Cause: a race word
  cut short by a line of yours steps back once and comes again. The lead now never steps back (`fx.ts`, `LEAD_KEY`):
  the place says 1st.
- **"Survived Tumbler's Gate", then "Your lantern saved you" 0.3 s later** (run 2, 13.6 and 13.9 s). Cause: a
  graveyard was said survived 20 m past it, and a save did not count as a fall there. Now said 40 m past it
  (`director.ts`, `GRAVE_SURE_M`), and a save is a fall for it.
- **"0.1 s ahead of Old Wren" on the stage card, "Old Wren passed you" under it** (run 1 at 53.5 and 54.4 s). The
  rider a stage card has just put you ahead of is not said passing you for 2.5 s (`beatsui.ts`, `SPLIT_HOLD_MS`); the
  place and the pill say it.

### Found in reading 1 and fixed

- **A full lantern emptied by a fall under Comet's Tail said only "Wipeout"** (run 2 at 55.9 s, frames 072 and 073).
  Cause: the director read the lantern at the frame's end, after the fall had drained it, so "Comet's Tail: no saves"
  never went up. Now a fall under Comet's Tail with cells lit as it came (or a full lantern) is told as the trade
  (`director.ts`, the tumble's start).
- **"Steer back on course" high in the air** (run 1 at 42.5 s, frame 024: a ski jump's flight past the edge). Cause:
  the off-course test did not ask for the snow. It now asks for a grounded sled, not tumbling (`app.ts offRunFor`).
- **"You got there first" twice in a second, around a save** (run 1 at 73.4 and 74.5 s). Cause: the race's big words
  stepped back for the save's line and came again. A big line never steps back now (`fx.ts side`); it is retired.
- **"You held off Old Wren" after the race to the pillars was decided, then the place dropping 0.1 s later.** Cause: a
  duel with the race's rider was quiet only while the race ran. It is quiet for 10 s after it is decided too
  (`beatsui.ts`, `RACE_AFTER_MS`).
- **The line under the pill flipping "Stay ahead for 230 m", "Beat Old Wren in 110 m", "Stay ahead for 70 m" in 5 s.**
  Cause: it took its verb from the pill's side, and side by side counted as behind. Side by side now keeps the words
  already shown (`hud.ts`, the race line).
- **"You beat 5 ghosts to the line" beside "New mountain · 4 ghosts beaten".** The card counts the ghosts the mountain
  asked for, as run 1's card did. It says so now: "New mountain · 4 of 4 ghosts beaten" (`results.card.newBy`).
- **"thabo.swoosh passed you", then "thabo.swoosh pulled ahead" 1.5 s later** (run 2 at 61.3 and 62.8 s), read as two
  overtakes. A rider said passing you is not said pulling ahead for 5 s after (`beatsui.ts`, `PASSED_NEWS_MS`); the pill
  counts the gap.
- **"Gold lights fill it" with a star, and the lights on the course teardrop flames** (frames 009, 018, 029). The tip
  wears the flame glyph now (`hint.ts`).
- **"Jump into the high rings", and the readers looking at the lip's masts** (run 2 at 19.0 s, frame 055). Cause: the
  words and the tell. The lip's two masts carry a ring of light each, 22 m up (round 11, course2, so the card's moment
  sees them); they are the highest rings in the frame, and "high" sent the eye to them. The asked rings are the three
  on the dotted arc off the lip. The ask is "Jump through the rings" (four words; it was five). The masts are
  unchanged.
- **Run 1's fly-in sinking into the start's ramp.** My first fix stood the lens as far behind the rider as the title's
  lens had stood (up to 1.7 km in `lens-r1`), and the flight came in under the start's ramp, the rider hidden for its
  first half second. The lens now starts 12 m behind the rider and 5 m over it, on the title lens's side, looking at
  the rider, and pushes in (`camera.ts`, `FLY_BEHIND_M`, `FLY_UP_M`). Starting inside the hold's band, a steer in its
  first second held it 8 m out; the fly-in now counts as a shot of its own for the hold.
- **The reading's own fault: run 2 was not the save's.** Reading 1 replaced the save at run 1's results with reading
  0's snapshot, but this build's run 1 went differently: its results offered "Ride Frostfang", and run 2 came out on
  Pinecrest with Frostfang "new" again, "your best" another run's (2:24.0, 46,505) and "2 days in a row". Both critics
  put it first. From reading 2 the capture keeps the build's own save (`pine`): if run 1's button rides another
  mountain, it goes Home and rides Pinecrest from the title, as a player would.

### Found in reading 2 and fixed

- **Jumping asked for but never taught** (both critics' worst: "Keep jumping for combos" at 007, "Jump through the
  rings" at 053, and Space taken for the crouch alone). Cause: the pilot, like a new player, tapped at a kicker's lip
  before the jump's lesson could show; the sim's pop marked the lesson learned, and a learned lesson is never put up.
  The first jump done untaught is now named in its own flight: "Release to jump" in the player's keys, then its check,
  1.1 s (`app.ts nameJump`, `JUMP_NAMED_MS`). It counts as the lesson seen.
- **"Wipeout: lantern not lit" cut 0.5 s up by a pass** (run 2, 054 to 055). Cause: a race word is a forced line and
  took the slot at once. A loss's own line now holds 1.2 s against a race word (`fx.ts`, `LOST_HOLD_MS`); the race
  word waits behind it.
- **A charm's take line faded under a paid combo** (069). Cause: the combo's cash-in waited only for the save's line.
  It now waits for a take line still in its life too (`fx.ts cashIn`).
- **"Light from Old Wren" with no tip ever shown** (030). The ghost's light is said only once the gift's tip ("Pass
  close for light") has been shown on this save (`HudTeach.gift`, `beatsui.ts` steal).
- **The lights' tip over the boost's cost** ("Costs one save" and "Gold lights fill it" in one frame). Cause: the coach
  counted its gap from the boost's tick, not from its done line. No lesson or tip starts for 2.7 s after the boost's
  tick (`hints.ts`, `BOOST_DONE_S`).
- **A rival said losing a duel just after it was said passing you.** The duel's "lost" news is held for 5 s after the
  same rider was said passing you, as "pulled ahead" was in reading 1 (`beatsui.ts`, `justPassedBy`).

## 2. Each hunk in a shared file

Every hunk in a shared file, by file, against dc5b50eb. None touches smooth4's lines (`startRun`, its start chain,
`keepShots`, the title's idle queue, `ui.showHud`'s call site, `world.ts`'s first picture, `beginRun`, warm and
prime). Each reads the sim and writes nothing to it.

- **`src/game/app.ts`** (eight hunks, 81 lines):
  - After `WAKE_WAIT_MS`: `TRAIN_SEEN_M` (6 m) and `JUMP_NAMED_MS` (1.1 s).
  - In the frame, after `updateHints`, in the run phase only: `this.archAhead(sim)` and `this.trainCard(sim)`.
  - The chaos events: a Spirit Train's warning sets `trainDue` instead of warning at once; every other event's warning
    is as it was.
  - `markHint`: `first` (no count yet), a `return` after the done path, and a first pop with no lesson up and never
    seen calls `nameJump`.
  - `nameJump()`, new: counts the jump's lesson seen, puts it up, ticks it after `JUMP_NAMED_MS` if still up.
  - New members after the chaos handling: `trainDue`, `trainCard(sim)`, `offRun`, `offRunFor(sim, dt)` (grounded, not
    tumbling, under 15 m/s, more than 0.5 m past the edge), `archAhead(sim)`.
  - The hint frame: `offRun: this.offRunFor(sim, dt)`.
- **`src/game/director.ts`** (nine hunks, 35 lines):
  - After `GRAVE_FELL_M`: `GRAVE_SURE_M` (40 m).
  - After the frame's rival events are gathered: the pre-scan that marks a quiet or held showdown won this frame
    (`quietWonTick`), before the style lines are read.
  - The ward's callout: `this.fellAt = sim.distance` (a save is a fall, for the graveyards).
  - The chaos start under Comet's Tail: `noSave` by the cells lit as the event came (`cells > 0`), or a full lantern.
  - The `mech` case: a line out with no lamp, missed under a boost, has `why: 'boost'` (`sim.s.dash`).
  - The graveyards' survive check: `Math.max(GRAVE_PAST, GRAVE_SURE_M)` in its two places.
  - The held showdown's release and a showdown's start: `ahead` (its rider's z less yours).
- **`src/game/beats.ts`** (one hunk): the showdown beat's optional `ahead`.
- **`src/ui/contract.ts`** (three hunks): `HintKind` gains `'back'`; `HudTeach.gift?`; `GameUI.archAhead?(m, speed)`.
- **`src/ui/ui.ts`** (one hunk): `UI.archAhead`, which passes the notices' answer to the callout line (`fx.archNear`).
- **`src/render/world.ts`** (two hunks, 16 lines): `offDir` and `OFF_LOOK_E` after `frameDir`; in the chase's frame,
  past the course's edge in a run (not crashing), `dir` is turned toward the way down the course, fully 3 m past it.
  Outside `frame`'s first picture.
- **`src/game/race.ts`**: untouched.

Two files outside both lists, each the set piece's or the lens's own:

- **`src/game/finales.ts`** (the Spirit Train's finale card): `TRAIN_GONE_M` (30 m), `trainSaid`, `trainOut` (the old
  end-event body moved into it, unchanged), the end event calling `trainOut` only if not said, and the early finale
  once the nearest spirit is 30 m ahead. The other events' finales are untouched.
- **`src/render/camera.ts`** (the brief's shots): `FLY_BEHIND_M` (12 m) and `FLY_UP_M` (5 m); on run 1's start from
  the title the lens set 12 m behind and 5 m over the rider before its fly-in; and the fly-in counted as a shot in
  `holdDistance`.

## 3. The readings

Each reading: the keys capture's runs 1 and 2 on a board of about 90 frames (`r11-clear5-board.mjs`, run 2 from
0.1 s), with `words.md` (every word on screen and when) and ART.md 10 as built (`critic/art-10-rN.md`). Two fresh
critics each (opus, xhigh), given only that folder and the question (`critic/first5-question.md`, clear4's, unchanged).
They were never told what changed.

| Reading | Build | Board | Critic A | Critic B | Mean |
| --- | --- | --- | --- | --- | --- |
| 0 (does not count) | dc5b50eb, the merged tree | `first5-keys0/` | 7 | 6 | 6.5 |
| 1 | a9c15683 | `first5-keys1/` | 6 | 6 | 6.0 |
| 2 | b99db340 | `first5-keys2/` | 6 | 6 | 6.0 |
| 3 | e9293344 | `first5-keys3/` | 6 | 6 | 6.0 |

**Reading 0** (the merged tree). A, 7: the Spirit Train asked for and never seen (050, 063, 064, 072); race words
against each other and the picture (a stage card ahead of Old Wren over "Old Wren passed you", 022 to 023 and 070;
"Survived Tumbler's Gate" 0.3 s before "Your lantern saved you"; "You took the lead" twice); losing at the line with no
reason (037 to 040, 082 to 084); run 1's 14 to 17 s pile-up and the lights' tip's star unlike the lights; names never
explained ("Jumped over it", the rings in run 1, "Survived Quiet Drop", "4 ghosts beaten"). B, 6: the race words (the
same frames, "Tundra Hana passed you" with her behind, 052); a charm picked and never seen taken (049, 070, 073);
"Survived" dangers never shown; the Spirit Train never seen; numbers that disagree (HUD points against the results,
"4 ghosts beaten").

**Reading 1.** Both 6. Both put first what was the reading's own fault: run 2 did not follow run 1 (section 0), with
"Ride Frostfang" offered and Frostfang new again on run 2's results, "your best" from another run and "2 days in a row".
Then: "Steer back on course" high in the air (024); "You got there first" twice around a save; the line under the pill
flipping its verb in 5 s; "You beat 5 ghosts" beside "4 ghosts beaten"; the lights' tip's star; "Jump into the high
rings" read as the lip's masts (055); the fly-in sinking into the ramp. The Spirit Train was not in either list:
critic B called its card and its finale clear (061, 067); critic A read "ride behind it" beside "In a ghost's wake" as
two things to be behind. Critic B on the race card: "Stay ahead of Juno" (039), and Juno behind "this time"; both
asked which things were the pillars (028). All but the last fixed (section 1).

**Reading 2.** Both 6. Both put first the jump never taught though asked for (007, 013, 014, 027, 053, 060): the pilot
tapped at a lip before the lesson showed and the lesson counted itself learned. Then the lantern's promise in run 2 (a
fall with no reason seen, 053 to 055; Comet's Tail emptying a full lantern, 071 to 072; the take line faded under the
stage card, 069); charms unexplained (045 to 047, 069); race words against the place (030, 050, 052) and passes said
twice; run 2's results pointing the wrong way ("Level 3 / The Ember Step charm" read as a goal, Run Again naming Bram
Oakhollow, Frostfang's progress only in Details); the top centre crowded and lines fading (030, 078, 079; 011, 023,
063, 066, 069). The set pieces' asks, the off-course case and the race card were not in either list. What was fixed is
in section 1; what was not is in section 8.

**Reading 3** (the build as delivered). Both 6. Run 1 met two races to the pillars, one started with Juno level ("Stay
ahead of Juno") and one with Old Wren ahead ("Beat Old Wren in 300 m"); run 2 met The First Drop, a save, the Spirit
Train (let go by) and two charm gates, but no race and no off-course case (touch run 1 met one). Both critics put first
the race against Juno contradicting itself: "You passed Juno Vale" as the place dropped (another rider past you the
same second), the line under the pill turning "Stay ahead" to "Beat Juno in 110 m" as she passed (as built: the verb
follows the side), then "Juno Vale got there first" with the place at "1st ▲3" and Juno drawn behind (019 to 021: she
reached the pillars first and was passed just after). Then: run 1's 10 to 30 s crowded at the top centre (009 to 017);
the lantern taught out of order ("Lantern lit / Each cell saves you" up 0.2 s before the first save's card took the
slot, back after it, 023 to 025; the save paid a ×10 combo, said at +22,431 and +22,490); names never seen ("Survived
Quiet Drop", "Close call", "Through a ghost", "Air"); the Spirit Train's card with no train seen (063: the rider in the
air off the ski jump) and "The Spirit Train passed" read as a failure (065); charms in run 2 (three tags at 2 s, a
second charm under the stage card with no word whether the first stays). Neither listed the rings' ask, the race card's
"Stay ahead" on its own, the boost's done line or run 2's lesson order; both named The First Drop's "Jump through the
rings / 0 of 3 rings / Not every ring" among the moments that helped most, with run 1's lessons, the results' goal, the
boost tip at its key, the second race and the charm tags.

The mean stayed at 6.0 from reading 1 to reading 3 while each reading's worst list changed: what was fixed left the
lists, and what was left (the race words at the pillars, the top centre's density in run 1, the lantern's first card,
names never shown) came up to take its place. The bar of 8 was not met. Reading 3 was the third past the baseline, so
the readings stop here.

## 4. The sheet

Reading 3 only (the build as delivered). Each form's runs 1 to 6 made into a board of 192 frames and `words.md`
(`r11-clear5-board.mjs <capture> <frames> <out> 28 8`, in `shots/r11/clear5/sheet/keys/` and `sheet/touch/`), with
clear4's `sheet-brief.md` and `sheet-questions.md` unchanged. Two fresh readers a form (opus, xhigh), given that folder
only. Each reader's answers (`sheet/answers/`) marked by two fresh markers (opus, xhigh), given only the marker brief,
sections 2 and 3 of `sheet-answers-and-marking.md` (clear4's; the last rule now says two fresh markers) and the answers.
Every mark is in `sheet/marks.txt`.

| Form | Reader | Marker 1 | Marker 2 | Stands |
| --- | --- | --- | --- | --- |
| Keys | 1 | 9 | 9 | 9 |
| Keys | 2 | 9 | 9 | 9 |
| Touch | 1 | 7.5 | 7.5 | 7.5 |
| Touch | 2 | 8.5 | 9 | 8.5 (the markers differ by half a point on Q6, so neither is forced down; the lower is taken) |

**Touch: 7.5 and 8.5, mean 8.0, against 9. Keys: 9 and 9, against 10 to hold. Neither bar is met.**

Where the marks went:

- **Touch Q10, 0 for both.** Touch run 6 rode The Old Run (run 5's ghosts opened it), which has no lamplit line, so the
  line was never on screen in touch runs 1 to 6; keys run 6 rode Ember and met it, and both keys readers answered it in
  full. Both touch readers named the gift under Q2 ("Light from PineCocoa", "Pass close for light", sure), but no marker
  carried it to Q10. The route, not the words, took this point: a touch capture of seven runs, or a run 6 on a mountain
  with a line, would have met it.
- **Q8 (how a combo is lost), half for three of four readers.** Every crash in keys runs 1 to 6 was saved, by a cell or
  a charm, so no combo was seen lost; the readers guessed "a fall" from "Don't fall". Touch reader 2 saw run 1's
  wipeout end a ×2 combo with no payout and was sure.
- **Q7 (what a combo gives), half for keys reader 1 and touch reader 1.** Both were sure under Q2 that moves fill the
  lantern ("Moves fill your lantern") and called it a guess under Q7. The card comes late: 78 s into run 2 on keys.
- **Q5 (ready at a glance), half for touch reader 1.** Right, but worked out by comparing frames; nothing says it.
- **Q9 (a charm gate), half for keys reader 2.** Right, the why marked a guess.

Clear4's question 10 (the lamplit line's rule unsaid) is answered on keys: both readers had "Clean, no boost" and
"Missed a lamp" (reader 1 sure of the miss). No reading met "Boosted: line dark".

## 5. The blind pairs

Nine pairs, old against new, each a HUD, card, set piece or lens frame this lane changed. Old: the merged tree
(dc5b50eb), reading 0's captures (`r0/`) and its lens probe (`lens-base/`). New: this build (e9293344), reading 3's
captures (`r3/`) and the lens probe (`lens-r2/`, camera.ts and world.ts unchanged since). The moment is the same kind on
each side; the plays differ, so riders, places and seconds differ. A change that shows over time went in as a strip,
two to six frames in time order (the fly-in, the boost's done line, the gate's tags, the train's card, the sled off the
course, the race card). Built with `scripts/playtest/blind-pairs.mjs --frames ...` into `shots/r11/clear5/pairs/`
(sources `pairs-src/`), the key at `critic/blind-key.json`, outside the folder. Each of three fresh critics (opus,
xhigh) was given the folder only: the frames, ART.md 10 as merged with the quotes either side would match taken out
(`critic/art-10-neutral5.md`) and the question (`critic/pairs-question5.md`, clear4's with a line on strips). The bar:
the old side picked by at most 1 of 3.

| Pair | What | Old picked | Bar |
| --- | --- | --- | --- |
| 01 | Run 1's fly-in from the title (lens probe strip, 0.3 to 3.2 s) | 2 of 3 | missed |
| 02 | The First Drop's ask ("Fly the high rings" / "Jump through the rings") | 0 of 3 | met |
| 03 | The boost's tip and its done line (strip) | 0 of 3 | met |
| 04 | The lantern's card ("It saves you once" / "Each cell saves you") | 1 of 3 | met |
| 05 | A race to the pillars starting with its rider level (touch, strip) | 0 of 3 | met |
| 06 | A charm gate's tags coming up (strip) | 0 of 3 | met |
| 07 | The Spirit Train's card (strip) | 3 of 3 | missed |
| 08 | The sled off the course after a save (touch, 2 by 2 strip) | 0 of 3 | met |
| 09 | Run 2's results card ("4 ghosts beaten" / "4 of 4 ghosts beaten") | 2 of 3 | missed |

Picks: critic 1 (a61ba4eda500fb0bb) 6 of 9 new; critic 2 (a79c39276a6008d94) 8 of 9; critic 3 (ab4c97139725775b8) 5
of 9. Picks in `critic/pairs-picks/`.

What the misses say:

- **01, the fly-in.** Critic 2 picked the new for the lens: the rider close from 0.4 s, "Steer" under its own sled.
  Critics 1 and 3 picked the old for the play around it: the old strip's pill and place held still, the new one's
  changed rider four times in 3 s (the ghosts at the start, not the lens), and critic 1 liked the old far opening shot
  with no lesson over it. The lens probe cannot hold the field's start still. Missed all the same.
- **07, the train's card.** All three: the new card went up with the rider in the air off the ski jump, over the trees,
  two tags on the hat; the old one with the rider on the snow, on an open run (though no train is in it). The card now
  waits for the train (6 m ahead of the rider along the course) but not for the snow, and from the air the spirits are
  small. Both reading 3 critics said the same of 063. See section 8.
- **09, the results.** Two critics read "7th of 9" beside "4 of 4 ghosts beaten" as a contradiction, and picked the old
  side's "2nd, a new best, 4 ghosts beaten" as one story. The plays differ (the place is the run's), so the pair is
  confounded; the critic who picked the new did so for the words ("says outright that the goal was met").

The off-course lens probe (`lens-base/` against `lens-r2/`, keys) was not used: the probe's run 2 rode another mood and
charm on each build (lantern night against a blizzard), and the pair would have judged the weather. Pair 08 shows the
same change from the captures, the lens and the tip together, in motion.

## 6. ART.md 10 for the main lane

ART.md 10 as built is in `shots/r11/clear5/critic/art-10-r3.md` (the critics' copy for reading 3); against the merged
tree's 10 (`art-10-r0.md`) the changes are these, in the section's order. Each new sentence is written to drop in where
the old one stands.

- The crash's burst: `the kilometres, "Survived" (said 40 m past a graveyard, never after a fall or a save there),`.
- The race's parts: `... or lost ("Mila got there first"), and while it runs, and for 10 s after it is decided, a duel
  with that rider says nothing of its own; its words never step back for another line. A loss's own line ("Wipeout:
  lantern not lit") holds 1.2 s before a race word takes its place.`
- The ghost's light: `A ghost's light ("Light from Mila") is said only once the lantern's card and the gift's tip
  ("Pass close for light") have been met.`
- The lead: `"You took the lead" once the lead has been held three quarters of a second, never for a lead lost at once,
  and never again after a line cuts it;`
- A rider passing you: `... until a pass of yours is said or 10 s have gone, and is not said pulling ahead for 5 s
  after.`
- After `your own pass may step back once.`, add: `The rider a stage card has just put you ahead of passing you is not
  said while the card is up: the place says it. A charm's take line holds its whole life, a paid combo waits behind it,
  and a race word it cuts is retired.`
- Comet's Tail: `A fall under Comet's Tail with a cell lit as it came says "Comet's Tail: no saves"`.
- The lantern's card: `"Lantern lit / Each cell saves you"`.
- A race starting: `A race starting says whom and what ("Beat Juno in 300 m / Reach the pillars first"; with its rider
  level with you or behind, "Stay ahead of Juno", and the line under the pill "Stay ahead for 240 m", kept while the two
  ride side by side), and a first time waits ...`
- After `The Ice Bridge in The Ice Gate), on every mountain.`, add: `The Spirit Train's card ("Spirit train: ride behind
  it") waits for its train: it goes up as the train's first spirit passes 6 m ahead of the rider, and its finale ("Train
  ridden: 5.0 s") comes once the whole train is 30 m ahead, out of reach. A lamplit line whose card went up says why it
  stayed dark, with no lamp taken too ("Boosted: line dark": no lamp is taken boosting).`
- A new item after it: `- **Off the course.** A sled on the snow more than half a metre past the course's edge and
  under 15 m/s for a second is told the way back, a tip with the steer keys: "Steer back on course" (touch: "Drag back
  on course"). Past the edge the chase looks down the course, not along the sled's travel into the bank.`
- The lessons: after `nothing blocks and nothing waits on reading.`, add: `A first jump done before its lesson could
  show is named in its own flight ("Release to jump", then its check).`
- The lights' tip: `(a gold light's flame first; ...)`.
- The boost's done words: `The boost's done words tick its instruction, then say what it cost, "Costs one save", for
  1.6 s, and no lesson or tip starts under them.`
- The offers: after `No line on the callout names the offers.`, add: `Inside 60 m of a gate its tags win: a pass line is
  not said, a stage card that would not have its two seconds before the gate waits until the gate is ridden (and goes
  up without its rider's split), and one already up leaves at 60 m.`
- The results: `("New mountain · 4 of 4 ghosts beaten")`.

Outside 10, for the main lane to place: the high rings' ask is "Jump through the rings" (14, The First Drop's line,
if it is quoted there), and run 1's fly-in from the title starts 12 m behind and 5 m over the rider, on the title lens's
side, looking at it, and pushes in to the chase (8, the run's opening shot).

## 7. What the main lane must decide

1. **The Spirit Train's seconds ridden end when the train has gone** (30 m ahead), not at the sim's end, so drafting a
   ghost after it no longer counts as riding the train. The finale's gifts come from the same seconds, so a run can
   take fewer gifts than before. Recommend: keep; it is what the card says was done.
2. **A first jump done untaught counts as the jump's lesson seen.** It is named in its flight and ticked; the coach does
   not put it up again on the snow. Recommend: keep. The other option, the lesson shown again at the next lip, puts a
   lesson up for a move the player has already done.
3. **A save leaves the sled heading into the bank** (`sim.ts`, the ward keeps `velHeading`). The tip and the lens show
   the way back; 3 saves in 45 still stall at the edge for 2 s or more. Recommend: round 12, a save sets the sled's
   heading along the course's line (a sim change; the probe `r11-clear5-offcourse.ts` is its measure).
4. **The lip's masts carry the highest rings in the frame** (verbworld.ts, `RING_POLE` 22 m, a ring of light each). The
   ask now says "Jump through the rings", not "high"; a critic may still look at the masts. Recommend: round 12, the
   world lane gives the masts' lights another shape than a ring.
5. **The race's pillars are 300 m on, past what the chase shows** (`race.ts`). The card names them before they can be
   seen. Recommend: round 12, a marker seen from the race's start (a beam or the pillars' light), or "the line" in the
   card's words where the pillars stand past the frame.
6. **A rival's tag drawn under the rider in a flight** (contract C11 keeps the rival's tag; reading 1's 019, 023, 024,
   037: "16 m ahead" with its tag under the sled). Recommend: round 12 HUD lane, a tag whose rider is ahead never drawn
   below the player's sled on screen.
7. **Run 2's results** read as pointing the wrong way in readings 1 and 2: "Level 3 / The Ember Step charm" read as the
   next goal, Run Again naming a rider met in neither race, the next mountain's progress only in Details. Recommend:
   round 12 results lane; this lane kept to its brief's items.
8. **"Jumped over it"** names nothing seen: the sim's event carries no obstacle kind. Recommend: round 12, the sim says
   what was jumped (a log, a rock), or the line becomes "Clean jump".
9. **The fly-in from the title failed its blind pair** (old picked 2 of 3, judged mostly on the start's pill churn).
   Recommend: take camera.ts's run-start hunk and the `fly` term in `holdDistance` out at the merge (revert the two
   hunks and `FLY_BEHIND_M`, `FLY_UP_M`; `tests/r11clear4.test.ts`'s fly-in case goes back to clear4's), and give run
   1's opening shot to round 12 with the start's field. No reading critic named the old or the new fly-in.
10. **The Spirit Train's card failed its blind pair** (3 of 3) and both reading 3 critics saw no train at 063. The card
    waits for the train but not for the snow. Recommend: keep the wait (reading 0's worst was the card over an empty
    course), and add the rider on the snow to `trainCard`'s test (`sim.s.grounded`, with the 6 m lead) at the merge or
    in round 12; it is one condition, read from the sim. And the let-go finale's words: "The Spirit Train passed" was
    read as a failure of the player's; recommend "The train went by" or "Train gone: not ridden"
    (deck, `say.finale.passed`).
11. **Run 2's results card "4 of 4 ghosts beaten" failed its pair** (2 of 3), confounded by the place (7th against
    2nd). Recommend: keep "of 4"; reading 1's critics read "You beat 5 ghosts" beside "4 ghosts beaten" as two counts,
    and the pair's critics read the run's place against the mountain's count, which the words cannot settle.
12. **A ghost's light waits for the gift's tip** (reading 2's fix). On keys runs 1 to 6 the tip never came, so the gift
    was never said; on touch it came in run 2 and "Light from X" followed in runs 3 and 5. Recommend: keep the wait,
    and widen the tip's moment in round 12 (it waits for a ghost ahead to pass, close, in a quiet moment).
13. **The lantern's card cut 0.2 s up by the first save's card** (reading 3, 023 to 025). Recommend: round 12, or the
    main lane now: the first save's card waits for the lantern's card's least time, or the lantern's card is not put up
    when a crash is under way.

## 8. What is still short

- **The critic bar.** 6 and 6 at reading 3 (mean 6.0) against 8; reading 0 was 6.5. Not met.
- **The touch sheet.** 7.5 and 8.5 (mean 8.0) against 9; keys 9 and 9, so keys did not hold its 10. Most of touch's
  shortfall is Q10, a capture whose run 6 had no lamplit line (section 4).
- **Blind pairs.** 6 of 9 met; the fly-in, the train's card and run 2's results card missed (section 5, decisions 9 to
  11).
- **The race to the pillars against the place.** "Juno Vale got there first" said with the place at 1st (she reached
  the pillars, then was passed). The words are the sim's order of events; the frame reads as a contradiction. Round 12:
  name the pillars in the result ("Juno reached the pillars first") or hold the place's step behind the race's word.
- **Run 1's top centre at 10 to 30 s.** The lantern's arrival, its tip, the combo, a race card, passes, a graveyard tag
  and riders' chatter within four seconds. Not this lane's to thin beyond what it did (the callout's crash burst, the
  arch window).
- **Names never shown.** "Survived" a graveyard with no sign met in the frame, "Close call" with nothing seen near,
  "Through a ghost", "Air", "Jumped over it". Unchanged.
- **The race's pillars past the frame** (decision 5), **the lip's masts** (4), **a rival's tag under the airborne rider**
  (6), **run 2's results** (7) and **a save into the bank** (3): not changed, for round 12.
- **No reading met "Boosted: line dark", or a sled off the course on keys.** The first is proved by a test
  (`tests/beatsui.test.ts`), the second by `tests/r11clear5.test.ts`, touch run 1 (53.0 s) and the probe.
- **Run 2 held fixed, in part.** The chaos seed and the pilot held; reading 1's save snapshot did not hold run 2 to the
  save it was made from, and from reading 2 run 2 followed run 1 as a player's would (section 0).
- **Three commits not green on the full suite.** fff46a8b, b99db340 and e9293344 fail `tests/deckscreens.test.ts`'s
  figure-wrap rule: "New mountain · {n} of {n} ghosts beaten" had plain spaces where the deck holds a figure to its
  "of" and its word with non-breaking ones. Each was checked with tsc, the deck names and the touched tests, and
  deckscreens was not among them. The last commit writes the non-breaking spaces, in the deck and in
  `tests/r11clear4.test.ts`'s expected count (the words on screen are the same, so reading 3 stands); the full suite is
  green on it: 148 files, 2,525 tests, tsc clean.
