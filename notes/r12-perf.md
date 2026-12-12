# Round 12: the frame bars today, and the targets (the g0 lane, milestone 0)

Section 2's "Frames to spare" bars (`prompts/round-12-say-less-feel-more.md`), each with today's figure, what it can
stand for, and the target milestone 5 should work to. The working, the tables and the raw output's places are in
`notes/r12-g0.md` (its section numbers are given here as "g0 7" and so on).

**Today's build is round 11's release.** A release build from `r12-g0` is round 11's `dist/game` byte for byte (the
probe is dev-only and folds away: g0 11), so every figure round 11's sittings took on its release is today's figure on
the same machine, and this lane's figures add what the sittings could not time (the GPU by pass and by draw) or did
not (Medium at 1920x1080, the Low a player reaches). Round 11's quiet sitting (DECISIONS 446, 5 December, the CPU at
0 to 20% at each part's start, alone but for an idle Edge) is the quiet figure; 447's `fix5` (8 December, the code as
it shipped, a shared machine) the shipped code's.

**What else ran while this lane measured** (9 December, 01:30 to 06:30; `shots/r12/g0/b*/state.log`, one line at each
job's start and end): the other four lanes' jobs and pollers (the CPU at 26 to 100% at job starts, mostly 40 to 70),
the laptop on mains at 100% throughout; in batches 1 and 2 another project's Playwright browser (`fake-camera.mjs`) at
some jobs (named in g0 4 and 5); from batch 4 on no other browser at any job's start or end. The GPU's time by timer
query, which most of these figures are, moves little with the CPU's load; frame intervals at 6x move with it a great
deal, and those are marked as needing a quiet sitting.

## The bars, today

| bar | the bar | today | met? | what the figure is |
|---|---|---|---|---|
| **Room at 1280x720** | on the picked tier the GPU's median frame 13.5 ms or less on all eight | the picked tier is Medium. At full size: **one of eight** (Gablefall): 11.0 to 20.0 ms over the run's first stretch (600 to 1200 m), 12.5 to 16.0 over 1420 to 1720 m. At the scaler's own pick: four of eight (12.5 to 18.5), three of them only because the scaler holds them at 0.85 nine frames in ten (g0 7) | **short** | a lane's: the GPU by query, A/B in a page |
| **Sharp at 1920x1080** | the picked tier holds 60 fps (a p95 of 17.5 ms or less) at 0.85 or more on Pinecrest, Frostfang and the Old Run | Medium sits at its floor, 0.85, from the first seconds, and drops frames there: 47 to 54 fps, the frame p95 33 ms. The GPU at 0.85: a p95 of **27 to 33 ms** over 600 to 1200 m, **19 to 21** over 1580 to 1940 m. Full size: 27 ms median (g0 7, 9) | **short** on all three | a lane's: the GPU by query and frame intervals |
| **No hitch in a session** | five runs from a first visit, with the results, Run Again and a switch: no frame over 50 ms once the first title is up | not sat as one session by this lane (its browser time went to the GPU's causes). Round 11's quiet sitting on today's bytes: the first three minutes from a first run, one frame over 50 (50.1 ms) in nine probes; a switch's title frames after the click 83 to 217 ms; the results' first half second 100 to 217; the run's first picture 33 to 150; the first press 67; `setCourse` at a switch 66 to 83; Run Again's start on High and Ultra 233 (r11-perf2). This lane saw one 200 ms frame in a run (Medium, Frostfang, 1920x1080) | **short** | round 11's sitting (446) and lanes; to be sat as written in milestone 6 |
| **Garbage** | 8 MB a second or less warmed, toward 4 | **13.2 MB a second** warmed, 13.6 on a first run (Medium, Pinecrest, a sampling heap profile on the release build, g0 8). Round 11: 13.4 warmed, 18.1 first run, 7.9 on Low warmed | **short** | a lane's; garbage does not move with the machine |
| **Low at 6x** | a 30 fps median and a p95 of 45 ms or less on all eight, on the Low a player reaches | the Low a player reaches (no AA: proven in the page, g0 7): a 30 fps median on all eight, **a p95 of 45 ms on none** (50 on five, 67 on three; g0 8). Interleaved with the forced Low on three mountains, twice (g0 10): the two level, one page of twelve under 45 ms, the same Low swinging 26 to 53 fps from one round to the next with the machine. Round 11's quiet sitting, on the forced Low: 1 of 8 (Gablefall); 447's fix5: 2 of 8, then 0 of 7 | **short** | a lane's on a busy machine (the CPU at 26 to 100%): needs a quiet sitting |
| **Ride at 4x** | within 2.5 s of the load, toward 2 | not taken by this lane. Round 11 as shipped (447's fix5, a shared machine): **3.09 and 3.03 s** (ten tries a build: 3.05); the quiet sitting before the fix (446): 3.89 and 3.95 | **short** | 447's, on today's bytes: needs a quiet sitting |
| **The look holds** | a fresh critic picks round 11 in at most 1 of 3 blind pairs | n/a: nothing changed. The wins below that change only the order of draws move the picture less than two frames of the same moment move by themselves (PSNR, g0 7) | n/a | |

## The wins, ranked by what they save against what they cost the look (G1's order)

Each measured alone, A/B in one page (30 frames a side, the same stretch, the same moment of the machine); ms of the
GPU's median frame (p95), Medium at 1280x720 unless named. Pairs: stills of each side at the same metre, PSNR against
the noise of two frames of the same moment (g0 7).

| | win | saves | the look | G1 |
|---|---|---|---|---|
| 1 | **every late draw on every tier**: the dome and the far ranges after the world's opaque draws, Gullhaven's sea, the flanks after the snow (Low's `lowcuts.ts` orders, on Medium, High and Ultra) | **0.9 to 4.3 on the eight, 3.0 on average** (p95 0.7 to 4.1); 3.4 to 4.7 at 1920x1080 and 0.85; High: 4.2 at 1280x720, 5.6 at 1920x1080 (the dome and ranges alone, Pinecrest) | the same picture: every pair inside the noise | **first**: order only, no pair needed beyond the stills; take it whole |
| 2 | the first visit's lite snow for every visit (SNOW_LITE) | 1.4 (1.3) on Pinecrest | a different snow: round 11's critics preferred it in 4 of 6 stills (r11-smooth1), but it is a change to the snow on every tier | second, behind a blind pair by a fresh critic, and the owner's word: it is a look change |
| 3 | opaque draws nearest first within an order (`zsort`) | 0.67 (0.13) | the same picture (pair inside the noise) | third: small, and three's sort by material is there to save the main thread's program switches; measure the main thread with it |
| 4 | the shadow map one frame in two | 0.35 at the median, **0 at p95** (a frame that draws it is as long as before) | a moving caster's shadow a frame behind it (0.5 to 0.7 m at speed) | **not worth it**: the bars are p95s at 1920x1080 |
| 5 | bloom from a quarter of the frame | 0.1 (the bloom pass 0.21 to 0.11; the frame within the noise) | a wider, softer glow | no |
| 6 | bloom in R11G11B10F | 0.02 | none seen | no |
| 7 | FXAA's five taps for the edge walk | 0.09 | rougher edges | no |
| 8 | High's after pass on its own list | 0 of GPU, 0 of main thread (0.4 ms either way) | none | no |
| | (Medium drawn with 2x MSAA) | **costs 2.0** | | never on this laptop |

Only the first is large, and it is free. Everything else 1E named is under 0.4 ms. What would add the most after the
late draws is not in 1E: the composite (2.2 to 2.6 ms on Medium, one draw) and the scene's own first 600 m (g0 9).

## Targets for milestone 5

| bar | the target | why |
|---|---|---|
| Room at 1280x720 | **as written: 13.5 ms or less on all eight, on Medium, judged at full size** (the scaler pinned at 1) over the run's first stretch, A/B in a page against today | the scaler's pick hides the bar: three of four "met" today are 0.85. The late draws alone meet it on five of eight and level on a sixth; Pinecrest is 0.7 over and the Old Run 2.9 over, which G1 must find elsewhere (the composite, the Old Run's own draws) |
| Sharp at 1920x1080 | **Medium holds 0.85 with a p95 of 17.5 ms or less over a whole run on Pinecrest and Frostfang; the Old Run's figure reported, and its first 600 m named if they are still over** | with the late draws Medium at 0.85 is about 15 to 16.5 ms at p95 on the run's lighter stretches and 21 to 27 on its first 600 m. No win measured here brings full size (19.7 ms median with the dome late) within reach on Medium, or 0.72 within reach on High |
| No hitch in a session | **as written** (no frame over 50 ms once the first title is up), sat in milestone 6 | G3's list is the hitches round 11 named; nothing here changes them |
| Garbage | **as written: 8 MB a second warmed** | 13.2 today: the course queries the render makes (3.6 to 4.0 MB a second inside the sim, 2 of it the landing craters placed every frame), three's uniform setters (1.0 to 1.1), the terrain's row builder (1.1). 8 needs the render to ask the course less (the craters, the rows) or the sim's allocation pass |
| Low at 6x | **as written, on the Low a player reaches** | judged in milestone 6's quiet sitting. G4 decides the AA first. At 6x the reached and the forced Low run level side by side (36.4 and 36.8 fps over six pairs, g0 10), so the sitting's forced-Low figures stand for the reached Low's frame rate; the picture differs (no AA) |
| Ride at 4x | as written: 2.5 s | 447's 3.05 |
| The look | as written | the first win changes nothing a pair can see |

## Section 8, item 8: sharpness against frame rate at 1920x1080

The brief's bold option is "Room first. Full size is held only where 60 fps holds; the floor rises as far as the room
allows." What the room allows, on this laptop:

- **Medium, the picked tier at 1920x1080, cannot raise its floor.** It is at 0.85 now and drops frames there (47 to 54
  fps). With the late draws it holds 0.85 on most of a run and not on its first 600 m. Full size costs 27 ms (19.7 with
  the dome late): out of reach.
- **High's floor cannot rise either.** High at 1920x1080 sits at 0.6 nine frames in ten (15.8 ms there) and costs 40
  to 48 ms at full size (34 with the dome late); 0.72 would cost about 21 to 22 ms.
- **So the room at 1920x1080 is spent holding 0.85 on Medium**, not on raising any floor. Recommendation: the bold
  option, with the floors where they are; G2's work at 1920x1080 is the scaler's tries at full size (each try is 100
  frames at 26 ms on Medium: its first seconds at 1920x1080 drop a frame in three) and the gold arcs at 0.72 and 0.6.
- **One fact the tier pick should hear:** in one page, after the same change of tier, High's whole frame costs within
  0.3 to 0.9 ms of Medium's at 1280x720 (its scene 1.3 to 2.2 ms cheaper, spent on its reconstruction), and at
  1920x1080 the two part ways (High 40 to 48 ms at full size). This laptop's guess, Medium, is right at 1920x1080 and
  costs nothing at 1280x720 that High would not.

## Section 8, item 9: the report card behind `?fps`

**Behind `?fps` only** (the brief's bold option). What it shows: the tier and how it was reached (picked, guessed,
stepped to); the scaler's share of the run at each size; the frame rate's median and p95 and the longest frame; the
GPU's median and p95 from the app's own frame query (it already times every frame for the scaler: no new query);
the canvas and the pixel ratio; the GPU's name, the browser and the build. A button copies the card as text. What it
costs: two preallocated typed arrays for a run's intervals and GPU samples (86 KB for three minutes at 60 Hz, no
garbage), one sort of each on the frame after the results' first (about 1 ms); nothing while `?fps` is off. In
Settings for every player it would show every player's GPU name for no one's use. Detail in g0, "The report card".

## Milestone 5, the g1 lane: each bar, today and after (9 to 11 December)

Today is round 11's release (the round-12 base, 7fd57092: g0's figures above); after is the g1 lane's head (98d7f748,
1bd7c763 for the garbage). The working, the machine at each job and the raw output's places are in `notes/r12-g1.md`
(its batches named here). Where a bar can be read two ways and the second reading is the looser, both are given.
What else ran: batch 2 beside other lanes' work (the CPU 68 to 98%; its A/B in a page stands, its levels a little
high); batches 3 and 4 on a quiet machine (the CPU 20 to 57%, this lane's browser alone, mains); batch 5 beside Dota 2,
which shares the GPU, and from 01:58 beside a second Playwright browser (nothing of it stands). Corrected after the
critics (11 December): the rows below say what was measured, page by page.

| bar | today | after (g1) | met after? |
|---|---|---|---|
| **Room at 1280x720** (Medium, full size, GPU median 13.5 ms or less on all eight) | one of eight (g0 7). As g1 measured it in a page, round 11's order over 600 to 1200 m: 11.85 to 18.81 ms, one of eight (Gablefall) | **five of eight**: 10.63 to 15.58 ms; over: Pinecrest 13.60, Frostfang 14.62, the Old Run 15.58 (A/B in a page, the CPU 68 to 98%; batch 2). Read page to page on a quiet machine, the medians move 2 to 4 ms with each page's own run (Medium 13.7 to 16.2 on the three, batch 4). zsort, the one small win left, saves about 0.5 ms paired on the three (−1.14 to +0.23 a page) but moves pixels, so not taken; its levels ran beside Dota 2 (batch 9, void) | **short** (three of eight over; with zsort, by extrapolation only, two) |
| **Sharp at 1920x1080** (Medium holds 0.85, GPU p95 17.5 ms or less, over a whole run) | pinned at 0.85, one page, from about 140 m (50 m and a 3 s warm-up) for 125 s (not a whole run): Pinecrest 17.6 (batch 4). Over 600 to 1200 m, not a whole run: 27 to 33 (g0 7) | pinned at 0.85, one page a mountain, from about 140 m for 125 s (Pinecrest and Frostfang stop near 3,890 of 4,500 m; the Old Run runs into its results, about a quarter of its samples): Pinecrest 15.9, Frostfang 14.6, the Old Run 16.5, 58.3 to 58.5 fps (batch 4, indicative). **As the brief writes it** (whole runs, the scaler free, ABBA, batch 8): taken beside Dota 2 on the GPU, so void for levels; there the head ran 2.8 to 3.8 ms under the base at GPU median on all three (interleaved ABBA under the same load, indicative only), 47.7 to 54 fps against 39.7 to 47.8, and reached full size on a quarter of Pinecrest | **short**: not measured on a quiet machine as the brief writes it; "holds 60 fps" shown neither pinned (58.3 to 58.5) nor free. A quiet re-measure as written can fail by design: the free scaler steps down only at a GPU median over 16.4 ms or 30% of frames over 17.5 (`quality.ts`), and Pinecrest at full size read a median of 12.68 and a p95 of 19.25 |
| **No hitch in a session** (no frame over 50 ms once the first title is up) | 9 and 12 frames over 50 ms in two five-run sessions (the base, batch 3) | 9 and 11; the same hitches (the switch's press 133 to 183 ms, a first run's first picture up to 200, Run Again onto another mountain 67 to 82 and its world built later 76 to 113) | **short** |
| **Garbage** (8 MB a second warmed) | 13.2 (g0 8); 12.50 and 13.85 in two sittings (batches 3, 4) | 12.47, then 12.55 with G2's floor made garbage-free (batches 3, 4) | **short** |
| **Low at 6x** (the reached Low: a 30 fps median and a p95 of 45 ms or less on all eight) | median 33.4 ms on all eight, p95 50 on five and 67 on three (g0 8); the same on a quiet machine (batch 4, the CPU 20 to 28%) | the same: median 33.3 to 33.4 on all eight, p95 50 on five, 67 on three; B − A the frame callback −0.04 ±0.14 ms, the GPU −0.01 ±0.18 | **short** (the p95 on none; the median met only on the 33.3 ms vsync step, the mean 24 to 33 fps) |
| **Ride at 4x** | 3.05 s (447's fix5) | not taken (cut first, as the brief has it) | **short** |
| **The look holds** (round 11 picked at most 1 of 3) | n/a | the late draws: 0 of 20 held frames on the dev page, 1 of 6 between the release builds (a scarf at another instant); G2's arcs: 0 of 6 strips (High and Medium at 0.6 to 0.85); the best run's band with the band in frame (after the critics, batch 7b): 1 of 8 (the scarf again, which the base-against-base control drew too; neither critic saw the band differ); the ribbon floor on Medium at full size and Low at full size (one held frame): 0 of 2 (the head picked on Low). DECISIONS 445's grey line at 0.6 was the "Your best" rails (`trails.ts`), which G2 did not touch: fixed in wave B (340d38d6), blind on round 11's pair-01 framing at 1, 0.72 and 0.6, both critics finding round-12's rails paler or greyer at 0.72 and 0.6 and the head's gold as at full size, with no other change (`notes/r12-g1.md` "Wave B: the rails"). The high cameras (title, crash orbit, finish, photo) are in no pair | **met** |

**Medium against High at 1280x720** (batch 4, each page loaded as its tier, a quiet machine): High costs +1.18 ±1.10 ms
of GPU and +0.66 ±0.20 of the frame callback over Medium. Medium is supported, not settled: the dropped frames follow
the page's place (every first High page of a block, loaded after a Medium one, ran under 60; every second one read 59.9
to 60, and by that standard Medium dropped frames on two pages of twelve), not the tier. **High at 1920x1080, full size, 596 to 1,199 m** by the game's own query: today 25
to 31 ms median (G0's 40 to 48 was the probe's pass sum on the dev server; 445's 21 to 26 a lighter page), after **19.0
to 19.3**. **Floors at 1920x1080:** Medium pinned at 0.85 read under 17.5 at p95 in one page a mountain (not
whole runs, indicative), and full size did not; the whole runs with the scaler free ran only beside Dota 2 (void);
High at 0.72 has no whole-run figure that stands; the room is not won on three of eight, so no floor rises this round.

**What G6 measures** (the g1 lane's paired yardstick for wave B; after the critics, n5). Two rows a mountain, both
base against head in ABBA pages on release builds, at the Low a player reaches (Medium stepped down) and 6x CPU
throttle, the script's and the GPU's time a frame by the game's own frame query. **The cruise** (the default, and the
row round 12's before figures were taken on): a fresh save's first run, the sled pinned to the ground at 30 m/s and
unhurt, from 600 m, 8 s warm, 15 s kept. It never draws the arch tags or the lines, airs, landings and their rewards, crashes, set
pieces, the ghosts' race, the finish or the results. **The session** (`mode: 'session'`): the mid-50 save, its
title, then three runs pressed as a player presses them, each seeded so both builds meet the same field; runs 2 and 3
are timed by part, `ride` (the safe-line pilot's airs and landings, 40 s, ghosts and a race), `finish` (the last
150 m at 30 m/s over the line, or the crash beat) and `results` (its first 3 s), each with what happened in it. Its
set pieces are all lost (the pilot rides past their gates), and run 2's mountain follows whether the Daily's field
has come: both want fixing before the session row is a measure (its one whole take, batch 11, also ran on battery). What
neither measures: the frame rate a player gets (at 6x the intervals step with the machine), the title's first load, a
first press (`scripts/playtest/g1/firstpress.js` does), a phone. The working is under "G6's yardstick" in
`notes/r12-g1.md`.
