# Round 11: the looks lane (two looks judged in motion before the quiet sitting)

Written as I go. The brief is `notes/r11-briefs/looks.md`: DECISIONS 436 left the scaler's softer frame, and 437 left the
three misread set pieces, to be judged in motion. This lane judges both, recommends, and changes nothing a player sees.
The summary for the main lane is at the end.

## Method, for both

- **The build.** round-11 at feb6a487 (qa merged and DECISIONS 444), built once into `dist/r11-looks` with `npx vite
  build` (the release's build, in the heavy slot with the browser slot held and no browser open) and served by `vite
  preview` on 4937. The release's `?debug` switch is what the captures use (`DEV_ON`: `?tier`, `?m`, `?mood`, `?event`,
  `?demo`, `?autoride`); the save fixtures are the dev server's, so a probe puts a save into the page itself.
- **The machine.** Alone on it (qa merged, the sitting after me), on mains (battery status 2, 100%), held awake. One
  browser at a time through `browser-slot.sh`, each script under its own lane name, every capture headless.
- **Raw output:** `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/looks/` (git-ignored).

## 1. The scaler's softer frame, in motion (DECISIONS 436)

### How

- **The cases.** High and Ultra, at 1280x720 (`.playwright/cli-headless.config.json`) and 1920x1080
  (`.playwright/cg-1920-headless.config.json`), on Pinecrest (the forest) and Frostfang (the open one: ice walls and
  snow, no trees). Eight cases.
- **The run.** The same in every probe and every strip: a mid-50 save (`shots/r11/perf0/fixtures/mid-50.json`, put into
  the page), a clear day (`?mood=0&event=0`), r11-matrix.js's safe-line pilot, and Ride pressed from the page with
  `Math.random` seeded just before it. The run's seed, and with it the field and the variants, was 735815207 in all 16
  strips and in 31 of the 32 timing probes. One probe (1920x1080, Pinecrest High, the scaler free, pass 2) drew
  2844306687, and I did not find why. Its figures are kept as another run of the same course; its bins end near 1,100 m.
- **What holding full size costs.** `scripts/playtest/r11-looks-time.sh`: perf0's r11-matrix.js through r11-matrix.sh
  under its own lane name, a fresh browser a probe, 40 s of a run each, the scaler free or held at 1, two passes with
  the order swapped. Held by the probe's own switch (`holdScaler`: the scaler's `frame()` a no-op from the page's first
  frame). 32 probes, read by `scripts/playtest/r11-looks-digest.mjs` (`time/desk/digest.md`, `time/1920/digest.md`).
- **The stretch and the scale.** From the free probes, the scale each case held most over a stretch in both passes (a
  near tie goes to the shallower scale): Pinecrest at 1,200 m, Frostfang at 250 m. The scaler's side is 1 for 1280x720
  Pinecrest High (so that case is a control, full size on both sides), 0.85 for 1280x720 Pinecrest Ultra and Frostfang
  Ultra, 0.72 for 1280x720 Frostfang High and for both 1920x1080 Pinecrest cases, and 0.6 for both 1920x1080 Frostfang
  cases.
- **How the scale was pinned.** From the page, on the title before Ride, with no game code changed:
  `__gs.scaler.frame = () => {}` (it never judges a frame again), then `__gs.scaler.go(i)` (its own step, which calls
  `world.setRenderScale`). Full size is `go(0)`. Every shot logged the scale it was drawn at, and each was the pin.
- **The capture.** `scripts/playtest/r11-looks-strip.js` through `r11-looks-strips.sh` (one take of the slot a size,
  under its own lane name). It uses course0-sp's virtual clock (100 ms a frame while the stretch is far off, then one
  tick a frame from 150 ticks before it) and hides the HUD's DOM. Four frames 12 ticks (0.2 s) apart: Pinecrest ticks
  2438 to 2474 (1,200 to 1,210 m), Frostfang ticks 501 to 537 (250 to 272 m). Both sides of every case reached the same
  metre at the same tick. No crash and no console error in any of the 16 logs (`scaler/logs/`).
- **The crops.** An image viewer shrinks a 1920x1080 frame to about three quarters, which is under 0.85. So each
  1920x1080 frame also has a 1280x720 crop of its middle at one image pixel to one screen pixel
  (`scripts/playtest/r11-looks-crop.mjs`).
- **The pairs.** `blind-pairs.mjs --strip --seed 445 --frames <the eight cases>`: each strip copied whole to one side,
  the key in `scaler/keys/`, outside the folder a critic opens. The prompt (`scaler/prompts/pairs.md`) names neither side
  and no scale. It asks which they would ship, what differs and where, whether a player would notice at speed, and
  whether either looks broken.
- **A fault found on the way.** blind-pairs.mjs chose the side by the low bit of an FNV-1a hash. That bit is only the
  parity of the odd character codes in the seed and the name, so names alike in that parity all land on one side. In
  this lane's first draw every 1920x1080 case had the scaler on A and every 1280x720 case had it on B. It now takes the
  hash's top bit: four on A, four on B, mixed across the sizes. It did not bite before: the 117 earlier keys under
  `shots/` hold 603 new frames on A and 643 on B, and no set of four or more pairs sat all on one side.
- **The critics.** Three fresh general-purpose subagents, Opus at extra effort, given only the prompt. Answers in
  `scaler/answers/`, scored with `blind-pairs.mjs --score`.

### What holding full size costs

Each probe is 40 s of a run (about 2,400 frames). Pass 1 / pass 2.

| Case | Scaler fps | over 33 ms | over 50 ms | Full size fps | over 33 ms | over 50 ms | The scaler's scale in the run |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1280 Pinecrest High | 59.7 / 57.6 | 4 / 10 | 1 / 1 | 57.2 / 59.8 | 10 / 1 | 2 / 1 | 1 for 90 to 95% |
| 1280 Pinecrest Ultra | 57.1 / 57.6 | 22 / 14 | 0 / 1 | 59.8 / 59.5 | 1 / 3 | 1 / 2 | 1 for 85%, 0.85 near 1,200 m |
| 1280 Frostfang High | 59.2 / 59.6 | 4 / 1 | 1 / 1 | 57.4 / 59.8 | 15 / 1 | 2 / 1 | 0.72 or 0.6 over the first 400 m, 1 from 600 to 700 m |
| 1280 Frostfang Ultra | 59.0 / 59.7 | 7 / 2 | 1 / 1 | 59.3 / 55.0 | 4 / 25 | 1 / 2 | 0.85 for about half, 1 for 20 to 45% |
| 1920 Pinecrest High | 58.7 / 58.7 | 6 / 10 | 4 / 4 | 39.8 / 44.0 | 141 / 62 | 18 / 2 | 0.72 for 61 to 85% |
| 1920 Pinecrest Ultra | 58.7 / 58.4 | 17 / 16 | 4 / 8 | 41.7 / 40.8 | 89 / 100 | 3 / 4 | 0.72 for 60 to 88% |
| 1920 Frostfang High | 57.7 / 58.2 | 15 / 13 | 6 / 6 | 42.3 / 45.0 | 153 / 44 | 18 / 2 | 0.6 for 64%, or 0.72 for 89% |
| 1920 Frostfang Ultra | 58.7 / 58.3 | 6 / 15 | 2 / 9 | 35.8 / 37.6 | 159 / 172 | 36 / 5 | 0.6 for 40 to 84% |

- Frames over 100 ms: at most one in any probe, either way.
- The GPU's median: 11 to 16 ms at 1280x720 either way. At 1920x1080, 13.4 to 15.5 ms with the scaler and 20.8 to
  25.8 ms at full size, which is over a 60 Hz frame (16.7 ms) in every case.
- So at 1920x1080 holding full size costs 13 to 23 fps, and 44 to 172 frames over 33 ms in 40 s against 6 to 17. At
  1280x720 the two are within the passes' own spread.

### What the critics saw

Each cell is the side the critic would ship, then whether a player would notice at speed.

| Pair | Case | The scaler's side | Critic A | Critic B | Critic C |
| --- | --- | --- | --- | --- | --- |
| 01 | 1920 Frostfang Ultra | 0.6 | full size, maybe | full size, maybe | full size, maybe |
| 02 | 1280 Pinecrest Ultra | 0.85 | full size, no | full size, no | full size, no |
| 03 | 1920 Pinecrest High | 0.72 | full size, maybe | full size, maybe | full size, yes |
| 04 | 1280 Frostfang High | 0.72 | full size, maybe | full size, maybe | full size, maybe |
| 05 | 1280 Pinecrest High (control) | 1 | either, no | either, no | either, no |
| 06 | 1920 Frostfang High | 0.6 | full size, maybe | full size, maybe | full size, maybe |
| 07 | 1280 Frostfang Ultra | 0.85 | full size, no | full size, no | full size, no |
| 08 | 1920 Pinecrest Ultra | 0.72 | full size, maybe | full size, maybe | full size, yes |

- **The score.** Each critic shipped full size in 7 of 7 and the scaler's frame in none. All three said "either" on the
  control and found no difference in it. Against the round's bar for a cut (DECISIONS 435: the old look picked in at
  most one of three), the softer frame fails at every size and scale. smooth1's stills found the same (6 of 6); motion
  does not change it.
- **At speed.** At 1920x1080, "maybe" 10 times and "yes" twice in 12. At 1280x720, "no" 6 of 6 at 0.85, and "maybe"
  3 of 3 at 0.72 (Frostfang High's first 400 m).
- **What is soft.** The whole frame, evenly, and steadily through each strip: nothing pops between sharp and soft. It
  shows most on the rider at the centre (the hat's stripes, the coat's trim, the sled's slats), then the cliff facets,
  the trees, the gantry's lattice and the far ghosts. The ghosts' name tags are as sharp on both sides. All three
  measured edge detail. The soft side keeps about half of it at 1920x1080 (B: 0.49 to 0.53) and 0.55 to 0.70 at
  1280x720. Colour matches within about one level (C).
- **The one thing called broken.** All three saw it at 0.6 (pairs 01 and 06) and at 0.72 at 1280x720 (pair 04): the
  thin tapering tails of the gold arcs beside the sled break into rows of dots, which "will crawl and twinkle" in motion
  (C). B saw it once at 0.72 at 1920x1080 as well (pair 03). C also saw the mint leaves' outlines beaded at 0.6. A and B
  saw the best run's gold-white line go grey at 0.6 (A at 0.72 in pair 04 too), and B called that the one slip against
  ART.md 1's colour roles. On the full-size side the tails hold, but for a little beading at 1280x720 on both sides of
  pair 07.
- **Nothing else.** Nothing floats, goes missing or flickers on either side. The scarf, the arcs' curl, the snow and the
  motes differ between A and B in every pair, the control included. That is take to take, not the scale. The same noise
  is why a pixel measure cannot judge this: whole-frame PSNR is 21.7 to 24.8 dB on the control and 20.0 to 28.6 dB on
  the scaled pairs.
- **High and Ultra alike.** Two critics took 01 and 06 (Frostfang High and Ultra, both at 0.6) for the same frames with
  the sides swapped, and 03 and 08 (Pinecrest, both at 0.72) likewise. In these stretches the two tiers look the same.
- **Seen on both sides, so not the scaler's.** On Frostfang at 250 m a pale green, flat-shaded block stands on the
  right cliff's crest (A; I see it in both crops of frame 2, near x 1170, y 300 to 370 of the screen). C saw a faint
  mint orb cut flat at the bottom edge in pair 06's frame 2. Both are outside this check.

My own look, from the labelled folders (`scaler/full/`, `scaler/scaled/`): I looked at frame 2's crops of 1920x1080
Frostfang High (full size against 0.6) and frame 3's of 1920x1080 Pinecrest High (full size against 0.72). At 0.6 I see
what the critics name: the hat, the coat and the cliffs softer, the left arc's tail a dotted line out to the left, the
mint leaves at the bottom left beaded, and the "Your best" tag unchanged. At 0.72 the sled's slats and the trees' edges
are a little softer. Side by side I see it; at a glance I would not.

### Recommendation

**Keep the scaler as built on High and Ultra.** Holding either at full size costs 13 to 23 fps at 1920x1080 on this
laptop (58 to 59 down to 36 to 45), and 44 to 172 frames over 33 ms in 40 s against 6 to 17. The GPU's median at full
size is over a 60 Hz frame in every case, so the frame rate the owner set as the bar is lost there. The softer frame is
seen whenever it is looked for (21 of 21), and at 1920x1080 a player would "maybe" see it at speed. That is the trade
DECISIONS 436 made, and motion does not change it. At 1280x720 holding full size costs little, but it buys little: the
scaler sits at 1 for most of Pinecrest, and its 0.85 drew "no" six times in six.

For a later round, not this lane's to change: the arc tails' beading is the one fault beyond softness. It shows at 0.6,
where 1920x1080 Frostfang spends most of its run, and at 0.72. My reading is that the tails taper below a pixel of the smaller drawing
and fall between its pixels; keeping those thin lines at least a screen pixel wide at every scale would leave the
full-size frame as it is. A floor of 0.72 for High and Ultra would also remove the 0.6 cases, but Frostfang at
1920x1080 went to 0.6 because 0.72 ran over, and that floor's cost is not measured here.

## 2. The three misread set pieces, in motion (DECISIONS 437)

### How

- **The frames.** course2's plan (`shots/r11/course2/plan-all.json`: the same pool riders at the same ticks), turned into
  strips by `scripts/playtest/r11-looks-plan.mjs`. Each set piece on the ride its card, peak and win were shot on: its
  card's moment; six frames a quarter of a second apart (15 ticks), the last at its peak; and the moment just after it
  was won (the Lighthouse's ride lost it, so its strip ends on the loss, as course2's lost tile did). Eight frames a set
  piece, 192 in all.
- **The capture.** course2's own: `r11-course0-sp.js` through `r11-course2-batch.sh` (one take of the slot, a fresh
  browser a mountain, the page on a virtual clock, one tick a frame from 2.5 s before a shot, the HUD's DOM hidden),
  High, 1280x720, against the release build. All 192 shots taken, none missed, and no console error or warning in any
  of the 15 rides' logs (`sp/raw/log-*.json`). Every ride replayed as course2's did: the same tick, the same metre and
  the same won mask at every peak and every end (checked against `shots/r11/course2/final/`).
- **The sort.** `scripts/playtest/r11-looks-sort.mjs`: course2's `r11-course2-sort.mjs` with each set piece as one sheet
  of nine tiles, three by three at 640x360 (the eight frames in order, the ninth dark, as course2's 3x2 had a dark
  tile), shuffled by course2's own stream so every Y name is the same set piece as in course0, course1 and course2
  (checked against `course2/sort-final/keys/verbs2.json`).
- **The prompt.** `shots/r11/course2/sort-final/prompts/verbs.md` word for word but for one paragraph, the one that says
  what a sheet holds and where the folder is (`sp/prompts/verbs.md`; the old paragraph said "six tiles: top row ...").
  Its verb list, its question and its answer's form are unchanged. Each critic was also told to open only the images in
  that folder.
- **The critics.** Three fresh general-purpose subagents, Opus at extra effort, given only that prompt; scored by
  `r11-course1-score.mjs` against `sp/keys/verbs3.json` (outside what a critic opens). Answers in `sp/answers/`.

### What they read

| | Critic A | Critic B | Critic C | Mean |
| --- | --- | --- | --- | --- |
| Set pieces by verb (bar 90%) | 21 of 24 (87.5%) | 22 of 24 (91.7%) | 21 of 24 (87.5%) | **88.9%** (course2's stills: 83.3%) |
| At medium confidence or better | 16 | 16 | 18 | |
| The same verb on two mountains told apart | 1 of 3 (the races) | 1 of 3 (the races) | 1 of 3 (the races) | |

**The three, in motion:**

| Set piece (Y name) | Critic A | Critic B | Critic C | course2's three, in stills |
| --- | --- | --- | --- | --- |
| Ash Market (Y02, gates) | steps (low) | kindle (medium-high) | kindle (medium) | awnings, steps, surge |
| The Caldera Leap (Y06, surge) | collapse (medium-low) | **surge** (low) | collapse (medium-low) | collapse, collapse, collapse |
| Petal Steps (Y12, steps) | surge (low) | carry (medium) | surge (medium-low) | surge, surge, kindle |

Every other set piece was read right by all three: no other miss, where course2's stills had three single misses
(Market Day, the Blossom Leap, Cinder Gate). The gain over course2 (83.3% to 88.9%) is those three, and one of three
critics on the Caldera Leap.

**In their words** (the hardest calls):

- **Ash Market:** "fire pots hang over the run, the rider pops up, and they flare. That reads as shatter or kindle just
  as well as steps" (A, by elimination); B and C paired it with the Lamp Road (Y07) as kindle: lit things flaring as
  they are passed.
- **The Caldera Leap:** "Flying debris along a lava causeway reads as collapse" (C); "the debris suggests collapse, but
  the lava causeway could be the run-up to a surge" (A). B called it surge, at low confidence, by elimination against
  the Serac Gate ("Y23's planks and poles break off right beside the rider").
- **Petal Steps:** "the pink line of sparkles between two blue flags could be a gate line or a jump lip. I chose surge
  because a stadium jump is in view, but I never see a gap" (A); "a pink line across the trough looked like a split or
  gate line" (B, who then read the rider's flame as carry).

My own look at the strips (`sp/sheets/verb-surge.png`, `verb-steps.png`, `verb-gates.png`, labelled, never shown to a
critic): the Caldera Leap's six frames before its peak are one picture (the rider small and far down the causeway in
the air, the lens still), so motion adds nothing there; Petal Steps' strip shows a lit pink line, the rider over it,
then a ring round the sled, but never the drop of a step; Ash Market's shows the baskets flaring white as the sled
passes under them, which is what kindle names.

### Recommendation

**The 437 call stands.** The three stay as built, taken with the bar unmet, and the sort's measure is not changed to
meet it. Motion lifted the sort from 83.3% to 88.9% by clearing course2's single misses (Market Day, the Blossom Leap,
Cinder Gate), not the three: Ash Market 0 of 3, the Caldera Leap 1 of 3 (at low confidence, by elimination), Petal
Steps 0 of 3. What misleads is in the pieces, as course2 found, and motion shows it plainly: the Caldera's run-up is one
still picture, Petal Steps never shows a step's drop, and Ash Market's flaring baskets are what kindle looks like. A
later round that takes them on should start there. Strips read closer to a player than 3x2 stills; if a later sort
moves to them, its scores are not comparable with course0 to course2's.

## For the main lane

1. **The scaler (DECISIONS 436).** The bar: a blind critic picks the old look (full size) in at most one of three. The
   result: full size in 21 of 21 scaled pairs (7 of 7 from each critic) and "either" on the control from all three. Not
   met at any size or scale. At speed: at 1920x1080 "maybe" 10 times and "yes" twice in 12; at 1280x720 "no" 6 of 6 at
   0.85 and "maybe" 3 of 3 at 0.72. Holding full size costs 13 to 23 fps at 1920x1080, and little at 1280x720. **Decide:**
   keep as built, or hold High or Ultra at full size. **Mine:** keep as built (the frame rate is the bar 436 chose, and
   full size loses it at 1920x1080), and give a later round the arc tails' beading at 0.6 and 0.72.
2. **The three set pieces (DECISIONS 437).** The bar: 90% by verb. The result: 88.9% (87.5, 91.7 and 87.5), against
   course2's 83.3%. Not met. Ash Market, the Caldera Leap and Petal Steps are still misread in motion (0, 1 and 0 of 3);
   every other piece was read right by all three critics. **Decide:** whether the 437 call stands. **Mine:** it stands.
3. **blind-pairs.mjs.** Its side is now the hash's top bit, and it takes `--strip`. A rerun of an old pairs command with
   the same seed may now put a frame on the other side; the stored keys still score their own answers, and earlier
   rounds were not hit (603 on A, 643 on B over 117 keys). **Decide:** take it with the merge. **Mine:** take it.
4. **Outside both checks.** A pale green, flat-shaded block on Frostfang's right cliff crest near 250 m, on both sides
   of every Frostfang pair (a critic's find; I see it too). Not judged here.

## What this lane changed

- **No game code.** Nothing under `src/`, no debug hook. The release build was served as built, so what was shot is
  the round-11 build at feb6a487 byte for byte.
- **Shared script:** `scripts/playtest/blind-pairs.mjs` (the side's bit, and `--strip`: a pair's strip copied whole to
  one side as `pair-NN-A-<k>.png`, its suffixes in the key).
- **New scripts** (`scripts/playtest/`): `r11-looks-plan.mjs` and `r11-looks-sort.mjs` (the set pieces' strips and their
  sort); `r11-looks-time.sh` and `r11-looks-digest.mjs` (what holding full size costs); `r11-looks-strip.js`,
  `r11-looks-strips.sh` and `r11-looks-crop.mjs` (the scaler's strips).

## Where the output is

Under `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/looks/`:

- `sp/`: the set pieces' raw frames and ride logs, the sheets a critic saw (`sort/verbs3/`), the labelled sheets
  (`sheets/`), the key, the prompt and the three answers.
- `time/desk/` and `time/1920/`: the 32 timing probes, their jobs and run logs, and each size's `digest.md`.
- `scaler/`: the strips (`full/` and `scaled/`, each by size), the capture logs, the pairs a critic saw (`pairs/`), the
  key (`keys/`), the prompt, the three answers and each critic's picks.
