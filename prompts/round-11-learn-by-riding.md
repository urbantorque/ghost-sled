# Ghost Sled, round 11: learn it by riding, smooth everywhere, and a little more to play with

You're working on Ghost Sled, a downhill sled racer for the browser and CrazyGames, in this repo (Vite, TypeScript,
three.js). Round 10 is shipped on `main` and live at https://urbantorque.github.io/ghost-sled/: smooth loading behind
the place's veil, every word in one copy deck, a four-thing HUD, a first run that teaches steer, crouch and jump, every
screen at CrazyGames' sizes, the SDK and the ads.

The owner's three asks for this round:

1. **Learn it by riding.** The game is better, but a new player still doesn't understand its key mechanics: that a
   lit lantern is what E spends on a boost, what fills it, that it saves you from a wipeout, and what combos are for.
   Teach these in the moment, woven into the HUD and the ride: helpful and clear, never in the way.
2. **Smoother everywhere.** More performance work: frame rate and lag in every mode and at every setting, not just a
   first ride on Pinecrest. The game can feel smoother still.
3. **A little more depth.** One or two new mechanics that fit the game and add fun: for example pickups that give a
   short, balanced power (the kind of item a kart racer has, made in Ghost Sled's own world). And small refinements so
   the marquee moments and the courses feel more distinctive and interesting.

This round adds at most two mechanics. No new mountains, modes, currencies or menus beyond what those mechanics need.

Before you change anything, read:

- the README (top to "Controls", then "Round 10: smooth, plain and clear, ready for CrazyGames");
- ART.md sections 1 (locked colour roles), 10 (the UI, the HUD and the words) and 15;
- DECISIONS.md 409 to 432 (round 10), above all 413, 420, 421, 425, 426, 429 and 430;
- `notes/r10-report.md` (the open questions, what only scripts have seen), `notes/r10-hud.md`, `notes/r10-first.md`,
  `notes/r10-perf.md` and `notes/r10-qa.md` (the family test's list);
- the sim's lantern, dash, ward and combo (`src/sim/sim.ts` `charge`, `startDash`, the ward; `src/sim/scoring.ts`),
  the set pieces (`src/sim/moments.ts`) and the course parts (`src/sim/course.ts`, `courseparts.ts`);
- CrazyGames' requirements: https://docs.crazygames.com/requirements/intro/ and its gameplay and quality pages.

Work on a branch `round-11` from `main`. Do not merge, push or publish without the owner's word.

**The round has one stop:** the end of milestone 0. There the owner approves the teaching map, the HUD changes, the
new mechanic or two, the marquee and course plan, and the perf targets. After that, run straight through and record
your reasoning in DECISIONS.md (from 433) as you go.

---

## 1. Where the game stands (a quick review, to be checked)

### What a new player is taught, and what they are not

- **Taught today** (`src/ui/deck/hint.ts`, DECISIONS 421): run 1 steer, "Hold to crouch" and "Release to jump"; run 2
  the boost ("Press to boost", and "E Boost" by the lantern once taught); run 3 the landing ("Tap when landing"); from
  run 4 one lesson a run (drift, spin, flip, ride behind ghosts).
- **Never said anywhere a player looks:**
  - what fills the lantern: spirit lights on the course (a spark 6, a great light 25 of 100), every style move (carves,
    drifts, tricks, near misses, perfect landings) and a set piece's gates, rings and bells;
  - that the lantern holds three, and E spends one lit lantern on a boost;
  - that a lit lantern takes a wipeout for you on its own (the ward), and is spent doing it;
  - what a combo is for: its moves charge the lantern as they land, and its banked points go to your style best on the
    mountain, to missions and to the Trials' "Most style points". The HUD shows "×3 3,291 points" and "Don't fall"
    and nothing else;
  - what a charm gate offers, and why one would pick one;
  - why a rider's gap matters (the race pill), and what drafting does.
- **Round 10's own critic** scored the new HUD's first rides 6.1 of 10 for a new player; the reader test (words only)
  read 98.4% right. The words are plain now; the mechanics behind them are still hidden.

### Performance (DECISIONS 430, the quiet sitting, this laptop)

- **Met:** the first frame 0.5 s at 1x, a switch's longest title frame 0.4 s, Medium and the phone at 60 on all eight,
  Low at 6x on all eight in a quiet pass, memory levelling by run 12.
- **Short:**
  - Ride working within 2 s of the load at 4x throttle: 2.5 s;
  - the run's first frame 100 to 167 ms, on every tier;
  - High on a first run ridden at once 57 to 58 fps against round 9's 59 to 60. The cause is not found: not the idle
    queue; the resolution scaler steps down about 4 s into every High run and back about 3 s later;
  - Ultra 56 to 60;
  - Low's figures vary by pass (5 of 8 one pass, 8 of 8 the next);
  - the snow spray asks for at most two puffs a frame, so 144 Hz throws a fuller spray;
  - a cold first visit rides at about 9 s, and a fresh browser stood under the veil at 15 s.
- **Never measured:** the Daily, the Cup, the weekly Trial, the Long Night's legs, The Twelve's duels and legends, each
  of the 21 set pieces at its busiest, mirrored courses, the chaos moods (a blizzard's particles), photo mode, the
  highlight reel, the results' fireworks and the garage scene, each at every tier and on the phone.

### Depth

- Eight mountains, three with their own way of riding (the Old Run's glaze, Gullhaven's sea wind, Gablefall's roofs).
- 21 set-piece verbs, legends and finales; 24 charms offered at gates; chaos moods and events; Daily, Cup, Trials, the
  Long Night, The Twelve.
- The field is recordings: every other rider in a race is a ghost, a replayed run. Nothing can hit a ghost, and the
  ghost pools, the Daily's fairness and every saved best rest on the sim being deterministic (`SIM_VERSION`, run
  records refused across versions, `tests/five.test.ts`).
- A player reading frames of the set pieces and stages will find some alike: the same shapes in the same order, set
  pieces that look and sound much the same across mountains.

---

## 2. What good means here (the bars)

Measure each on the release build, before and after, round 10 (`main`) against round 11.

**Learn it by riding:**
- **A new player knows the mechanics by run 5.** A fresh new-player critic reads a capture of runs 1 to 5 (the frames
  and the words a player sees, nothing else) and answers a fixed sheet:
  - what the lantern is for;
  - what fills it;
  - which key spends it;
  - what happens when you crash with a lit lantern;
  - what a combo gives you;
  - what a charm gate does;
  - what the new mechanic does.
  
  At least 9 of 10 right, on two different input methods (keys and touch).
- **Taught in the moment it can be used.** Each lesson or tip appears the first time its mechanic is possible and
  safe: the boost the first time a lantern is lit, on a straight; the ward the first time it saves you; a combo's worth
  the first time one banks. Nothing teaches a thing the player can't use yet.
- **Never in the way.**
  - One lesson on screen at a time, four words or fewer, glyphs first.
  - Never during a set piece's busiest second or with a rider within 10 m.
  - Nothing blocks, pauses or waits on reading.
  - Control Hints still turns teaching off.
  - A tip already taught never returns, except in a reference the player opens.
- **The HUD shows cause and effect.**
  - Sparks visibly reach the lantern, and a lit cell reads as ready at a glance.
  - A combo's moves show their charge going to the lantern.
  - A banked combo says what it paid.
  - Round 10's HUD bars hold: at most four things always on, one callout line, one card.
- **Blind pairs and a critic.**
  - The new HUD frames are picked over round 10's in at least 2 of 3 blind pairs.
  - A new-player critic scores the first five minutes at least 8 of 10 (round 10: 6.1).

**Smooth everywhere:**
- **No hitches in any mode.** For every mode and set piece above, at the tier the game picks and at each forced tier,
  desk and phone: no frame over 100 ms once a run starts, the run's first frame included, and at most 3 over 50 ms in
  three minutes.
- **The frame rate holds.**
  - High, Medium and the phone hold 60 fps on all eight on a first run ridden at once, with no gap to a run ridden
    after a wait.
  - Ultra holds 60 on this laptop, or the auto tier never picks Ultra on a machine where it doesn't.
  - Low at 6x reaches a 30 fps median with a p95 of 45 ms or less, on all eight, in every pass.
- **The first load.** Ride works within 2 s of the load at 4x. A cold first visit rides within 8 s on this laptop.
- **Steady over time.**
  - Forty runs across modes in one session: the heap and the GPU objects level.
  - Run 40 is no slower than run 1.
  - No allocation in a run's frame that a pool could hold.
- **The same at 144 and 165 Hz**, the look included (the spray).
- **The look holds.** In blind pairs a fresh critic picks round 10 in at most 1 of 3.

**A little more depth:**
- **The new mechanic is fair.**
  - Deterministic: the same seed, tick and place give the same outcome, so a Daily and a Cup stay fair and a replay
    replays.
  - In the lab (headless, the pilots and bots of `scripts/playtest/r9-courses.ts`) it never decides a race alone: a
    clean rider without it still beats a sloppy rider with it.
  - The clumsy pilot's finish rate and the field's spread stay within 10% of round 10's.
- **It is used and liked.**
  - In the lab the mid pilot uses it every run.
  - A fresh critic watching captures names it as a highlight, and doesn't call it noise.
- **Marquee moments are distinct.** A critic shown the 21 set pieces' frames, shuffled, names which verb each is and
  tells the same verb on two mountains apart, at least 90% right.
- **Courses are distinct.** A critic shown two stages' frames tells which mountain each is from, and whether two
  stages of one mountain are the same stage or not, at least 90% right. The lab's course measures show no mountain's
  stages repeat a shape back to back.

---

## 3. Rules for this round

- **The sim opens once, additively, for the new mechanic,** as round 9 opened it for three mountains.
  - Courses as values stay byte for byte: `tests/five.test.ts`'s course facts hold. New placements come from a seeded
    stream of their own, so no existing roll moves.
  - Rides change where the mechanic is used, so `SIM_VERSION` bumps once, the ghost pools are generated again
    (`npm run generate-ghosts`), and the five's ride digests are captured again once at the bump, with a note saying
    why.
  - Saved bests and ghosts from round 10 are kept as the save code keeps old versions: nothing a save holds is lost.
- **Nothing is deleted from a save.** A system may wait until the player reaches it.
- **Words go through the deck** (`src/ui/deck/`) in round 10's voice (ART.md 10). The first ten runs still name twelve
  terms; a new mechanic either waits until after run 10 or takes a term's place, as the owner decides (section 8).
- **Look before cutting.** Every visual cut for speed is measured both ways: the frame time it saves, and a blind still
  pair.
- **Colour roles stay locked** (ART.md 1). ART.md 10 describes whatever the HUD becomes; the new mechanic's look goes
  into ART.md with its own section.
- **Its own world.** A pickup is a genre idea; make it Ghost Sled's: spirits, lanterns, snow, the mountains' own
  stuff. No other game's items, names, looks or sounds.
- **Lanes as round 10 ran them** (`notes/r10-lanes.md`):
  - worktrees made by hand from `round-11`;
  - Opus 5.5 at extra effort;
  - one browser at a time through `scripts/playtest/browser-slot.sh`, two at most on the machine;
  - the heavy slot for suites, builds and sittings, with vitest on 3 workers;
  - CRLF sources and the commit trailer;
  - skip port 5040, which Windows holds.
- **Perf sittings** keep round 10's rules:
  - mains power and the machine held awake;
  - nothing heavy running, builds interleaved, a fresh browser per probe;
  - compare only figures taken side by side.
  
  New this round: Playwright's `evaluate` counts as a user gesture, so any probe that judges a first visit's console or
  audio must not touch the page before its press (DECISIONS 429).

---

## 4. The roadmap

### Milestone 0: ground truth (ends at the round's one stop)

- **T0 What a new player learns.**
  - Capture runs 1 to 6 as a new player at 907x510, by keys and by touch.
  - A fresh new-player critic answers section 2's sheet from the captures alone. That is today's score.
  - List every mechanic: where it is first usable, where it is first taught, and where its purpose is first said.
  - Propose the teaching map: what is taught when and where, in the ride and on the HUD.
  - Sketch the lantern's states, the combo's payoff and the first-time tips as prototype pages in `prototypes/r11/`,
    with blind pairs against today's frames.
- **P0 Where the frames go, everywhere.**
  - Run the mode and tier matrix of section 2 on the release build: desk and phone, each mode, each set piece at its
    busiest, mirrored, the chaos moods, photo, the reel, the results and the garage.
  - Name the cause of every frame over 50 ms.
  - Pin down High's first-run gap with a GPU trace and the scaler's log, and the run's first frame with a trace of
    `beginRun`.
  - Write it up in `notes/r11-perf.md` with today's figures for every bar.
- **N0 Three candidate mechanics, one or two recommended.** For each:
  - what it does, how you get it, and how long it lasts;
  - how it's balanced, for example a roll weighted by your place, deterministic by seed, tick and place;
  - how it meets ghosts (recordings that nothing can touch);
  - how it's taught, how it looks and sounds, and its frame cost at Low;
  - a headless lab prototype with figures: the field's spread, finish times, the clumsy pilot, how often it's used.
  
  Candidates to weigh (the lane may find better):
  - **spirit pickups**: a lantern-blue wisp on the line that, taken, gives one of three short powers: a gust (a burst of
    speed that costs no lantern), a charm for one hit, or a magnet for spirit lights;
  - **a gift from the dead** (a ghost's offering): pass a ghost close and it leaves you a spark, so racing near the field
    pays;
  - **a risk lane**: a set-piece side line through hazards that, cleared, fills a lantern at once.
- **C0 Marquee moments and courses.**
  - Catalogue the 21 set pieces and every mountain's stages as frames, with each one's sound.
  - A fresh critic sorts them blind: which feel alike, and which don't read at all.
  - Propose small refinements: a set piece's approach tell, its camera beat, its light and its sound sting, its win
    moment; a stage's landmark and dressing.
  - Course shapes change only where the owner agrees (section 8).
- **The stop.** The owner approves:
  - the teaching map and the HUD changes;
  - the one or two mechanics;
  - the marquee and course plan;
  - the perf targets, with any changes P0 argues for.

### Milestone 1: learn it by riding

- **T1 The lantern made legible.**
  - Sparks and lights fly into the lantern as they're taken, and a style move's charge visibly reaches it.
  - A cell fills and lights with its own beat and sound.
  - The first lit lantern brings the boost tip in the player's own key, on a straight.
  - The first ward says so plainly ("Your lantern saved you"), and a spent cell shows where it went.
- **T2 Combos with a purpose.**
  - The combo shows that its moves charge the lantern.
  - The first combo that banks says what it paid, and the results say where style points went: your best on the
    mountain, a mission, a Trial.
  - Whether a banked combo should also pay something in the run is the owner's call (section 8).
- **T3 First-time tips.**
  - One small system for every mechanic's first moment: the charm gate, drafting, the perfect landing, a set piece, the
    ward, the new mechanic.
  - One at a time; a tip that can't show yet waits for a quiet moment, and is dropped if the moment has passed.
  - Each is shown once a save.
- **T4 A place to look things up.** A "How to ride" sheet, from the pause card and settings, listing what you've been
  taught, in the same words and glyphs. Nothing in it is new to the player.
- **T5 The first five runs, again.** Run 1 stays steer, crouch and jump. Runs 2 to 5 teach the lantern, the ward and
  the combo by T1 to T3, then the new mechanic when it is reached. Re-measure section 2's sheet and critics.

### Milestone 2: smooth everywhere

- **P1 The first run.**
  - Close High's first-run gap.
  - Bring the run's first frame under 100 ms: build the run's scene behind the veil or Ride's moment, and split
    `beginRun`.
  - Ride within 2 s at 4x; a cold first visit within 8 s.
  - Fix the scaler's early step (no step until the run has settled, or judged on the GPU's time).
- **P2 Every mode and setting.** Fix what P0's matrix finds, mode by mode, set piece by set piece: the Long Night's
  carry between legs, The Twelve's legends, the blizzard, photo mode, the reel, the results, the garage.
- **P3 Memory and garbage.** A run's frame allocates nothing a pool could hold; forty runs level.
- **P4 Low and Ultra.** Low's p95 in every pass; Ultra at 60 or not picked; the spray by the second, not the frame.
- **P5 A budget for the new.** The new mechanic's look and the refinements of milestone 4 cost at most 0.5 ms a frame
  at Low, measured.

### Milestone 3: the new mechanic (one, or two as approved)

- **N1 The sim, opened once.** Add the mechanic as section 3 says.
  - Tests for determinism: the same Daily seed gives every player the same rolls.
  - A replay of a run with it replays it.
  - The five's courses hold.
- **N2 Its look, sound and HUD.** It fits the four-thing HUD, for example in the lantern's corner while you hold one,
  and goes when used. It is readable at speed on a phone at 800x450.
- **N3 Balance.**
  - The lab against section 2's bars, tuned until they pass.
  - A fresh critic watches captures with and without it.
- **N4 Teaching and words.**
  - It arrives when reached, taught by T3's tip.
  - Its words go in the deck; its name joins the word list.

### Milestone 4: marquee moments and courses

- **C1 Set pieces with a signature.** From C0's plan, small and measured: each verb its own tell, camera beat, light
  and sound sting, and a clear win moment. No set piece repeats within a session's first few runs.
- **C2 Stages that read apart.**
  - Each stage gets a landmark and dressing of its own, and each mountain a signature stretch.
  - Stage order rotates so no two shapes repeat back to back.
  - Render-side first. Course shapes change only as the owner allows (section 8).
- **C3 Re-sort.** The critic's sort of C0, again, against section 2's 90%.

### Milestone 5: proof and the release

- **QA as CrazyGames runs it**, as round 10's qa lane ran it:
  - Chrome and Edge at every size, a phone held sideways;
  - a first visit's console with nothing touching the page before the press;
  - the SDK's calls.
- **D5.**
  - A family test of the HUD and the new look.
  - Blind pairs of round 10 against round 11.
  - The new-player sheet again.
  - The guidelines sweep over every changed screen file.
- **The quiet sitting:** round 10 against round 11 on release builds, every part of section 2's matrix, on mains, held
  awake.
- **The release:**
  - `npm run release` under the caps, `dist/ghost-sled.zip`;
  - `notes/r11-report.md` with the owner's route;
  - README's round 11 section and its performance table.
  
  Publish only on the owner's word.

---

## 5. Order of value (if the round must be cut short)

1. T1 and T2, the lantern and the combo made legible, and P1, the first run smooth.
2. P2, every mode and setting.
3. N1 to N3, the first new mechanic.
4. T3 and T5, the first-time tips and the first five runs.
5. C1, the set pieces' signatures.
6. C2, the stages; then the second mechanic, if approved.
7. T4, P3, P4 and P5.

---

## 6. What not to do

- **No tutorial level, modal, pause or wall of text.** Teaching happens while you ride.
- **No more than two new mechanics.** No new mountains, modes, currencies or menus beyond what they need.
- **No other game's items.** No shells, bananas, boxes with question marks or anything that reads as borrowed. Build
  from Ghost Sled's own world.
- **Nothing aimed at the field that a recording can't honour.** Ghosts are runs already ridden.
- **No mechanic that decides a race alone,** and nothing that makes the Daily or the Cup unfair.
- **Don't move the five's courses or a saved best** without the owner's word.
- **Don't cut a look a player would see** without measuring both ways.
- **Don't trust a probe that touches the page before its press** for a first visit's console or sound.
- **Don't break round 10's words or HUD bars:**
  - the deck holds every word;
  - round 10's slop list still applies;
  - four things on the HUD, one callout line, one card.
- **Don't put ads in play,** or on a menu, settings or shop button.
- **Don't trust a counter or a critic as a player.**

---

## 7. The owner's play route (in the final report)

Fifteen minutes on the release build, in CrazyGames' QA tool or `vite preview` at 907x510 and at 800x450 landscape:

- **Runs 1 to 3 as a new player:**
  - Do you know what the lantern is for, what fills it and what E does, without reading anything but the game?
  - When your lantern saved you, did you notice?
- **Runs 4 and 5:** what is a combo for? Did a tip ever get in your way?
- **The new mechanic:** did it feel like Ghost Sled's own? Fair? Fun to go for?
- **A set piece on three mountains:** does each feel like its own moment?
- **A Daily, a Cup leg and a Long Night leg:** did anything catch or stutter?
- **Low, on the cheapest device you have.**

---

## 8. Decisions for the owner

Defaults are in bold. The round uses the default unless the owner says otherwise.

1. **The new mechanics.**
   - **One: spirit pickups (N0's first candidate, or what N0 recommends), plus at most one small mechanic, both chosen
     at the stop.**
   - Or one only.
2. **When the new mechanic arrives.**
   - **From run 6, the word list moved so the first ten runs still name twelve terms.**
   - Or after run 10, adding nothing to the first ten.
3. **Where it appears.**
   - **Every mode. Rolls are deterministic by seed, tick and place, so a Daily and a Cup stay fair; a weekly Trial may
     switch it off as its rule.**
   - Or free rides only.
4. **The ghosts.**
   - **The mechanic acts on you and the course only. Ghosts are recordings and stay untouched.**
   - Or a power that holds back the ghost ahead for a moment, played as its recording slowed.
5. **What a combo pays.**
   - **The existing link made visible: its moves charge the lantern; its points go to your style best, missions and the
     Trials. No new reward.**
   - Or a banked combo also pays a part of a lantern (a sim change, inside N1's one opening).
6. **The courses.**
   - **Render-side for the five: landmarks, dressing, light and the set pieces' staging. Shapes change only on the three
     newer mountains, and only if the lab shows a gain.**
   - Or open the five's courses too, with their saved bests and ghosts archived.
7. **Look against speed.**
   - **A cut stands if a blind critic picks the old look in at most 1 of 3 pairs.**
8. **Ultra.**
   - **Holds 60 on this laptop, or the auto tier never picks it where it doesn't.**
9. **The Trials' switch to eight** (`EIGHT_FROM`, still the placeholder 2028-W01 from round 10).
   - **Set to round 11's release week.**
10. **Safari.**
    - **WebKit downloaded for a Safari check at milestone 5.**
    - Or no Safari check this round.
