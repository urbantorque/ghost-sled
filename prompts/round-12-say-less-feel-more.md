# Ghost Sled, round 12: say less, feel more, and frames to spare

You're working on Ghost Sled, a downhill sled racer for the browser and CrazyGames, in this repo (Vite, TypeScript,
three.js). Round 11 is on `main` and live at https://urbantorque.github.io/ghost-sled/: the lantern, its save and the
combo taught on the snow, a run that starts without a catch, 60 fps on all eight mountains at 1280x720, the lamplit
line and the ghosts' gift.

The owner's read of round 11: the game is about an 8.5 of 10. It could be more intuitive, more fun, more engaging and
more rewarding for a player, and the frame rate could still improve. This brief is a designer's review of the whole
game against that ask, and a roadmap from it. It names five places where the game can gain the most:

1. **Say less.** The first three runs talk over themselves. One voice at a time, for everything that speaks.
2. **Feel more.** Some of the sled's verbs pay late, pay nothing, or are not worth doing. Make each one worth it, and
   felt the moment it is earned.
3. **A reason, a climax and a verdict.** Each run should start with one goal, end with a finish worth the ride, and
   be judged on what the player did.
4. **Set pieces as the peaks.** Fair odds, part credit, and a win that is felt.
5. **Frames to spare.** Headroom on the GPU at the sizes players use, spent on a sharper picture, and no hitch
   anywhere in a session.

This round adds no mechanic, mountain, mode, currency or menu. It makes what is there clearer, better in the hands
and smoother.

Before you change anything, read:

- the README (top to "Controls", then "Round 11");
- `notes/r11-report.md`, all of it: "What is still short, and round 12" is this round's backlog, and "What needs a
  person" still stands;
- ART.md sections 1 (locked colour roles), 8 (camera and motion), 10 (the UI, the HUD and the words) and 13b;
- DECISIONS.md 433 to 449 (round 11), above all 435, 437, 443, 444, 445 and 447;
- `notes/r11-lanes.md` (how lanes work, and the machine), `notes/r11-qa.md`, `notes/r11-perf.md`,
  `notes/r11-perf2.md` and `notes/r11-looks.md`;
- the sim's handling (`src/sim/sim.ts`: steering, the tuck, the drift, `pop`, `applyBoost`, `capSpeed`, the fall and
  the ward), `src/sim/scoring.ts`, `src/sim/moments.ts`, `src/sim/charms.ts`, and the input layer
  (`src/game/input.ts`, `pad.ts`);
- what speaks on the HUD and who decides (`src/ui/hud.ts`, `notices.ts`, `beatsui.ts`, `src/game/teach.ts`,
  `beats.ts`, `race.ts`, `director.ts`), and the results (`src/ui/sequence.ts`, `src/game/goals.ts`);
- the frame (`src/game/app.ts` from its rAF callback, `src/render/world.ts` `frame`, `src/render/post.ts`,
  `src/render/postfx/tiers.ts`, `src/game/quality.ts`).

Work on a branch `round-12` from `main`. Do not merge, push or publish without the owner's word.

**The round has one stop:** the end of milestone 0. There the owner rides a feel build with switches, and approves
the HUD's speaking rules, the handling changes, the run's goal and finish, the set pieces' plan and the perf targets.
After that, run straight through and record your reasoning in DECISIONS.md (from 450) as you go.

**How this review was made, and its limits.** It read the release build's own captures (qa's first two runs by keys
at 907x510 and its matrix of screens, `shots/r11/qa/`), the code, the round's notes, and 18 rides of the game's bot
through the sim with no browser (`scripts/playtest/r12-timeline.ts`). It did not ride by hand, and it took no new
frame-rate figure: on 8 December another project's Playwright browsers were cycling on this machine, and one browser
at a time is the rule. So every line in section 1 is a hypothesis to check, and the bot's figures are a bot's.

---

## 1. Where the game stands (a designer's review, to be checked)

### What is already very good

- **The picture.** Every frame read for this review would pass as key art. Nothing here asks for a new look.
- **The loop's bones.** Ghosts as the field, a lantern that is both the boost and the save, set pieces with verbs,
  charms taken by riding through them. These are the game's own and they fit together.
- **The density of a run.** In the bot's rides a run holds 8 to 30 good events every ten seconds, and a stretch of
  five seconds with none comes only one to six times a run. The middle of a run is not empty.
- **The results' primary button** (`goals.ts`): rematch a rider lost to by under 2 s, else a mission that is close,
  else the Daily. It is the right idea and section 3 builds on it.
- **The words.** Round 10 and 11's deck is plain and short. The trouble below is how many are up at once.

### A. The first three runs say too much at once

- **The bar that has not moved.** The new-player critic scored the first five minutes 6.5 of 10 at round 11's
  release, against a bar of 8, after five lanes of fixes. DECISIONS 443 says why: each fix took an item off the worst
  list, and the next fault took its place. That is the mark of a cause no list of fixes reaches.
- **What a player sees.** qa's capture of run 1, at 12.7 to 15.1 s (`shots/r11/qa/first5/009` to `012`): the place,
  the clock, the race pill, the combo chip, the callout line, the lantern, the lantern's tip, a grave's tag
  ("Tumbler's Gate / 5 ghosts fell here"), a rider's speech chip and "You missed some lights." Up to nine things with
  words. In under five seconds the callout line says "Landed", "You passed Juno Vale", "You took the lead", "Old
  Wren passed you", "Survived Tumbler's Gate" and "Juno Vale passed you", and the place reads 2nd, 1st, 2nd, 3rd.
- **Run 2's first five seconds** (`046` to `048`): three charm tags of three or four words each ("lantern refills
  after boosts", "falls never end runs", "faster boosts, no saves"), "Old Wren BEAT YOU LAST RUN", the lesson "Ride
  through one charm" and the race pill, with the place going 6th to 3rd. The first charm gate stands at 110 m
  (`charms.ts` `START_GATE_Z`), about five seconds in, while the field is still bunched on the start line.
- **The likely cause.** Round 11 gave the lessons one scheduler: one at a time, never over a card. Nothing else that
  speaks has one. Passes, the race pill, rider chatter, world tags, the combo chip, set piece cards, stage cards and
  charm tags each decide for themselves. Three rival systems (the pass and the gift, the duel, the showdown) share the
  callout line, and `beatsui.ts` holds a growing list of rules to keep them apart.
- **Round 11's own list** (`notes/r11-report.md`, "The first five minutes") belongs here too: figures that disagree,
  the race to the pillars said against the place, names never shown, the charms and the lantern saying different
  things, the card rules from the family test.

### B. The ride in the hands

All from the code and the bot. None of it has been felt by a person.

- **Every release is a jump.** Letting go of the button on the ground pops the sled (`sim.ts`, "Release: pay out
  drift charge, then pop"). A rider cannot end a tuck or cash a drift without leaving the snow.
- **The drift pays late, and may not be worth doing.** Its boost goes into a pool that is paid only on the ground
  (`applyBoost` is called from the ground's branch alone), and the release pops the sled. The camera kick and the
  sound come at the release; the speed comes after the landing. In 18 bot rides the bot let go of a charged drift at
  most once a run, and not once on Frostfang.
- **Half the run is in the air.** By the sim's own grounded flag the bot is off the snow for 47 to 55% of a Pinecrest
  run, 41 to 50% of Frostfang, with a take-off every two to four seconds. In the air a rider can only nudge sideways
  (3 m/s²). A sled game's first pleasure is carving, and the snow may not hold the sled long enough to carve.
- **Speed sits at the cap.** From about 30 s in, the bot's mean speed in each ten seconds is 40 to 47 m/s at skills
  0.45 and 0.8, against a hard cap of 46 (`capSpeed`). A drift's 4.5 to 11 m/s, a perfect landing's 10 and a
  falling slope's 8 are cut off at the cap. Finish times on Pinecrest run 125 to 139 s at skill 0.15, 116 to 125 at
  0.45 and 112 to 118 at 0.8: the best rider is 3 to 5% quicker than a middling one, and no quicker on Frostfang.
- **A boost against a save.** At the cap a boost can add 4 m/s for 1.4 s: about 8 m, or 0.2 s. A fall costs 1.5 s
  on the snow and a push-off at half of cruise: three or four seconds. The HUD now teaches "Costs one save". A
  player who believes it should never boost, and the boost is the game's most exciting button. Cells are plentiful
  (the bot lights 5 to 12 a run), which softens this. Check what a boost is worth, and what it feels like at the cap.
- **Keys at speed.** A key takes 0.2 s to reach full lock, on top of the sim's own easing, and the turn rate at the
  cap is 0.64 rad/s. Top speed may feel slow to answer. There is no sensitivity setting for mouse or touch.
- **Small things in the hands.** Nothing holds a jump pressed just before landing. A touch device never vibrates.
- **Rewards with no body.** A cell lighting, a lamplit line lit and a set piece won have a sound and a word, but no
  camera move, no held frame and (the line and the cell) no rumble. A perfect landing has all three. The commonest
  failure, a fall the rider gets up from, has no held frame; a ward has half a second of slow motion.
- **The finish.** No slow motion and no photo finish, even with a ghost alongside. The results come three seconds
  later.

### C. A reason, a climax and a verdict

- **No goal on the way in.** A new player's title says "Beat ghosts to open new mountains". The run's missions
  ("Drift for 5 seconds in one run, 4 of 5") show on the pause card and in the results' Details, not before the
  ride and not on the HUD. A player starts a run with nothing particular to do in it.
- **The verdict does not follow the ride.** In qa's capture run 2 was worse than run 1 (7th of 9 in 2:26.8, after
  4th of 6 in 2:16.1). It paid 245 gifts where run 1 paid 122, opened Frostfang, raised the level, and its primary
  button led away from the mountain. Everything is counted up over time; almost nothing says how this run went
  against the last. A player who rides better should see it, and be paid for it.
- **Points have no job.** The combo's points sit mid-screen all run and head the results ("Points 52,917 · your best
  score here"). For the first fifteen runs they buy, open and rank nothing a player can see. Two scores compete,
  the place and the points, and only one matters.
- **Thirteen systems of progress** (missions, contracts, boards, the ladder, The Twelve, levels, chapters, the
  streak, the Cup's leagues, Trials, the album, sled tracks, Lantern Row). Each was added with care, and
  `reached.ts` names one a run. The risk is that none of them is the run's reason today.
- **Loose ends.** Level 7's reward, "Call your rival" ("Pick one ghost to race every run"), is shown and read by no
  code (`almanac.ts`: nothing calls `featureOpen` for it). `EIGHT_FROM` is still the placeholder 2028-W01.

### D. Set pieces as the peaks

- **Uneven odds.** Round 11's lab: no pool rider wins the Lighthouse (0 of 53) and none loses the Serac Gate (0 of
  50). In this review's bot rides Pinecrest's three were won 0 to 1 times a run in five rides of six, at every
  skill; Gablefall's were lost every time by the novice and the middling bot; Frostfang's were won two or three
  times a run by all.
- **All or nothing.** `momentEnd` lights a whole lantern for a win and gives nothing for a near miss. Two rings of
  three is a loss.
- **A win is not felt.** No camera or time response was found for a set piece won. Gablefall's Roof Run, Market Day
  and Washing Lines end with no result said, and the First Drop never says how many rings were taken.
- **Still short of 90%:** the verbs at 88.9% in motion, with Ash Market, the Caldera Leap and Petal Steps misread.
- **One dead stretch to check.** In one Gablefall ride of six the bot scored nothing for 80 of the last 90 seconds
  at 20 to 23 m/s, as if it had dropped to the street and stayed there.

### E. Frames to spare

- **No room at 1280x720.** Medium is the tier this laptop picks. Its GPU frame is 15 to 17 ms at the median and 18 to
  20 at p95 (`notes/r11-perf.md` 1b). The frame rate holds 60 with under 1 ms of room.
- **1920x1080 is held by going soft.** High and Ultra spend 60 to 88% of a Pinecrest run at 0.72 of full size, and
  40 to 84% of Frostfang at 0.6. Critics picked the full-size frame in 21 pairs of 21. Held at full size the game
  rides at 36 to 45 fps (DECISIONS 445). Medium at 1080p was never measured, and it is the picked tier at the
  commonest full-screen size.
- **Where the GPU's time goes.** The scene pass is 10 to 15.5 ms of the frame. Medium's scene costs more than
  High's, and nobody knows why. There is no per-pass or per-draw figure at Medium or High, at any size.
- **Wins found and not taken** (all to be measured):
  - drawing the dome, the far ranges, the flanks and the sea late cut Medium's scene pass by 16% on Pinecrest in
    round 10 (`notes/r10-low.md` 7), and shipped on Low only;
  - the shadow map is drawn again every frame;
  - bloom is seven to nine full-screen draws into RGBA16F;
  - High's after pass walks the whole scene again;
  - the Old Run's snow is drawn after its flanks.
- **Hitches left** (`notes/r11-report.md`, "Smooth"): the results' first half second (a frame of 100 to 217 ms, a
  worker started for each bot job), the run's first picture (33 to 150 ms), the first press (67 ms), `setCourse` at
  a switch (66 to 83 ms), Run Again's press (25 to 87 ms).
- **Garbage:** 13.4 MB a second warmed and 18.1 on a first run, against a direction of 4. The largest part is the
  sim's `Course.ground` (4.6 MB a second), which no lane could touch with the sim closed.
- **Low.** At 6x a 30 fps median is met on few mountains, on both builds. And a guess from the code: a session that
  starts on Medium and steps down draws Low with no anti-aliasing, while every forced-Low probe started with a 4x
  canvas. If so, the Low that was measured is not the Low players reach.
- **Never measured:** a real phone, a cheap laptop, a 144 Hz screen, Safari. Four rounds have said so.

---

## 2. What good means here (the bars)

Measure each on the release build, before and after, round 11 (`main`) against round 12.

**Say less:**
- **Counted.** In runs 1 to 3, at 907x510 by keys and 800x450 by touch, a probe counts the things with words on
  screen each frame, beyond the HUD's four. Never more than two at once. Never more than one new one in any 1.5 s.
  The place shown never changes more than once in 2 s.
- **The charm gate reads.** A reader shown the three seconds before a gate says what each arch gives, 9 of 10.
- **The critics.** The new-player critic scores the first five minutes at least 8 (round 11: 6.5). The sheet reads 9
  of 10 by keys and by touch (round 11: 9 and 8.5). Blind HUD pairs pick round 12 in at least 2 of 3.
- **Nothing lost.** Every fact round 11 showed is still reachable: later, held for a quiet moment, or in How to
  Ride.

**Feel more:**
- **The owner's hands choose.** At the stop the owner rides each handling change against today's, by switch. A
  change ships only if the owner picks it. This bar has no stand-in.
- **A worth table.** For each verb (tuck, carve, drift at each tier, pop, perfect landing, boost, draft, wall ride),
  the lab says what it gains a middling rider in seconds over not doing it. Every verb gains at least 0.3 s where
  the course offers it, and a boost at the cap gains at least half of what it gains at cruise.
- **Paid on the tick.** A drift's and a boost's speed starts within 6 ticks of the input that earned it.
- **Room above cruise.** A middling pilot spends at most a quarter of a run cut off at the cap. The best pilot is at
  least 8% quicker than the middling one on Pinecrest.
- **Still kind.** The clumsy pilot's finish rate and the field's spread stay within 10% of round 11's.
- **Rewards have a body.** A cell lit, a lamplit line lit, a set piece won and a close finish each have a camera
  or time response of their own, within the reduced-motion rule. A critic shown strips ranks a set piece won above
  a perfect landing for weight.

**A reason, a climax and a verdict:**
- **The goal is known.** A reader shown the title and a run's first five seconds names the run's goal, 9 of 10.
- **The finish.** A finish within 0.5 s of a ghost gets its own beat. A critic shown ten finishes names the close
  ones.
- **The verdict.** A reader shown the results says whether this run was better than the last and what to try next,
  9 of 10. A personal best always pays more than a run that is not one, on the same mountain.
- **Points have a job** a new player can name by run 5, or they are no longer a headline.

**Set pieces as the peaks:**
- **Fair odds.** Each of the 24, for the middling pilot on a first try: won in 35 to 75% of rides. None at 0 or 100%
  for the pool's riders.
- **Part credit.** A near miss pays something and says so. Every set piece says its result.
- **Read apart:** the verbs at 90% in motion.

**Frames to spare:**
- **Room at 1280x720.** On the picked tier the GPU's median frame is 13.5 ms or less on all eight.
- **Sharp at 1920x1080.** The picked tier holds 60 fps (a p95 of 17.5 ms or less) at 0.85 of full size or more, on
  Pinecrest, Frostfang and the Old Run. Where it cannot, the lane says what it would take.
- **No hitch in a session.** Five runs from a first visit, with the results, Run Again and one switch of mountain: no
  frame over 50 ms once the first title is up.
- **Garbage:** 8 MB a second or less warmed, toward 4.
- **Low at 6x:** a 30 fps median and a p95 of 45 ms or less on all eight, on the Low a player reaches.
- **Ride at 4x:** within 2.5 s of the load, toward 2.
- **The look holds.** In blind pairs a fresh critic picks round 11 in at most 1 of 3.

---

## 3. Rules for this round

- **The sim opens once, for feel,** as round 11 opened it for the line and the gift: behind a new bit of the record,
  with every old record replaying exactly and `tests/five.test.ts` green with the bit off.
  - Inside the window: the handling changes the owner picks, the first charm gate's place, part credit for set
    pieces, the allocation pass on `Course`, and round 11's own list ("The sim's window" in its report).
  - If handling changes how fast a run is, the bot and the pools move to the new rules together
    (`npm run generate-ghosts`, once), so a Daily's field rides what the player rides. What happens to a saved best
    is the owner's call (section 8).
- **Hands before code.** No handling change is built into the game before the owner has ridden it at the stop.
- **Quieten by order, not by deletion.** A fact a player needs is moved, held for a quiet moment or kept in How to
  Ride. Nothing a save holds is taken away.
- **Words go through the deck** (`src/ui/deck/`), in ART.md 10's voice. Round 10's HUD bars hold: four things always
  on, one callout line, one card.
- **Look before cutting.** Every visual change for speed is measured both ways: the frame time it saves, and a blind
  pair. Colour roles stay locked (ART.md 1).
- **No new mechanic.** If a change would need a new word in the first ten runs, it is the wrong change.
- **Lanes as round 11 ran them** (`notes/r11-lanes.md`): worktrees by hand from `round-12`, Opus 5.5 at extra
  effort, fresh critics given only what they need, one browser at a time through `browser-slot.sh`, the heavy slot,
  CRLF sources, the commit trailer, never port 5040.
- **The machine is shared.** Another project's Playwright browsers ran on it on 8 December, and the slot's take
  waits on them (and on a renderer left over from 5 December, PID 15836, if it is still there). Agree the sittings'
  hours with the owner.
- **Perf sittings** keep round 11's rules: mains, held awake, builds interleaved, a fresh browser a probe, only
  side-by-side figures compared, nothing touching the page before a first visit's press.

---

## 4. The roadmap

### Milestone 0: ground truth (ends at the round's one stop)

Milestone 0 changes nothing a player sees. It measures, prototypes and argues.

- **Q0 Who speaks, and when.**
  - List everything that can put words on screen in a run: its owner, its trigger, its place, how long it holds and
    what it yields to.
  - Capture runs 1 to 3 by keys and by touch and run section 2's count. That is today's score.
  - Propose one speaking order for all of it: ranks, a budget, what waits and what is dropped, and which systems
    arrive on which run (rider chatter, world tags, pass lines, the combo chip, the race pill).
  - Sketch runs 1 and 2's first 30 s as prototype pages in `prototypes/r12/`, with blind pairs against today's.
  - Sketch the charm gate's approach: a glyph and two words an arch, the family's colour, seen three seconds out.
- **F0 The feel lab.**
  - The worth table of section 2, on all eight, with the lab's pilots and the bot.
  - Measure, by pilot and mountain: the share of a run in the air, the share at the cap, drifts held and let go,
    what a fall costs from the hit to cruise, and the ticks from each input to its response on keys, mouse, pad and
    touch.
  - Build each candidate behind a config flag that is off by default, as mech0 did:
    - a boost pool that pays in the air;
    - a drift let go on the flat that does not pop, or pops lower;
    - a soft cap: speed over the cap bleeds off instead of being cut;
    - a quicker get-up, and a push-off that keeps more speed;
    - a jump held from just before landing;
    - a quicker key ramp, and a sensitivity setting for mouse and touch.
  - Say whether the courses hold the sled on the snow long enough to carve, and where they do not.
  - **The feel build:** a dev build where `?debug&feel=` turns each candidate on, with a fifteen-minute route for the
    owner that rides each against today's on the same seed.
- **R0 The run's arc.**
  - Walk a new player's first ten runs and a player's fiftieth: what goal is on screen before, during and after
    each. Read what `goals.ts` already knows at Ride's press.
  - Propose the one goal a run names, where it shows (Ride's reason, the run's first seconds, the HUD when it
    moves, the results), the finish's beat, and the results' verdict.
  - Propose a job for points, with the alternatives (section 8).
  - Prototype pages for the start, the finish and the results in `prototypes/r12/`, with blind pairs.
- **S0 The set pieces' odds.**
  - For each of the 24 and each variant: the win rate by pilot skill and for the pool's riders, how close the losses
    were, and what a win and a loss look and sound like today.
  - Propose odds, part credit and the win's beat, piece by piece.
  - Check Gablefall's street: how often a rider drops to it, and how long before the way back up.
- **G0 Where the GPU's time goes.**
  - Per pass and per draw, on Medium and High, at 1280x720 and 1920x1080, on Pinecrest, Frostfang and the Old Run.
    Explain why Medium's scene costs more than High's.
  - Measure each win of section 1E on its own: draw order, the shadow map's rate, bloom's size and format, the after
    pass, the Old Run's overdraw.
  - Measure Medium at 1920x1080 for the first time, and Low as a player reaches it.
  - Write today's figure for every bar in `notes/r12-perf.md`, and propose the targets.
- **The stop.** The owner rides the feel build and approves:
  - the speaking order and the charm gate;
  - the handling changes, each picked or refused by hand;
  - the run's goal, the finish and the results;
  - the set pieces' plan;
  - the perf targets.

### Milestone 1: say less

- **Q1 One voice.** One scheduler for everything that speaks in a run, the lessons' scheduler grown to hold the
  rest. Every speaker asks it; none draws by itself. The suppression rules in `beatsui.ts` become its ranks.
- **Q2 Systems arrive, not only their lessons.** As approved at the stop. For example: run 1 has no rider chatter,
  no world tags and no pass lines in its first 20 s; the combo chip comes with the combo's lesson; a pass is said
  once it has held for a second.
- **Q3 A calm place.** The place steps only when a pass has held. The rival systems share one line with one rule for
  who speaks: the showdown over the duel over the pass.
- **Q4 The charm gate.** Readable three seconds out, as sketched. Its place on the course moves only inside the
  sim's window (milestone 2).
- **Q5 Round 11's list.** The figures from one source, the race to the pillars, the names never shown, the charms
  against the lantern, the card rules (`notes/r11-report.md`).
- **Q6 Measure again:** the count, the sheet, the critics and the pairs.

### Milestone 2: feel more (the sim's window)

- **F1 The handling the owner picked,** behind the record's new bit, with its tests: old records replay exactly, a
  new run replays to its own hash, the five's courses hold.
- **F2 The same window, used once:** the first charm gate's place, part credit for set pieces (S1), the allocation
  pass on `Course` (G3), and round 11's sim list (points stop at the line, a save that leaves the sled heading down
  the course, a grace after a save, the sim saying what was jumped).
- **F3 The bot and the pools** on the new rules, if the stop decided so. Balance again: the worth table, the clumsy
  pilot, the field's spread, The Twelve's order.
- **F4 Rewards with a body.** Render and audio only: a camera or time response for a cell lit, a lamplit line lit, a
  set piece won and a fall the rider gets up from; a pulse on touch where the browser allows it. Each within ART.md
  8 and the reduced-motion rule, each measured for its frame.
- **F5 Hands again.** The owner rides the merged build before milestone 6.

### Milestone 3: a reason, a climax and a verdict

- **R1 One goal a run.** Ride's reason names it; the run's first seconds show it once the field has spread; the HUD
  marks it when it moves; the results pay it off. It comes from what `goals.ts` already ranks: a rival within
  reach, a mission that is close, the next mountain's ghosts, a best time.
- **R2 "Call your rival".** Level 7's reward is built as the stop decided: the player picks the ghost that is the
  run's goal. Or the reward is replaced.
- **R3 The last 300 m.** The gap to the rider ahead in seconds, the score's lift, and a beat of its own for a finish
  within 0.5 s. Director-side only: the sim is not touched.
- **R4 The verdict.** The results say how this run went against the player's best: the time and each stage against
  it, where the time went (falls, a set piece lost), and one thing to try. A personal best pays more.
- **R5 Points,** as the stop decided.
- **R6 Measure:** the readers and the critics of section 2.

### Milestone 4: set pieces as the peaks

- **S1 Fair odds and part credit,** piece by piece from S0's table, inside the sim's window.
- **S2 The win's beat.** Each verb's win has a camera move, a light and a sting of its own, and each loss says what
  was missed ("2 of 3 rings"). Gablefall's three say their result.
- **S3 The three misread** (Ash Market, the Caldera Leap, Petal Steps), from what the strips show (DECISIONS 445).
- **S4 Sort again,** against 90%.

### Milestone 5: frames to spare

This milestone does not wait for the others. Its lanes start with wave A.

- **G1 Room on the GPU.** Take the wins G0 measured, largest first, each with a blind pair. Draw order on every tier
  is the first.
- **G2 Spend it on sharpness.** With the room won, raise the scaler's floors and hold full size longer at
  1920x1080. Keep the gold arcs a screen pixel wide at every scale, so 0.72 and 0.6 stop beading where they are
  still needed.
- **G3 No hitch in a session.** One worker for the bot's jobs; the run's first picture; the first press; `setCourse`
  over the veil's frames; Run Again's press; the allocation pass, `Course.ground` first.
- **G4 Low, as reached.** Settle the anti-aliasing question. Give Low a frame budget at 6x and spend it.
- **G5 A report a person can send.** Behind `?fps`: after a run, one card with the tier, the scale, the frame rate's
  median and p95, the longest frame and the GPU's name, and a button that copies it. Nothing leaves the page unless
  the player pastes it somewhere. It is how a friend's phone finally gets measured.
- **G6 A budget for the new.** Milestones 1 to 4 together add at most 0.3 ms a frame at Low, measured.

### Milestone 6: proof and the release

- **A people pass.** The owner and up to three others ride fifteen minutes each on the candidate, by section 7's
  route, and answer its questions on one page (`notes/r12-people.md`). No critic stands in for this.
- **QA as CrazyGames runs it,** as round 11's qa lane ran it.
- **D6.** The family test, the blind pairs, the sheet, the count and the guidelines sweep over every changed screen.
- **The quiet sitting:** round 11 against round 12, every bar of section 2.
- **The release:** `npm run release` under the caps, `notes/r12-report.md` with the owner's route, README's round 12
  section. Publish only on the owner's word.

---

## 5. Order of value (if the round must be cut short)

1. Q1 to Q3, one voice in the first three runs, and G1, room on the GPU. Both are safe and neither needs the sim.
2. F1 and F4, the handling the owner picked and rewards with a body.
3. R1, R3 and R4: the goal, the finish and the verdict.
4. G2 and G3: sharpness at 1920x1080 and no hitch in a session.
5. S1 and S2, the set pieces' odds and wins.
6. Q4 and Q5, R2 and R5, S3, G4 to G6.

---

## 6. What not to do

- **No new mechanic, mountain, mode, currency or menu.**
- **No tutorial, modal or pause.** Saying less is the fix, not teaching more.
- **Don't change handling the owner has not ridden.** A bot's time is not a feel.
- **Don't quieten by deleting.** Move it, hold it or keep it in How to Ride.
- **Don't open the sim twice.** One window, one bit, everything in it together.
- **Don't let the bot and the player ride different rules** in a Daily or a Cup.
- **Don't cut a look a player would see** without measuring both ways.
- **Don't raise sharpness by losing the frame rate.** Win the room first.
- **Don't add slow motion that takes control away** at a moment the player must steer.
- **Don't break round 10's and round 11's bars:** the deck, four things on the HUD, one callout line, one card, type
  at 12 px, touch at 44 px, a clean console.
- **Don't trust a counter or a critic as a player.**

---

## 7. The owner's play routes

**At the stop, the feel build (fifteen minutes, on the dev server):**

- Ride Pinecrest as it is today, once.
- Ride it again with each switch on by itself, on the same seed. For each: better, worse or the same? Would you
  notice it gone?
- Ride it with all the ones you liked on together.
- Drift three corners. Did the speed come when you let go?
- Boost at full speed, and from a slow start. Was either worth a cell?
- Fall twice. Was the wait too long?

**Before the release (fifteen minutes, on the release build, 907x510 and 800x450 held sideways):**

- **Runs 1 to 3 in a private window.** Did the screen ever say more than you could read? Did you know what each
  charm arch gave before you chose?
- **Each run:** did you know what you were riding for? Did the end feel like an end? Did the results tell you how
  you did?
- **A set piece on three mountains:** when you won one, did you feel it? When you lost, did you know why?
- **Full screen at 1920x1080:** is the picture sharp, and smooth?
- **Low, on the cheapest device you have,** with the report card copied back.

---

## 8. Decisions for the owner

Defaults are in bold. The round uses the default unless the owner says otherwise.

1. **Open the sim for feel.**
   - **Yes: one window behind a new record bit, each change picked by the owner's hands at the stop.**
   - Or no: milestone 2 keeps only F4, and the handling stays as it is.
2. **Saved bests, if the handling changes times.**
   - **Kept. A best under the old rules stands, marked as such, until the player beats it under the new rules; the
     pools and The Twelve are made again under the new rules.**
   - Or every mountain's best starts again, with the old ones kept in the save and shown in Details.
3. **The first charm gate.**
   - **Run 1 keeps its gate of two gentle charms. From run 2 the first gate stands where F0's lab finds the field
     has spread, and every gate is readable three seconds out.**
   - Or the gates stay where they are and only their approach changes.
4. **What points are for.**
   - **A style medal on each mountain (bronze, silver, gold by score), beside the time's medals: a second way to
     master a mountain, shown on the results.**
   - Or points become a quiet line in Details until Trials are reached.
   - Or points pay gifts at the line.
5. **"Call your rival".**
   - **Built, as the way a player picks the run's goal.**
   - Or replaced by another reward on that page.
6. **The close finish.**
   - **A beat of its own within 0.5 s of a ghost, off under reduced motion.**
   - Or no change to time at the finish.
7. **Part credit for set pieces.**
   - **A near miss pays a share of a lantern and says what was missed.**
   - Or all or nothing, with fairer odds only.
8. **Sharpness against frame rate at 1920x1080.**
   - **Room first. Full size is held only where 60 fps holds; the floor rises as far as the room allows.**
9. **The report card.**
   - **Behind `?fps` only.**
   - Or a line in Settings for every player.
10. **The people pass.**
    - **The owner and up to three others, at the stop and before the release.**
    - Or the owner alone.
11. **Carried from round 11:** the Trials' switch to eight (`EIGHT_FROM`, **round 12's release week**), and Safari
    (**WebKit downloaded for a check at milestone 6**).
