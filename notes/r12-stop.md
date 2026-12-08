# Round 12: the stop at the end of milestone 0

The brief is `prompts/round-12-say-less-feel-more.md`. Milestone 0 changed nothing a player sees. It measured,
prototyped and argued. Five lanes ran at once (DECISIONS 450):

- Q0: who speaks;
- F0: the feel lab and the feel build;
- R0: the run's arc;
- S0: the set pieces' odds;
- G0: where the GPU's time goes.

Each lane's notes are in its own worktree, `.claude\worktrees\r12-<lane>\notes\r12-<lane>.md` (branch `r12-<lane>`),
not in the main checkout. Each lane's claims were checked by fresh skeptics given only the files. Their corrections
are in `notes/r12-checks.md`, and the figures below are the corrected ones. Where a lane's own figure did not survive,
this page says so. Nothing is merged, pushed or published.

## The feel build and its route

**Start it** (from the F0 worktree, in a terminal of your own, PowerShell or Git Bash):

```powershell
cd "C:\Users\roger\OneDrive\Desktop\Ghost Sled\.claude\worktrees\r12-f0"
```

```powershell
npx vite --port 4930 --host 127.0.0.1 --strictPort
```

Wait for `Local: http://127.0.0.1:4930/`. The first page load can be slow; later ones are quick. Ctrl+C stops the
server. To ride by touch on a phone on the same Wi-Fi, start it with `--host 0.0.0.0` instead and open the laptop's
address on port 4930.

**The address:** `http://127.0.0.1:4930/?debug&save=mid-20&m=0&roll=7&feel=<switches>`

- `save=mid-20` is a test save, twenty runs in, with a Pinecrest best of 1:48. `m=0` is Pinecrest. `roll=7` makes
  every load the same plain run, with the same field and charm gates.
- `feel=` takes switch names, comma-separated, in any case. `feel=off` is today's handling, and
  `feel=airBoost,flatDrift,softCap,quickUp` is the lab's set.
- `sens` is not a `feel=` name. Add it after `feel=`, for example `feel=off&sens=1.5` (any value from 0.5 to 3).
  Without `feel=` in the address it does nothing.
- `feel=all` is not the lab's set: it adds quickKeys and the two switches the lab would drop.

**The route** is `.claude\worktrees\r12-f0\notes\r12-feel-route.md`: ten rides, each with its full URL. Ride 1 is
today, a whole run (2:30). Rides 2 to 8 each ride one switch alone to the first stage line (about a minute each);
ride 7 has one URL for keys and one for mouse or touch, and none for a stick. Ride 9 is the lab's set, a whole run,
with quickKeys added on keys. Ride 10 is the brief's drills (section 7) on the same URL, with two changes: the drifts
are on straights, because Pinecrest barely bends and Mirror Lake is ice, and the slow-start boost comes just after a
ward. That is about 15 minutes of riding, 18 to 20 with the URL changes. Reload for every ride. If time is short, skip
ride 8.

**What the lab says is worth your hands**, and only your hands pick:

| Switch | What it changes | The lab |
| --- | --- | --- |
| airBoost | a boost or a drift's speed arrives the moment it is earned, in the air too. Today a boost in the air pays only on the landing, about 1.3 s later, and is worth 0.12 s; with airBoost, 0.57 s | ride |
| flatDrift | a charged drift let go on the flat stays on the snow and pays at once, not 1 to 2.5 s later | ride |
| softCap | speed earned over the top speed eases off at 6 m/s a second instead of being cut | tune and ride |
| quickUp | no lying in the snow, a quicker stand and a harder push-off: a fall from cruise costs 2.6 s, today 5.2 | ride |
| quickKeys | a held key reaches full turn in 0.1 s, not 0.2 s. The sled answers 1 to 2 ticks sooner (a tick is 1/60 s) | ride, keys only |
| `sens` | how far the mouse or a drag travels for full turn | a settings line, not a handling change |
| jumpBuffer | a press just before a landing jumps when let go, so a quick tap on landing jumps | drop: the lab's middling pilot, which stomps every landing, jumped 23 times a run instead of 6 and spent 62% of the run in the air, not 29%. Its scripted hands never adapt, so your ride 6 is the real test |
| quietTuck | letting go of a long tuck does not hop | drop as a hold time: it cost the bot, which charges its jumps by holding and was never taught otherwise. A quiet tuck needs its own gesture |
| lowDrift | a drift let go makes a low hop, but its speed still waits for the landing | drop (flatDrift does it better). Off the route: `feel=lowDrift` |

**Know before you ride:**

- **Check the tag each ride**, bottom left, for example `feel: airBoost · save mid-20 · not kept`. A misspelt switch is
  dropped and missing from the tag. If it says `save held` instead of `save mid-20`, the test save did not load: fix
  the address and reload. On a narrow phone the tag's end is cut off.
- **Nothing you ride is kept.** Any page with `feel=`, `feel=off` included, holds the save in the page, so a best set
  there is gone on reload. With a handling switch on, a best also leaves no "you" ghost, and the challenge and reel
  buttons make no link. On `feel=off`, quickKeys or sens they still make one, and it replays truly. I checked the
  guard in a browser, including a mistyped save name, against a control that does write the save.
- **The ghosts ride today's handling**, so a switch that makes you quicker beats them more often. Judge the sled, not
  the race.
- **The gates on roll 7:** take right, left, right every ride (Paper Kite, Whirlwind, Owl's Breath). Bark Skin, in the
  middle of the first gate, lowers the top speed.
- **airBoost shows first through the First Drop** (about 620 m, 23 s in), boosting with a cell lit. At the first jump
  (about 300 m) half a cell or less is lit, so it rides as today.
- **flatDrift changes only a drift let go after it takes colour:** pale peach, then orange with sparks, then red at
  tier 3. Let go earlier and it hops as today. Drift on snow (0 to 300 m, or 1,100 to 1,450 m); Mirror Lake (1,750 to
  2,100 m) is ice.
- **softCap adds to a dash's own extra speed:** up to about 62 m/s in a dash, against 50 today. F0 counts that a
  likely flaw. If you keep softCap, milestone 2 takes the larger of the two (about 58 m/s) and may set the ease
  anywhere from 6 to 10 m/s a second, and you ride the merged build again before milestone 6 (F5). So judge the carry
  after a boost or a big landing, not a dash's top speed.
- **To test quickUp, fall where no cell is lit:** a pine at the run's edge, 170 to 300 m. A hit with a full cell is a
  ward, not a fall.
- **quickKeys and sens do nothing on a stick.**

No handling change goes into the game until you have ridden it and picked it. If you pick none, none goes in, and the
sim's window still opens for the rest (section 8 item 1).

## Section 8: my recommendation on each decision

Each item opens with my recommendation in bold and says whether it is the brief's default. The lanes' cases are in
their notes.

1. **Open the sim: yes, one window, whatever your ride picks.** The default, except that the window does not hang on
   a handling pick.
   - **Why it opens anyway.** Item 3's gate, item 7's part credit, S0's odds tunes, the allocation pass on `Course`
     (to cut its garbage) and round 11's sim list (points stop at the line, a save leaves the sled heading down the
     course, a grace after a save, the sim says what was jumped) all need it. Your ride decides only which handling
     goes in. quickKeys and sens change the input, not the sim, and need no record bit.
   - **What it fixes.** The two late payments, a drift's speed and a boost in the air, are the sim's. No render or
     sound change can move when speed arrives.
   - **What the lab measured.** The set keeps the clumsy pilot finishing 95% (97% today). The field's spread stays
     inside 10% on round 11's measure. Every pilot but the novice is 1.2 to 5.0% quicker on the mean (the novice 0.3%
     slower), and only the expert's gain is clear of the noise.
   - **What the set does not fix.** No switch makes a drift worth doing: a rider who drifts every corner still loses
     7.6 s a run (11.8 s today). The set takes the middling pilot's tuck from 1.0 s to 0.0 s, under the worth bar.
     airBoost alone drops the clumsy pilot to 91% finished, the largest drop of any switch. With quickUp on, the Quick
     Feet charm becomes a loss and needs a new job.
   - **Make the window once, for everything that changes the sim.** Then make the pools (the recorded ghost fields
     every race is drawn from) again once, after all of it. Before that, fix the bot's stuck air mode and teach it the
     Lighthouse's beam and the Sea Stacks (S0), behind the new bit, so the tests that pin the bot's rides on the first
     five mountains still hold. When the window closes, milestone 2 or 4, is still open: see "Milestone order" below.
   - **Bit 30 is not free as it stands.** A new ride must carry a mark saying which rules it was ridden under: the
     record's spare bit 30. `decodeRecord` rejects bits 30 and 31 today (`replay.ts`), so the decoder changes with the
     window. A round 11 build would then refuse a new record rather than replay it wrongly, which is the safe way
     round.
2. **Saved bests: the default (kept, marked as the old rules', until beaten).** On the mean the set makes a run from
   0.3% slower (the novice) to 5.0% quicker (the expert). That is small enough for an old best to stay a fair mark,
   and large enough that it must be marked. The odds tunes in the same window move finish times too, so judge the mark
   on the whole window when the pools are made. The bit is in the best's own record, so nothing migrates.
3. **The first charm gate: the default, with Pinecrest at 500 m for now. Settle 450 or 500 m at more seeds in
   milestone 1, and let the speaking order take the clash.**
   - **Where the gates go.** Run 1 keeps 110 m. From run 2, F0 finds the field spread on open snow 400 to 650 m in,
     before each mountain's first set piece: 500 m on Pinecrest, Frostfang, Ember and Sakura, 650 m on Lanternfall,
     about 450 m on Gullhaven. Four seeds hold up that range, not the exact metres.
   - **Why not 450 m now.** Q0 asked for 450 m on Pinecrest, so the take (the line naming the charm you rode through)
     is not said within 1.5 s of the First Drop's card. At 500 m the two clash on every run seen. 450 m clears it only
     at 34 m/s or slower, and the fastest run-2 approach seen was about 38 m/s, so the order must hold the card or the
     take either way. On spread, four seeds cannot tell the two places apart (a novice has about 2.5 riders within
     0.5 s at 450 m and 1.5 at 500 m, inside the noise). F0's gate lab at 16 seeds would.
   - **Readable three seconds out** means two things. The tags must appear by time, not by distance: today's 90 m is
     2.1 s at 43 m/s. And a tag must never be hushed. Today's one unread tag was hushed by the avalanche panel at
     800x450, not by a card.
   - **Still open: Gablefall's and the Old Run's first gates.** There is no open snow before their first set piece.
     F0 offers 110 m, where the field is bunched, or just past the set piece (about 780 and 870 m), which puts two
     gates within 250 m of the stage line's. That is a question of words and gates, so settle it in milestone 1 with
     Q0's order model run over both places.
4. **What points are for: not the default as written, and not "until Trials". Points come off the results' headline
   now; the style medal comes later.**
   - **Take points off the results' headline now**, as a line in Details. Every verdict reader judged by the points
     line, and it misled 20 of 30. Taking it away does not fix the verdict by itself: without a line that compares
     the run with the last, readers still score 0.
   - **R0 would also take** the running score under the time and the "Finish +N" callout out of the first fourteen
     runs. Blind critics called "Finish +17,120" a number with no context. The combo's own figure stays, since it
     fills the lantern.
   - **Bring the style medal later,** as a counter named on a run of its own. Run 11 already names three (the ladder,
     the streak and its spare day).
   - **Why not "until Trials".** That means much later than run 15. Trials open at Level 36, with the crown, or by a
     Trial link: about run 100 or never for most players.
   - **Still to do.** Nobody prototyped or read the medal, so it needs its readers before it is built. The score
     missions (score12k, score40k) need their run total somewhere a player sees.
5. **"Call your rival": the default (built, as the way a player picks the run's goal).**
   - **What exists.** The page is shown at Level 7 and read by no code. The promised-rider parts R0 would build on
     exist.
   - **What the build needs.** A pick that lasts "each run" needs a save field (`save.ts`) and a rule that the
     results' own promise does not overwrite it. R0's "about a day" costed a pick held in memory, so cost it again.
   - **Where the goal shows.** R0's goal card at 4 s does not fit the say-less counts. On run 1 it is a third worded
     thing beside a lesson. From run 2 the game holds the start's card until 1.5 s after the first gate, which with
     item 3's gate is 15 to 20 s in, past the goal bar's five seconds. So Ride's reason on the title must name the
     goal on every run: R0's readers knew it 10 of 10 where Ride named a rider, and 0 of 10 where it named only a
     mountain. In the run, the card takes its place in Q0's order after the first gate, never beside a lesson.
   - **A rule to change openly.** ART.md 10 says unlocks never show in a run, and "Frostfang opens" on the HUD would
     break it.
6. **The close finish: the default (a beat within 0.5 s of a ghost, off under reduced motion), with no change to the
   sim's rules, and tested on a real close finish before it ships.**
   - **The ghosts must slow with your sled.** After the line they are posed on the sim's tick, so a beat that slows
     only the picture would show the beaten rider passing your slowed sled. Two ways: ease the ghosts' pose clock
     after the line (`app.ts`), or slow the feed channel (the real time fed to the sim, which stays tick-exact), as
     today's stomp and drift stops do. ART.md 8 already bends the feed for those, but of the finish it says "the sim
     never slows", so the feed way changes that line openly; nobody steers after the line, so nothing is taken from
     the player. Pick the simpler in milestone 3.
   - **The results must wait.** They open on a fixed 3.0 s timer, and the beat plus the camera swing runs past it.
   - **How often.** About one run in five ends within 0.5 s of a ghost on a mountain already ridden. That is a model,
     not sim rides; first rides and the Daily were not modelled.
   - **Untested.** A critic shown ten finishes called all ten not close, rightly, but none was within 0.5 s, so only
     false alarms were measured. None of the 14 finishes captured was close; the nearest was 0.7 s.
7. **Part credit for set pieces: the default, in S0's form B, with a loss said as a result, not a count.**
   - **The rule, as coded.** For the counted verbs, one short at two thirds of the count or more pays half a lantern;
     two or more short, still at two thirds or more, a quarter; under two thirds, nothing; a full count that still
     loses, a quarter. Verbs held for a time or a distance, the surge and the flourish have thresholds of their own. A
     race, the split or a fall pays nothing.
   - **What it pays.** Allowing for lanterns already full, B lights about 0.08 to 0.17 of a lantern a ride, not S0's
     0.18.
   - **The words.** S0's loss lines run to 10 words and break the HUD's four-word rule. Say the result in four words
     or fewer, not the count: "One roof short", "Two gaps short" (S0's own words for these). The live count ("3 of 5
     roofs") is today's fault on Gablefall's three and the Sea Stacks, and ART.md 10 says a lost count piece never
     repeats its last count. Let the lantern show the share, and say "Lantern lit" only when one lit.
8. **Sharpness against frame rate at 1920x1080: the default (room first). No floor rises today.**
   - **Why no floor rises.** At 1920x1080 and 0.85 of full size, Medium's GPU p95 (the slowest frame in twenty) is
     27 to 33 ms over 600 to 1,200 m (27.3 ms on Pinecrest) and 19 to 21 ms later in the run, against a bar of
     17.5 ms. With the late draws it would still be 21 to 27 ms over 600 to 1,200 m. No win found brings full size
     within reach.
   - **First of the room: draw the far things late on every tier.** The dome, the far ranges, Gullhaven's sea, and the
     flanks after the snow. Paired, it saves about 3 ms on Medium at 1280x720 on average (2.1 to 4.1 ms on seven of
     eight mountains; Gablefall's saving is marginal), 3.9 to 4.9 ms at 1920x1080, and 3.9 to 7.3 ms on High.
     - It is free in code, since Low already draws this way.
     - It still needs the brief's blind pair, with a Gullhaven sea pair and High and Ultra A/Bs. "The same picture"
       rests only on the code so far.
   - **How to judge the bar.** Measure the late draws over whole runs at 0.85 before judging. Pin the scale for the
     room bar, and say what state the page is in: fresh, or a second run. G0 would judge the sharp bar on Pinecrest
     and Frostfang and only report the Old Run; I would keep the Old Run in unless you drop it.
   - **One question stays open:** whether High truly costs what Medium does at 1280x720. G0 measured High by switching
     a Medium page to High in place; pages loaded as High from the start read 2.7 to 6.1 ms dearer. A GPU profiler
     capture, or interleaved pages loaded as each tier, would settle it. Until then, leave the tier guess as it is.
9. **The report card: the default (behind `?fps` only).** Show the frame median and p95, not the mean and p90. The
   GPU's figures come from the frame query the scaler already runs. The GPU's name in a Settings line for every player
   would be a fingerprint nobody asked to show.
   - **Fix today's bug with it.** Once 300 frames are held, the `?fps` line sorts and rewrites every frame, not every
     15th.
   - **The GPU lines will be blank** where the timer-query extension is missing, which I expect of Safari and many
     phones (not checked).
10. **The people pass: the default (you and up to three others), with the set pieces' first tries before the release,
    on the tuned build.** A person's first try at a piece comes only once, so spend it on the pieces as they will ship.
    Three tries a piece can show only 0, 33, 67 or 100%: enough to catch a piece nobody or everybody wins, not to place
    one inside 35 to 75%. S0's two lab stand-ins do not bracket a person either. One is a scripted first-try pilot
    that knows each verb, meant as the best case; the other is the bot at middling skill. The bot beats the "best
    case" on five pieces.
11. **Carried from round 11.**
    - **EIGHT_FROM: not the default (the release week), but the week after it,** so a Trial already ridden in the
      release week keeps its mountain. Choose EIGHT_START with it: R0's example ('2026-W53' with EIGHT_START 5) puts
      every Old Run week of the eight's turn on a perfect-landings week, and `tests/trials.test.ts` fails in 16 of its
      37 windows. The week goes in as an argument through `trialFor` as well as `trialMountainId`, so the tests that
      pin the first five mountains hold.
    - **Safari:** the default (WebKit downloaded for a check at milestone 6). No lane touched it.

## What each lane found

### Q0: who speaks, and when

- **Today is far over every counted bar, by keys and by touch.**
  - Up to 8 things with words at once beyond the HUD's four, and more than two on screen in 26 to 61% of each run.
  - Up to 10 new things in 1.5 s. Between 68 and 166 a run arrive within 1.5 s of another. Q0 said 52 to 141, but its
    digest carried state across runs; corrected, today is worse.
  - The place steps up to 4 times in 0.84 s after a fall.
  - Five of six runs miss the place bar.
- **The cause is that nothing budgets across the speakers.** Five or six schedulers each manage their own spot on
  screen (the card slot, the callout line, the riders' tags, the speech chip, the gate tags, and the lessons'
  scheduler, HintCoach). They yield to each other pairwise, but none counts the whole screen.
- **The proposal is one speaking order:**
  - one scheduler for every speaker, grown out of HintCoach;
  - words in two spots only, the top and the low;
  - at most two things beyond the HUD's four;
  - one new thing in any 1.5 s;
  - your race position stepping only on a change held 1 s;
  - systems arriving run by run.
- **What the evidence for it shows.** It is promising, not yet proven.
  - The model meets the bars by construction: two slots and two time gates.
  - It counts a gate's row, a race pill with its line, and a lesson with its chip each as one thing. Counted as today
    was counted, it shows 3 to 4.
  - Two flaws flatter it. The combo tip is taken once per run, so no combo chip stands on runs 2 and 3. And the 1.5 s
    budget is first come, first served, so a 0.02 s tag flicker cost keys run 2 its first charm take.
  - It drops 62% of what today says. That includes pass lines, race results, the whole race to the pillars on one run,
    three charm takes and a mood reveal. Several places the order sends these facts do not exist yet.
  - Under it the place shown is out of date for 4 to 14% of a run, up to 4.6 s at a time.
  - Blind critics picked it in 3 of 6 pairs, then 6 of 6. The 6 of 6 is in-sample: the same six moments again, after a
    rule written from the first critic's reasons, so it is not a fresh test. Two of the six pairs also carried a
    redesigned gate row.
- **The charm gate reads 8 of 10 against a bar of 9.** That is really 4 of 5 approaches, mostly touch.
- **The sketch's gate row:** its look, a disc in the family's colour from three seconds out, carried with readers and
  critics. Its two words did not. "Draft light" was not understood, and "Falls forgiven" and "Free save" passed only on
  a lenient reading. Read strictly, the row scored 4 of 10, not 8.
- **Q0's asks for you:**
  - The order as specified. Mine: yes in design, but counted as today was it must still pass "two" ("Counted", under
    the brief's changes).
  - The gate row: the sketch's disc, colour and timing, with each arch's gain in today's gist words (at most four), and
    the callout line kept empty while a row stands. No reader has read it yet.
  - Arrivals: run 1 has no race pill, pass lines or riders' names until 20 s, and run 2 holds the same for its first
    6 s. Chatter, graveyards, markers, "1 km" and "Survived" come from run 3, in quiet moments only.
  - Still missing from the order: a step in place should say who passed, and a race card should bring its rider's tag.
    Judge milestone 1 on a fresh new-player critic.
  - Pinecrest's first gate at 450 m. Mine: item 3.

### F0: the feel lab and the feel build

- **The lab** rode seven pilots (four of its own and the game's bot at three skills) over all eight mountains, today
  and each candidate, with paired seeds, plus a drifter for the drift's candidates. Section 1B's late payments are real
  (item 1), and a boost at the cap already meets its bar, just.
- **Carving.** The courses hold the sled on the snow long enough on every mountain: even the bot spends half its snow
  time in stretches of 4.3 s or more. Nobody carves because a carve pays no speed and a hard bend costs some. No switch
  gives it a reason. F0 offers a cheap prototype: a carve held 1.1 s pays a small boost.
- **The feel build:** seven candidates and two input switches, each off by default and dev-server only. A player's
  release plays as round 11's, but four of its 103 files differ in content: the sim and its worker copy carry the
  inert candidates (about 1.9 kB each), the main file sets the two input settings at today's values (+112 B), and the
  replay passes an unused field on (+24 B). 23 more differ only in the hashed names of the files they import. None of
  the feel build's URL code is in it. The full suite passes (2,573 tests).
- **The checks sent F0 back once,** and all four were fixed:
  - its save guard failed open on a mistyped fixture;
  - a feel run's record could reach a "you" ghost or a link;
  - a Trial dropped the switches;
  - several summary figures did not reproduce.
- **What a browser saw.** I saw each switch and its tag, the same URL ride the same run twice, and the save guard hold,
  including a mistyped save name. The Trial fix and the no-ghost, no-link fix rest on the code and F0's tests; no
  browser rode them.
- **F0's asks for you:** the switch verdicts in the table above; item 1 yes, but closed if you pick none (mine: open
  whatever you pick); items 2 and 3, the defaults; softCap tuned between 6 and 10 m/s a second if you like the carry;
  the carve prototype, if you want carving tried.

### R0: a reason, a climax and a verdict

- **Section 1C is confirmed from the code.**
  - The run carries no goal from the press: the results' button computes one and drops it.
  - The title's grudge reason never fires.
  - Ride and the button name riders who cannot ride.
  - A Twelve duel can name a time slower than your best.
  - The race pill follows the nearest rider.
  - "Your best score here" shows on every first ride.
  - A Twelve fact can hide "A new best time".
  - Points do nothing by run 5.
- **Today's readers:**
  - the goal named in 30 of 50 readings over five runs, all on test saves: 10 of 10 on the three where Ride names a
    rider, 0 of 10 on the two where it names only a mountain. On real saves, runs 3 and 4 name no goal;
  - better or worse read right in 0 of 30 readings over three results screens, and what to try in 20 of 30. Today's
    screens show no last run, so the 0 was certain;
  - points' job named by 0 of 10.
- **The results confuse readers in other ways too:** "1 of 12" beside "12 of 12 ghosts beaten"; the mountain just
  ridden is never named; "New mountain · Frostfang" reads as the one just ridden; "Added to level 17" sits beside
  "Level 26"; and nothing says what gifts buy.
- **R0's prototypes** (a goal card, a finish line, a verdict "9.2 s slower than last time · 18.6 s to find in Mirror
  Lake") scored 30 of 30 with readers. Blind critics picked R0's start and finish in every pair, but those pairs also
  hid the points line. R0's results lost the first round (0 of 24 picks), then won 20 of 24 in rounds 3 and 4; the
  phone frames were desk stills, so that is really 10 of 12. Run 2, a slower run that opened a mountain, lost both
  times. Read them for what they show:
  - The prototypes print the answer on a still, with every word listed, so they show the lines are legible, not that
    the bars are met in play.
  - Today's verdict was read on other runs. On R0's own run 6, today's screen already says "A new best time, 12.5 s
    quicker".
  - The goal card's 4 s placement is one the game would not show.
- **"A best always pays more"** holds only for the run's own gifts line. Medals, missions and The Twelve still let a
  slower run out-pay a best.
- **R0's asks for you:**
  - Points: a quiet line until Trials, the style medal with Trials. Mine: item 4.
  - A best pays more: 50 gifts plus 5 a second gained, at most 100, with pass gifts capped at 40 a run. With three
    stage lines that is 70 against 80, not 75 against 85. Not ready: the cap breaks Haunted Hollow's "Each pass pays
    double gifts", the rewarded ad would double the bonus, and the economy was not worked out.
  - The verdict's words, the last run first: "7.3 s slower than last time · best 1:52.2", and on a best "A new best
    time, 12.5 s quicker".
  - A slower run that opens a mountain: R0 would still say "slower". Two of three critics, twice, preferred today's
    screen there. The other way, "Last time 2:13.7 · 18.6 s to find in Mirror Lake", has no readers yet.
  - Goal card words: "Beat 3 more ghosts / 15 of 18 · The Old Run opens" and "Race Suki Ember / Her time 1:49.8". Not
    measured.
  - "Call your rival", the close finish and EIGHT_FROM: as items 5, 6 and 11.

### S0: the set pieces' odds

- **Today:**
  - 9 of 24 set pieces are in the 35 to 75% band for the lab's first-try pilot, 7 for the bot at 0.45, and 4 on both,
    a fragile count (a resample gives 4 only 37% of the time);
  - the Lighthouse is 0 of 53 for the pool and the Serac Gate 50 of 50;
  - 20 of 24 say a result word;
  - a win has no camera or time response, though it has its objects, the rider's arms, the chip and a sting.
- **The proposals:**
  - lab-tested tunes put 10, 9 and 5 in the band. But they push the Lighthouse and the Sea Stacks to 75.8% on the
    first try, just out of it, and under the first tune two Frostfang pool records never finish;
  - part credit B;
  - a loss saying what it missed;
  - a win's beat by family. S0 called it render-only, but for the air verbs it lengthens the stomp's stop, which is on
    the feed channel and slows the world while the rider steers;
  - three proposals for the misread pieces.
- **The review's dead stretch on Gablefall was the bot**, stuck in its air mode after a tumble: about 7% of Gablefall
  rides, not 1.5%. Fix the bot before any pool is made again.
- **Gablefall's street.** A skilled rider drops to it about three times a ride and is back on the roofs in 6 to 7 s at
  the median; 9 to 11% of drops never get back up. The bot at 0.45 drops about twice a ride and takes about 15 s. The
  street can still go quiet for skilled riders.
- **The critic's ranking is not shown either way.** S0 read it as "not met" (a stomp ranked first), but a win beat a
  landing in 9 of 16 pairs, which is chance level. The case for giving wins a body rests on the code: a stomp has a
  camera kick and a held frame, and a win has neither.
- **S0's asks for you:**
  - Fair odds measured on people, with the two stand-ins as bounds. Mine: they do not bracket a person (item 10).
  - Its odds numbers into the sim behind the record bit. Look at Roof Run's roofs at 572 to 579 m, where 75 of the
    first try's 77 losses end. Teach the bot the Lighthouse's beam and the Sea Stacks before the pools are made again.
  - Part credit B in milestone 2. Mine: yes, with shorter words (item 7).
  - Remake the first five mountains' pools (`--five`) only on your word: it also remakes The Twelve, the slow riders
    and the stage medals.
  - Its proposals for the three misread pieces, built in milestone 4, each sorted again in motion first.

### G0: where the GPU's time goes

- **A per-pass and per-draw GPU probe**, dev-server only. The release is round 11's byte for byte, and the full suite
  passes (2,550 tests, run again by the main lane).
- **Where the time goes.** Medium at 1280x720 is about 17 ms of GPU on Pinecrest at full size, and the scene is 81% of
  it. In rank order: the snow, the sky dome, the trees and the far ranges. The next-largest single cost is the
  composite, one draw of 2.2 to 2.6 ms, which 1E did not name.
- **The one large win is drawing the far things late** (item 8). Everything else 1E named is under 0.4 ms, and most
  of it is inside the noise.
- **Medium against High is not settled** (item 8). MSAA (the GPU's edge smoothing) costs Medium from 0 to 2 ms.
- **Findings 1E did not have** are listed under "Where the review was wrong". The one that bears on every lane: a
  probe on a fresh profile rides the first visit's lighter snow all run, 1.4 ms cheaper than a returning player's.
- **1E's guess about Low was right:** a session that steps down to Low draws with no anti-aliasing, unlike every forced
  Low measured.
- **Not done:**
  - G0 sat no session, so the hitch bar and Ride at 4x have only round 11's figures.
  - G0's full-size High at 1920x1080 reads about half the frame rate DECISIONS 445 recorded, and nobody has
    reconciled the two.
- **G0's asks for you:**
  - The late draws first and whole. Mine: yes (item 8).
  - Judge the sharp bar over a whole run on Pinecrest and Frostfang, and only report the Old Run. Mine: keep the Old
    Run in.
  - The first visit's lighter snow for every visit saves 1.4 ms, but it changes the look: a blind pair, then your word.
  - Low as reached has no anti-aliasing. Cost an anti-aliased canvas on Medium and High first (G0's estimate is 0.3 to
    1 ms, not measured); if it costs over 0.3 ms, accept no anti-aliasing and judge Low as reached.
  - Retire `?gpu`, keep the probe dev-only, and have G3 build the five-run session probe for the hitch bar.

## Where the review was wrong

Every line a lane overturned or materially changed, by section of the brief. "Right, but missed" marks a line that
held where the miss matters. The lines confirmed are in each lane's notes.

- **1A, who speaks** (Q0)
  - "Nothing else that speaks has a scheduler", and each speaker "decides for itself": wrong. Five or six schedule
    themselves (the cards share one priority queue), wired pairwise. What is missing is a budget across them.
  - Run 2's place "went 6th to 3rd": wrong. It fell from 2nd to 6th in 1.5 s and climbed to 3rd: six steps in 4.1 s.
  - The lessons are "never over a card": loose. A tip can stand under a stage card, a note card, or a race card after
    its first 1.5 s.
- **1B, the ride in the hands** (F0)
  - "Half the run is in the air": right for the bot on five of eight mountains (41 to 49%), wrong on the Old Run (8%)
    and for the middling pilot (29%).
  - "Speed sits at the cap": right on Pinecrest and Frostfang, wrong on Lanternfall, Gullhaven and Gablefall. The
    best bot is 6.5% quicker than the middling one on Pinecrest, not 3 to 5%, inside the noise.
  - A boost at the cap is worth "0.2 s": it is 0.55 s, and the bar is met today, just (54%).
  - "A boost against a save": it missed the save. A held cell wards a hit, which is worth about 4 s at cruise and
    5.7 s at the cap. For the clumsy pilot, holding beats boosting.
  - A fall costs "three or four seconds": wrong. The lab's falls cost 2.5 s at the median and 13.5 s at the p90 (the
    worst in ten). A fall forced at a chosen moment costs 5.2 s from cruise and 6.9 s at the cap; a ward 1.1 to
    1.2 s. The review's timer started about 0.7 s after the hit.
  - "Nothing holds a jump pressed just before landing": mostly wrong. A press held about 0.2 s (11 ticks) or more
    through the landing already jumps. Only the stomp's quick tap does not, and making it jump is jumpBuffer's harm.
  - The finish has "no slow motion": wrong. Every finish already slows the picture to 0.38 for about a second and
    swings the lens round. What is missing is a beat for a close one. (F0, R0)
  - Missed: a ward's slow motion is on the feed channel, so the whole world slows while the rider steers.
- **1C, a reason and a verdict** (R0)
  - "Thirteen systems of progress", which `reached.ts` "names one a run": wrong. There are about twenty, and it names
    three at run 11 and three at run 15. The review also missed that a Twelve fact hides "A new best time", and that
    Ride can name riders who do not ride. Its other lines held.
- **1D, the set pieces** (S0)
  - Line 3, Gablefall "lost every time" by the middling bot: wrong. The bot at 0.45 wins one or two in 58% of its
    rides.
  - Line 10, Gablefall's dead stretch: the bot, stuck in its air mode after a tumble, not the street. The street can
    still go quiet for skilled riders.
  - Line 1, right, but missed: the pool's 0 of 53 at the Lighthouse measures the bot. The lab's knowing pilots win it
    95 to 100% of the time, and a first try 57%.
  - Line 5, right, but missed: the counted verbs already pay as they go (a ring charges about an eighth of a lantern),
    and 10 to 18% of the bot's wins light nothing because the lantern is full, while "Lantern lit" still shows.
- **1E, frames to spare** (G0, as checked)
  - "Medium's scene costs more than High's": not settled either way. Medium reads dearer in Medium pages switched to
    High in place; pages loaded as High read 2.7 to 6.1 ms dearer than Medium.
  - Bloom as a cost: wrong. It is seven or nine passes into RGBA16F, but from half size down: about two thirds of a
    frame's pixels, and 0.2 ms at 1280x720.
  - The shadow map every other frame as a win: wrong. It saves nothing measurable (0.2 ± 0.3 ms).
  - "High's after pass walks the scene again": true as code, but it costs 0.4 ms of main thread either way.
  - The late draws' "16%": larger today, about 22% of Medium's scene (14.5 to 35.7% across the eight).
  - Missed: `?gpu` has been broken since round 11; the composite is the next-largest cost; 60 fps at 1280x720 is also
    held by going soft (Medium sits at 0.85 nine frames in ten on four of eight mountains, and the Old Run still drops
    to 51.5 fps); and the lanes' fresh-profile probes ride a lighter snow, 1.4 ms cheaper than a returning player's.

## Today's figure for every bar (section 2)

| Bar | Today (round 11 as built) | Source |
| --- | --- | --- |
| **Say less** | | |
| Counted: at most two with words beyond the HUD's four | 8 at most; over two in 26 to 61% of each run | Q0 (count, checked) |
| Counted: at most one new in 1.5 s | 10 at most; 68 to 166 a run within 1.5 s of another | Q0 (corrected) |
| Counted: the place at most once in 2 s | 4 in 0.84 s at worst; 5 of 6 runs miss | Q0 |
| The charm gate reads (9 of 10) | 8 of 10 (4 of 5 approaches, mostly touch) | Q0 |
| The new-player critic (at least 8) | 6.5 (round 11's qa, DECISIONS 444; not read again) | qa |
| The sheet (9 of 10, keys and touch) | keys 9, touch 8.5 | qa |
| Blind HUD pairs (round 12 in 2 of 3) | no round 12 HUD yet; the order's prototype 3 of 6, then 6 of 6 in-sample | Q0 |
| Nothing lost | not met by the order as modelled; several destinations not built | Q0 (checked) |
| **Feel more** | | |
| The owner's hands choose | at the stop: the feel build above | F0 |
| Worth: every verb at least 0.3 s | not met. On the middling pilot's means the boost (11.4 s), the draft (6.5), the perfect landing (4.6) and the pop (2.6, interval 1.4 to 3.6) clear it; the tuck reads 1.7, but its interval reaches zero. The drift: a rider who drifts every corner loses 11.8 s a run. The carve pays style, not speed (0.4 s, interval -0.1 to 0.9). The wall ride is too rare to count | F0 |
| Worth: a boost at the cap at least half its worth at cruise | met, just: 54% (48 to 59%) | F0 |
| Paid on the tick (within 6 ticks) | a drift: no (1 to 2.5 s); a boost: on the snow yes, in the air no (77 ticks) | F0 |
| Room above cruise: the mid pilot at the cap at most a quarter of a run | met: cut on 3% of riding ticks | F0 |
| Room above cruise: the best 8% quicker than the mid on Pinecrest | not met, and not measurable at four seeds (6.5%, inside the noise) | F0 |
| Still kind: the clumsy pilot's finish rate | 97% today (the set 95%) | F0 |
| Still kind: the field's spread | today's figure not taken on round 11's measure, but on it every candidate and the set stay within 10% of today. F0's own measure reads 24.4%, with a standard error (about 3 points) wider than the band | F0, main lane |
| Rewards have a body | none of their own: a cell lit, a lamplit line lit and a set piece won have no camera or time response; a close finish gets only the ease and swing every finish gets. The critic's ranking: not shown either way (9 of 16, chance level) | F0, S0, R0 |
| **A reason, a climax and a verdict** | | |
| The goal is known (9 of 10) | 30 of 50: 10 of 10 where Ride names a rider, 0 of 10 where it names a mountain (all on test saves) | R0 |
| The finish: a beat within 0.5 s; a critic names the close ones | no beat of its own. A critic shown ten finishes called all ten not close, rightly, but none was within 0.5 s, so only false alarms were measured | R0 |
| The verdict (9 of 10) | better or worse 0 of 30 (today's screens show no last run, so 0 was certain); what to try 20 of 30 | R0 |
| A personal best always pays more | no: qa's slower run 2 paid 245 against 122, mostly in stage medals a first ride cannot earn | R0 |
| Points have a job by run 5 | 0 of 10 readers name one | R0 |
| **Set pieces as the peaks** | | |
| Fair odds: each of 24 in 35 to 75% on a first try | 4 of 24 on both stand-ins (fragile); 9 for the first-try pilot, 7 for the bot at 0.45; people needed | S0 |
| None at 0 or 100% for the pool | 2 (the Lighthouse 0 of 53, the Serac Gate 50 of 50) | S0 |
| Part credit: a near miss pays and says so | no result pay; 20 of 24 say a result word | S0 |
| Read apart: the verbs at 90% in motion | 88.9% (round 11's looks, DECISIONS 445) | looks |
| **Frames to spare** | | |
| Room at 1280x720: 13.5 ms or less on all eight | 1 of 8 at full size (Gablefall); 4 of 8 at the scaler's own pick, 3 of them only by going soft (from the page summaries) | G0 |
| Sharp at 1920x1080: p95 17.5 ms at 0.85 or more | short: Medium at 0.85 reads a GPU p95 of 27 to 33 ms over 600 to 1,200 m and 19 to 21 later; 47 to 54 fps | G0 |
| No hitch in a session | not sat; round 11's figures on today's bytes: the results' first half second 100 to 217 ms, a switch's title 83 to 217 | G0, round 11 |
| Garbage: 8 MB a second warmed | 13.6 MiB/s on a first run; 13.2 at 30 s into it, which is not round 11's run-5 "warmed" (13.4) | G0 |
| Low at 6x on the Low a player reaches | a 30 fps median on all eight, a p95 under 45 ms on none (a busy machine; the reached and forced Lows not told apart) | G0 |
| Ride at 4x within 2.5 s | not taken; 3.09 and 3.03 s (DECISIONS 447) | round 11 |
| The look holds | n/a until a change | |

## What I would change in the brief

- **Sections 1A to 1E:** correct the lines listed under "Where the review was wrong".
- **Section 2, "Counted":**
  - Write in the readings it is judged by: a gate's row is one thing; words changing in place are not new; your own
    fall or save is exempt from the 1.5 s rule. Each reading loosens the bar, so name them before the order is built,
    not after.
  - Q0's fourth reading should not go in: neither a pill with its line nor a lesson with its chip counts as one. It is
    how the order's model reaches "two". Counted as today was counted, the order shows 3 to 4, so it must change
    before it can pass.
- **Section 2, "The charm gate reads":** add "every arch's words stand in all three frames". Show readers frames timed
  as a rider sees them, by keys and by touch evenly.
- **Section 2, "Room above cruise":** drop "the best 8% quicker than the mid" or hold it at sixteen seeds. At four
  seeds it swings from -4% to 27%.
- **Section 2, "Still kind":** name round 11's measure for the spread, the p90 over the p10 of the bots' and the raced
  pilots' times per mountain.
- **Section 2, the worth bar:** name the verbs it holds. The carve fails by design, not for want of a pilot: it pays
  style and no speed. Give it a pay (F0's prototype) or drop it from the bar. The wall ride is too rare to count.
- **Section 2, "Fair odds":** the lab cannot give a middling pilot's first try, and three people cannot give a rate.
  Report the two stand-ins side by side, not as bounds, and use the people to catch pieces at 0 or 100%. Measure "none
  at 0 or 100% for the pool" on pools made again after the bot's air-mode fix; today's pools measure the bot.
- **Section 2, "The verdict":** say "against the last run, and the best when it moved". The bar asks about the last
  run and the brief's line says the best. R0's readers needed both, the last first. The save must then keep each
  mountain's last time: `save.recent` holds only the five latest runs overall.
- **Section 2, "A best always pays more":** say which figure. The run's own gifts line can be made to; the results'
  total cannot without touching medals.
- **Section 1D line 10:** keep the street on the list, but put the bot's air-mode fix in milestone 2, before the pools.
- **jumpBuffer:** today a press held through a landing already jumps. Unless your ride 6 says otherwise, strike the
  brief's buffer, or write it as today's rule: the stomp's quick tap never jumps.
- **quietTuck** needs a second gesture, not a tune.
- **Section 8 item 4's alternative, "until Trials",** means about run 100. Either say "until run 11" or drop it.
- **Section 2, "Room at 1280x720":** say "with the scale pinned at 1", and name the page's state, fresh or a second
  run. Today the scaler's pick hides the bar: three of the four "met" are at 0.85.
- **Section 1E, 1920x1080 at full size:** reconcile G0's pages (High 40 to 48 ms) with DECISIONS 445's (21 to 26 ms)
  before the sharp bar is judged.
- **Milestone order:** the odds tunes (milestone 4) change the sim. Either they land in milestone 2's window, or the
  pools are made once, after milestone 4.

## What the machine allowed

- **Waits.** Other projects' Playwright browsers ran through the night: a fake-camera soak from about 02:04 to 03:15,
  with a second from 02:41, then read-repeat and tour at 03:58. Browser takes waited behind them and behind each other
  for over two hours (F0 from 01:53 to 04:11, G0 from 01:59 to 04:21). G0's heavy take timed out three times.
- **Timed figures are marked with what else ran** (DECISIONS 451). G0's GPU figures are timer queries: the CPU's load
  moves them little, but another browser on the GPU does, and between pages they spread by about 2 ms on Medium and
  5 ms on High. Its frame rates at 6x moved a great deal, and they need milestone 6's quiet sitting. The hitch bar and
  Ride at 4x were not sat.
- **The machine rule was broken three times, once for about 14 minutes.**
  - 00:47, a slot race: F0's lab sweeps held the heavy slot from 00:47 to 01:09 while R0's walk held a browser from
    00:47 to 01:01.
  - 04:21:11, a slot race: about 30 s of tsc and vitest ran beside Q0's browser before G0 noticed and stopped them.
  - S0 ran a 43 s sim-only sweep outside the heavy slot while Q0 held a browser.
  - A third slot race, at 04:52:45 against F0's browser take, did no harm: G0 gave the heavy slot back within 3 s.
    DECISIONS 452 named two races and only the 30 s; DECISIONS 453 corrects it with the 14 minutes and the third.
  - I fixed the slot (DECISIONS 452: one lock shared by both takes) and proved the fix on a throwaway folder: 12 of 12
    races both taken before, 0 of 12 after.
- **No blue screen** this session: no crash or unexpected-shutdown event (41, 1001, 6008) in the system log.

## What happens next

Nothing past milestone 0 starts without your word. Nothing is merged, pushed or published. The lanes' branches stay
as they are: `r12-q0`, `r12-f0`, `r12-r0`, `r12-s0`, `r12-g0`. When they are merged, R0's and Q0's
`prototypes/r12/r12.css`, `stage.html` and `stage.ts` will collide.
