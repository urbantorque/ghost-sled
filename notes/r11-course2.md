# Round 11, wave B: the course2 lane

The set pieces framed and the places finished (DECISIONS 436, `notes/r11-briefs/course2.md`): the lens drawn to the
three misread verbs' objects (S10), the newer mountains' place pieces (C2), tells before the card on run 1's set pieces,
the new sounds checked offline, and the re-sort by 436's measure. Written as the lane works; the newest findings are at
the end of each section.

Where the output is:

- Frames and raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/course2/` (git-ignored).
  - `plan-all.json` course1's plan (course0's catalogue with its pre-peak shots) and two frames a stage drawn from each
    stage's whole length (`st2-<mountain>-<stage>-p`, `-q`; seed 436), for "same stage or not" by 436's measure.
  - `base/` every frame at the round's base (42279cb, served from a checkout of its own on port 4952, so my edits never
    reach it); `v1/`, `v2/` ... each pass's frames, from a checkout of the pass's commit on 4953.
  - `look/` my own working sheets; `sort-*/` the re-sort's blind sets with their `keys/`, and `answers/` the critics'.
  - `sound-*.json` the offline renders of the pieces' sounds.
- Scripts: course0's capture (`r11-course0-sp.sh`, `.js`), run under this lane's names; `r11-course2-plan.mjs` (the
  plan), `r11-course2-sort.mjs` (the blind sets), `r11-course2-plays.ts` (a course's set pieces as the sim lays them),
  `r11-course2-sound.sh` (the sound check, through `render.js` and `probe.ts` `renderPieces`), `r11-course1-score.mjs`
  (scoring).

Nothing touches the sim. Every hook reads `sim.mo`, `sim.plays` and the director's beats, as the set pieces' worlds did.

A fault of mine to know: my first baseline capture ran against my own dev server while I edited, and Vite reloaded its
page (an aborted load, then a missing probe). I stopped it by the loop's own process id (no browser was left open), and
since then the old frames come from a checkout of the base and every pass's from a checkout of its commit.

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
  of nine small lights, Low five, on each of the next three lips, the next one white-gold and breathing): a ladder of lit
  step edges going down, each with its mark on the landing below.
- **The Caldera Leap:** the forge gate's masts 13.5 m (from 9.2), its bowls 2.2 m apart, its flames larger; the far
  line's columns of fire on 15 m masts (from 7.5) and twice as large, its band of fire 4 m deep (from 2.2); and the stage
  dressing's fire-topped cairns kept off a surge's run-in and flight (from 20 m before its first metre to 20 m past its
  last; `stagedress.ts`), so the far line is the only fire on the causeway.
- **Ash Market:** no crater, no ring of powder and no landing telegraph round the sled at a perfect landing under the
  gates (`LandingAid.hush`, one small method in `landing.ts`): the second pass still showed the telegraph's gold ring,
  which the crater's `pulse` used to hide.

## 2. The newer mountains' places (C2)

Each newer mountain's named place stood only at its stage's head or not at all, so the stage's own frames (the chase
looks ahead) never showed it. Each now stands ahead of the rider down the stage it names, in its mountain's own grammar
and palette, built once at `setCourse`:

- **The Old Run, the hotel front** (`oldrunworld.ts` `hotelFront`, `oldrunplan.ts` `HOTEL_FRONT` and its forest
  clearings). Three of the resort's houses down the Hotel Straights on the hotel's side, at 360, 590 and 820 m, 15 m past
  the lip: a rusticated plinth, three storeys of cream render (the middle one four, in the hotel's shade) in
  green-shuttered bays, a slate mansard under snow with dormers and chimneys, and on the middle one a spired tower
  flying the resort's green. Tall enough to stand over the channel's crest and the bare wood. One mesh and its glass
  (Low: one mesh), drawn only within reach (700 m, Low 420), as the hotel is.
- **Gullhaven, the squall arriving in the Geos** (`gullhavenworld.ts` `squallCurtains`, `squallMaterial`). Nine curtains
  of snow (Medium six) hanging from the deck to the swell 380 to 1,900 m out over the sea on the run's right, from the
  Geos' line down past the Great Geo, streaked by the wind and leaning inland, thickest at the foot, in the air's own
  greys (the fog toward the clouds' lit side, the deck's shade toward the fog). It comes in over 1,380 to 1,640 m and
  has passed by 3,300 m, so the Cape's sea is clear and the Harbour Road's is rose. One draw while it is up, Medium and
  High; Low keeps the weather's own squall (the journey's driven snow and lowered deck, which were there already).
- **Gablefall, the hill's church below the first roofs** (`gablefallworld.ts` `hillChurch`, `HILL_CHURCH`). A church
  down Church Hill at 700 m, 70 m across on the right, past the far town's last houses: a square tower in the head
  church's stone with its belfry's lit openings, a clock toward the run, a cornice and corner pinnacles under a 21 m
  slate spire with snow on its faces, and its nave's roof behind it down the hill, buttressed, tall windows lit. From
  the first roofs on it stands ahead, behind and below them; it is in its segment's far-town soup, so it has no draw of
  its own.

## 3. Tells before the card on run 1's set pieces

Run 1 rides Pinecrest (a fresh save's mountain, `save.ts`), so it can meet the First Drop, Mirror Lake and Old Town.
first2 had not yet named which set pieces run 1 meets when I reached this item, so, as the brief says, all three have a
tell. Measured from the course (`r11-course2-lips.ts`) and seen in the frames at the card's tick:

- **The First Drop.** The card comes 117 m short of the lip, and the run-in steepens into it (a slope of 0.38, then
  0.62): the lip lies under the brow's line of sight. The ring poles' rings sat on that line as two dots at 8.5 m, and
  at 12 m still did. Now 22 m masts, the rings half as large again (5.4 m), their soft light 11 m.
- **Mirror Lake.** Its lamps at the ice's edge were an ice-white star on sunlit snow: nothing at the card. Now 8.4 m
  posts (from 5.2), each lamp a lit lantern in the ice's deep blue (`#3E78D0`) under its star, white-gold when won.
- **Old Town.** A landing's mark is flat on the snow, a hairline from 90 m. A waiting landing is now also a pad of
  light standing 1.4 m over it (marigold, 7.5 m), fading out as the rider comes within 25 to 55 m, so a stomp's own frame
  is the mark's.

All three are the kit's glows and its pooled lanterns: no new draw.

**first2's list** (its notes, `r11-first2` 752ab41, section 1.5, read once it landed): of run 1's set pieces only the First
Drop is now asked (Mirror Lake and Old Town play with no card on runs 1 and 2, from first2's `PIECE_ASK_RUN`), and its
tell is "the rings and the lip that reaches them in sight before the card". On run 2 the Serac Gate's falling span and the
Crevasse Fields' ropeway should be seen before their cards; the Ice Cavern's first gate lit before its card.

- **The First Drop**, measured: from the card (500 m) the line of sight grazes the brow at 540 m and meets the lip at
  -193 m; the sky rings hang at -200 m (low, far) and -194 m (high), so they sit on that line whatever is done to them.
  The masts' rings at 22 m stand 23 m over it: the lip and its rings in sight from the card. Mirror Lake's and Old Town's
  tells stay (they are asked from run 3).
- **The Crevasse Fields** (and Cinder Gate): a machine still waiting for its card is its own beacon down the bank, its
  soft light 22 m (from 10) and its lamp's star 5 m (from 2.6), settling to its own light as the rider comes within
  40 m. Glows: no new draw.
- **The Ice Cavern**: its first gate already burns and breathes before the card (`gates` takes gate 0 as the next one
  before the set piece opens), and the base's tell frame shows the lanterns ahead. Left as it is.
- **The Serac Gate**: not done. Its fall chases from behind the rider, and the chase lens looks ahead: no tell before the
  card or object in the world shows a fall that has not begun. What first2's reader missed ("a falling bridge the camera
  does not show") is a camera beat: a glance back at the fall as it closes (course0's S6). See section 9.

**A stair's rims** (`verbworld.ts` steps, from the second pass). A stair's step is a 3 m drop under its lip with a gentle
tread after it (Petal Steps' ground, measured: 3 m at each of 948, 1,008, 1,068 and 1,128 m, then a slope of 0.1), and
from the chase lens the treads ran on as one slope: no sort ever saw a stair. Each lip is now its rim, a line across the
run in the treads' pink (the next one breathing, a stomped one white-gold), so the stair reads as a ladder of rims going
down with a mark on every landing. A decal in the kit's one draw.

The hotel front has a fourth house at 930 m (from the second pass), so a frame anywhere down the Hotel Straights has one
of the resort's houses or the hotel itself within about 230 m ahead.

## 4. The new sounds checked

**How.** Every sound of `piecesounds.ts` rendered alone, offline, in the page, through the game's own audio core
(`probe.ts` `renderPieces`, through `render.js` and `engine.debugRender`; `r11-course2-sound.sh`, its table
`r11-course2-soundtable.mjs`): an OfflineAudioContext a sound, 48 kHz, the effects bus alone (no band, no bed), the
master chain and its limiter as the game has them. Measured: the peak after the master chain (dBFS) and the loudness, the
loudest 400 ms window's RMS (dBFS). Beside them the shared cues each plays over or stands beside: the shared win and
loss (the live band's, every sting held back) and the shared steps (a gate's pluck and a ring's chord). Each of the
seven machines started by its card and let go at 4 s four ways: its decision, the line, a crash, a quit; its tail 1.5 to
2.5 s after, read against the same release with no machine before it.

**The first check (`sound-v2.json`, `sound-v2-table.md`) found:**

- The shared win peaks at -11.4 dBFS (-22.7 loud), the shared loss -23.7 (-32.4), the shared steps -18.4 and -17.0.
- **The Serac Gate's win sting peaked at -3.4 dBFS, 8 dB over the shared win** (its crack and its deep fall), and the
  win as played at -3.1: the limiter's work, near the ceiling. Its loss sting was 13 dB over the shared loss.
- The rings', the steps' and the stair's losses (one shared stamp) 4.7 dB over the shared loss; the bells' and the clock's
  1 to 1.5 dB over.
- Market Day's canvas step 7 dB over the shared steps (-9.8), the Sea Stacks' 2.5 (-14.5), the Roof Run's knock 2.3.
- No clipping anywhere else; every other sting and step under its shared cue.
- **No machine went on past a crash or a quit** in the render (each under -99 dBFS after), once `sfx.ts` let go at a crash
  and `engine.ts` at leaving the run (both this lane's, section 8). Before those two lines a machine went on under the
  results or the title for up to 40 s (its `MACHINE_MAX`): only a decision, the line, the card's exit or a new run let it
  go. After a decision and at the line the tail is the release's own cue (the loss sting, the finish), read against it.

**Fixed** (`piecesounds.ts`, levels only): the Serac Gate's win at a third of its level and its loss at a fifth, the
shared stamp at half, the bells' and the clock's losses a step down, Market Day's thump at a third, the Sea Stacks' and
the Roof Run's steps a step down.

**The second check (`sound-v3.json`, `sound-v3-table.md`): 21 of 24 pieces' stings under their shared cues, every step
under the shared steps, every machine let go four ways.** The shared win -11.3 dBFS, the shared loss -23.8. The Serac
Gate's win now -11.6 (from -3.4) and the win as played -10.8 (from -3.1); Market Day's step -17.5 (from -9.8). Three
came within half a dB of their shared cue's peak (the Serac Gate's loss -23.6, the Lamp Road's -23.5, the Bend Bells'
-23.3), so each went a step further down (6685807): the third check below.

The machines (held: the second before the release; after: 1.5 to 2.5 s after it; in brackets the same release with no
machine before it):

| Machine | Held | After its decision | After the line | After a crash | After a quit |
| --- | --- | --- | --- | --- | --- |
| The Crevasse Fields' gondola | -35.5 | -43.3 (-43.9) | -15.0 (-15.2) | -123 (-180) | -125 (-180) |
| Cinder Gate's ore skip | -27.5 | -44.4 (-43.4) | -15.3 | -100 | -99 |
| The Serac Gate's span | -21.4 | -43.6 (-42.6) | -15.1 | -109 | -109 |
| The Lighthouse's horn | -56.7 | -43.5 (-44.3) | -15.1 | -120 | -119 |
| The Cloud Sea's guide light | -49.5 | -44.7 (-43.3) | -15.4 | -123 | -124 |
| The Caldera's forge | -35.2 | -43.6 (-43.8) | -15.4 | -104 | -104 |
| The Blossom Leap's whirr | -53.5 | -43.9 (-43.5) | -15.5 | -126 | -126 |

After a decision and at the line, what is left is the release's own cue (within a dB of it alone); after a crash or a
quit, the machine's tail is gone to -99 dBFS or under (a voice's release, never silence to the bit, the noise floor of a
stopped source).

**What a human ear must still judge** (LISTENING.md's route: the produced score and the live band, on the laptop's
speakers and on headphones): every sting's gesture against the motif it lands on (a level check says nothing of whether
a slate's run or a span's crack sounds like one), the seven machines' timbres under the band (the horn's and the
guide light's are under -49 dBFS held: heard, or lost under the band?), the Labyrinth's clock against the race's brass
(apart?), and the produced score's stingers (`band.stinger`), which the probe never reaches: with the produced pack
loaded the shared win and loss are the pack's, and the stings sit over those. Nobody has heard any of it yet.

## 6. The blind pairs

Each look I changed against the base's frame of the same tick (`base/` against `final/`), 23 pairs in two sets
(`scripts/playtest/blind-pairs.mjs`, seeds 436 and 437, the new side seeded; `pairs/set1/`, `pairs/set2/`, the keys in
`pairs-keys/`, outside them), two fresh critics (general-purpose, opus, extra effort), each told only what the moment is
(the set piece's task and the beat, or the stage's name and its mountain in a line) and asked which version "shows more
clearly what the rider is doing there or what this place is", why, and whether either looks broken.

**The new frame picked 14 times, the old once, the same 8; the old picked at most once in any look.**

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

What they found wrong in the new frames: a hotel front house close abreast reads as a plain block (its dormers and
tower out of the frame there); the stair's rim line is pink, not marigold ("a minor colour point": it is the treads'
pink by design, ART.md's Petal Steps marks); nothing floating or clipping that the old frame did not have too (both
frames of the Caldera show the lava's rafts "hanging", the base's own).

## 8. Shared files and every hunk

- `src/render/world.ts` (two hunks): before the chase lens's update, `const piece = ... this.marquee.pieceShot()` and the
  `piece` field added to the long `this.cam.update({...})` line (that line is otherwise unchanged); at a perfect landing,
  `this.marquee.quietLanding()` chooses a clean landing's burst over the crater and the ring (the crater's `pulse` and
  `particles.perfect` moved into the else; the flash, the rider's flash, the punch and `perfectPulse` unchanged).
- `src/audio/sfx.ts` (three hunks): `frame()` lets a machine go at a crash as well as the finish; a public `letGo(t)`
  and a probe getter `pieceSounds` before `clearPending()`.
- `src/audio/engine.ts` (not on the shared list; one line): `setScene` lets a machine go on leaving the run
  (`else c.sfx.letGo(...)` after `if (scene === 'run') c.sfx.reset()`).
- `src/audio/probe.ts` (probe only, loaded on demand by `debugRender`): `renderPieces` and one line in `renderMix`.
- `src/render/marqueeworld.ts` (mine): `pieceShot()` and `quietLanding()` after `legendShot()`.
- `src/render/oldrunworld.ts`, `oldrunplan.ts`, `gullhavenworld.ts`, `gablefallworld.ts` (the newer mountains' world
  files, which no wave B lane owns; my brief's C2 names their places): the place pieces, each its own builder, one call
  in `build()`, and in Gullhaven one block in `update()` and a field in `dispose()`; in Gablefall one line in `build()`'s
  segment loop.
- `src/render/landing.ts` (not on the shared list, owned by no wave B lane): `hush()`, a perfect landing's telegraph let go
  without a crater (six lines before `setCourse`).
- `src/render/stagedress.ts` (mine): the import of `momentPlays` and the surge's span kept clear (two lines).
- `tests/camera.test.ts`: the set piece look's tests, appended.
- Not touched: `director.ts`, `app.ts`, `save.ts`, `contract.ts`, `ui.ts`, `beats.ts`, the deck, the sim.

## 10. Text for ART.md (14 and 15) for the main lane

> **The lens on a set piece (round 11).** Where a set piece's object would be out of the frame at its busiest moments,
> the chase lens draws toward it while it plays: a forge street's next swinging gate, a stair's next landing under its
> lip, a surge's forge gate and then, from the flight, its far line. The object is always the next thing the player
> steers for, so the look leads the steering and never pulls against it: a turn of at most 0.22 rad, a tip of at most
> 0.16 rad up or down that holds the object between three tenths under the frame's middle and four tenths over it, the
> rider kept in the frame's lower half, eased over about a second; off in a tumble, the run's reveal and reduced motion,
> and nothing at all outside those set pieces.
>
> **Tells (round 11).** A set piece's object stands where it is seen at its card's moment, over any brow between: the
> First Drop's two ring masts at its lip, 22 m, their rings of light over the run-in's brow; Mirror Lake's lanterns in
> the ice's deep blue on tall posts at the ice's edge; a street of hops' landings as pads of marigold light, fading as
> the rider comes; a race's machine its own beacon down the bank until its card. A stair's every lip is its rim, a line
> across the run in the treads' pink, so the stair reads as a ladder of rims going down with a mark on every landing.
> Under a forge street's swinging gates a perfect landing throws a clean landing's snow, never a ring round the sled.
>
> **The newer mountains' places (round 11).** Each stage keeps its named place in sight ahead, not only at its head. The
> Old Run's Hotel Straights pass the hotel front: the resort's houses in the hotel's cream render, green shutters and
> slate mansards, one with a spired tower, standing over the crest through the bare wood. Over Gullhaven's Geos the
> squall comes in off the sea: curtains of snow from the deck to the swell, streaked and leaning inland, in the air's
> own greys, so the far sea goes to haze while the Cape's was clear and the Harbour Road's is rose (Medium and High; Low
> keeps the weather's own squall). Down Gablefall's Church Hill the hill's church stands behind and below the first
> roofs: a square tower in the head church's stone with its belfry lit, a clock toward the run and a slate spire, its
> nave's roof down the hill behind it.
