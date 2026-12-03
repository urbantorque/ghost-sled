# Round 11, wave B: the course2 lane

The set pieces framed and the places finished (DECISIONS 436, `notes/r11-briefs/course2.md`): the lens drawn to the
three misread verbs' objects (S10), the newer mountains' place pieces (C2), tells before the card on run 1's set pieces,
the new sounds checked offline, and the re-sort by 436's measure. Written as the lane works; the newest findings are at
the end of each section.

**In short.** The re-sort by 436's measure, a mean of three fresh critics each: set pieces by verb 83.3% (20, 19, 21 of
24; course1's mean 81.9%; bar 90), the same verb on two mountains 1, 0, 1 of 3; same stage or not from each stage's whole
length 87.2% (85.0, 88.3, 88.3%; bar 90); stages by mountain 24 of 24, their order 22 of 24. Bars not met; what stands in
the way is in section 5. Kept looks passed their blind pairs (new 14, old 1, same 8; the old at most once a look); the
squall failed its (old 3 of 3) and was taken out. No new draw per set piece on Low. The sound check found the Serac
Gate's win sting 8 dB over the shared win and a machine left playing past a crash or a quit; both fixed.

Where the output is:

- Frames and raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/course2/` (git-ignored).
  - `plan-all.json` course1's plan (course0's catalogue with its pre-peak shots) and two frames a stage drawn from each
    stage's whole length (`st2-<mountain>-<stage>-p`, `-q`; seed 436), for "same stage or not" by 436's measure.
  - `base/` every frame at the round's base (42279cb, served from a checkout of its own on port 4952, so my edits never
    reach it); `v1/`, `v2/` ... each pass's frames, from a checkout of the pass's commit on 4953.
  - `final/` the frames the re-sort and the blind pairs used (section 5); `low-base/`, `low-v4/`, `low-v5/` the Low
    counts.
  - `look/` my own working sheets; `sort-final/` the re-sort's blind sets, its prompts and its `keys/`; `pairs/` and
    `pairs-keys/` the blind pairs; `answers/` every critic's answers.
  - `sound-*.json` and `sound-*-table.md` the offline renders of the pieces' sounds.
- Scripts: course0's capture (`r11-course0-sp.sh`, `.js`), run under this lane's names; `r11-course2-plan.mjs` (the
  plan), `r11-course2-sort.mjs` (the blind sets), `r11-course2-plays.ts` (a course's set pieces as the sim lays them),
  `r11-course2-batch.sh` (a queue of captures and the sound check in one take of the slot), `r11-course2-sound.sh`,
  `r11-course2-soundtable.mjs`, `r11-course2-lowdiff.mjs`, `r11-course2-diff.mjs`, `r11-course1-score.mjs` (scoring).

Nothing touches the sim. Every hook reads `sim.mo`, `sim.plays` and the director's beats, as the set pieces' worlds did.

A fault of mine to know: my first baseline capture ran against my own dev server while I edited, and Vite reloaded its
page (an aborted load, then a missing probe). I stopped it by the loop's own process id (no browser was left open), and
since then the old frames come from a checkout of the base and every pass's from a checkout of its commit. Once more,
late: an edit of mine reloaded a sound check served from my own tree (`sound-v5.json` holds only the error); it was run
again from a checkout. And a third: when I stopped my first two capture loops by their process ids, two `browser-slot.sh take`
children of theirs (`r11-course2-shots`, `r11-course2-v1`) lived on, polling. Found and stopped at the end; neither took
the slot (`who` never showed them). Recommend `browser-slot.sh take` stop when its parent has gone.

## 1. The set pieces framed (S10)

A set piece's look (`camera.ts` `stepPiece`, fed by `VerbWorld.focus` through `MarqueeWorld.pieceShot` and one hunk in
`world.ts`). While one of three set pieces plays, the chase turns and tips toward its object:

- **Ash Market** (gates that swing): the next gate more than 12 m ahead, at its fire baskets' height, where the sway has
  it this tick. In from 85 m, whole from 60 m.
- **Petal Steps** (a stair): the next landing more than 8 m ahead, on the snow under its step's lip. In from 90 m, whole
  from 65 m.
- **The Caldera Leap** (surge): the forge gate at the lip until the last 30 m to it, then the far line to come down past,
  all through the flight.

The object is always the next thing the player steers for, so the look leads the steering and never pulls against it.

**Its limits** (its own, not the legend look's):

| Limit | Set piece look | Legend look (for comparison) |
| --- | --- | --- |
| Turn | at most 0.22 rad (12.6 degrees); none within 0.04 rad of straight ahead; 0.9 of the bearing past that | 0.14 rad, 0.06 dead, 0.8 |
| Tip | at most 0.16 rad up or down, only until the object sits between -0.30 and +0.42 of the screen's height (NDC) | a lift only, 0.16 NDC |
| The rider | never pushed above +0.10 NDC nor under -0.40 (the legend's floor), unless the plain chase had it there | -0.40 floor |
| Ease | in at 1.6/s, out at 1.1/s | 1.3 and 0.9 |
| Weight | the focus's own (0 to 1 by distance), and nothing level with the lens or behind it (in over 6 to 16 m of depth) | |
| Off | a tumble, the run's reveal, reduced motion, any lens but the chase; a phone takes half the turn and all the tip | the same, and in the air |

Unlike the legend look it holds in the air: a surge's object is the far line seen from the flight, and the vista already
looks down toward the landing, so the tip down agrees with it. Settled out (under 1e-4 rad) it is nothing: outside these
three set pieces the frame is the plain chase's to the bit.

**Ash Market's landing ring.** A perfect landing under a forge street's swinging gates (from 90 m before the set piece to
its end) throws a clean landing's snow, not the crater and its flat ring of powder: round the sled it lay as a stomp's
ripple, and two of course1's three critics read Ash Market as steps from it. The flash, the punch and the sound stay
(`world.ts`, the perfect landing; `VerbWorld.quiet`).

**What the look did at the sort's beats, looked at by me (`look/ember-ab.png`, `look/ash-ab.png`, `look/petals-ab.png`, the
base against the second pass at the same ticks): very little.** The frames moved a few pixels, as course0's sketch's
did, for three reasons the course's own numbers show (`r11-course2-plays.ts`, `r11-course2-lips.ts`, the shots' logs):

- **Petal Steps:** each step is a 3 m drop under its lip with a gentle tread after it. Its next landing sits inside the
  frame's band already (so the look does not tip), but under the lip: from a chase lens 3 m up and 8 m back, a landing
  11 m past a 3 m drop is in sight only once the lens is within about 6 m of the lip, when the sled is in the air over
  it. No turn or tip shows it, and raising the lens would not either (6 m up: within 7 m).
- **The Caldera Leap:** its beats before and at the peak are 70 to 100 m past the lip in the air (`sp-caldera-2pre` at
  2,470 m, the lip at 2,400), the far line another 80 to 105 m on down a slope of 0.6 to 0.8; it is in the frame, but its
  columns were a few pixels of fire among the stage's fire-topped cairns. The forge gate, at the card, is 130 m off on
  the run-in's line of sight.
- **Ash Market:** the next gate's two fires are in the frame at both beats (the look turns to the sway by a few
  degrees); what misled was the perfect landing's rings round the sled and the lit windows round the fires.

So the look stays (it leads the steering where an object would leave the frame, and costs nothing), and the misreads
were answered in the objects instead, each where the frames showed the cause:

- **Petal Steps:** every lip is its rim (a 2.6 m band across the run in the treads' pink) and lit along its edge (a row
  of nine small lights on each of the next three lips, Medium and up, the next one white-gold and breathing): a ladder of lit
  step edges going down, each with its mark on the landing below. A waiting tread's ring fades as the sled comes onto it
  (round the sled its two sides lay as a pink V, read as a wake or a curve).
- **The Caldera Leap:** the forge gate's masts 13.5 m (from 9.2), its bowls 2.2 m apart, its flames larger; the far
  line's columns of fire on 15 m masts (from 7.5) and twice as large, its band of fire 4 m deep (from 2.2); and the stage
  dressing's fire-topped cairns kept off a surge's run-in and flight (from 20 m before its first metre to 20 m past its
  last; `stagedress.ts`), so the far line is the only fire on the causeway.
- **Ash Market:** no crater, no ring of powder and no landing telegraph round the sled at a perfect landing under the
  gates (`LandingAid.hush`, one small method in `landing.ts`): the second pass still showed the telegraph's gold ring,
  which the crater's `pulse` used to hide.

## 2. The newer mountains' places (C2)

Each newer mountain's named place stood only at its stage's head or not at all, so the stage's own frames (the chase
looks ahead) never showed it. Built once at `setCourse`, in each mountain's own grammar and palette:

- **The Old Run, the hotel front** (`oldrunworld.ts` `hotelFront`, `oldrunplan.ts` `HOTEL_FRONT` and its forest
  clearings). Four of the resort's houses down the Hotel Straights at 330, 540, 750 and 930 m, either side in turn, 9 m
  past the lip: a rusticated plinth, four storeys of cream render (two in the hotel's shade) in green-shuttered bays, a
  slate mansard under snow with dormers and chimneys, and at each house's near end a spired tower flying the resort's
  green. One mesh and its glass (Low: one mesh), drawn only within reach (700 m, Low 420), as the hotel is. (The first
  pass put three houses on the hotel's side 15 m out: the channel's wall and the bare wood hid each one until it was
  abreast, `look/oldrun-ab.png`.) In the final frames a house shows in the stage's middle and end frames, not in its
  first (170 m) or at 611 m, where the track bends away from the next.
- **Gablefall, the hill's church below the first roofs** (`gablefallworld.ts` `hillChurch`, `HILL_CHURCH`). A church down
  Church Hill at 700 m, 70 m across on the right, past the far town's last houses: a square tower in the head church's
  stone with its belfry's lit openings, a clock toward the run, a cornice and corner pinnacles under a 21 m slate spire
  with snow on its faces, and its nave's roof down the hill behind it, buttressed, tall windows lit. From the first roofs
  on it stands ahead, behind and below them. It is in its segment's far-town soup: no draw of its own.
- **Gullhaven, the squall arriving in the Geos: built, seen and taken out.** Curtains of snow from the deck to the swell
  over the sea off the Geos, in the air's greys, one draw on Medium and High. First placed 400 to 1,900 m out, they were in
  no frame (the lens looks along the coast: a curtain 1,000 m out and 150 m on stands 80 degrees off it). Moved ahead and
  nearer the coast's line they showed (`look/gull-v5.png`, then softer, `look/gull-v6.png`), and the blind pairs picked
  the frame without them 3 of 3: "veils hang detached over open water", "pale columns on darker slabs that end in hard
  straight horizontal edges, like quads cut off flat" (where the sea's depth cut their feet). Taken out (16203809):
  `gullhavenworld.ts` is the base's again. The Geos keep the weather's own squall, which was there before (the journey
  from 1,450 m: the deck lowered onto the sun, snowfall 0.18, the fog drawn in).

## 3. Tells before the card on run 1's set pieces

Run 1 rides Pinecrest (a fresh save's mountain, `save.ts`), so it can meet the First Drop, Mirror Lake and Old Town.
first2's list landed while I worked (its notes, `r11-first2` 752ab41, section 1.5): of run 1's set pieces only the First
Drop is now asked (Mirror Lake and Old Town play with no card on runs 1 and 2, first2's `PIECE_ASK_RUN`), and its tell is
"the rings and the lip that reaches them in sight before the card". On run 2 the Serac Gate's falling span and the
Crevasse Fields' ropeway should be seen before their cards, and the Ice Cavern's first gate lit before its card.

- **The First Drop** (asked on run 1). Measured (`r11-course2-lips.ts`): the card comes at 500 m, 117 m short of the lip
  at 617, and the run-in steepens into it (a slope of 0.38, then 0.62), so the line of sight from the card grazes the brow
  at 540 m and meets the lip at -193 m. The sky rings hang at -200 m (low, far) and -194 m (high): on that line whatever
  is done to them. The lip's two ring poles' rings sat on it as two dots at 8.5 m, and at 12 m still did. Now masts of
  22 m with the rings twice the size: from the card they stand over the brow either side of the lip, the lip's own
  mark (`look/v4-check.png`). Blind pair: the new frame picked ("two orange rings on poles ahead, exactly what the
  piece is about").
- **Mirror Lake and Old Town** (asked from run 3). Mirror Lake's lamps at the ice's edge on 8.4 m posts (from 5.2), each
  a lit lantern in the ice's deep blue (`#3E78D0`) under its star on Medium and up. Old Town's waiting landings each a
  pad of marigold light standing over the mark on Medium and up, fading as the rider comes within 25 to 55 m. Blind
  pairs: Mirror Lake same twice (the lake is too far below the approach at the card to tell); Old Town's tell new once.
- **The Crevasse Fields and Cinder Gate** (run 2). A machine still waiting for its card is its own beacon down the bank
  (its soft light 22 m from 10, its star 5 m from 2.6), settling to its own light within 40 m. Blind pairs: same, both
  ("neither shows the gondola or its cable"): at the card the cars are 140 to 160 m on, at the bank's side, at the
  frame's edge or out of it. Not solved.
- **The Ice Cavern** (run 2): its first gate already burns and breathes before the card (`gates` takes gate 0 as the
  next before the set piece opens), and the base's tell frame shows the lanterns ahead. Left as it is.
- **The Serac Gate** (run 2): not done. Its fall chases from behind the rider and the chase lens looks ahead; no tell in
  the world shows a fall that has not begun. What first2's reader missed ("a falling bridge the camera does not show") is
  a camera beat, a glance back as the fall closes (course0's S6): section 9.

All of it is the kit's glows and its pooled lanterns, kept off Low where Low drew none for that set piece (section 7).

## 4. The new sounds checked

**How.** Every sound of `piecesounds.ts` rendered alone, offline, in the page, through the game's own audio core
(`probe.ts` `renderPieces`, through `render.js` and `engine.debugRender`; the table `r11-course2-soundtable.mjs`): an
OfflineAudioContext a sound, 48 kHz, the effects bus alone (no band, no bed), the master chain and its limiter as the
game has them. Measured: the peak after the master chain (dBFS) and the loudness, the loudest 400 ms window's RMS. Beside
them the shared cues each plays over or stands beside: the shared win and loss (the live band's, every sting held back)
and the shared steps (a gate's pluck, a ring's chord). Each of the seven machines started by its card and let go at 4 s
four ways (its decision, the line, a crash, a quit), its tail 1.5 to 2.5 s after read against the same release with no
machine before it. A render varies by up to a dB from the next (the shared loss -23.7, -23.8 and -24.3 in three).

**The first check (`sound-v2.json`, `sound-v2-table.md`) found:**

- The shared win peaks at -11.4 dBFS (-22.7 loud), the shared loss at -23.7 (-32.4), the shared steps at -18.4 and -17.0.
- **The Serac Gate's win sting peaked at -3.4 dBFS, 8 dB over the shared win** (its crack and its deep fall), and the
  win as played at -3.1, on the limiter. Its loss sting was 13 dB over the shared loss.
- The rings', the steps' and the stair's losses (one shared stamp) 4.7 dB over the shared loss; the bells' and the clock's
  1 to 1.5 dB over. Market Day's canvas step 7 dB over the shared steps (-9.8), the Sea Stacks' 2.5, the Roof Run's 2.3.
- No clipping anywhere else.
- **A machine went on past a crash or a quit** until this lane's two lines (`sfx.ts` `frame()` lets it go at a crash,
  `engine.ts` `setScene` at leaving the run): only a decision, the line, the card's exit or a new run let it go, so a
  quit mid-set-piece left the gondola's hum or the skip's rumble under the title for up to 40 s (`MACHINE_MAX`).

**Fixed** (`piecesounds.ts`, levels only, over three checks): the Serac Gate's win at a quarter of its level and its loss
at a sixth; the shared stamp at half; the bells' and the clock's losses, the lights' snuffed loss, the sea's and the
slates' losses a step or two down; Market Day's thump at a third; the Sea Stacks' and the Roof Run's steps a step down.

The checks between are in `sound-v3-table.md` and `sound-v4-table.md` (`sound-v5.json` holds only an error: my edit reloaded its page).

**The final check** (`sound-v6.json`, `sound-v6-table.md`, at 03166293: every level change in): the shared win -11.5 dBFS (-22.8 loud), the shared loss -24.5 (-33), the shared steps -18.4 and -17.

| Set piece | Win sting, peak / loud | Loss sting, peak / loud | The win as played, peak / loud | Its step, peak / loud |
| --- | --- | --- | --- | --- |
| The First Drop | -19.7 / -28.5 | -25 / -37.5 | -11.3 / -22.9 |  |
| Mirror Lake | -20.4 / -30.2 | -30.7 / -43.6 | -11.5 / -22.4 |  |
| Old Town | -15.5 / -25.7 | -25 / -37.5 | -12.1 / -22.9 |  |
| The Serac Gate | -14.5 / -25.3 | -24.4 / -36.9 | -10.2 / -22.5 |  |
| The Crevasse Fields | -28.5 / -35.8 | -34.1 / -42.6 | -11.7 / -22.8 | -19.2 / -34.6 |
| The Ice Cavern | -20.3 / -31.4 | -30.7 / -43.7 | -11.5 / -22.5 |  |
| Cinder Gate | -23.5 / -32.2 | -34.9 / -42.6 | -11.4 / -22.4 |  |
| The Caldera Leap | -12.6 / -25.7 | -25 / -38.8 | -11.9 / -22.6 |  |
| Ash Market | -15 / -26.8 | -27 / -39.5 | -11.7 / -23.1 |  |
| Petal Steps | -11.9 / -21.9 | -25 / -37.5 | -10.3 / -21.2 |  |
| The Blossom Leap | -22 / -32.3 | -30.7 / -47.2 | -11.4 / -22.9 |  |
| Temple Town | -18.5 / -27.5 | -26 / -42.9 | -10.6 / -22 |  |
| The Cloud Sea | -21.2 / -31 | -26.1 / -39.1 | -11.6 / -22.6 |  |
| The Lamp Road | -19.9 / -33.2 | -27.1 / -39.6 | -12 / -22.9 |  |
| The First Flame | -17.2 / -29 | -26.1 / -39.2 | -11.6 / -22.6 |  |
| The Bend Bells | -19 / -30.4 | -26.8 / -43.3 | -11.3 / -22.6 | -19.6 / -31.9 |
| The Labyrinth | -23.3 / -32.8 | -25.5 / -42.3 | -11.9 / -23 | -23.3 / -35.7 (ahead) |
| The Horseshoe | -24.3 / -32.1 | -31.1 / -43.7 | -11.8 / -22.7 | -24.7 / -31.2 |
| The Lighthouse | -15.7 / -24.3 | -26.3 / -39 | -10.1 / -22.2 | -20 / -28.6 |
| The Great Geo | -22.7 / -34.4 | -27.4 / -39 | -11.9 / -22.7 | -19.3 / -31.3 |
| The Sea Stacks | -13.7 / -21.8 | -26.9 / -39 | -11.2 / -21 | -18.6 / -29.5 |
| The Roof Run | -22 / -32.5 | -29.1 / -42.7 | -11.7 / -22.7 | -19.2 / -36.5 |
| Market Day | -15.1 / -26.1 | -27.7 / -42.7 | -11.7 / -22.7 | -17.1 / -30.2 |
| The Washing Lines | -16.8 / -27.8 | -25.7 / -42.2 | -11.8 / -22.7 | -17.7 / -29.2 |

23 of 24 stings under both shared cues' peaks; at it, within 0.1 dB of the shared loss (a render varies by up to a dB): the Serac Gate's loss. Every step under the shared steps' loudest peak. No set piece's sound peaks over -10.1 dBFS (the Lighthouse's win as played); the loudest thing in any render is the finish's own cue at the line, -1.2.

The machines (held: the second before the release; after: 1.5 to 2.5 s after it; in brackets the same release with no machine before it):

| Machine | Held | After its decision | After the line | After a crash | After a quit |
| --- | --- | --- | --- | --- | --- |
| The Crevasse Fields' gondola | -35.6 | -43.1 (-44) | -15.4 (-15.4) | -124.9 (-180) | -123.3 (-180) |
| Cinder Gate's ore skip | -27.7 | -41.3 (-43.9) | -15.4 (-15.4) | -100.4 (-180) | -100 (-180) |
| The Serac Gate's span | -20.8 | -42.8 (-44.6) | -15.4 (-15.4) | -108.3 (-180) | -108.8 (-180) |
| The Lighthouse's horn | -56.7 | -43.2 (-43.3) | -15.3 (-15.4) | -118.5 (-180) | -118.9 (-180) |
| The Cloud Sea's guide light | -49.6 | -43.3 (-44) | -14.9 (-15.4) | -121 (-180) | -126.5 (-180) |
| The Caldera's forge | -35.3 | -42.1 (-43.2) | -15.2 (-15.4) | -104.7 (-180) | -103.8 (-180) |
| The Blossom Leap's whirr | -53.6 | -43.8 (-44.3) | -15.5 (-15.4) | -125.8 (-180) | -125.5 (-180) |

After a decision and at the line what is left is the release's own cue: within 1 to 2.6 dB of the same cue rendered alone, which is the cue's own variance from render to render (its reverb's noise), not the machine: after a crash or a quit, with no cue to hide it, every machine is gone to -99 dBFS or under (a voice's release tail; the machine's gain falls with a 0.18 s time constant, 70 dB in 1.5 s).

**What a human ear must still judge** (LISTENING.md's route: the produced score and the live band, on the laptop's
speakers and on headphones): every sting's gesture against the motif it lands on (a level check says nothing of whether
a slate's run or a span's crack sounds like one); the seven machines' timbres under the band (the horn's and the guide
light's are under -49 dBFS held: heard, or lost under the band?); the Labyrinth's clock against the race's brass; and the
produced score's stingers (`band.stinger`), which the probe never reaches: with the produced pack loaded the shared win
and loss are the pack's, and the stings sit over those. Nobody has heard any of it yet.

## 5. The re-sort, by DECISIONS 436's measure

**How.** Course1's method on this lane's final build (`final/`: every mountain from the build at 1901975, Pinecrest and
Sakura from 0eec5e3f, Gullhaven's frames from 03166293 with the squall in them): the same pool riders at the same ticks
(`plan-all.json`), High, 1280x720, the HUD hidden, every run's console clean (no error or warning in any capture's
log), no shot missed. Fresh critics (general-purpose, opus, extra effort), each given only its prompt and its folder
(`sort-final/prompts/`, the keys in `sort-final/keys/`, outside what a critic opens), scored by `r11-course1-score.mjs`.

- **Set pieces by verb:** each set piece as course0's 3x2 (the card's moment, 0.67 s before the peak, the peak / won,
  lost, a dark tile), the 21 verbs given one plain line each (`sort-final/prompts/verbs.md`, kept so the next sort uses
  the same words). Three critics.
- **Same stage or not:** each mountain's six frames drawn from its stages' whole length, two a stage (`st2-*-p`, `-q`,
  seed 436: not the seams), lettered and shuffled; group them into the three stages. Three critics.
- **Stages by mountain:** each stage as a strip (start, middle, end), with ART.md 15. One critic (the bar is held).

| Sort | Bar | Critic 1 | Critic 2 | Critic 3 | Mean |
| --- | --- | --- | --- | --- | --- |
| Set pieces by verb | 90% | 20 of 24 (83.3%) | 19 of 24 (79.2%) | 21 of 24 (87.5%) | **83.3%** (course1's: 81.9%) |
| The same verb on two mountains told apart | (in the 90%) | 1 of 3 (the races) | 0 of 3 | 1 of 3 (the races) | |
| Same stage or not, whole length | 90% | 102 of 120 (85.0%), 15 of 24 stages | 106 (88.3%), 17 | 106 (88.3%), 17 | **87.2%**, 16.3 of 24 stages |
| Stages by mountain | 90% | 24 of 24, every stage's order 22 of 24 | | | **100%** |

(Course1's same-stage mean, 78.3%, was taken at the seams; this is 436's measure, from each stage's whole length. They
are not like for like.)

**Verbs, what was missed:**

- **Ash Market, missed by all three** (read as awnings, steps, surge). Its frames now carry no ring round the sled, and
  a blind pair preferred them ("the old adds a large cream ring ... read as a landing stomp"), but the pool rider still
  lands its perfect landing in the arms-out pose just before the gate, its fire baskets read as "flaring as the rider
  passes" (kindle) and its street as a market's (awnings).
- **The Caldera Leap, missed by all three** (collapse each time: "a lava ridge ... debris flying and the crust tilting").
  The far line's columns, the forge gate and the stage dressing kept off the causeway were picked in every blind pair,
  but the beats are a flight over a snow causeway between lava fields, and a still of that reads as a span.
- **Petal Steps, missed by all three** (surge twice, kindle once: "a line across the run at the busy moment, pink with
  stars between lamp posts"). The lit lip, picked in every blind pair as "where to stomp is obvious", reads in the sort as
  a jump's lip or a lamp line.
- Once each: Market Day (as steps), the Blossom Leap (as surge), Cinder Gate (as flourish). Every other piece was read
  right by all three.

**Same stage, what was missed:** Ember, Pinecrest and Lanternfall, by all three critics; Gullhaven by one. The Old Run,
Frostfang, Sakura and Gablefall were grouped right by all three. The misses are on the five, whose light scripts change
inside a stage: Pinecrest's gold comes at 2,300 m, in the middle of its second stage, so that stage's second frame
(2,648 m) is paired with the third stage's town; Lanternfall's lit street reaches back into the Lamp Road; Ember's
second stage opens like its first (basalt slopes, the cone ahead). The three newer mountains, where this lane's places
stand, were grouped right 11 of 12 times across the three critics.

**What stands in the way of 90%, in my reading:**

- **Verbs:** the same three set pieces every sort since course0 has missed, for reasons in their geometry and their pool
  riders, not their props: a stair whose landings are under its lips from any chase lens; a surge whose beats are a
  flight over a causeway; a gates street whose pool rider stomps a perfect landing in the frame. Each was given its own
  objects this round, each was preferred in blind pairs, and none was read right by a critic. Two routes, both the main
  lane's call: change what the sort shoots for these three (the lip, not the flight, for a surge; the stair from the
  air between treads; a pool rider who threads rather than stomps for Ash Market), or accept that 83% is what stills of
  these three can give, and judge them in motion (the quiet sitting's captures).
- **Same stage:** the five's colour scripts, which change mid-stage. Keying each of the five's journey rows to its stage
  lines (the light changes at the line, as the stage dressing does) is the one change I would expect to move it, and it
  is the palette's, not this lane's.
- **Stages by mountain:** held at 100%.

## 6. The blind pairs

Each look I changed against the base's frame of the same tick (`base/` against `final/`), 26 pairs in three sets
(`scripts/playtest/blind-pairs.mjs`, seeds 436, 437, 438, the new side seeded; `pairs/set1/` to `set3/`, the keys in
`pairs-keys/`, outside them), three fresh critics (general-purpose, opus, extra effort), each told only what the moment is
(the set piece's task and the beat, or the stage's name and its mountain in a line) and asked which version "shows more
clearly what the rider is doing there or what this place is", why, and whether either looks broken.

**The looks kept: the new frame picked 14 times, the old once, the same 8; the old picked at most once in any look.**
The squall: the old picked 3 of 3, so it was taken out.

| Look | Pairs (new, old, same) | The critics, in short |
| --- | --- | --- |
| The First Drop's tell | tell new, before the peak same | "two orange rings on poles ahead, exactly what the piece is about" |
| Mirror Lake's tell | both same | "neither shows ice or a drift line more clearly" |
| Old Town's tell | tell new, before the peak same | the old had birds and a fox beside the rider (chance) |
| The ropeway's and the skip's beacon | both same | "neither shows the gondola or its cable" |
| Ash Market | before the peak new, the peak same, won same | the old "adds a large cream ring and a white shock arc ... read as a landing stomp" |
| The Caldera Leap | tell new, before the peak new, the peak new | "the far side's flame mast lit", "two fire baskets frame the lip"; the old's cairns "look like stray crystals" |
| Petal Steps | all three new | "a lit line ... across the run at the next step's edge, so where to stomp is obvious"; the old's ring "a pink rainbow lying on the snow" |
| The hotel front | two new, one old | "the old turreted hotel at the end of the ice channel says old resort at a glance"; the old picked where a house abreast "reads as a plain modern block, tilted and blurred" |
| The hill's church | two new, one same | "a church steeple with lit windows rising behind the roofs names the place" |
| Gullhaven's squall (taken out) | three old | "veils hang detached over open water", "quads cut off flat" |

What they found wrong in the kept frames: a hotel front house close abreast reads as a plain block (its dormers and
tower out of the frame there); the stair's lip line is pink, not marigold ("a minor colour point": the treads' pink by
design); nothing floating or clipping that the base's frame did not have too.

## 7. Draws at Low

Measured, not estimated: the same pool riders at the same ticks on Low, the base (4952) against this lane's build, in one
take of the slot (`r11-course2-batch.sh`, `plan-low.json`: seven runs on Pinecrest, Ember, Sakura, the Old Run, Gullhaven
and Gablefall, 145 shots; `r11-course2-lowdiff.mjs`; logs in `low-base/`, `low-v4/`, `low-v5/`).

- **The first count found +1 draw per set piece on Low at Mirror Lake, Old Town and Petal Steps** (the set pieces' kit,
  `MomentKit.cost`, 2 against 3 at each of their tells, peaks and pre-peaks): the tells' glows and the lake's lantern used
  a pool those set pieces never drew on Low. They are kept off Low (0eec5e3f): Low keeps the stair's rims, the marks and
  the stars. **The count again: the kit drew the same at 54 of 54 shots on Pinecrest and Sakura, and at every Ember,
  Old Run, Gullhaven and Gablefall shot. No new draw per set piece on Low.** (The camera's look is CPU only; the
  Caldera's larger fires and Ash Market's quiet landing draw nothing new.)
- **The places:** the hotel front is +1 draw on Low within reach of the Hotel Straights (the Old Run world's root 7 to 8
  at every stage 1 shot, its houses' one merged mesh); the hill's church is in a far-town segment's own draw (0). A
  place's, not a set piece's, as the stage dressing's +1 was (DECISIONS 436).
- Whole-frame draws differ by -6 to +5 shot by shot, and the per-root counts say why: the landmark pieces built on idle
  time (`Object3D:16`, `:17`) show different counts at the same tick in either build, as course1 found. Frame times are
  not given (the machine is shared); the quiet sitting should time Low.

## 8. Shared files and every hunk

- `src/render/world.ts` (two hunks): before the chase lens's update, `const piece = ... this.marquee.pieceShot()` and the
  `piece` field added to the long `this.cam.update({...})` line (that line is otherwise unchanged); at a perfect landing,
  `this.marquee.quietLanding()` chooses `this.landing?.hush()` and a clean landing's burst over the crater and the ring
  (the crater's `pulse` and `particles.perfect` moved into the else; the flash, the rider's flash, the punch and
  `perfectPulse` unchanged).
- `src/audio/sfx.ts` (three hunks): `frame()` lets a machine go at a crash as well as the finish; a public `letGo(t)` and
  a probe getter `pieceSounds` before `clearPending()`.
- `src/audio/engine.ts` (not on the shared list; one line): `setScene` lets a machine go on leaving the run (`else
  c.sfx.letGo(...)` after `if (scene === 'run') c.sfx.reset()`).
- `src/audio/probe.ts` (probe only, loaded on demand by `debugRender`): `renderPieces` and one line in `renderMix`.
- `src/render/landing.ts` (not on the shared list, owned by no wave B lane): `hush()`, a perfect landing's telegraph let
  go without a crater (eight lines before `setCourse`).
- `src/render/oldrunworld.ts`, `oldrunplan.ts`, `gablefallworld.ts` (the newer mountains' world files, owned by no wave B
  lane; my brief's C2 names their places): the place pieces, each its own builder, one call in `build()`; in Gablefall
  one line in `build()`'s segment loop; the Old Run's clearings. `gullhavenworld.ts` is the base's again.
- Mine: `camera.ts` (the set piece look: `CamTarget.piece`, its constants, `stepPiece`, `pieceLook`, and its use in the
  chase's two aims), `verbworld.ts`, `marqueeworld.ts` (`pieceShot()`, `quietLanding()`), `stagedress.ts` (the surge's
  span kept clear), `piecesounds.ts` (levels).
- `tests/camera.test.ts`: the set piece look's tests, appended. Scripts under `scripts/playtest/r11-course2-*`.
- Not touched: `director.ts`, `app.ts`, `save.ts`, `contract.ts`, `ui.ts`, `beats.ts`, the deck, the sim.

## 9. What is still short, and what the main lane must decide

**Built:** S10 (the set piece look, with limits of its own, and the objects that answer the misreads), Ash Market's
landing ring gone, C2's hotel front and hill's church, run 1's tell (the First Drop) and the tells for run 3's two and run
2's races, the sound check with its level fixes and two machine leaks closed, the re-sort by 436's measure, blind pairs
for every look.

**Not built or not working:** the squall (built, failed its blind pairs, taken out); the ropeway's tell before its card
(the beacon changed nothing a critic could see); the Serac Gate's fall in the lens (a camera beat); S8 (the aurora's and
the dawn's light beats, `spirit.ts` and the sky, not this lane's files) and C4 (Frostfang's second ravine), for want of
time and because neither moves a bar the sorts showed short.

**Decisions, each with my recommendation:**

1. **Take this lane's work, the bars not met.** Verbs 83.3% (a mean of three; bar 90), same stage 87.2% by 436's measure
   (bar 90), stages by mountain 100%; blind pairs passed for every look kept; no new draw per set piece on Low; the console
   clean in every capture. **Recommend yes.**
2. **The verb bar's three pieces** (Ash Market, the Caldera Leap, Petal Steps: missed by every critic of every sort since
   course0, through three rounds of their own objects). **Recommend** the main lane change what the sort shoots for
   these three (the surge at its lip; the stair from the air between treads; an Ash Market pool rider who threads and
   does not stomp in the frame) and judges them in motion in the quiet sitting, rather than more props: each prop added
   was preferred in blind pairs and changed no critic's read.
3. **The same-stage bar.** **Recommend** keying the five's colour-script rows to their stage lines (Pinecrest's gold at
   its third stage's line, not at 2,300 m; Lanternfall's lit street from Firstlight's line), a palette change for a later
   lane; the three newer mountains already pass.
4. **The machines let go at a crash and a quit** (`sfx.ts`, `engine.ts`). A real fault: a quit mid-set-piece left a
   machine under the title for up to 40 s. **Recommend merge.**
5. **The squall.** **Recommend** a later lane make it weather, not geometry (the snow particles banding in from the sea's
   side and the sky dome darkening over the Geos), judged by blind pairs; the curtains read as floating quads.
6. **The Serac Gate's fall and the ropeway** (first2's run 2 asks). **Recommend** a camera beat for the collapse that
   glances back as the fall closes (course0's S6), and the ropeway's car brought into the frame's side by the race's own
   `side` lens before the card; both are camera work for a later lane, not props.
7. **The hotel front's +1 draw on Low** within the Hotel Straights. **Recommend keep it on every tier**, as the stage
   dressing's was kept; Medium up if the sitting finds Low short.
8. **The slot.** `browser-slot.sh take` asks every 20 s, and a lane taking with `slot-take.sh` (0.3 s) takes the slot
   first every time it falls free: my captures waited 10 to 40 minutes a take until I switched. **Recommend** one rate for
   every lane (`browser-slot.sh take` at 0.3 s), and batched takes (`r11-course2-batch.sh`) for long queues.
9. **Listening.** **Recommend** the main lane's listening pass hears every sting and machine on both scores (section 4).

**Tests:** `npx tsc --noEmit -p .` clean at every commit; the touched tests at every commit; the full suite
(`npx vitest run --maxWorkers=3`, heavy slot): 137 files, 2,428 tests, all passed at 16203809 (`shots/r11/course2/vitest-final.log`); 2,424 at the base plus the set piece look's four.

**At the end:** my dev servers (4951, 4952, 4953) are stopped, no browser of mine is open, and the two checkouts I made
for the base and the passes' snapshots are removed (their `node_modules` junctions unlinked first).

## 10. Text for ART.md (14 and 15) for the main lane

> **The lens on a set piece (round 11).** Where a set piece's object would be out of the frame at its busiest moments,
> the chase lens draws toward it while it plays: a forge street's next swinging gate, a stair's next landing under its
> lip, a surge's forge gate and then, from the flight, its far line. The object is always the next thing the player
> steers for, so the look leads the steering and never pulls against it: a turn of at most 0.22 rad, a tip of at most
> 0.16 rad up or down that holds the object between three tenths under the frame's middle and four tenths over it, the
> rider kept in the frame's lower half, eased over about a second; off in a tumble, the run's reveal and reduced motion,
> and nothing at all outside those set pieces.
>
> **Tells and marks (round 11).** A set piece's object stands where it is seen at its card's moment, over any brow
> between: the First Drop's two ring masts at its lip, 22 m, their rings of light over the run-in's brow; Mirror Lake's
> lanterns in the ice's deep blue on tall posts at the ice's edge; a street of hops' landings as pads of marigold light,
> fading as the rider comes; a race's machine its own beacon down the bank until its card. A stair's every lip is its
> rim, a band across the run in the treads' pink, lit along its edge on the next three lips, and a waiting tread's ring
> fades as the sled comes onto it. A surge's forge gate stands 13.5 m at the lip and its far line two columns of fire on
> 15 m masts over a band of fire, and nothing else burns on its causeway. Under a forge street's swinging gates a perfect
> landing throws a clean landing's snow, never a ring round the sled. (Low: the rims, the marks and the stars; the glows
> and the lake's lanterns from Medium.)
>
> **The newer mountains' places (round 11).** A stage keeps its named place in sight ahead, not only at its head. The Old
> Run's Hotel Straights pass the hotel front: the resort's houses either side in turn, in the hotel's cream render, green
> shutters and slate mansards, each with a spired tower, standing over the crest through the bare wood. Down Gablefall's
> Church Hill the hill's church stands behind and below the first roofs: a square tower in the head church's stone with
> its belfry lit, a clock toward the run and a slate spire, its nave's roof down the hill behind it.
