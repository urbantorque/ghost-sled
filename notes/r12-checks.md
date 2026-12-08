# Round 12, milestone 0: the lanes' claims checked

Each lane's report was checked by fresh skeptics given only the lane's notes, its scripts, its saved output and the
code. They recomputed figures from the saved data with their own scripts and replayed a few single rides. They used no
browser and ran no heavy job. A claim is marked as standing only when a checker reproduced it. This page lists what did
not stand as written. The lanes' notes are unchanged; `notes/r12-stop.md` uses the corrected figures.

## S0: the set pieces' odds

Checked by six skeptics (code, the bot, the odds, part credit, the critic, completeness). The workflow run was
`wf_437a4221-e68`; the scratch scripts are in the session's scratchpad, `verify-s0/`.

**What stands.**

- Every cell of the odds table, recomputed from `odds-lab.json`, `odds-bots.json` and `pool.json`. The Lighthouse is
  0 of 53 and the Serac Gate 50 of 50 in the pool.
- The band counts today: 9 of 24 on the first try, 7 for the bot at 0.45, 4 on both.
- The tuned counts: 10, 9 and 5, with no pool piece at 0 or 100.
- The first-try pilot is blind to the next piece until its card is up. One instrumented ride made no read of a piece
  before its card and reproduced the saved results exactly.
- The step units: rings 12; gates and beam marks 6; bells, stacks, awnings and lines 8; lamps 4.
- 20 of 24 pieces say a result word at their end. "Lantern lit" shows on any win from run 2, whether or not anything
  lit.
- The camera has no case for a set piece's result, and nothing bends time on a win.
- The bot's stuck air mode is real. The review's Gablefall ride was ridden again: the bot hit a chimney in the air at
  1,097.5 m, got up at 1,105.4 m still in its air mode, and sent input 4 for 80.2 s to the line. Pip Thistle's
  Lanternfall record shows the same, 39.0 s.
- The critic was blind. The rank arithmetic is right: wins came 2, 3, 5 and 7, and a win beat a landing in 9 of 16
  pairs.
- Nothing under `src` or `tests` changed.

**What does not stand as written.**

1. **The critic's "Not met" is not shown either way.**
   - 9 of 16 pairs is chance level: P(U ≥ 9) is 31/70 for 4 against 4.
   - Strip H counts as a win but is also a fifth stomp in a row, with 6.42 s of air. Leaving H out gives 6 of 12.
   - The top landing sat in Frostfang's finish square, the most dressed street on the mountain.
   - The strips had no HUD and no sound, so the win's chip, cell and sting were left out.
   - Only Temple Town's win is out of frame. The First Drop's won ring flies ahead of the sled; the critic saw it and
     read it as "the next hoop". The Ice Cavern's lanterns are in frame and came 2nd. The win's trouble is size and
     legibility, not where the lens looks.
   - Read it as: **not shown** (one critic, 9 of 16, chance level; the top strip a plain stomp). The case for giving
     wins a body rests better on the code: a stomp has a camera kick, a held frame and rumble, and a win has none.
2. **Part credit's figures are list price, not what lights.**
   - "A loss pays 6.6 units" and B's "0.18 of a lantern a ride" are the step units before `charge()`. They leave out
     the sled's gain (0.9 to 1.15), the flow multiplier (up to ×1.48) and the lantern's room.
   - Nearly half the pool's paying losses ended with the lantern full.
   - Run through the cap, B lights about 0.13 a ride for the first try, 0.17 for the bot at 0.45 and **0.08** for the
     pool. These are approximate.
   - B's rule as coded:
     - one short, at two thirds or more: half a lantern;
     - two or more short, at two thirds or more: a quarter;
     - under two thirds: nothing;
     - a full count that still loses: a quarter, a case the notes do not list.

     The notes' summary, "below that a quarter", is wrong.
3. **The novice does not "try nothing".** It plays the gates, the beam, the rings, the guide light, the stacks, the
   lamps and the carry (`labpilots.ts`). A's 0.41 a ride for the novice is right, but about half of it comes on pieces
   the novice does try. The case for B over A still holds, on a smaller margin.
4. **The first-try pilot is an optimistic stand-in, not a ceiling.** It knows the verb and reacts on the card at once.
   The bot at 0.45 beats it on 5 pieces: Cinder Gate, Temple Town, Washing Lines, the Horseshoe and the First Flame.
   So the two stand-ins do not bracket a person.
5. **The band counts are fragile.**
   - The Horseshoe's first try is exactly 35.0%. The Cloud Sea is one bot ride from a fifth piece in the band on both.
     A bootstrap gives "4 on both" in only 37% of resamples.
   - Two-variant pieces (Mirror Lake, Old Town, the Caldera, Petal Steps) are weighted 2 to 1 where the game rolls 1
     to 1. The Caldera's mid and expert cells are about 5 points high. No band changes.
   - The lab locks a mountain's three variants together; the game rolls each piece on its own.
6. **The tunes.**
   - The tuned "10 of 24" includes two pieces the tunes push out of the band: the Lighthouse and the Sea Stacks, at
     75.8%.
   - The Serac Gate's bot under s3 is 75.8%, just above the band, not in it.
   - Under s1, five pool records change their finish. Two on Frostfang (Yuki Snowfield, Freya Drift) never finish
     within their inputs; they do not "finish later".
7. **The bot's stuck mode.**
   - It is not "for the rest of the run". The bot freezes its last air-mode input, usually a near-centred steer, until
     its next takeoff and landing. On Gablefall's street, with no lip ahead, that can be the rest of the run.
   - `s0-stuck.ts` rode one variant in three, 20 of 120 rides. The full sweep shows the stuck-coast signature on about
     8 of 120 Gablefall rides at 0.45 and 9 at 0.8, so about 7% on Gablefall, not 1.5%.
   - The pool's still-hands test needs input exactly 4, so it misses a bot frozen at steer 3 or 5.
8. **The street can still go quiet for a rider with hands.**
   - The lane's own quiet-stretch table gives Gablefall the most 20 s dead stretches for the lab's skilled pilots, who
     have no stuck bug: mid 20, expert 17 and first try 10 of 120, against 0 to 4 on every other mountain.
   - The pools hold two 34 to 39 s quiet stretches on the street after Market Day from riders who were not stuck.
   - So the review's ride was the bot. Line 10's worry about the street is still half right.
9. **The win's beat is not all render-only.** The stomp stop it lengthens is on the `feed` channel (`timescale.ts`),
   which slows the sim's real-time feed at touchdown, a moment the player steers.
10. **The proposed loss lines break the HUD's four-word rule.** "In its wake 96% of the way · Half a lantern" is 10
    words. No reader saw them.
11. **Record bit 30.** It is unused, not free. `decodeRecord` rejects bits 30 and 31 today (`replay.ts:133`), so a rule
    behind bit 30 needs the decoder changed. A round 11 build would refuse such a record, which is the safe way round.
12. **Order of work.**
    - The odds tunes land in milestone 4 (S1), but the lane would regenerate the pools in milestone 2. Pools made in
      milestone 2 would not carry the later odds, and section 6 says not to open the sim twice.
    - The browser batch ran before the last sweeps, not last.
    - The s3 sweep (43 s, sim only) ran outside the heavy slot while Q0 held a browser: a breach of the machine rule,
      short and without harm.
13. **Smaller points.**
    - Round 11 is credited with the rider's arms and the chip's rim and pop, which are rounds 9 and 10.
    - The strips' "600 m from a set piece" is 600 ticks (10 s).
    - Line 2 is graded "Right" at 73% for the bot at 0.8 against the review's "five of six" (83%).

## F0: the feel lab and the feel build

Checked by five skeptics: gating, the sim's candidates, the lab's figures, the route, and completeness. The workflow
run was `wf_a5db238b-e8e`, and the scratch scripts are in `verify-f0/`. What failed went back to F0 to fix, and the
fixes are listed under "Sent back" below.

**What stands.**

- **The switches are inert when off.** An 8,617-tick pool replay with a fall gave the same per-tick state hash on
  round-12's sim and on r12-f0's, with feel absent and with `{tune, airBoost:false}`. Every new statement sits behind
  `fe !== null`.
- **They are dev-server only.** `FEEL` and the roll pin are gated on `import.meta.env.DEV`, not `DEV_ON`. The ghost
  worker is never handed a feel setting. No record encodes it, and nothing is uploaded.
- **Each candidate does what the notes say.** airBoost pays on the second tick in 68 of 68 probe releases. quickUp
  cuts a fall at cruise from 5.22 s to 2.61 s. Today's code already pops a press held more than 10 ticks. quickKeys
  reaches full lock on the sixth sample against the twelfth. sens=1.5 gives exactly two thirds of the travel.
- **Most lab figures recompute from the saved output.** Four re-ridden rides matched the raw files exactly. This
  covers:
  - the clumsy pilot finishing 95% against 97%;
  - 14% of riding over the cap against 7%;
  - the worth table's medians;
  - the paired fall (5.2 s and 6.9 s) and ward (1.1 s);
  - the boost at the cap, 0.55 s;
  - the density line.
- **The route's URL holds.** The `mid-20` fixture exists (best 1:48.2). `m=0` pins Pinecrest and the sim seed.
  `roll=7` gives a plain first run with the same variants, the same gate-0 offers and the same field on every load.
  Stage 0's places are right to the metre.
- **The owner's real save can't be touched.** 127.0.0.1:4930 is its own origin.

**What did not stand, and was sent back.**

1. **The save guard fails open on a fixture name the page lacks.** This covers a typo, an empty `save=` or upper case.
   Neither guard goes up, and the tag still says "not kept".
2. **A Trial drops the switches** while the tag still names them.
3. **On Run Again within a page,** the "you" ghost is the feel run's own best replayed under today's handling.
4. **Unstated interactions:**
   - softCap stacks on the dash's overcap: 61.9 m/s in a dash, against 50 today.
   - softCap's allowance is frozen in the air.
   - Under quickUp, Quick Feet becomes a penalty.
   - jumpBuffer also arms the lip's coyote.
5. **The route would mislead.**
   - A hit with a full cell is a ward, so the fall steps would test quickUp on a ward. A boost straight after a fall
     cannot happen.
   - The drift cue is not red at tier 1: tier 1 is pale peach, and red is tier 3.
   - The drift drill's "corners" are Mirror Lake's ice on roll 7.
   - The charm lane at each gate is a confound. Bark Skin lowers the cap.
   - airBoost cannot show at the first jump.
   - quickKeys and sens do nothing on a stick.
   - The ghosts ride today's handling.
   - It is 18 to 20 minutes with URL changes, not 15.
6. **Summary figures that do not reproduce.**
   - "Every pilot quicker" is wrong: the novice is 0.3% slower.
   - quietTuck at 180 ticks is about 0%, not 3 to 5%.
   - The best-against-middling swing is -6% to 27%, and the lowDrift row is stale.
   - The cap onset on Pinecrest is 75 s, not 110.
   - 141 s should be 137.4 s.
   - The field's spread is not round 11's measure. On round 11's measure every candidate is within 10%; on F0's, the
     noise is wider than the band.
   - The worth table's medians include rides where the verb was never used. The mid pilot's pop has a mean of 2.55 s,
     and its drift on Pinecrest is 5.3 s.
   - The boost-at-cap "met" is marginal (54%, 48 to 59%).
   - The drift's tier figures are terrain mix.
   - The harms of jumpBuffer, quietTuck and quietUnpaid come from scripted hands that never adapt.
   - The gate places rest on a looser threshold than stated, and Gullhaven's is interpolated.

### F0's fixes, checked again

F0 answered in e6aa1a7a, 2553591d and fb45d1a6. The main lane checked the result itself.

- **The suite at fb45d1a6, in the heavy slot:** tsc clean, 151 files and 2,573 tests passed in 118 s
  (shots/r12/main/f0-suite2.log).
- **The release:** 103 files, 76 the same bytes, 23 differing only in the hashed names of the chunks they import. Four
  differ in content:
  - the sim chunk (+1,852 B) and the ghost worker (+1,877 B) carry the candidates' inert names;
  - index (+112 B) and replay (+24 B) carry no feel word.
  feeldev.ts's words are not in the release.
- **The build in a headless browser** (one sitting, 7 minutes in the browser slot; shots/r12/main/look/):
  - Each of 14 loads put the right switches in the sim's config and the right words on the tag. That covers each
    candidate alone, the set, all, sens 1.5, quickKeys (key ramp 0.13 against 0.055), and an unknown name (dropped,
    with one console info line).
  - The same URL twice gave the same run to 0 m on all 1,202 ticks.
  - Off, the set and all gave the same run with no input over 1,200 ticks. The candidates do nothing until their verb
    is used.
  - **The save guard held in all three feel cases:** a fixture, no fixture, and a fixture the page lacks (`save=mid20`).
    In each, nothing in localStorage or the SDK's entries changed, and the tag said "save held" where no fixture
    loaded. The control (no switch, no fixture) did write the save, so the check can fail.
  - The console was clean apart from that info line. I looked at the three frames. The tag sits bottom left in small
    monospace, clear of the HUD, and is absent from a plain load.
- **What F0 fixed:**
  - A `save=` naming no fixture now holds the save.
  - A Trial rides the switches the tag names.
  - A feel run's best keeps no record, so no "you" ghost on today's handling.
  - No challenge or reel link is made.
  - quickUp takes the larger of its own push and Quick Feet's.
  - The route was rewritten: ten full URLs; the gate lanes right, left, right; falls where no cell is lit; the drift's
    colours as they are; the drill on snow; the ghosts named as today's handling; 18 to 20 minutes.
  - The figures that did not reproduce were corrected in the notes.
- **The side effects** are now stated under each candidate and in the route. For example, softCap stacks on the dash's
  overcap (about 62 m/s against 50).

## R0: the run's arc

Five checkers covered the tallies, the brief's items, the method, the code claims and the rules. All read only.

### What stands

- **Every headline tally reproduces** from the saved picks, keys and transcripts:
  - Today: goal 30 of 50 (10 of 10 on runs 2, 3 and 51; 0 of 10 on runs 1 and 6), verdict 0 of 30, what to try
    20 of 30, points 0 of 10 naming a job.
  - Prototypes: goal 30 of 30, verdict 30 of 30 and what to try 30 of 30 (round 3), 21 of 30 (round 2), points
    10 of 10.
  - Blind pairs, decoded against their keys: round 1 is 8, 8 and 0 of 8 per critic; round 2 is 16 of 16; rounds 3
    and 4 are 20 of 24 each.
- **The blind pairs were blind:**
  - the sides reproduce from the seeded hash;
  - the keys sat outside the pairs folders;
  - no file name, JPEG header or prompt gave a tell;
  - each critic opened only its own pairs.
- **The code findings on 1C hold:**
  - the run carries no goal from the press (the button's goal is dropped at the results);
  - the title's grudge reason never fires (the regex no longer matches the deck since 04ec0b51);
  - Ride and the button name riders who do not ride (the field's 1 s spacing excludes the next rung by construction);
  - a Twelve duel can name a time slower than your best;
  - the race pill follows the nearest rider;
  - "your best score here" shows on every first ride that paid a combo;
  - a Twelve fact outranks "A new best time";
  - points buy, open and rank nothing by run 5;
  - "Call your rival" is shown at Level 7 and read by no code.
- R0 changed nothing under src or tests. Its captures' consoles are clean.

### What does not stand

1. **The verdict's "today 0 of 30" is not on the same runs.** Today was read on qa's runs 2, 5 and 6, and the
   prototype on three other runs.
   - On R0's run 6, today's own results already say "A new best time, 12.5 s quicker", the line R0 keeps. qa's run 6
     is the one case where a Twelve fact hid it.
   - Today's readers were told to judge each screen alone, and today's screens show no last run, so 0 was certain by
     construction.
   - The points line turned 20 of those 30 from "can't tell" into wrong. Removing it alone would still score 0.
2. **The prototypes print the answers.** "9.2 s slower than last time", "Beat 4 ghosts / Frostfang opens", and no
   points line. Readers also had every on-screen word in words.md. So 30 of 30 shows that a line was added and read
   on a still. It does not show the bar met in play.
3. **The goal card at 4 s is a placement the game would not show.**
   - From run 2, today's start hold keeps a start-line card back until 1.5 s after the first gate.
   - On run 1 the card is a third worded thing beside a lesson and a rider tag. That breaks "two at once" and R0's own
     "never under a lesson on run 1".
   - On run 2 it lands about a second before the gate's take.
   - The card and its "Frostfang opens" callout reverse ART.md 10 ("missions, rewards and unlocks never show in a
     run"), unflagged.
   - Q0's order has no slot for it, and R0 hands the place to Q0. The 4 s itself has no source; the code treats the
     start as bunched for 6 s.
4. **Today's goal figure rests on fixtures.** Runs 2 and 3 used novice-1 (Frostfang already open) and mid-2 (a Twelve
   duel). Both 10 of 10s come from a Home that names a rider. On real saves the walk shows runs 3 and 4 naming no goal.
5. **The finish beat is not render-only.** After the line, ghosts are posed on the sim's tick, not on the eased render
   clock.
   - A render-only hold would show the beaten rider passing the winner's slowed sled 0.34 to 0.88 s after the line.
   - Holding until the rider crosses needs the ghosts' finished-phase clock eased in app.ts, or the feed channel.
     The feed channel slows the sim against the clock, which ART.md 8 rules out.
   - The results open on a fixed 3.0 s timer (FINISH_RESULTS_MS). The beat plus the swing runs past it, and R0 does not
     say which gives way.
   - R0's "about 1.8 s" hold is about 1.0 s with the ramp.
6. **No close finish was ever tested.**
   - None of the ten finishes shown to the critic was within 0.5 s, so only false alarms were measured.
   - "Nearest 1.3 s" is wrong: R0's own `first` run 2 finished 0.7 s ahead of Bram Oakhollow.
   - The close lab is a model, not sim rides: lognormal times, repeat rides on one mountain. It leaves out run 1, first
     rides, the Daily and duels. "About one in five" holds for repeat rides only, and "two in a new player's first ten"
     is an extrapolation.
7. **"A best always pays more" holds only for the run's own gifts line.**
   - The arithmetic used four stage lines where the code has three: 70 against 80, not 75 against 85.
   - Medals, missions, level prizes and The Twelve still let a slower run out-pay a best. qa's run 2 got 100 of its 245
     in stage medals, which a first ride is barred from, so run 1 against run 2 is lopsided.
   - The 40 cap on pass gifts breaks Haunted Hollow's shown rule ("Each pass pays double gifts").
   - The rewarded ad would double the bonus. The economy was not worked out.
8. **Trials do not open at run 15.** Run 15 is NAMED_FROM's floor. Trials open at the Almanac's page 35 (Level 36),
   with the crown, or by a Trial link. That is about run 100 or never for most players. So "points a quiet line until
   Trials" means far past run 15, and a Trial link can bring a points Trial into runs 1 to 14.
9. **EIGHT_FROM's example breaks a test.** With '2026-W53' and EIGHT_START 5, every Old Run week of the eight's turn
   falls on a perfect-landings week, which trialFor turns into points. tests/trials.test.ts ("every measure in any four
   weeks running") fails in 16 of its 37 windows. EIGHT_START must be chosen with EIGHT_FROM. The argument must go
   through trialFor as well as trialMountainId.
10. **"Nineteen counters" is twenty as listed.** There is no Daily board in code. NAMED_FROM names three counters at
    run 11 and three at 15, not one a run.
11. **The walk is not one player's ten runs.** Runs 1 to 6 are qa's round 11 capture and runs 6 to 10 another save.
    The HUD column says "as above" in 9 of 12 rows. qa's capture predates two src commits that touched the HUD and
    notices; the results code is unchanged since.
12. **Gaps against R0's brief:**
    - only 2 of round 11's 7 disagreeing figures are mapped to a source;
    - no replacement is named for "Call your rival";
    - a lasting pick needs a save field (promised is one-shot and in memory);
    - "last time" has no named source (save.recent holds only the 5 latest runs overall);
    - the owner's default for points (the style medal) was never prototyped;
    - the blind start and finish pairs also hid the points (a confound);
    - the "phone" frames are desk stills laid out at 800x450, with key caps showing, and picked like their desk twins
      (20 of 24 is 10 of 12);
    - "written before asking" fails for the finish critic's sheet (committed 26 s after it answered) and for two
      prototype items (committed after their readers).
13. **Sub-counts:**
    - FlurrySpruce 4 of 10, not 6;
    - "1 of 12" 10 of 10, not 9;
    - "by how much" 6, not 7;
    - level bar 6, not 4.
14. R0's prototypes/r12/r12.css, stage.html and stage.ts collide with Q0's same-named files at merge.

## Q0: who speaks

Five checkers covered the count, the gate readers, the critics, the order model and the brief's items. All read only.

### What stands

- **All six runs miss the counted bars:**
  - up to 8 at once;
  - more than two on screen in 26 to 61% of each run;
  - at least 8 new in some 1.5 s in every run;
  - the place stepping 4 times in 0.84 s after a fall (touch run 3).
  Keys run 3 alone meets the place bar.
- **The probe is sound:**
  - one sample a frame (about 59 fps);
  - DOM text grouped by unit, with the four left out;
  - every word drawn on the canvas read;
  - no card counted twice through its child;
  - the release byte-identical to the published round 11;
  - a fresh profile; touch emulated properly.
- **The gate readers:** 8 of 10 against a bar of 9. HUSHED 0.15 and TAG_FROM_M 90 are as stated.
- **The blind pairs:** 3 of 6, then 6 of 6. The new-player critic gave the order 7 and today 5. All three critics were
  blind: they read only the named files in neutral folders, and the keys were kept apart.
- **The speakers' table:** its 12 cited lines and the beatsui constants match the code. Q0 changed nothing under src
  or tests, and its release is the base byte for byte.

### What does not stand

1. **Today's "within 1.5 s of another" figures.** The digest's refresh() kept its maps across runs while time restarts
   at 0.
   - By the probe's own flags the range is 68 to 166 a run, not 52 to 141.
   - Most new in 1.5 s is 8, 10, 8 by keys and 9, 10, 8 by touch.
   - Every correction makes today worse, so no verdict changes. The same refresh feeds q0-order.mjs and q0-moments.mjs.
2. **The order's "at most 2 at once" holds by construction.** The model has two slots, a 1.5 s gate and a 2 s place
   gate, so it cannot show more.
   - It also counts differently from today's 8: a gate's row is one thing, a pill with its race line is one, and a
     lesson with its chip is one.
   - Counted as today was, the order shows 3 to 4. The winning v2 frame has four boxes with words beyond the HUD.
   - "A thing brings what it speaks of" is a fourth loosening of the bar, not listed with Q0's three. Each of the three
     alone explains only 2 to 4% of today's 1.5 s misses. Their weight is that they let the order pass.
3. **"Nothing lost" is not met as modelled.** The model drops 289 of 464 event asks (62%). Its drops include:
   - 37 pass lines and the race results;
   - the whole race to the pillars on touch run 3;
   - three charm takes, including keys run 2's first, which the notes' run 2 walk-through says is said;
   - the mood reveal "Watch for: Spirit Train";
   - a first-time card and gift lines;
   - combo payouts said nowhere (in 34 of 61 both the figure and the score are dropped).
   Several destinations do not exist in the code: "Survived" in Details, a charm list in How to Ride, "Watch for" on
   the title's run card.
4. **Two method flaws flatter the model.**
   - The combo tip is taken per run, so no combo chip or combo line ever stands on runs 2 and 3.
   - The 1.5 s budget is first come, first served, so a 0.02 s tag flicker cost keys run 2 its first charm take.
5. **The unread gate tag was hushed by the avalanche panel at 800x450, not the combo card.** The card sits above the
   tag row. The stills capture lost the same tag with no card up, so the stop's remedy (keep cards off the top while
   the row stands) would not have saved it.
   - Each approach went to two readers who agreed, so 8 of 10 is 4 of 5 approaches.
   - Four of the five were touch on Pinecrest. Keys' fastest second gate was never shown.
6. **The sketch's 8 of 10 holds only under a lenient reading labelled after the answers.** Read strictly, it is 4 of
   10, or 0 of 10 if "Free save" also fails.
7. **The 6 of 6 is in-sample.** It used the same six moments after a rule written from round 1's reasons, with one
   fresh critic.
   - Pairs 03 and 06, and the new-player critic's gate frames, carry the sketch's redesigned tags, which every critic
     cited.
   - The new-player 7 against 5 cannot be set against round 11's 6.5 or the bar of 8. It was one critic, page-drawn
     frames of only each run's first 30 s, a different question, and side by side.
8. **Section 8 item 3 (Pinecrest's gate at 450 m).**
   - At 500 m the take and the First Drop's card fall within 1.5 s in every run seen, so that holds.
   - 450 m clears the rule only at 34 m/s or slower. The fastest run-2 approach seen (keys, about 38 m/s) would still
     clash.
   - Q0 leaves out F0's figure that a novice has about 2.5 riders within 0.5 s at 450 m.
   - Q0 does not answer F0's hand-off on Gablefall's and the Old Run's first gates.
9. **Smaller points:**
   - The five schedulers are wired pairwise (tipQuiet, raceCard, archAhead to archNear, occluders into declutter). What
     is missing is a budget across them, not knowledge of each other.
   - "Only falls and saves come late" is 0 to 4 a run, not 2 to 4.
   - The capture forced the quality tier and the chaos of runs 2 and 3.
   - A lesson-gated bot drove the sled, so lesson speech is at the high end.
   - The place shown under the order is stale for 4 to 14% of a run (up to 4.6 s at a time).
   - Q0's prototype keeps today's place arrow, so its pair 03 shows "2nd ▲1" at 3 s, which the order forbids.

### The feel tag against the web interface guidelines

The tag is dev-only (`src/game/feeldev.ts` on `r12-f0`). It already copes with long text: a max width, no wrap, and an
ellipsis. Three small points, none blocking the owner's ride on a desk screen:

- `feeldev.ts:98`: "not kept" and the save state come last, so the ellipsis cuts them first. With `feel=all` the words
  run about 780 px, over the max width on an 800 px wide phone. Put the save state first.
- `feeldev.ts:106`: the corner ignores `env(safe-area-inset-*)` on a notched phone.
- `feeldev.ts:104`: the switch names are identifiers. `translate="no"` keeps a page translator off them.

## G0: where the GPU's time goes

Four checkers covered the probe, the figures, the 1E verdicts and the brief's items. All read only. The workflow run
was `wf_8cb0ead2-9cd`; the scratch scripts are in the session's scratchpad, `verify-g0/`. The main lane also ran G0's
whole suite and its release in the heavy slot (shots/r12/main/g0-suite.log).

### What stands

- **The suite and the release.**
  - At a5c698dd: tsc clean, 151 files and 2,550 tests passed.
  - A release built from the branch is round 11's, identical in every file, with none of the probe's words in it.
  - G0's own only full run had been red, one failure, before its fix. That gap is closed.
- **The probe.**
  - It times a frame in consecutive queries that never nest, and files results by frame, so none is credited to the
    wrong frame.
  - The scene's draws, summed, match the scene span (12.89 against 12.90 ms).
  - It is reached only through the three-line dev-guarded import in world.ts.
  - Its DEV_FILES entry hides no player text.
  - The 1E switches are off by default and inert when off.
- **`?gpu` really is broken since round 11.** timing.ts begins inside the app's frame query without checking. The probe
  avoids the same collision.
- **The arithmetic.** Almost every headline figure reproduces from the saved rows to the second decimal: Medium 17.00
  (scene 13.76), High 17.00, Low 4.99 against 7.22, Medium at 1920x1080 27.02, the eight late-draw savings (2.95 on
  average), the Old Run's flanks, the shadow map, the Low 6x means, the garbage, and the still pairs' PSNR.
- **The late draws are the one large, robust win.**
  - Paired against the blocks beside them, they save 2.1 to 4.1 ms on seven of eight mountains (t from 7.6 to 31).
  - They save 3.9 to 4.9 at 1920x1080, and 3.9 and 7.3 on High.
  - The off side reads the untouched baseline.
  - Gablefall's saving (0.65 ± 0.26) is marginal.
- **The reached Low has no anti-aliasing:** antialias false and 0 samples on all 13 reached pages, 4x on all 13 forced
  pages.
- **Verified from the code:** the scaler's floors (Medium 0.85, High 0.6), the lite snow's behaviour, lowcuts.ts's
  orders, and High's after pass at 0.4 ms of main thread.

### What does not stand

1. **"Medium is not the cheaper tier at 1280x720, only the softer one" is not settled.**
   - It rests on pages loaded as Medium and swapped to High, which G0 itself says read lighter after a change. A swapped
     High also keeps Medium's 4-level bloom chain, so it is not the High a player loads.
   - In batch 4, the cleanest data (pages interleaved, no other browser), High loaded as High read 2.7 to 6.1 ms dearer
     than Medium on the same metres, and its scene was no cheaper.
   - Left free, the scaler holds High at a deeper scale than Medium, so in pixels High is the softer one.
   - On this evidence Medium is the same or cheaper, and why its scene sometimes reads dearer is open.
2. **The per-draw tables were taken at the scaler's pick, not at 1.** Medium's were at 0.85 and High's at 0.6. So "the
   same draws cost more on Medium for the same pixels" is wrong. G0's pinned A/B contradicts it: the late dome saves
   3.59 ms of High's scene and 3.50 of Medium's. The forest is about 1.9 ms across all three tree groups, not 1.3.
3. **The noise is larger than stated.** The null A/B's 0.1 ms is one difference, not the noise. A 20 s A/B in a page
   resolves about ±0.3 to 0.4 ms. Between pages or sequential phases the spread is about 2 ms on Medium and 5 ms on
   High. Inside that noise:
   - the shadow map every other frame: 0.2 ± 0.3 ms, so "not worth it" stands;
   - bloom's frame effect, the after list and FXAA's five taps;
   - the ghosts on the Old Run (0.15, not 0.6);
   - the probe's own cost: no GPU cost detected to within about 0.5 ms, and its main-thread cost is a lower bound.
4. **MSAA's cost on Medium is unknown, anywhere from 0 to 2 ms.** The "null" A/B never remade the scene targets, while
   the MSAA A/B did. The offset is flat, which does not fit G0's "what the GPU did just before" explanation. An untested
   lead: Medium's scene may be about 2 ms cheaper on targets made again after load.
5. **Smaller and wider figures.**
   - The Old Run's flanks save about 1.3 ms (0.6 to 2.0), not 1.8.
   - The late draws are 14.5 to 35.7% of Medium's scene across the eight (about 22% typical), not "21 to 26%".
   - "High 17.0" is the lowest of four same-setup pages (17.0 to 22.5), and its job ended with another project's browser
     open, unmarked.
   - Medium at 1920x1080 and 0.85 is 20.2 to 21.4 ms over the first stretch and 15.8 to 17.6 later.
   - High's "15.8 at 0.6" mixes 0.6 and 0.72 frames.
   - The scaler's "tries at full size, 100 frames at 26 ms" were the stretch's first 100 frames at 0.85. The one
     full-size try read 18 to 20 ms.
   - G0's full-size High at 1920x1080 (40 to 48 ms) is about half the frame rate DECISIONS 445 recorded, unreconciled,
     though the 1E line is marked "Right".
6. **"The same picture (every pair inside the noise)" is not shown either way.**
   - The floor stills moved the camera, the clock and a HUD hint.
   - Gullhaven's sea, the full late set, 1920x1080 and Ultra were never paired.
   - The only support is the code: the dome writes no depth and sits at the far plane.
   - The brief's blind pair is still owed.
7. **Low at 6x, "the two Lows run level".** Six fixed-order pairs with an 11 fps spread cannot see a gap under about
   12 fps. Read it as "no difference detectable on a busy machine". The 2.2 ms between the Lows is "most likely the
   MSAA", not isolated.
8. **Garbage.** "Warmed" is 30 s into a first run, not round 11's run 5, so 13.2 against round 11's 13.4 is not like
   for like. The unit is MiB/s.
9. **FXAA was never turned off.** The trial swapped the edge walk for the compact FXAA, so "FXAA is not it" is
   untested. High's composite, which has no FXAA, is 0.5 to 1.1 ms cheaper.
10. **The ?fps line recomputes every frame once 300 frames are held,** not every 15 frames. That is about 15 times
    G0's cost estimate, an existing bug the report card's work should fix.
11. **The machine marks.**
    - The per-job state logs exist, but the summaries do not carry them.
    - Batch 5's "no other browser" is contradicted by its own state log.
    - The slot races were at least three: 00:47, 04:21:11, and 04:52:45 against F0's browser take, caught in G0's own
      heavy3.out.
    - The first was the long one. F0's lab sweeps held the heavy slot from 00:47:15 to 01:09:14 while R0's walk held a
      browser from 00:47:16 to 01:01:40: about 14 minutes of heavy work beside an open browser
      (`shots/r12/f0/sweep-b1.log`, `shots/r12/r0/batches.log`). The main lane found this checking the stop report.
    - The heavy deadline timed out three times, not two.
    - The race window was the PowerShell browser count, not 0.5 s polling.
    - heavy3.sh was a fair stopgap, now superseded by DECISIONS 452.
12. **Estimates shown as figures.**
    - The late draws "15 to 16.5 ms at 0.85 over a whole run";
    - High at 0.72 "21 to 22 ms";
    - a multisampled canvas "0.3 to 1 ms";
    - the card's sort "about 1 ms".
    Each must be measured before the bar or the option leans on it.
