# Round 11, the mech0 lane: three candidate mechanics, measured (milestone 0, N0)

Working notes, written as the lane goes. The brief is `notes/r11-briefs/mech0.md`; the rules `notes/r11-lanes.md`.

Status: done for milestone 0. The prototype is committed behind its flag (off everywhere the game builds a Sim), the lab
has ridden all three candidates and the combo's payoff on all eight mountains, a fresh critic has judged the
storyboards blind (two of them, agreeing), and the sim opening's costs are listed. The recommendation is section 7.1:
the lamplit line as the one mechanic and the ghosts' gift as the small one, not the moths.

## 0. What I found before designing

- **The steal already exists.** Round 8 built "a ghost's offering" in a small form: pass a ghost within 0.6 m, both
  riding and you clean, and a wisp is taken (a third of a lantern, 300 points), once a ghost and twice a run
  (`src/sim/rivals.ts`, `LogEvent.Steal`, `Sim.stealWisp`). The HUD says "Light stolen". So the brief's second candidate
  is not new: done as written it would be two systems with one job. Here it is designed as the steal's replacement.
- **The field is already played differently.** The pacer (`src/game/pacer.ts`, `ghosts.ts` warps) retimes a ghost that
  "reads" you on a first run, and slow riders play under rate 1. So "the recording played differently" is not new to
  the game either. That matters for decision 4 (section 7).
- **Risk lines already exist as lights.** A great light squeezed between two trunks, the fork's ice line, a line that
  tempts you off the safe one (`course.ts placeLights`). They pay a spark or a great light each. A lamplit line that
  pays a whole lantern, all or nothing, is new; a line of lights is not.
- **The input byte is full.** Bits 0 to 3 steer, 4 the crouch, 5 the draft, 6 the spirit key; bit 7 marks a log token.
  A held power with a key of its own would need a token (as a revive or a showdown is). So every candidate here works
  with the keys a player already has: steer, crouch, E.
- **A run record has room for the flag.** `replay.ts` packs the charm pool, the gates, the carry and the first run into a
  u32; bits 28 to 31 are free. That is what makes the sim opening cheaper than the brief assumed (section 6).

## 1. The three candidates

All three act on you and the course. None touches a ghost: a ghost is a recording, and every candidate leaves its
playback exactly as recorded. All three are deterministic: the same course seed, run roll, tick and riding give the
same outcome, so a replay replays and a Daily is the same rule for everyone.

### A. Snow moths (the brief's spirit pickups, made a moth to the lantern's light)

- **What it is.** Pale moths of light that come to the lantern, as moths do. Two rows a stage cross the run, three moths
  a row (one on the safe line, one 3.6 m either side where the snow is open). Ride into one and it gives a short power.
  One moth a row: the row is spent once you take one.
- **The three powers** (each lasts seconds and goes; a new moth replaces a power still running):
  - **Gust:** the wind at your back. +5 m/s over a third of a second, the air's drag cut to 0.6 for 2.5 s, up to 3 m/s
    over the cap. The sled stays solid: a gust is speed you must steer, where a boost is speed you ride through things
    with.
  - **Cloak:** for 10 s, the next hit that would floor you is a stumble instead (speed x0.9, the combo banked, a moment
    as a spirit to get clear), and your lantern is not spent. Then it is gone.
  - **Lure:** for 6 s, every spirit light within 6 m flies to you.
- **The roll.** Which power a moth gives is a hash of the course seed, the run's roll seed, the row and the lane, read
  through weights for where you stand: front 20/30/50 (gust, cloak, lure), middle 35/35/30, back 50/35/15. Where you
  stand is the run's own riding, not the field: at the back with a fall in the last 15 s or under 0.9 of the mountain's
  cruise since the gate (its first 3 s, the push off, left out); in front at 1.25 or over; the middle between. Measured
  at the moths the lab's pilots took, the pace's median is 1.34 for the mid pilot, 1.35 for the expert, 1.16 for the
  novice and 0.50 for the clumsy pilot: so at 1.1 the novice read "in front" three times in four. The first two
  sweeps ran at 1.1; a third at 1.25 (section 3.2) puts the novice in the middle, and `MECH_TUNE` now holds 1.25.
  - *Why not the place in the field.* The field differs from player to player (field.ts lays it round your own runs;
    your best, a grudge and a friend's link ride on top even on a Daily). A roll by place would give two equal riders on
    one Daily different powers because their histories differ. The run's own pace gives everyone the same rule, needs
    no token in the record, and still helps the rider who is struggling. A Daily and a Cup share the roll seed, so the
    same moth from the same standing is the same power for every player.
- **With the rest.** The lantern is still the only thing E spends; a moth needs no key. The gust borrows the boost's
  speed but not its spirit; the cloak borrows the ward's job for a few seconds and saves the lantern doing it (it acts
  before the ward, and before Guardian Wisp; Comet's Tail riders, who never ward, get a real ward from it); the lure
  feeds the lantern as lights do. A moth is not a style move: it pays no points and no link. A power never stacks.
- **Ghosts.** Untouched. Pool riders take moths once the bot is given the lab's hands (section 6).
- **Look.** A moth is a white-gold body with four pale wings edged in marigold (the lantern's colour, "a good thing you
  take"), its light warm on the snow under it, fluttering in a small figure of eight 1.1 m up. Told from a spirit light
  by its wings and its flutter, at speed by the row of three. Taken, it bursts and streaks to the lantern.
- **Sound.** A paper-wing flutter that grows as you close; a bright chime as you take one; then the power's own note (a
  rising whoosh, a muffled bell, a glassy shimmer).
- **HUD.** No fifth thing: while a power runs, a small disc stands at the lantern's left edge with its glyph and a ring
  that runs down; it goes when the power ends. One callout line names it ("Gust", "Cloak", "Lure").
- **Words.** The tip: "Ride into a moth". Callouts: "Gust", "Cloak", "Lure". The sheet: "Gust: a burst of speed".
  "Cloak: your next crash is a stumble". "Lure: lights come to you".
- **Taught.** By T3's tip, the first time a row stands on the run (3 s before it, on its straight), once a save. The
  callout says what the moth gave the first time each power comes.

### B. The ghosts' gift (the steal, widened and paid once a ghost)

- **What it is.** Pass a ghost close while you ride clean and it gives you a light: within 1.5 m across the run
  (centre to centre, about a sled and a half; the steal asks 0.6), both riding. 15 lantern units (a sixth of a
  lantern) and 150 points, once a ghost, up to 8 a run. Being passed gives nothing.
- **It replaces the steal.** One job, one system: the steal's 0.6 m, twice a run, a third of a lantern becomes this. The
  same token carries it (`LogEvent.Steal`), decided outside the sim from where both riders were, as now.
- **With the rest.** Lantern fill only, from racing near the field: it pays the rider who rides with the ghosts rather
  than away from them, beside the slipstream's slingshot and the showdown. A gift is a style move (a link).
- **Ghosts.** Nothing is taken. The ghost rides on as recorded.
- **Balance.** It depends on the field you meet. A Daily and a Cup share their field, but your best and a grudge ride
  on top of it, so two players' gifts can differ by one or two a run. The cap holds it.
- **Look and sound.** A small mint light at the ghost's hand as you close; as you pass it leaves the ghost and arcs to
  you, turning marigold as it reaches you (mint is the ghosts', marigold what you take), then flies to the lantern. Two
  soft notes from the ghost's side, panned with it.
- **HUD.** Nothing new: the light to the lantern, and the callout line "Gift from {name}".
- **Words.** The tip: "Pass ghosts close". Callout: "Gift from {name}" (the deck's "Light stolen" retires).
- **Taught.** The first time a riding ghost comes within 3 m of you.

### C. The lamplit line (a risk line that lights a whole lantern)

- **What it is.** Once a stage, five small lamps hang 1 m over the snow in a line off the safe line, 8 m apart, through
  the tightest gap near the line: the window and offset (1.5 to 8.5 m off, either side) whose path passes most hard
  things within 0.5 to 2 m with nothing nearer. Take all five in order, clean (no bump, no scrape, no fall, no ward, no
  boost on the way), and a whole lantern lights at once with 600 points. Miss a lamp or touch anything and the rest go
  dark. A lamp alone pays nothing.
- **Where it cannot stand.** On the three newer mountains the hard things stand few and far from the line outside their
  set pieces. A stage with no gap to thread hangs its line along the bank's edge (where a scrape puts it out): Gullhaven
  has three edge lines, the Old Run one, Gablefall none (its set pieces leave no room). Frostfang and Lanternfall have
  one edge line each.
- **With the rest.** A spirit lights no lamp: a boost breaks the line, so the line asks you to keep your lantern for a
  moment, which teaches what the lantern is for. A ward is a touch: the line goes dark. The near misses on the way build
  the combo as they always did. Bark Skin keeps a bumped combo, not the line.
- **Ghosts.** Untouched.
- **Balance.** Placed by the course, the same for every player; skill decides it.
- **Look and sound.** Small paper lamps, marigold body, dark cap and foot, dim until taken; each lights with a step up a
  five-note scale; the fifth resolves into a chord and the lantern's lit sting. Out: the rest snuff with a soft hiss.
- **HUD.** The set pieces' card ("Lamplit line", "Take all five") and chip ("3 of 5"): the card and chip the HUD
  already has, used only between set pieces.
- **Words.** Card "Lamplit line", "Take all five"; chip "3 of 5"; callout "Lantern lit".
- **Taught.** By its card, the first time; T3's tip "Thread the lamps" if a first line is missed.

### Also measured: a banked combo pays a part of a lantern (section 8 item 5)

Not a candidate: the owner's question, measured in the same lab. Every combo banked (at its end, by a bump or by a ward)
lights `comboPays` lantern units for every 100 points banked, raw (the same for every sled), up to 50 (half a lantern).
Two strengths: 0.5 and 1 unit a hundred points.

## 2. The prototype (what it touched)

- `src/sim/mech.ts` (new): the candidates' placements (moth rows, lamplit lines) from a stream of their own
  (`hash32(seed, 0x6d0cb11e, ...)`), the roll, the tuning, the run's state (`MechState`) and the gift's watch
  (`GiftWatch`, the steal's watch widened). Pure: no DOM, render or audio.
- `src/sim/sim.ts`: `SimConfig.mech` (optional; absent everywhere the game builds a Sim); `Sim.mx` set in the
  constructor's body (null without the flag); one new event type (`'mech'`); and these hooks, each behind
  `this.mx !== null`, with no new arithmetic and no new draw on the flag-off path:
  - `step`: the candidate's tick after `pickups`; a timer-banked combo's pay.
  - `groundStep`: the gust's drag, after the dash's.
  - `capSpeed`: the gust's allowance over the cap, between the dash's and the ease.
  - `wipeout`: the cloak's stumble, after the get-up's grace and before the ward.
  - `bumpCombo` and the ward: a banked combo's pay.
  - New methods: `gift`, `mechStep`, `standing`, `mothStep`, `lureStep`, `cloakHit`, `riskStep`, `comboPaid`.
- `tests/r11mech.test.ts` (new): a config naming nothing rides exactly as no config; each candidate rides the same twice
  and changes the ride (the lamplit line only when a lamp is taken); placements are pure in the course and leave its
  digest as it was; every mountain stands at least three rows; the roll is the same for the same inputs and the back
  draws more gusts; a ghost gives once, close, to a clean rider.
- `tests/five.test.ts` green with the flag off (19 of 19; run after each sim edit). The full suite caught one thing:
  `tests/purity.test.ts` forbids `Math.hypot` in the sim (not the same to the bit on every engine); the placements now
  use `Math.sqrt`, and every mountain's moths and lines came out exactly as before.
- The full suite at the lane's last commit: 133 files, 2,356 tests, all green (`--maxWorkers=3`, the heavy slot); `tsc`
  clean.
- Nothing outside `src/sim/` changes: no game, render, audio or UI file. A release built from this branch differs from
  `round-11` only by `mech.ts` and the dead branches in `sim.ts` (a few kilobytes in the sim's chunk; nothing runs). No
  release was built in the lane: the claim rests on the diff (`git diff 9936d40 -- src` touches `sim.ts` and adds
  `mech.ts`, nothing else) and on no game file passing `mech`.
- Also new, outside the game: `prototypes/r11/mech/` (the storyboards and four round 10 frames as their backdrops) and
  `notes/r11-mech0.md`.
- The lab: `scripts/r11/` (`mechlib.ts` the harness, `mech-lab.ts` the sweep, `mech-tables.ts` the tables,
  `mech-daily.ts` the Dailies, `mech-cost.ts` the cost a tick, `mech-pooltime.ts` the pools, `mech-probe.ts`
  the placements). Raw output under the main checkout's `shots/r11/mech0/`.

## 3. The lab (all eight mountains, against round 10)

How it was ridden (`scripts/r11/mech-lab.ts`, `mechlib.ts`; full tables in `shots/r11/mech0/lab-tables.md`, raw JSON in
`shots/r11/mech0/lab/`):

- The lab's own pilots (`labpilots.ts`, untouched): expert and mid (the trickster), novice, clumsy. Eight seeds a pilot
  a mountain, the clumsy pilot 24: 64 rides a pilot a variant, 192 for the clumsy pilot, 2,432 raced rides and 304 bot
  runs over two sweeps.
- **Raced, not alone**: each pilot against eight riders of its mountain's bundled pool laid round its own time (as
  field.ts lays a field), the records replayed as recorded (no pacer warps), with the live game's field rules: the
  slipstream bit, showdowns, and round 10's steals (or, for the gifts, the gift in the steal's place).
- Hands: the mid and expert pilots take a moth row's nearest lane and every lamplit line; the novice every row and one
  line in two; the clumsy pilot aims at nothing (it takes a moth only when one is on its way). Riding a line, a pilot
  holds its lantern. The bot rides with the same hands over its steer.
- Paired: every figure of change is the same pilot, seed and mountain against round 10's rules.
- **The noise floor.** A placebo variant lights one lantern unit for each banked combo: nothing a rider would feel. It
  moves the pilots' spread by 3%, a novice's mean time by up to 2 s and the mid pilot's place in 23% of races. A figure
  inside those is not a finding.

### 3.1 The bars, summed over the eight

| variant | clumsy finish | bots p90/p10 | pilots p90/p10 | mid change s (median / mean) | novice change s (median / mean) | mid uses it every run | mid place moved | clean beats sloppy |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| round 10 (off) | 98% | 1.188 | 1.298 | | | | | |
| moths | 98% | 1.184 | 1.288 | -0.55 / -1.55 | -2.27 / -2.70 | 100% (4.0 a run) | 80% | 8 of 8 |
| lamplit line | 98% | 1.170 | 1.274 | 0.00 / +0.25 | 0.00 / -2.10 | 73% (1.4 lit a run) | 50% | 8 of 8 |
| gifts | 97% | | 1.285 | 0.00 / +0.92 | -1.29 / -1.40 | 100% (4.1 a run) | 55% | 8 of 8 |
| combo pays 0.5 | 98% | | 1.297 | -0.52 / -1.96 | -1.56 / -0.78 | 100% | 56% | 8 of 8 |
| combo pays 1 | 100% | 1.199 | 1.285 | -1.20 / -2.64 | -3.07 / -2.40 | 100% | 53% | 8 of 8 |
| placebo | 98% | | 1.257 | 0.00 / +0.51 | -0.06 / -1.90 | | 23% | 8 of 8 |

Read against section 2's bars:

- **The clumsy pilot's finish rate within 10% of round 10's**: every candidate (97 to 100% against 98%).
- **The field's spread within 10%**: every candidate, by both measures (the bot across nine skills alone, and the
  expert, mid and novice pilots raced together): the largest move is the lamplit line's 2% tighter, inside the noise.
- **A clean rider without it beats a sloppy rider with it**: on all eight mountains for every candidate (the mid pilot
  with the mechanic on and its hands off it, against the novice going for it: 63 of 64 paired seeds for the moths, 62
  of 64 for the line).
- **The mid pilot uses it every run**: the moths and the gifts in every run; the lamplit line in 73% (none stands on
  Gablefall, and on the Old Run and Gullhaven they are edge lines the mid pilot mostly misses).
- **It changes a race's order**: the moths move the mid pilot's place in its field of nine in 80% of races against the
  placebo's 23%, a mean of half a place up; the other candidates about 50%, near no net change.

### 3.2 What each gave (the mid pilot unless named)

- **Moths.** 5.3 rows a run (3 to 6 by mountain), 4.0 taken. The roll put the mid pilot in front at 3.9 of its 4 moths
  (the novice 2.6 front, 0.7 middle, 0.2 back; the clumsy pilot back at 1.1 of its 1.2), so the mid pilot drew mostly
  lures: 2.0 lures a run (25 lights, 162 lantern units, a lantern and a half), 0.9 gusts, 1.1 cloaks (0.02 saves: the
  mid pilot hardly falls). The clumsy pilot takes a moth in 72% of runs without aiming and gets gusts and cloaks (0.07
  saves a run). **A third sweep with the front at 1.25** (the novice's pace at the moths has a median of 1.16, the mid
  and expert pilots' 1.34): the novice now reads middle at 2.9 of its 3.7 moths and draws more gusts and cloaks (1.0 and
  1.4 a run, against 0.8 and 1.1); its time change goes from -2.3 to -2.7 s (median), the mid pilot's from -0.6 to
  -0.7, the expert's stays -1.2; spreads 1.186 (bots) and 1.276 (pilots); the clumsy pilot as before. Recommended:
  1.25. Times: about a second quicker for the mid pilot, two and a half for the novice. **One fault found**: on
  Gullhaven (+7.3 s) and Gablefall (+2.2 s) the mid pilot is slower going for moths, because the rows stand on the safe
  line and those mountains' racing line is elsewhere (over a gully, along the roofs). Ignoring the moths it rides as
  before. Milestone 3 lays the rows on the mountain's own line (`course.lineFor` for a mid rider) where it has one.
- **The lamplit line.** 2.1 lines a run (three on the five; none on Gablefall, one edge line on the Old Run, three edge
  lines on Gullhaven); the mid pilot meets 1.6 and lights 1.4 (out 0.2): about 140 lantern units a run. The expert
  lights 1.1, the novice 0.5, the clumsy pilot none. Its time change is zero: the detour off the line costs about what
  the lantern pays back (Pinecrest's lines cost the mid pilot 4.7 s, Sakura's pay 4.7). A real choice, and a small one.
- **Gifts.** 4.1 a run for the mid pilot (60 units), 2.8 for the expert, 6.8 for the novice and 6.6 for the clumsy
  pilot (about a lantern): the riders who pass the most ghosts get the most. Round 10's steal gave the mid pilot 1.4 a
  run (49 units). So in lantern terms the gift is the steal again with a little more; what changes is how often it
  happens (4 times a run, not once) and that it can be seen.
- **Combo pays.** At 1 unit a hundred points the mid pilot's combos light 253 units a run (two and a half lanterns;
  1.9 more lanterns lit a run, 1.5 more dashes); at 0.5, 190. The clumsy pilot's many small combos light 944 units a run
  at 1 and its time drops 27 s (8%) with its finish rate 98 to 100%. Section 5.

### 3.3 A Daily (`scripts/r11/mech-daily.ts`, `shots/r11/mech0/daily-tables.md`)

The fairness suite's six Dailies. On each, one roll and one field of twelve bot runs shared by everyone, as a Daily is;
three rides each of the expert, mid and novice pilots raced on it (54 pairs of riders of two skills a variant).

| variant | pairs of two skills swapped | a less skilled rider ahead (of 162 pairs) | mid-novice gap s | expert-mid gap s | one pilot's three rides, spread s |
| --- | --- | --- | --- | --- | --- |
| round 10 (off) | | 24 | 26.9 | 5.3 | 17.9 |
| placebo | 5% | 22 | 26.3 | 2.8 | 17.8 |
| moths | 22% | 18 | 20.3 | 4.5 | 12.5 |
| lamplit line | 20% | 33 | 23.9 | 1.7 | 14.0 |
| gifts | 17% | 28 | 31.1 | 1.2 | 11.7 |
| combo pays 1 | 11% | 18 | 26.6 | 2.8 | 14.1 |

- Almost every swap is the expert and the mid pilot, whose times sit 5 s apart: any change reshuffles them. A novice
  finished ahead of the mid pilot in 3 of 54 pairs with round 10's rules, 0 with the moths, 2 with the line or the
  gifts, 0 with the combo's pay; ahead of the expert 3, 3, 2, 2 and 0.
- So on a Daily no candidate lets the novice past a better rider more often than today. The moths and the combo's pay
  put a less skilled rider ahead less often (18 pairs against 24); the lamplit line and the gifts more often (33 and
  28), all of it the mid pilot catching the expert (29 and 24 of 54 against 18): the line rewards nerve, the gifts the
  rider who passes more ghosts. The moths close the novice's gap to the mid pilot by a quarter (26.9 to 20.3 s): the
  catch-up the roll is for, inside the skill order.
- Luck: one pilot's three rides spread less with every candidate than with round 10's rules (17.9 s). The moths' roll
  adds no luck a lab can see.

### 3.4 The cost a tick (`scripts/r11/mech-cost.ts`, `shots/r11/mech0/cost.json`)

A mid pilot's ride recorded with each variant, then replayed into a fresh Sim of its variant with only the step loop
timed, seven passes interleaved, the median of each pass's difference from round 10's. On battery, with other lanes
working: the differences are the measure, not the absolute figures.

| pass | | round 10 (off) | moths | lamplit line | gifts | combo pays 1 | laying it, once a course |
| --- | --- | --- | --- | --- | --- | --- | --- |
| first | Pinecrest, us a tick | 4.86 | +0.07 | +0.68 | -0.07 | -0.05 | moths 16 ms, lines 76 ms |
| first | Gullhaven, us a tick | 4.55 | +0.08 | +0.99 | -0.08 | -0.07 | moths 11 ms, lines 72 ms |
| second (the line's fix) | Pinecrest, us a tick | 5.22 | +0.47 | +0.05 | -0.04 | -0.09 | moths 16 ms, lines 84 ms |
| second (the line's fix) | Gullhaven, us a tick | 4.38 | +0.01 | +0.08 | +0.28 | +0.10 | moths 11 ms, lines 68 ms |

- The noise on this laptop is about half a microsecond a tick (the gifts do no sim work a tick and read -0.08 to
  +0.28). Inside that, every candidate costs nothing that shows at 60 Hz (a tick is 16,667 us).
- The first pass caught the lamplit line reading the ground under its next lamp every tick (+0.7 to 1 us). It now
  reads it only once the sled is level with the lamp (`riskStep`), and the second pass puts it in the noise.
- Laying the lamplit lines searches the whole course (72 to 76 ms): too long for Ride's moment. Milestone 3 would lay
  them behind the veil, in the course's own build, or not at all. The moths' 11 to 16 ms is the same story, smaller.
- The look's cost at Low is milestone 3's to measure (P5's budget, 0.5 ms a frame). A row is three small sprites in the
  lights' own instanced draw, at most two rows in view.

## 4. Fun, judged blind (item 4)

Four storyboards (`prototypes/r11/mech/storyboards.html`, captured to `shots/r11/mech0/boards/board-<letter>-desk.png`
and `-phone.png`, the console clean): three frames each from round 10's own captures with the moment sketched over them
in the locked colours, a short rule, and what a player sees and hears. Three are the candidates; one is the game as it
is (lights, the lantern lit, the boost), drawn the same way. Letters from a fixed shuffle; the key
(`shots/r11/mech0/critic/key.json`) stays outside the boards' folder. K the gifts, M the game as it is, R the moths, T the
lamplit line.

Two fresh critics (opus, extra effort), each given only a racing player's brief: the game in a paragraph, the colour
roles, the four images, a neutral sheet (`shots/r11/mech0/critic/prompt.md`) and "one of the four is in the game
already; you are not told which". They read the boards in different orders. Neither was told what any board is, who
drew them or what anyone hopes.

| | critic 1 | critic 2 |
| --- | --- | --- |
| Which is the game today | M, high | M, high |
| Fun, ranked | M, T, K, R | M, T, K, R |
| Readable at speed (of 10) | M 7, T 7, R 6, K 5 | M 7, T 6, K 5, R 4 |
| Belongs to this game (of 10) | K 9, M 8, T 7, R 4 | K 9, M 8, T 7, R 3 |
| Add it? | T yes (a highlight), K yes (texture), R no (noise) | T yes (a highlight), K yes (a quiet layer), R no (noise) |
| Only one | T | T |
| Two | T and K | T and K |

What they said, worst first:

- **The moths (R) read as borrowed and as a repeat.** Both named Mario Kart's item boxes with items weighted by place,
  and a coin magnet (Sonic, Subway Surfers): "paper-winged moths are a lovely skin on borrowed bones". Both said the
  gust is a weaker boost and the cloak a shorter ward, so it "mostly repeats what I already have"; against recordings
  there is no one to use an item on, so it is "a lottery ticket without the chaos that makes kart items fun". The
  catch-up "quietly helps whoever is behind" and "muddies the times". Which power you got is lost at a glance; the disc
  is a fifth thing on the HUD; marigold moths blur with spirit lights. If kept: one power with a visible effect, a fixed
  power per lane you can see, no weighting by place, paper-white moths.
- **The lamplit line (T) is the one they would remember.** "A dare once a stage with a clear reward and a rising scale";
  "the kind of moment I'd retry a run to nail"; "it gives each stage a decision". Its faults: the rules are invisible
  ("clean, no boost" belongs on the card; a break should be named, "Bumped: line dark"); the card sat over the gap in
  frame 1; the far lamps and the chip are specks at 450 px; the gap must read as dark, hard silhouettes; touch steering
  through trunks at 35 m/s is harder than keys, so a brush of snow should not void it; and frame 3 stacked two callout
  lines, which the HUD's rules forbid. And the cell must be worth the detour.
- **The gifts (K) fit best** (9 of 10 from both: "only a game raced against recordings can have ghosts hand you
  light"), but are texture, not a moment. The range cannot be seen, so a missed gift feels like being ignored: both
  asked for the ghost's light to brighten or ring as you come in range. Both noted it is a soft rubber band (the leader
  passes no one).
- **The game as it is (M)** ranked first for fun by both: the boost through obstacles is the run's best feeling. Both
  flagged that a full lantern spent on a crash you would have survived "feels like a theft": teach0's ward lesson.

My own look at the boards: the sketches read as drawn. The control board's first frame drew its spirit lights small
and faint beside the rider; the critics saw that version (the page now draws them larger). Both still ranked M first,
so the faint lights did not tip the comparison toward the candidates.

## 5. The combo's payoff (item 5, section 8 item 5)

The question: should a banked combo also pay a part of a lantern? Measured in the same lab, at two strengths: every
banked combo lights 0.5 or 1 lantern unit for each 100 points, raw (the same for every sled), up to 50 (half a lantern).

| | round 10 | pays 0.5 | pays 1 |
| --- | --- | --- | --- |
| Mid pilot: lantern units from combos a run | 0 | 190 | 253 |
| Mid pilot: lanterns lit a run | 11.8 | 13.2 | 13.7 |
| Mid pilot: dashes a run | 10.1 | 11.3 | 11.6 |
| Mid pilot: time change s (median / mean) | | -0.52 / -1.96 | -1.20 / -2.64 |
| Novice: time change s (median / mean) | | -1.56 / -0.78 | -3.07 / -2.40 |
| Clumsy pilot: units from combos a run | 0 | 635 | 944 |
| Clumsy pilot: time change s (median / mean) | | -15.7 / -22.6 | -22.4 / -27.4 |
| Clumsy pilot: finish rate | 98% | 98% | 100% |
| Pilots' spread p90/p10 | 1.298 | 1.297 | 1.285 |
| Mid pilot's place moved (placebo 23%) | | 56% | 53% |

- **How often a mid pilot lights a lantern:** about one more lantern every minute and a half of riding at 0.5 (11.8 to
  13.2 a run, +12%), two more a run at 1 (+16%).
- **How it moves the race:** a second or two for the mid pilot, inside the depth bars; the field's spread does not move.
  The clumsy pilot gains most (5 to 8% quicker, and at 1 it finishes every run): its many small combos (40 a run) each
  pay a little. That is the rider who most needs a lantern to ward a fall.
- **What it teaches:** this is what makes T2's "a banked combo says what it paid" concrete. Today a banked combo pays
  points a new player cannot see the use of; with this it pays a visible piece of the thing E spends and the thing that
  saves you, which the round is teaching anyway.
- **Recommendation:** yes, at 0.5 units a hundred points, up to half a lantern a combo, inside the same opening as the
  mechanic (the same record bit or bump). It is the smaller of the two, and still a lantern more every run and a half
  for a mid rider.

## 6. What opening the sim costs (item 6)

The brief assumed the opening bumps `SIM_VERSION` (section 3). The prototype shows a cheaper road, so both are listed,
with what a player sees under each. The recommendation is the second.

### 6.1 What a bump to 11 does (read in `replay.ts`, `save.ts`, `challenge.ts`, `ladder.ts`)

- `decodeRecord` refuses a record whose byte 3 is not `SIM_VERSION`. Every version 10 record stops replaying: every
  saved best and grudge, a friend's link, and every bundled pool.
- **What a player sees on the next load** (`save.ts` load, nothing deleted, all moved whole to `archive`):
  - each mountain's best ghost stops riding; its card shows the old figure as "Old best" until a new best is set;
  - grudges keep their name and tally but stop riding and stop calling a rematch;
  - each mountain's Climb (its rung and its stage and run medals) moves to the archive: every ladder starts again at
    the bottom and every medal shows as unearned until ridden again (`loadClimb`, `v !== SIM_VERSION`);
  - a friend's link from round 10 is read from its header (`readChallengeLink`): a target band at its distance, no
    ghost;
  - the album, the garage, gifts, charms, rank and the Almanac are not version-gated and do not move.
- The pools must all be generated again, the five included (`npm run generate-ghosts -- --five`; section 6.3 for the
  time and size), and every test pinned to a pool's contents moves: `graveyards.test.ts` (where riders fall, by
  mountain), `ghostpool.test.ts` (the version), and the tests that pick fields, ladders, reels, slow riders and The
  Twelve from the bundled pools (`field`, `ladder`, `pools`, `reel`, `slowriders`, `twelve`, `pacing`, `clip`). The
  graveyards (where pool riders fell, with their names) move on the five.
- `tests/five.test.ts` does not need capturing again: its rides build their Sims without the flag, so they prove the
  base still holds. A second fingerprint (the five ridden with the mechanic) is added once, at the opening.

### 6.2 The road without a bump: the mechanic as a record's flag (recommended)

- `tests/five.test.ts` green with the flag off proves a Sim without the flag is round 10's, statement for statement. So a
  version 10 record replays exactly on the new build, as long as its replay builds its Sim without the flag. The record
  says which: `replay.ts` packs a u32 after the name (the charm pool in bits 0 to 23, the gates in 24 and 25, the carry
  in 26, the first run in 27); bit 28 is free. Set it when the mechanic stood, and `simConfigOf` turns it on.
- Old builds must not misread a new record: write the record's format byte as 4 when the bit is set (3 otherwise).
  Round 10's `decodeRecord` and `readHeader` refuse a 4, so a new link opened on a stale build is no link, never a
  wrong replay. The new build reads 2 (header only), 3 and 4.
- `SIM_VERSION` stays 10. **What a player sees: nothing moves.** Every best, grudge, Climb, medal, friend's link and
  graveyard stays. A best set before the update is a run without moths; the first runs with them will beat it more
  easily (the lab's mid pilot is about a second quicker a run), which reads as the new thing helping.
- The pools may stay as they are (the field's riders never took a moth; field.ts lays the field round your own times,
  so a field that is a second slower is still laid round you) or be generated again with the bot's hands for the
  mechanic (then the pinned tests above move, the graveyards move and each Climb's rungs refer to the new ladder,
  without anything being archived). Recommendation: the five's pools stay; the three newer mountains' too. Generate them
  only if the main lane wants the field to visibly take moths.
- The Daily's and the Cup's pools are made by the bot in a worker each day or week, so they take the mechanic as soon as
  the bot has the hands.
- The catch: once records with the bit exist, a change to the mechanic's own numbers changes how they replay, and that
  is a bump (6.1) after all. So the numbers are tuned in N3 before the first build anyone outside plays, and frozen with
  it.

### 6.3 The steps milestone 3 takes (either road)

1. Lift the chosen candidate out of `mech.ts` into the sim proper, still behind the flag (`SimConfig.mech`), with its
   own named events in place of the lab's `'mech'` event; drop the candidates not chosen and the lab's tune.
2. The record's bit (6.2) or the bump (6.1). Either way `simConfigOf`, `encodeRecord`, `decodeRecord` and `readHeader`
   learn it, and `tests/encoding.test.ts` gains a case for each.
3. `run.ts` builds the player's Sim with the flag in every mode decision 3 names; a Trial whose rule switches it off
   writes no bit.
4. The bot learns the hands (as `scripts/r11/mechlib.ts` `aimOf` and `steerFor`), drawing on its own stream only when
   the flag is on, so the five's bot fingerprint holds.
5. Tests: `tests/five.test.ts` unchanged and green; a new fingerprint of the five ridden with the flag, captured once;
   the same Daily seed gives every player the same placements and the same roll for the same standing; a record with
   the bit replays to its own hash; `tests/r11mech.test.ts` carried over.
6. The pools, if the main lane wants them (6.2); `npm run generate-ghosts -- --five` and the new three, in the heavy
   slot, then the pinned tests re-pinned with a note saying why.

## 7. What the main lane must decide (each with my recommendation)

- **7.1 The mechanic or two (decision 1).** Recommendation: **the lamplit line as the one mechanic, and the ghosts' gift
  as the small one; not the snow moths.** With it, the combo's pay (7.6) inside the same opening.
  - *Why not the moths, though the owner named pickups.* The lab liked them (used every run, the race moved most, every
    bar met, the novice's Daily gap closed by a quarter), but both blind critics ranked them last, scored them 3 and 4 of
    10 for belonging, and named the kart racer they come from. They are right on the substance, which section 0 already
    feared: in a race against recordings an item has no one to act on, so its three powers can only be the lantern's
    own jobs again (a boost without the spirit, a ward without the lantern, a magnet for lights). A pickup that does a job
    nothing else does would need to act on the field, and decision 4 rules that out.
  - *Why the lamplit line.* Both critics' one addition, "a highlight", "a dare once a stage". It feeds the lantern the
    round is teaching (and asks you to keep it for a moment: a spirit lights no lamp), adds nothing that stays on the HUD
    (the set pieces' card and chip), is placed by the course so a Daily is fair by construction, and costs nothing a tick.
    In the lab it meets every depth bar: the clumsy pilot's finish rate and the spread unmoved, a clean rider beats a
    sloppy one on all eight, the mid pilot lights 1.4 lines a run. Its time change is zero: the detour costs what the
    lantern pays back. That makes it a choice, not a must.
  - *What it needs in milestone 3* (from the lab and both critics): a line on every mountain from that mountain's own
    ground (along the Old Run's glaze, a gully's lip on Gullhaven, the roof ridges between chimneys on Gablefall) instead
    of the edge lines the prototype falls back to, and Gablefall's set pieces leaving room for one; the card's line says
    the rule ("Take all five, clean"); a break is named on the callout ("Line dark"); the card stands clear of the gap;
    lamps shaped and coloured apart from spirit lights; only hard hits, scrapes and falls break it (not spray); one
    callout at a time; and the pay checked against the detour in N3 (a whole lantern and 600 points today).
  - *Why the gift as the small one.* It is the round 8 steal made into something a player can see and count on: 9 of 10
    for belonging from both critics ("only a game raced against recordings can have ghosts hand you light"). It is
    texture, not a highlight, so it is the small one: a retune of the steal's numbers (1.5 m, once a ghost, up to 8, 15
    units) and its words, with no new system. It needs its range shown (the ghost's light brightening as you come in
    reach), which both critics asked for.
  - *If the main lane holds to pickups* (the owner's own example): build them as both critics would, one power a moth
    with a visible effect, a fixed power per lane you can see as you approach (a choice, not a roll), no weighting by
    place, paper-white moths. The lab's figures stand for that version too, since only the roll's weights would change.

- **7.2 How the sim opens.** Recommendation: **the record's flag, no `SIM_VERSION` bump** (section 6.2). Evidence: the
  five's fingerprint green with the flag off, and the pool generator giving back Pinecrest's and Gablefall's bundled
  pools byte for byte (24 s and 16 s, 41 KB each) on the prototype's build. A bump archives every player's bests,
  grudges and Climbs for nothing the mechanic needs.
- **7.3 The pools.** Recommendation: **leave the bundled pools as they are**; the field's riders never take a moth and
  the field is laid round your own times anyway. Generate them again only if the field should be seen taking moths
  (then about 20 s a mountain, 3 minutes for the eight, 345 KB as now, and ten test files re-pinned).
- **7.4 The roll's weighting.** Recommendation: **by the run's own pace against the mountain's cruise, and a fall in the
  last 15 s, not by place in the field.** A Daily's field is shared but your best, a grudge and a friend's link ride on
  top of it, so a roll by place would give two equal riders different powers. Pace gives everyone the same rule, needs
  no token, and on the Dailies still closed the novice's gap by a quarter without putting it past a better rider.
- **7.5 The ghosts (decision 4).** Recommendation: **the default: nothing acts on a ghost.** A power that held back the
  ghost ahead could be built (the pacer already plays some riders at other rates, `pacer.ts`), but it would make a
  ghost's shown time not its own, turn "you beat X" into "you held X back", and touch the passes that pay gifts and the
  showdowns that light a lantern. The candidates here get their race interest from the field without touching it (the
  gifts) or from the course (the moths, the line).
- **7.6 The combo's payoff (decision 5).** Recommendation: **yes, half a lantern unit a hundred points, up to half a
  lantern a combo, inside the same opening** (section 5).
- **7.7 When and where (decisions 2 and 3).** Recommendation: **from run 6, every mode; a weekly Trial may switch it off
  as its rule** (the record carries the bit, so a Trial's records say so). The term the first ten runs add is "lamplit
  line", taught by its own card the first time one stands; the gift adds no term (it is said by its callout, "Gift from
  {name}", where "Light stolen" stood).

## 8. What is still short, and where the output is

- **Nobody has played any of it.** The lab's pilots and the bot ride with hands written here (`mechlib.ts`), a model
  of a rider who goes for a moth or a line. The storyboards are sketches over round 10 frames; only scripts have touched
  the sim with the flag on.
- **The lamplit line does not yet stand on every mountain.** None on Gablefall; edge lines (no gap to thread) on the Old
  Run and Gullhaven, and one each on Frostfang and Lanternfall. Milestone 3 lays each newer mountain's line from its own
  ground (section 7.1). (If the moths are built after all, their rows must stand on the mountain's own line: on
  Gullhaven and Gablefall the safe line's rows pulled the mid pilot 7.3 s and 2.2 s off its pace.)
- **Laying is not free**: 11 to 16 ms a course for the moths, 68 to 84 ms for the lamplit lines. Behind the veil, or in
  the course's own build.
- **The bot's hands exist only in the lab.** Milestone 3 writes them into `bot.ts`, drawing only with the flag on (for
  the line: a rider tries it by skill, and holds its lantern on it, as `mechlib.ts` does).
- **Not measured**: the look's frame cost at Low (P5's budget is 0.5 ms), the sound, the HUD's disc at 800x450, and how
  a first-time player reads a moth. The new-player critic's sheet in milestone 3 asks "what the new mechanic does".
- **Output**: lab tables `shots/r11/mech0/lab-tables.md` (raw `lab/*.json`), the Dailies `daily-tables.md` (raw
  `daily.json`), the cost `cost.json`, `cost-1.json`, the pools `pools/`, logs `*.log`; the storyboards
  `prototypes/r11/mech/storyboards.html` and their captures `shots/r11/mech0/boards/`; the critic's brief and key
  `shots/r11/mech0/critic/` (the key outside the boards' folder).
