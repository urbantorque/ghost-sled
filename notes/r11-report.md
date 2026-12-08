# Round 11: the report

The round's brief was `prompts/round-11-learn-by-riding.md`, written from the owner's notes on round 10. It asked for
three things. A new player learns the game by riding it: the lantern, its save and the combo, each taught on the snow
at the moment it can be used. The game runs smoothly in every mode and on every setting. And a little more to play
with: one or two new things, chosen at the round's one stop. Everything built is merged on `round-11`; nothing is
merged to `main`, pushed or published. Every figure below is a script's or a critic's: no person has played the
round. The decisions are DECISIONS 434 to 447 (433 is the owner's hand-over of the round's calls). The look and the
voice are ART.md 10, 13b, 14 and 15.

## What changed for a player

### Learn it by riding

- **The lantern is taught on run 1** (DECISIONS 435, 436, 441, 443). It is on the HUD from run 1, where round 10
  waited for run 2. It comes up 1.5 s after the first three lessons, with "Gold lights fill it" under it. The lantern's
  motes carry each gold light into it. The first lit cell says "Lantern lit / Each cell saves you". After two lit cells
  the boost's tip shows under the lantern in your own key: "E Press to boost", or "Tap here to boost" by touch. Once you
  boost, the tip ticks and then says "Costs one save". The first save has its own card, even over another card: "Your
  lantern saved you / It took the crash". Every later save says "Your lantern saved you" on the callout line. A crash
  with no cell lit says "Wipeout: lantern not lit".
- **The combo says what it is for** (435, 436, 437, 439). On run 1 a tip says "Keep jumping for combos". The combo has
  a small lantern cell of its own, and its moves' charge flies from it to the lantern. The first combo that pays shows
  "Combo +4,296 / Moves fill your lantern". The results say where a combo's points went. A combo pays nothing new: the
  link that was always there is now shown.
- **One tip at a time, out of the way** (435, 436, 437, 439, 441, 444). One lesson or tip shows at a time, in four
  words or fewer. A first-time card shows at once, or not at all. No lesson comes up over a run's opening shot. No tip
  starts under a race card in its first 1.5 s. A tip shows twice a run at most, on three runs at most. The "How to
  Ride" sheet keeps every lesson: it is the fourth button on the pause card, and at the foot of Settings. It says each
  one in the player's own way, by keys, mouse, pad or touch.
- **The first five runs, in order** (435, 437, 439, 441, 443). Run 1 asks no set piece: the First Drop, Mirror Lake and
  Old Town play, but ask nothing. Run 1's charm arches offer only charms that leave the lantern's rules alone. From run
  2 each arch wears a tag with what it does ("follow for light", "a save each stage"). On run 2 and later the first
  charm gate comes first: the race call and any race card wait until it is ridden, with "Ride through one charm" before
  it. Run 2 teaches the wake ("Stay in their wake") and asks the First Drop's "Jump through the rings". From run 3 a set
  piece asks for the moves taught by then: a drift, a perfect landing, a spin, a flip, a wall ride.
- **The words agree with the run** (437, 439, 441, 443). The results count ghosts beaten to the line: "You beat 2
  ghosts to the line" at 4th of 6. The title says "Beat ghosts to open new mountains". A mountain the ghosts opened says
  "New mountain · 4 of 4 ghosts beaten". Run 2's results say "Level 3, from your runs". A charm that saves you is named:
  "Guardian Wisp saved you". A fall says what is left: "2 falls left / Then your run ends". A race has its own words for
  each part ("You left Mila behind", "Reach the pillars first", "Stay ahead of Juno"), and they never step back. After
  a save leaves you off the course, "Steer back on course" ("Drag back on course" by touch), and the chase looks down
  the course, not into the bank.
- **Thirteen words in the first ten runs** (435). The first ten runs name thirteen things, one more than round 10: the
  lamplit line joins the list. XP waits until run 11.

### Smooth everywhere

- **A run starts without a catch** (436, 440, 442). The run is built before Ride, and starts in three light frames (33
  and 33 ms) where one of 117 to 350 ms stood. Ride's click does only the run's own setting up: run 2's click takes
  about 16.6 ms on every tier, and run 1's met two vsyncs in 14 of 16 starts. A set piece is made a share a frame: a
  finish town that took 181 to 267 ms in one frame now takes 6 to 35 ms a frame. A stage is dressed one stage at a time.
  The Long Night's first leg is set under the title's travel veil: its click went from 84 ms to under 3.
- **The first visit is lighter** (436, 442). A cold first visit draws Low's snow first and swaps the full snow in: it
  rode in 7.8 s, from 9.6. The sound's device opens as the boot veil's compile ends, so the first visit's held frame of
  83 to 583 ms is gone. The garage's portraits are drawn when it first opens, not on the title.
- **The picture holds its frame rate** (436, 438). The resolution scaler judges by the GPU's own time and never locks
  after one try. Its step now costs under 2 ms, where it cost up to 156. A step it takes back is checked by its first
  full second. Medium never draws under 0.85 of full size. On High a first run's first 10 s rode at 58 to 59 fps, from
  41. A switch has no second veil, and the tier never steps in the 10 s after one. A tier's programs are freed when it
  is left.
- **Less waiting and less garbage** (436, 438, 440, 442). The bot's pools are never made beside a run, and the Daily's
  Ride says "Making your rivals…" while it waits. The poses are pooled: 2.2 MB a second less garbage. A cheer makes 6 to
  10 MB of garbage, from about 45. The album's stickers are made off the page's thread, so the results lose frames of up
  to 117 ms.
- **A fast screen plays as 60 Hz does** (436, 444). The spray is timed by the second. A flight's air is counted by the
  sim's tick, so at 144 and 165 Hz a small hop no longer rings the landing or spends the landing lesson. The Span's
  plume throws on a 60 Hz clock, so it no longer fills the powder over Serac Gate and cuts the sled's spray.

### Two new things to ride for: the lamplit line and the ghosts' gift

- **Chosen at the stop** (434, 435). mech0 built three in the lab: snow moths (a pickup), the ghosts' gift and the
  lamplit line. All three passed every depth bar. Two blind critics ranked the line first and the gift second, and said
  no to the moths ("Mario Kart's item boxes"). Section 8 defaulted to a pickup. The stop chose the line and the gift,
  because both feed the lantern this round teaches. A pickup is the fallback if the owner wants one after playing.
- **The lamplit line** (435, 436). Five lamps in a row: through a gap, along an edge, up the Old Run's glaze, off a
  Gullhaven lip or along a Gablefall roof. Ride all five clean, with no boost, and a whole lantern lights, plus 600
  points. A hard knock, a scrape, a crash, a fall, a boost or a missed lamp puts it out. The card comes about 4 s before
  it: "Lamplit line / Clean, no boost". The chip counts "3 of 5 lamps" and ends "All five, lantern lit", or says why it
  went out ("Bumped: line dark"). There is at most one line a stage: three on Pinecrest, Frostfang, Ember, Sakura and
  Gullhaven, two on Lanternfall and Gablefall, and one on the Old Run. On Low it costs one draw.
- **When it arrives** (435). The line comes on run 6, in every mode: free rides, the Daily, the Cup, a Trial and the
  Long Night's legs. Its tips say "Ride all five lamps" and, after a line is missed, "Thread the lamps clean".
- **The ghosts' gift** (435, 436, 439). It replaces round 10's steal, from run 1. Pass a ghost within 1.5 m while you
  both ride clean, and it lights 15 units of your lantern and gives 150 points: "Light from Mila" ("Light from your
  best" for your own ghost). Each rival gives once, eight a run at most, never in a run's first 3 s. The ghost's light
  brightens as you close. The tip "Pass close for light" comes first.
- **Fair, and the ghosts untouched** (435, 436). The same seed, tick and place give the same outcome, so a Daily hangs
  the same lines for every player. Bit 28 of a record marks a run with the new rules, and its format byte becomes 4;
  `SIM_VERSION` stays 10, and round 10's records replay exactly. The ghosts ride their recordings: the gift is light
  they give you, and nothing slows them. The bot and its pools stay round 10's.

### Set pieces and stages

- **Each set piece sounds like its own** (436, 437). The ten steps that played silent are voiced, with 24 win and loss
  stings and seven machines. They were checked offline only: no peak over -10.1 dBFS, and each machine stops at a crash
  or a quit. Nobody has heard them.
- **Each verb has its own things** (436). No two verbs hang the same prop. Each set piece shows its win and its loss in
  its own objects. The Lighthouse's beam shows by day, the Labyrinth's split is a mint line, and each Sea Stacks gap has
  its own stack.
- **The lens looks at what comes next** (437). In Ash Market, Petal Steps and the Caldera Leap the lens turns toward the
  next thing, 0.22 rad at most. The First Drop's ring masts, Mirror Lake and Old Town stand their objects where they are
  seen when their card comes. The Old Run has its hotel fronts, and Gablefall its church.
- **The set pieces ask for what you can see** (443, 444). The First Drop asks "Jump through the rings". The Spirit
  Train's card comes up at the sim's warning, as every event's card does: clear5 held it for the train in sight and
  the rider on the snow, and qa's blind pair sent it back to clear4's timing. If the train gets away, its finale says
  "Spirit Train went by". An event's finale waits behind a stage card.
- **Every stage is its own place** (436, 441). Each stage is dressed down its banks. The five's finishes each have their
  own gateway. The stage card says "STAGE 2". No course's shape changed: the five's stayed put, and the newer three's
  were kept, Gullhaven's stage 2 included.

## What was measured

- **The suite.** At DECISIONS 443's merge: tsc clean, 149 files and 2,530 tests green. Round 10's records replay
  exactly (`tests/r11open.test.ts`), and the new rules have their own tests (`tests/r11mech.test.ts`). qa changed no
  game code; its start, before any reading, was tsc clean with 149 files and 2,530 tests. After the main lane's fixes
  at DECISIONS 444: tsc clean, 150 files and 2,537 tests, the fixes' own in `tests/r11main444.test.ts` and
  `tests/r11teach.test.ts`.
- **The quiet sitting** (`scripts/playtest/r11-sit.sh`, `shots/r11/main/sit/`): this laptop on mains, held awake,
  nothing else of ours running. Round 10's release build (`main`) against round 11's, each part on one and then the
  other, a fresh browser a probe, the battery and the CPU logged at each part. The lanes' frame rates below are a
  guide; the bars' figures are the sitting's.
  - **The first load** (`load` and `load2`: a first visit, every cache emptied, three tries at 1x and on the phone
    and five at 4x a pass; `shots/r11/main/sit/r1*-bars.md`). The script before the title is 2.87 MB, from round 10's
    2.79. The first frame: 416 and 419 ms at 1x (round 10: 360 and 368), 1,602 and 1,564 at 4x (1,382 and 1,396). Ride
    in the page at 4x: 1,408 and 1,370 ms (1,180 and 1,184). Ride clicked at once, to the run: at 1x 732 and 930 ms (634
    and 571), at 4x 2,297 and 2,351 (1,675 and 1,637). So Ride works at 4x in 3.89 and 3.95 s, against round 10's 3.05
    and 3.03, and at 1x in 1.15 and 1.35 s (0.98 and 0.95): **short** of 2 s, and **slower than round 10** in every
    try. The profiles after the sitting (446; `scripts/playtest/r11-main-trace.*`, `shots/r11/main/trace/`) find
    three parts. The probe's own click lands later, its checks waiting on round 11's heavier title frames at 4x (the
    run's start made ahead). The click makes the rest of the sound's samples, which the title began in idle slices at
    the compile's end and had not finished: 0.58 s at 4x (round 10 did the same in one try of two, when its sound's
    chunk had landed). And the run's first frame, 0.3 s. Nothing was changed at the release.
  - **After the sitting** (447, the owner's "Fix them first"). The sound's samples are now made by a worker from the
    app's start, so the click only resumes the sound; and a stage's dressing is made a stretch at a time on idle time,
    not whole. Sat again against round 10 on 8 December, probe by probe (`scripts/playtest/r11-sit-alt.sh`,
    `shots/r11/main/fix5/`), on a machine other apps were using, so only build against build: Ride works at 4x in
    3.09 and 3.03 s against round 10's 2.82 and 2.43 (over ten tries a build 3.05 against 2.65, a gap of 0.40 s where
    the quiet sitting's was 0.85 and 0.92); on the phone 3.08 and 2.53 against 3.69 and 2.79. From the click landing to
    the run, round 11 is now the quicker (218 to 432 ms, median 343, against 368 to 885 and 531; `trace3/land-*`).
    What is left is before the click: Ride is in the page 95 and 274 ms later at 4x. The first script is 72 KB bigger,
    spread over the round's new modules, and the title builds more. **Short** of 2 s on both builds; the gap to round
    10 is about half what it was.
  - **Three minutes from a first run** (`three`: the picked tier and each forced tier, desk and phone, nine probes
    a build). Round 11: no frame over 100 ms, the longest 33 to 50 ms, and one frame over 50 ms in all nine (desk High,
    50.1 ms). Round 10: one frame over 100 ms (desk Medium, 100.1), the longest 67 to 100, one to three over 50 a probe.
    **Met.**
  - **A switch to a new mountain** (`switch`: Pinecrest to the Old Run, Gullhaven and Gablefall, Ember to Sakura).
    Once the run starts, no frame over 100 ms on round 11, the longest 33 to 83 ms (round 10: Sakura 133, the rest 67 to
    83). The title's frames after the click are alike, the longest 83 to 217 ms on both builds (Gullhaven 217 on each);
    round 11's Ember to Sakura is 150, round 10's 100.
  - **Low at 6x on all eight** (`low` and `low2`). A 30 fps median and a p95 of 45 ms or less: round 11 on 1 of 8 in
    each pass (Gablefall), round 10 on 4 and 3. Round 11's median is 30 fps on four or five mountains and 60 on the
    rest; its p95 is 50 ms on seven. **Short, and worse than round 10.** The profile on the Old Run (446) finds no one
    cost: 27.0 ms of CPU a frame at 6x against 24.6, spread over the scaler's GPU timer, the HUD and the lessons, the
    new dressing and the browser's own work, each a few tenths of a millisecond. The CPU at each pass's start: 6 to 9%.
    After the sitting (447): `--band-room` is written on the next frame instead of in the UI's measure, where it
    forced a layout of the whole UI (10 to 34 ms a time at 6x); the scaler no longer steps down by a GPU time that is
    really the main thread's (it had walked through ten sizes in 45 s); and a stage's dressing is made a stretch at a
    time. Sat again on 8 December: pass 1 2 of 8 against round 10's 0, with 13,943 frames over the eight against
    13,697; pass 2 0 of 7 against 2, with 10,474 frames against 11,184 (Gablefall not run). Both builds sat at 30 fps
    through most of pass 2, the machine busy. **Short**, and now level with round 10 within the machine's swings.
  - **60 fps on all eight** (`sixty`: High, Medium, the phone at Medium and DPR 1.5, and Ultra, a first run each,
    32 probes a build). Round 11: 59.9 to 60.0 fps on all 32, the p95 16.8 or 16.9 ms, at most 0.2% of frames over
    21 ms. **Met**, the Old Run included. Round 10 met it too, at 58.2 to 60.0 (the Old Run 58.2 on High and 58.7 on
    Ultra).
  - **144 and 165 Hz** (`hz`, round 11 only). The sim is the same to the last digit at 60, 144 and 165 Hz at 300, 900
    and 1,500 m on two mountains, and the camera within 0.84 m. The HUD's words differ at a given moment (the chase
    chip's rival and metres, a callout mid-fade), as round 10's did in its own check. In real time, at 144 Hz the screen
    drew 135 frames a second with the sim at 60.0 ticks; at 165 Hz, 141 frames and 59.7 ticks.
  - **Forty runs in one session** (`memory`, a switch every seven runs). The heap after GC: 29.4 MB at run 1 and 45.3
    at run 40, level at 43 to 45 from run 21 (round 10: 29.2 and 42.3). Geometries 120 to 164 (round 10: 120 to 166);
    DOM nodes and listeners level. Run 40's frames are run 1's (median 16.7 ms, p95 16.8), with two frames over 50 ms
    in forty runs (round 10: none). **Met.**
  - **The modes** (`modes`: the Daily, a Trial, a Long Night leg and three Run Agains, desk and phone, at the game's
    tier, Medium). Round 11: no frame over 100 ms in any run, the longest 17 to 67 ms, a run's start 33 to 83 ms. Round
    10: two frames over 100 ms in Run Again and one or two in the night's leg, its longest 183, its starts 50 to 217.
    59.9 to 60.0 fps on both, and no console line. **Met.**
  - **What the sitting cannot say.** Every part began on mains at 100% with the CPU at 0 to 20% (`sit.log`), alone on
    the machine but for an idle Edge of the owner's: no part to set aside. It is one laptop and headless Chrome, a
    throttled CPU standing in for a slow device, and no person's hands.

### Learn it by riding

- **A new player knows the mechanics by run 5.** The sheet is ten questions on runs 1 to 6, two critics a form and two
  markers (`notes/r11-sheet.md`); the bar is 9 of 10 by keys and by touch. Round 10 read 8.3 by keys and 8.9 by touch
  (434). The readings since: teach1 9.2 and 9.3 (436); first2 9.25 and 9.0 to 9.5 (437); clear3 9.1 and 8.9 (439);
  clear4 10.0 and 8.25 (441); clear5 9 and 9 by keys, 7.5 and 8.5 by touch (443), most of touch's loss question 10,
  the line's rule: that capture's run 6 rode the Old Run and met no line. The last reading is qa's, on the release
  build by clear5's method (`notes/r11-qa.md` 7): keys 9 and 9, **met**; touch 8.5 and 8.5, **short** by half a point.
  Run 6 met a lamplit line on both forms: three on Pinecrest by keys, all lit, and one by touch, with a lamp missed.
  Every reader lost half on question 8 (every crash was saved, so none saw a combo lost) and half on question 10 (keys
  never saw a line broken, touch never saw one lit).
- **Taught in the moment it can be used.** Met in the captures. teach1's run 1 by keys lit the lantern at 7.5 s, showed
  its card at 8.0 s, the boost's tip at 13.3 s and the first save's card at 14.0 s (436); the boost's tip has since
  moved to wait for two lit cells (437). Every save was said: 3 of 3 by keys, 4 of 4 and 7 of 7 by touch, where round
  10 said 3 of 9 (434, 436).
- **Never in the way.** The rules are built and written in ART.md 10. **Short** in one place: both of clear5's critics
  found run 1's top centre crowded at 10 to 30 s, with the lantern's arrival, its tip, the combo, a race card, passes,
  a tag and chatter within four seconds (443). qa's family critic, its HUD pairs and its last two critics named the
  same again: cards drawn over each other and the top centre piled up (444).
- **The HUD shows cause and effect.** Met as built: the lantern's motes, the combo's cell, the paid combo's card and the
  results' line for a combo's points. Round 10's HUD bars are tests (`tests/r10plain.test.ts`) and pass.
- **Blind pairs on the new HUD** (the new picked in at least 2 of 3). Met in the last three lanes' pairs, each with
  misses: clear3 the old picked in 5 and 7 of 26 (439); clear4 20 of 28 met (441); clear5 6 of 9 met, missing run 1's
  fly-in (now out), the Spirit Train's card and run 2's results card (443). first2's were short (new 8, old 9, same 1),
  drawn before its last builds (437). qa's pairs, round 10 against round 11 on runs 1 to 3 (10 pairs, `notes/r11-qa.md`
  6b): round 10 picked in 4, round 11 in 5, the same once. **Short** by one pair. Round 11 lost where it piled four
  messages into one second (run 1 at 10 s by touch) or showed a fall card (run 1 at 10 s by keys); the plays differed
  (the ghosts, the weather, run 3's mountain), so each pair judged a moment of each build's own first visit.
- **The new-player critic on the first five minutes** (8 of 10; round 10 6.1). teach1 6 on three builds (436); first2
  7 and 6 (437); clear3 6, 6, 6 and then 7 (439); clear4 7, 6 and 6 (441); clear5 6 and 6 at each of three readings,
  a mean of 6.0 (443). **Short.** Each fix took an item off the worst list, and the next fault took its place (443).
  The last two readings are qa's, on the release build (`notes/r11-qa.md` 7): 7 and 6, a mean of 6.5. **Short.** Their
  worst, merged: the charms and the lantern say different things; too much at once on run 1 at 12 to 21 s and in run
  2's first 7 s; cards drawn over each other and the top centre piled up; the First Drop's rings never saying how many
  were taken; figures that do not add up. Of the third, the train's finale over the Stage 1 card now waits behind it
  (444; not yet seen in a browser).

### Smooth everywhere

- **No hitches in any mode** (no frame over 100 ms once a run starts, the first frame included; at most 3 over 50 ms in
  three minutes). **Short** in the lanes: the run's first picture is 33 to 150 ms on every tier, on both builds (442).
  Two more frames sit just outside a run: the results' first half second holds a frame of 100 to 217 ms with no script
  in it, and a first visit's first press takes 67 ms, where the lane's base took 100 (442). **Met** in the sitting on
  round 11: no frame over 100 ms in three minutes of any tier or in any mode. qa traced the results' first half second
  on the release build (`notes/r11-qa.md` 10): not the card's paint. At the results the bot jobs a run holds are let
  go, each starts a fresh `ghost.worker`, and the page's thread waits on the worker's load for 188 to 483 ms under the
  trace, with 4 to 6 ms of its own CPU in it. Nothing was changed: round 12.
- **High, Medium and the phone at 60 fps on all eight**, a first run ridden at once, with no gap. High's first 10 s
  rode 58.0 and 59.3 fps and 59.7 after (436). In perf2's 35 probes Low and the phone held 59.7 to 60.0 everywhere; the
  Old Run was the heaviest, Medium 54.7 there (438). **Short** in the lanes on the Old Run. **Met** in the sitting on
  all 32, the Old Run included.
- **Ultra holds 60, or the auto tier never picks it.** Met: the auto tier never picks Ultra on this laptop (434).
  Forced, it rode 59.9 fps on Pinecrest with the scaler stepping, and its first picture is 50 to 83 ms, where it held
  200 (438).
- **Low at 6x**: a 30 fps median and a p95 of 45 ms or less, on all eight, every pass. The lanes measured only the new
  costs: the line and the motes add nothing they could measure, and a stage's dressing adds 2 to 5 ms of callback at 6x
  (438). The sitting: 1 of 8 in each pass, round 10 4 and 3. After 447's fixes, on a busier machine: 2 of 8 and 0 of
  7, round 10 0 and 2, level within the machine's swings (above). **Short.**
- **Ride works within 2 s of the load at 4x.** **Short:** 3.0 to 3.6 s, the lane's base 2.6 to 3.9 (438). The sitting:
  3.9 s, round 10 3.0, in every try (above). After 447: 3.09 and 3.03 s, round 10 2.82 and 2.43.
- **A cold first visit rides within 8 s.** Met in smooth1: 7.8 s, from 9.6 (436).
- **Steady over forty runs.** The heap stayed flat at 38.3 to 39.6 MB over runs 11 to 18, with 97 programs (438). A tier
  change no longer doubles the programs: 84, 88 and 85 where the lane's base had 83, 147 and 150 (436). **Short** on
  allocation: 18.1 MB a second on a first run, 13.4 warmed and 7.9 on Low, against 435's target of 4 (the lane's base
  20.3, 16.0 and 10.1). DECISIONS 438 made 4 MB a second a direction, not a gate. The sitting: level over forty runs.
- **The same at 144 and 165 Hz, the spray included.** The spray is timed by the second, and a test holds it
  (`tests/sprayclock.test.ts`, 436). qa rode Frostfang and Pinecrest on the release build by a virtual clock at 60, 144
  and 165 Hz (`notes/r11-qa.md` 4). **Met** at the line: the sim agrees to the last digit at every rate (Frostfang
  186,381 points at tick 6,360, Pinecrest 262,606 at tick 6,143), and from a fresh save the lessons came at the same
  ticks at 60 and 144 Hz. No picture was compared across rates. The motes, the cards and the new sounds were read in
  the code, not measured: each steps by time or the audio clock. A landmark built in 6 ms slices may stutter at 144 Hz
  (unsure; round 12). Two faults showed, mended at 444 with tests and not yet ridden at 144 Hz:
  - the app counted a flight's air by frames, so every hop rang the landing ring (28 of 28 flights on Frostfang,
    against 18 really long enough), the lens swung out on small jumps, the stomp's beat ticked early and the landing
    lesson spent its showings on hops;
  - The Span's plume threw by the frame, so Medium's powder pool was full over Serac Gate (1,269 of 1,275, against 680
    at 60 Hz) and the sled's spray was cut there.
- **The look holds** (round 10 picked in at most 1 of 3). In the lanes' pairs: Low's snow on a first visit, the old
  picked in 1 of 6 (436); course1's look, the old at most once in any three (436); course2's, new 14, old 1, same 8
  (437). **Short** on one cut: the scaler's 0.85 and 0.72 frames lost every still pair, 0 of 6 each, and were kept for
  the frame rate (436). qa's stills, round 10 against round 11 at High on all eight at 600 and 1,500 m
  (`notes/r11-qa.md` 6a): round 10 picked in 5 of 16, **met, just**. Round 10 won Pinecrest at both metres (round 11's
  big empty snow foreground), Frostfang at 600 m (a flat grey haze), the Old Run at 600 m (a banner on a mast beside
  the camera) and Gablefall at 1,500 m (a blank wall filling half the frame); round 11 won the rest on its set
  dressing: the lanterns, the banners, Gullhaven's sea and Gablefall's town. In motion (the looks
  lane's strips, 445) the scaler's frames lost every pair too: full size in 21 of 21, and "either" on the control.
  Kept as built: held at full size, 1920x1080 falls from 58 fps to 36 to 45. At 0.6 and 0.72 the gold arcs' thin
  tails break into dots that crawl (round 12).

### A little more depth

- **The new mechanic is deterministic.** Met: the tests above, and a Daily hangs the same lines for every player. A run
  with the lines and the gift replays to its own hash in the suite (`tests/r11mech.test.ts`); qa replayed no round 11
  record in a browser. qa's old saves (`notes/r11-qa.md` 3): a save made by round 10's own build, 50 runs in with a
  run on Ember and the Daily ridden there, opened whole on round 11 (the name, gifts, sleds, Level 26, The Twelve at 11
  of 12, every best with its record, the settings) and was written back unchanged but for one object's key order. Runs
  on Ember and the Daily finished from it. Round 10's records replay alike on both trees, to the tick, the finish, the
  score and the sim's hash: its four mountain bests, its Daily best and the fixture's Ember best, six of six.
- **It never decides a race alone.** Met: a clean rider without it beats a sloppy rider with it on all eight, 15 or 16
  of 16 paired seeds (436). On six Dailies, two riders of different skill swapped order in 14% of pairs, against 13%
  for a placebo, and no Daily was upset (436).
- **The clumsy pilot and the field's spread stay within 10%.** Met: the clumsy pilot finished 97%, against round 10's
  98%; the field's spread is 1% tighter (436).
- **The mid pilot uses it every run.** Met: in 100% of its runs, and it meets a line in 89% (436).
- **A critic names it a highlight, not noise.** **Short**, the line closest. No critic called the line noise; the last
  said "Keep it: yes. It is texture that becomes a small highlight in the forest." The gift was "yes, a highlight" to
  one critic and "noise you would miss" to another, on the same frames (436).
- **The set pieces read apart** (90%). **Short:** verbs 83.3%; the same verb on two mountains told apart 1, 0 and 1 of 3
  (437). Every critic misreads Ash Market, the Caldera Leap and Petal Steps. In motion, as
  eight-frame strips (445): 88.9%, **short** by a little. Motion cleared course2's single misses, not the three: Ash
  Market 0 of 3, the Caldera Leap 1 of 3, Petal Steps 0 of 3. They stay as built (437, 445).
- **The stages read apart** (90%). Met by mountain: 100%. **Short** on the same stage or not: 87.2% (437). **Short** on
  the shapes: course0's lab found Gullhaven's stages 1 and 2 and Frostfang's 1 and 2 repeat a shape back to back. Both
  were kept, as the critics tell them apart (435, 436).

### QA as CrazyGames runs it, and the release

- **The matrix** (`notes/r11-qa.md` 1; the digest is `shots/r11/qa/matrix.md`). Chrome and Edge at 907x510 and
  1920x1080 by keys and mouse, and at 800x450 and 1080x607 by touch, each a full session of 49 screens shot and
  audited: a first visit's three runs, run 6 with Settings, How to Ride and its first lamplit line, then a save 50 runs
  in: a switch to a new mountain, the rooms, the garage, the midgame ad and Double Gifts. Nothing failed, so nothing was
  fixed: no type under 12 px, no touch target under 44 px, nothing cut or out of sight, Backspace closing every surface
  it should, and the page hidden in a run pausing it with the SDK told nothing. Run 6's first lamplit line was met and
  lit in all nine sessions, and a gift taken in 8 of them.
- **A phone held sideways.** Chrome at 844x390 and DPR 2 by touch, with an iPhone's insets (47 px a side, 21 px at the
  foot), the same full session: nothing failed. The HUD, the lantern button and How to Ride keep clear of the notch.
- **The console.** Not one line in any of the nine sessions or the `?debug` one: no error, warning, failed request or
  log. A first visit read from the browser's own log, nothing touching the page before a real click on Ride, held only
  the mock platform's four lines before the press and `gameplayStart` after it, in Chrome 158 and Edge 158
  (`notes/r11-qa.md` 2 and 11).
- **The SDK's calls**, on the mock platform, the same order in every session (`notes/r11-qa.md` 2). `loadingStart`
  before `init`, and `loadingStop` once the title can be ridden; `gameplayStart` on each run and each resume,
  `gameplayStop` on the results, on pause and before each ad, never two starts or two stops in a row; `happytime` when
  a mountain opens; the completion percentage forward only, in whole numbers. The midgame ad on Run Again once three
  runs and 3 minutes had passed, and the rewarded ad on Double Gifts, paid on `adFinished` ("Gifts Doubled" in all
  nine).
- **The sound before a gesture** (`notes/r11-qa.md` 11). No autoplay warning in Chrome 158 or Edge 158, in either pass.
  The game's context is made under the veil and runs after the press, its clock starting about 0.45 to 0.49 s after
  it, where a bare page's starts about 0.3 s after; one reading each, so the difference is not proven. Whether the
  press's own sound lands on the press was not recorded: it needs ears (below). In a pass whose audio device was
  failing, the context's constructor took 738 to 1,224 ms under the veil: round 12 times it on a healthy machine.
- **The stickers' worker** (`notes/r11-qa.md` 12). Served under `/ghost-sled/` as gh-pages serves it, and framed from
  another origin as CrazyGames frames it, its chunk loads and writes run 1's 14 stickers, each a 320x200 WebP that
  decodes. With `Worker` or `OffscreenCanvas` taken away, the page's own encoder writes the same stickers. The ghosts'
  "worker unavailable" warning with no `Worker` is a `console.info` since 444.
- **Shader logs:** none. The stills' sessions ran `?debug` at High on all eight mountains on both builds and printed no
  error or warning, and the matrix's `?debug` session printed nothing (`notes/r11-qa.md` 6a).
- **The family test** (`notes/r11-qa.md` 5). A fresh critic read 79 frames, every screen and the HUD at 907x510 and
  800x450, as one family: 8 of 10, **met** (round 10's critic gave round 10 the same). What it named first: How to
  Ride's one-letter keys drawn as round caps (pills since 444); the top centre piled up and saying things twice; the
  lamplit line's card and chip in marigold before anything is won, "Catch Ivo Crag" as a one-off pill and the place
  turning mint on a change (these three to round 12). The family bar is met; D5 is not (the short bars, below).
- **The guidelines sweep** over the 33 screen files the round changed (`notes/r11-qa.md` 8): four faults and eleven
  nits. At 444 the main lane mended three faults (How to Ride in the mouse's own glyphs and words for a mouse player,
  "Lamplit Line" in Title Case, no forced layout on an empty-lantern wipeout unless its flicker runs) and two nits ("2
  of 5 lamps" figure first, a set piece's live count in even figures). The fourth fault, `--band-room` written on the
  UI's root in the measure pass, was mended at 447: it is written on the next frame, before its layout.
- **The Spirit Train's card** (`notes/r11-qa.md` 6c). Three fresh critics, shown the card and the set piece's end in
  motion, picked clear4's by 3 of 3, so at 444 the card went back to the sim's warning, as every event's card is. Their
  other reason, "Train ridden" and the Stage 1 card drawn over each other, is mended apart: an event's finale now waits
  behind a stage card for the rest of its least time (0.9 s), not yet seen in a browser. "Spirit Train went by" was
  never read: no capture let the train go.
- **The release** (446), `npm run release`'s three steps at 95b425fe, the tests run on three workers: 150 files and
  2,537 tests green, tsc clean. `dist/ghost-sled.zip` is 90.15 MB (round 10: 90.11); the whole build 94.75 MB of 110,
  103 files of 1,500, and the initial download 11.78 MB of 20. The script before the title, the entry and its preloads
  as round 10 counted it: 2,508.5 KiB, over round 10's bar of 2,441.4 KiB (2.5 MB), which round 10 met at 2,436.5. The
  round's brief did not set that bar again; the 72 KiB are the entry's (the lessons, the line, the gift, the HUD's new
  parts) and the sim's, and they are part of round 11's later first frame (above).

## What needs a person

Every ride so far was a pilot's or a bot's. Every screen was seen in headless Chrome and Edge on Windows. The critics,
the markers and the readers are fresh model critics. So these need a person:

- **A person's hands on the first five runs.** Do you know what the lantern is for, what fills it and what E does,
  without reading anything but the game? When your lantern saved you, did you notice? What is a combo for? Did a tip
  ever get in your way?
- **The lamplit line and the gift.** Do they feel like Ghost Sled's own? Fair? Fun to go for?
- **A human ear on the new sounds.** The ten voiced set pieces, the 24 stings and the seven machines were checked
  offline for level only. Nobody has heard them (437). And the first press: the game's sound clock runs about half a
  second after it (`notes/r11-qa.md` 11). Does the press's own sound land on the press?
- **Safari.** WebKit is not installed here, and downloading it needs the owner's word.
- **A real phone**, held sideways and upright, by thumb: "Tap here to boost" and "Drag back on course" under a real
  thumb, and the insets for real.
- **A low-end device.** Low at 6x is this laptop's GPU with a slow CPU, not a cheap device.
- **CrazyGames' QA tool.** The SDK and the ads have run on the mock platform and the local SDK only. The upload is the
  owner's.
- **A 144 Hz screen.** The spray and the clock were checked by a virtual clock, not on a fast screen, and 444's mends
  to the air count and The Span's plume by their tests only.

## What is still short, and round 12

**The first five minutes** (the critics' last lists, DECISIONS 441, 443 and 444):

- The race to the pillars is said against the place ("Juno Vale got there first" with the place at 1st), and the
  pillars stand out of the frame until the race is lost. Name the pillars in the result, and give them a marker seen
  from the race's start.
- Run 1's top centre is crowded at 10 to 30 s.
- The lantern's card is cut 0.2 s after it goes up by the first save's card.
- Names never shown on screen: "Survived", "Close call", "Through a ghost", "Air" and "Jumped over it".
- The lights on the First Drop's lip masts read as rings.
- A rival's tag is drawn under the rider in the air.
- Run 2's results point the wrong way: the level and the charm read as the next goal, and Run Again names a rider met
  in no race.
- The gift's tip comes too rarely, so keys runs seldom say a ghost's light.
- Run 1's opening shot, with the start's field held still so a pair can judge it (the fly-in is out, 443).
- The chase's wide flight shot over a vista reads washed out (`camera.ts stepVista`; clear5 left it).
- The charms and the lantern say different things: after Comet's Tail ("no saves") the lantern shows full cells for
  30 s, "falls never end runs" names a rule no reader met, and nothing on the HUD says which charms are held.
- Run 2's first 7 s are as crowded as run 1's top centre; cards are drawn over each other, and chips point at riders
  out of view. (The train's finale over the Stage 1 card now waits, 444.)
- The First Drop's rings never say how many were taken; Gablefall's Roof Run, Market Day and Washing Lines end with no
  result said.
- Figures that disagree, each to come from one source: the finish's points against the results' (52,844 and 52,917),
  "lost 9.9 s" beside a 6.5 s gap, "4 of 4 ghosts beaten" beside 7th of 9, "1 of 12" beside "12 of 12 ghosts beaten",
  a 9,216 combo paid as +9,208, "Ride a wall" at 0 of 1 after "Held the wall", a pass said twice.
- The card rules: the lamplit line's card and chip in marigold before anything is won, "Catch Ivo Crag" as a one-off
  pill, the place turning mint on a change (the family test).

**The sim's window** (a record rule behind a new bit):

- A run's points stop at the line; today `sim.ts` counts the metres past it (441).
- A save leaves the sled heading into the bank (443; `scripts/playtest/r11-clear5-offcourse.ts` measures it).
- The sim says what was jumped, or "Clean jump" (443).
- A grace after a save, and no race before run 1's lessons are done (437).
- An allocation pass on `Course` (438).
- The bot rides round 10's rules, so a Daily's field never lights a line or gives light; the lab never breaks a line on
  a hard hit (mech1).
- Balance: on the Lighthouse no pool rider wins (0 of 53), and on the Serac Gate none loses (0 of 50) (435).

**Smooth** (438, 440, 442):

- Ride at once on a first visit is still slower than round 10's, by less: 3.05 s against 2.65 at 4x over ten tries
  (447; 446's sitting 3.9 against 3.0). The click itself is now quicker than round 10's (the samples made by a worker
  from the app's start). What is left is before the click: Ride is in the page 0.1 to 0.3 s later. The first script is
  72 KB bigger, spread over the round's new modules with no one part to load later, and the title builds more and its
  frames are heavier at 4x (the run's start made ahead). Build the World across frames (below).
- Low at 6x is level with round 10 after 447 (2 of 8 and 0 of 7 against 0 and 2, frames within the machine's swings),
  and short on both. A frame's script is still about 2.4 ms more at 6x, spread over the ghosts' update (about 0.4),
  three's work a draw (0.6 to 0.9), the lessons, `holdUnready` and the kind twins, the HUD and the GPU timer (447 has
  each). None is a cut without taking part of round 11 away: set Low a frame budget at 6x and spend it.
- A first visit's 1.1 to 1.5 s wait on one program on the title, under the full snow's compile (447).
- The run's first picture, 33 to 150 ms on every tier.
- The results' first half second: the card's making (43 to 69 ms), then a frame of 100 to 217 ms with no script in it.
  That frame is a `ghost.worker` starting for each bot job let go at the results, the page's thread waiting on its
  load (188 to 483 ms under qa's trace). Start the jobs once the card has settled, or keep one worker for them.
- The first press's own frame, 67 ms: build the sound's graph before the gesture.
- Ride within 2 s at 4x: build the World across frames.
- `setCourse` at a switch, 66 to 83 ms under the veil: slice it over the veil's frames.
- A run's allocation, toward 4 MB a second.
- A cold first visit's run start, 100 to 117 ms.
- Run Again's own press, 25 to 87 ms, and the ghosts' bodies' frame on Ultra, 14 to 50 ms (smooth4).
- The sound's `AudioContext` made under the veil: 738 to 1,224 ms on the page's thread in qa's pass, whose audio
  device was failing. Time it on a healthy machine; if it holds the boot, make it on the first press (444).
- A landmark not yet built is built in 6 ms slices a frame: 86% of a frame at 144 Hz. Unsure it stutters (444).

**Set pieces and courses** (437, mech1):

- The set pieces' verbs at 88.9% in motion (83.3% in stills) and the same stage at 87.2%, against 90%. Start from what
  the strips show (445): the Caldera Leap's run-up is one still picture, Petal Steps never shows a step's drop, and Ash
  Market's baskets flare as the sled passes, which is what kindle looks like.
- The scaler's 0.6 and 0.72 frames break the gold arcs' thin tails into dots, and 0.6 greys the best run's line: keep
  those lines a screen pixel wide at every scale (445).
- Frostfang's crest seracs read as pale green blocks: each is a plain box in ice blue that the dawn light turns green
  (`framing.ts`). Give them the hazards' crystal facets (445).
- The five's colour scripts keyed to their stage lines: today a stage's place can change mid-stage (Pinecrest's gold
  at 2,300 m).
- The squall as weather, not geometry. The Serac Gate's fall and the ropeway as camera beats.
- The repeated shapes on Gullhaven's and Frostfang's stages 1 and 2.
- The Old Run's line is hard: the mid pilot lights 63% of the times it meets it. Gablefall's roof lines are met 0.19
  times a run.

## Decisions for the owner

**What section 8 defaulted to, and what the round did** (the owner handed the round's calls to the main lane, 433):

1. **The new mechanics.** The default was spirit pickups, plus at most one small mechanic. The round took the lamplit
   line and the ghosts' gift, and no pickup (435). If you want a pickup after playing, mech0's critic-shaped version (a
   fixed, visible power per lane, no catch-up roll) is the fallback.
2. **When it arrives.** As the default: the line from run 6, with the word list moved. The first ten runs name
   thirteen things, not twelve, and XP waits until run 11 (435). The gift comes from run 1, in the steal's place.
3. **Where it appears.** As the default: every mode, deterministic by seed, tick and place (435). A Trial keeps the
   rules through its own config (mech1).
4. **The ghosts.** As the default: untouched. The gift is light a ghost gives you; its recording plays as it was (435).
5. **What a combo pays.** As the default: no new reward. The link was made visible instead (435).
6. **The courses.** As the default: the five's work is render-side. No shape changed on the newer three either, as the
   critics tell Gullhaven's stages apart (435, 436).
7. **Look against speed.** The rule stood for Low's snow on a first visit and for the squall, which was taken out
   (436, 437). The scaler's softer frames lost every still pair and every moving pair, and were kept anyway, for
   the frame rate you asked for (436, 445). The rule would have refused that cut.
8. **Ultra.** As the default: the auto tier never picks Ultra on this laptop (434, 438).
9. **The Trials' switch to eight.** Not set yet. `EIGHT_FROM` (`src/game/trial.ts`) is still the placeholder
   '2028-W01'. The default sets it to round 11's release week, and the release week is yours.
10. **Safari.** The default was to download WebKit for a Safari check at milestone 5. It has not been downloaded: qa's
    brief keeps it for your word.

**What still needs your word:**

1. **Merging `round-11` to `main` and pushing** (433).
2. **Publishing** to the game's page (433).
3. **The CrazyGames upload** (433), and a session in their QA tool.
4. **Safari:** download WebKit for a check, or no Safari check this round.
5. **The release week** for `EIGHT_FROM`, so the Trials turn over all eight.
6. **A pickup**, if you want one after playing the line and the gift (435).
7. **The short bars.** D5 is not met. The HUD's blind pairs missed by one (round 10 picked in 4 of 10), the touch sheet
   by half a point (8.5 and 8.5 against 9), and the new-player critic is at a mean of 6.5 against 8; the family test (8
   of 10), the stills (round 10 in 5 of 16) and the keys sheet (9 and 9) met (444). The sitting (446): round 11 rides
   smoother than round 10 in every mode, at 60 fps on all eight on every tier, and level over forty runs; but Ride at
   once on a first visit was slower (3.9 s at 4x against round 10's 3.0, against a bar of 2), and Low at 6x met 1 of 8
   in each pass where round 10 met 4 and 3. You asked for both to be fixed first (447). Low at 6x is now level with
   round 10. Ride at once is 0.4 s behind round 10's at 4x, where it was 0.9: the click is now quicker than round
   10's, and the rest is Ride arriving later in the page. Release with what is left, or a round 12 first?
8. **Round 10's other open questions** (DECISIONS 430): the game covers, if the Full Launch asks for them; round 10's
   family-test list; and real devices. No round 11 decision answers them.

## The fifteen-minute route

On the release build: upload `dist/ghost-sled.zip` to the CrazyGames developer portal and open it in their QA tool, or
run `npm run build` and `npx vite preview` and open the address it prints in Chrome's device toolbar at 907x510, then
at 800x450 held sideways. Keep the sound on. A private window is a first visit. On the release build `?debug&m=N` picks
a mountain (0 Pinecrest, 1 Frostfang, 2 Ember, 5 the Old Run, 6 Gullhaven), `&tier=low` forces Low, and `&lamps`
stands the lamplit lines on any run. A test save (`?debug&save=mid-50`) loads only on the dev server (`npx vite`), not
on the release build. A run on Pinecrest takes about 2.5 minutes, so six runs do not fit in fifteen.

1. **Runs 1 to 3 as a new player (8 minutes): a private window, no switches, Ride, then Run Again twice.** Run 1 rides
   Pinecrest. Watch for steer, "Hold to crouch" and "Release to jump", then the lantern with "Gold lights fill it". The
   first lit cell says "Lantern lit / Each cell saves you". After two lit cells, the boost's tip shows under the
   lantern. Crash with a cell lit: "Your lantern saved you / It took the crash". Pass a ghost close once "Pass close
   for light" has shown: "Light from …" (before that tip its light fills the lantern unsaid). Run 1 rides through the
   First Drop, Mirror Lake and Old Town without asking anything of you. Run 2 starts with its first charm gate, and
   asks the First Drop's "Jump through the rings". Do you know what the lantern is for, what fills it and what E does?
   When your lantern saved you, did you notice? What is a combo for? Did a tip get in your way? Pause once and open How
   to Ride.
2. **The lamplit line (2 minutes): the same window, `?debug&lamps&m=0`, Ride.** In a real save the first line comes on
   run 6. Pinecrest has one line in each of its three stages, each through a gap. The card comes about 4 s before:
   "Lamplit line / Clean, no boost". Ride all five lamps without a bump or a boost. Did it feel like Ghost Sled's own?
   Fair? Fun to go for?
3. **A set piece on three mountains (3 minutes): the same window, `?debug&m=1`, then `&m=2`, then `&m=6`.** Frostfang
   has the Serac Gate in stage 1 and the Ice Cavern in stage 3. Ember has the Caldera Leap in stage 2 and Ash Market in
   stage 3. Gullhaven has the Lighthouse in stage 1 and the Sea Stacks in stage 3. Ride one set piece on each. Does each
   feel like its own moment? Does each one's win or loss sound like its own?
4. **A Daily, a Cup leg and a Long Night leg (about 3 minutes, with the dev server's start).** The Daily: on the title,
   open "Daily" (its door from run 3; it reads "Daily and Cup" from run 15), "Pick the Daily", then Ride. The Long
   Night: `?debug&night&legs=3&autoride` rides three legs at once. The Cup opens on run 15, and the release build has no
   switch for it (its `?debug` loads no save), so ride it on the dev server: run `npm run dev` and open
   `http://127.0.0.1:5173/?debug&save=mid-50` (the port is `vite.config.ts`'s; if 5173 is taken, Vite prints the one it
   used). The test save is 50 runs in and held in the page, so your own save is not touched. On the title open "Daily
   and Cup"; under "This Week’s Cup", "Pick the Cup" shows once the week's rivals are made, after the Daily's (the open
   room fills it in). Press it, let the travel veil pass, then Ride. The Cup's line already says "You won silver this
   week": the test save's medal moves to this week with its days. Did anything catch or stutter?
5. **Low (30 seconds), on the cheapest device you have:** Settings, Quality, Low, or `?debug&tier=low&m=6`
   (Gullhaven). Does it look made, and does it run smoothly?

## Where things are

- **The decisions:** DECISIONS 433 to 446. **The look and the voice:** ART.md 10 (the HUD, the lessons, the cards, the
  words), 13b (the lamplit line and the gift), 14 (the set pieces' own things and sounds) and 15 (every stage its own
  place).
- **Each lane's notes:** `notes/r11-*.md`: milestone 0 (`r11-teach0.md`, `r11-perf.md`, `r11-mech0.md`,
  `r11-course0.md`); wave A (`r11-teach1.md`, `r11-smooth1.md`, `r11-mech1.md`, `r11-course1.md`); wave B
  (`r11-first2.md`, `r11-perf2.md`, `r11-course2.md`); wave C (`r11-clear3.md`, `r11-smooth3.md`, `r11-clear4.md`,
  `r11-smooth4.md`, `r11-clear5.md`). The sheet is `notes/r11-sheet.md`. The briefs are in `notes/r11-briefs/`, the
  lane rules in `notes/r11-lanes.md`. qa's notes are `notes/r11-qa.md`, its raw output in `shots/r11/qa/`; the looks
  lane's are `notes/r11-looks.md` and `shots/r11/looks/`.
- **The new mechanic:** `src/sim/mech.ts` (the lines, `LINES_RUN`), its words in `src/ui/deck/mech.ts`. **The
  teaching:** `src/game/teach.ts`, `src/game/charmpool.ts` (run 1's charms), `src/ui/deck/howto.ts` (How to Ride).
  **Smooth:** `src/render/gputimer.ts`, `src/render/sprayclock.ts`, `src/workers/thumb.worker.ts`. **The stages:**
  `src/render/stagedress.ts`.
- **Captures** (git-ignored) under `shots/r11/`: each lane's folder, the main lane's merges in `shots/r11/main/`, and
  the sitting in `shots/r11/main/sit/`, the profiles after it in `shots/r11/main/trace/`.
- **New tools** in `scripts/playtest/`: `r11-sit.sh` (the quiet sitting), `r11-matrix.sh` with `r11-matrix.js` (the
  modes), `r11-main-trace.sh` with its `.js`, `.mjs` and `-win.mjs` (a first ride's and a Low run's CPU profile, read
  against the build's source maps), and each lane's `r11-*` probes and capture scripts.
