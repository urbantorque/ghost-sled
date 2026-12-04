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
