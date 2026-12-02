# Round 11, wave A: the course1 lane (milestone 4, C1 to C3)

Each set piece and each stage made to read as its own, render and audio side only, in course0's ranked order
(DECISIONS 435, `notes/r11-course0.md` section 5), and proved with course0's blind re-sort. Written as the lane works;
the newest findings are at the end of each section.

Where the output is:

- Frames and raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/course1/` (git-ignored).
  - `plan-all.json` course0's catalogue plan with its pre-peak shots merged in (20 runs, 190 frames: the same pool
    riders at the same ticks as course0, so before and after are like for like).
  - `v1/`, `v2/` ... each pass's frames and logs (`r11-course0-sp.sh`, this lane's session and slot names).
  - `look/` my own working sheets (a set piece's six beats, or a stage's frames, old beside new).
  - `sort/`, `keys/`, `answers-*.json` the re-sort's blind sets and the critics' answers.
- Scripts: course0's (`scripts/playtest/r11-course0-*.{sh,js,mjs,ts}`), run with `C0_LANE=r11-course1`,
  `C0_SESSION=r11-course1`, port 4950.

Nothing touches the sim. Every hook reads `sim.mo`, `sim.plays` and the director's beats, as the set pieces' worlds
already did.

## 1. A sound of its own for each verb (S1, rank 1)

`src/audio/piecesounds.ts` (new), wired from `sfx.ts`; the pure table in `cues.ts` (`pieceMaterial`).

- **The ten silent pieces voiced as they play.** The Bend Bells a small brass bell, higher and drier than Temple Town's
  bronze, a step up the scale a bell; the Horseshoe a hum on the glaze rising into its note, higher each quarter held,
  with the ice's hiss; the Lighthouse a low brass fifth with a horn's breath at each mark ridden in the beam; the Great
  Geo a swell of sea wind and a thin whistle climbing a fifth off the lip; the Sea Stacks the surf's hiss and a thud of
  sea through each gap; the Roof Run a slate's clack a step higher a roof; Market Day the canvas's thump and flap and
  its snow sliding; the Washing Lines a line's twang (a pluck bent down into tune) and the sheet's flap; the Crevasse
  Fields a car passed on the cable (the hanger's clank and a bell); the Labyrinth its timing clock (two quick ticks and
  a bell up as the rider goes ahead of the split, a tock and a low note as they fall behind), no longer the race's brass.
  The Blossom Leap sends no step from the sim: its pinwheels are its machine (below).
- **A sting at each win and loss in the piece's own material**, laid over the shared win and loss (the motif still says
  "won"; the sting says what was won), 24 materials for 24 pieces: rings, glass, clogs and handbells (Old Town), taiko
  (Petal Steps), ice chimes (the Ice Cavern), fire baskets and the anvil (Ash Market), the gondola's station bell, the
  ore train's whistle (Cinder Gate), the span's crack and fall, the forge's roar, the pinwheels' whirr, bronze, the
  guide light's music box, the lamps catching, the great lantern's gong, a peal of small bells, the timing board's bell,
  the glaze singing up an octave, the horn's long fifth, the wind, the surf, the slates running down, the awnings
  snapping, the lines' chord. A loss is quieter and in the same material: a bell struck dead, ice cracking, a light
  snuffed, the machine's bell falling away down the cable, the snow giving under the span, the sea wind dropping, a slate
  slipping, the pinwheels slowing.
- **The machines heard from the card to the decision** (one held voice, let go at the win or loss, the card's exit, the
  line or a new run): the gondola's cable hum and sing, the ore skip's rumble and chain, the span groaning, the
  lighthouse's horn every four seconds, the guide light singing in the cloud, the forge masts' fire, the pinwheels'
  whirr growing as the rider comes.
- Tests: `tests/audioengine.test.ts`, "round 11 cues": the ten steps cued, 24 distinct win and loss materials, seven
  machines started and let go. The card's call is untouched (one call a card, as before).
- **Not heard by me.** These are built from the engine's own instruments and checked by the cue counters only; no one
  has listened to them. The main lane's listening pass (LISTENING.md) should hear them before the release.
- Cost: no frame cost. One more voice while a machine plays (kept, as the pad is), one more at a decision.

## 2. A win and a loss in each set piece's own objects (S2), and the alike clusters (S11)

`src/render/verbworld.ts`, `climaxworld.ts`, `spirit.ts` (one condition), `oldrunpieces.ts`, `gullhavenpieces.ts`,
`gablefallpieces.ts`. Particles and the pools already drawn; no new pool, so no new draw (measured in section 6).

- **The lantern on a wire, three verbs, made three things.**
  - Steps hang nothing across the run. A stair (Petal Steps) keeps a lacquer post a step, the sides taking turns (a
    pair either side read as a gate), each with an arm and a long banner of the blossom's pale paper, lit white-gold
    when its step is stomped; a street of hops (Old Town) has a flag pole each side at each landing, a banner in the
    town's blue and cream and a small lamp. What says "stomp here" is on the ground: a ring round a pool on each
    landing (deep marigold on the street, the blossom's pink on the treads), the next one breathing and sending a
    ripple out like a drum's skin, a stomped one white-gold. Old Town's stomps shake the snow off the eaves either side.
  - Gates keep their paper lanterns on the Ice Cavern; Ash Market's are fire baskets swung on their chains, hung where a
    string's lowest lantern hangs and held small over the lens, with no lantern gate's ring, pulse or pool flare when
    threaded (seen from behind the sled they lay round it like a stomp's ripple), each a big flame that burns tallest on the next gate, flares white-hot and spits embers when threaded, drops to a smoulder when
    missed, and goes out in smoke when the set piece is lost.
  - Temple Town's bells are bronze, larger and alone on their ropes (the small chime bells either side, which read as
    lanterns on the wire, are gone), only the mouth's rim lit.
  - The climax strings hang each mountain's own thing: Frostfang ice lamps, Ember braziers, Lanternfall paper lanterns,
    Pinecrest, Sakura and the three new mountains bunting in their own colours with a small lamp at each knot. (Sakura
    first kept its paper lanterns; its frames showed them strung over Temple Town's bells at the peak, the gates' prop
    again, so it hangs bunting in the blossom's pink, white and wine.)
  - The tells: the First Drop's lip stands two poles carrying rings of light; Mirror Lake's ice edge stands three lamps
    a side in the scribe's ice blue; the Caldera's far line two masts with columns of fire on them (the low braziers
    there never showed in a frame); the Sea Stacks' next gap throws its spray up.
- **Wins and losses in the world:**
  - The First Drop: won, the three rings close into one that flies off down the valley.
  - Old Town: won, the street cheers with paper in the town's colours from both sides; lost, the snow slides off.
  - Petal Steps: won, a gust of petals runs up the steps past the rider.
  - The Ice Cavern: won, a flight of its lanterns lets go from the mouth ahead and rises into the dawn (no fireworks
    under the ice); a missed gate's lanterns gutter and slide down their strings.
  - Ash Market: won, the street's braziers roar in turn down to the square (the shells over the street stay); lost,
    every basket goes out in smoke.
  - Temple Town: won, every bell in the street swings at once and sheds sparks; missed bells hang dark.
  - The Serac Gate: the span's far end burns two ice beacons, seen from its card; reached first they blaze, caught they
    go out; lost, the snow gives under the sled in a burst of powder and ice.
  - The Caldera Leap: its masts and its far line's columns measured from the shelf where the ground beside it falls to
    the lava (they stood down in the lake, out of every frame); lost, the far braziers smoke.
  - Mirror Lake: lost, the ice throws a glint of dust as the scribe fades.
  - The Bend Bells: won, every bell rings again at once and the onlookers throw their hats; lost, the unrung bells
    hang dark.
  - The Labyrinth: the split itself, a line of mint light from wall to wall at the split's pace from its first metre,
    a post of light on each crest and a mote at its head (course0's `pace` sketch, redrawn without the wash: a 3.5 m
    light, not 9 m; a lone mote read as one more ghost); beaten, it breaks into motes.
  - The Lighthouse: the beam by day (course0's sketch, the one picked blind): the pools laid over the snow in the
    lantern's marigold, the shaft a cool white, wider and plain by day, fading out before it meets the snow; a mark ridden flashes the lantern, won it flashes
    three times.
  - The Sea Stacks: the next gap's spray rises through it every second or so (its tell); a gap threaded throws spray up
    through it; each gap has its own stack close in under the fence, the cliff's dark rock with a cap of snow (a blind
    sort saw the far stacks as specks); won, the gulls lift off seaward. Its pools are the spray's cool white, apart from the beam's marigold.
  - The Great Geo: won, the far shelf's snow goes up in a spindrift with the lamps' flare.
  - Gablefall: the washing half as large again; Market Day's awnings out over the street (2.6 m from the fronts, not
    1.7); the Roof Run's lantern glass a third larger. Won, the market's bunting runs up the street in the stalls'
    stripes, the washing lifts off its lines like flags; lost, the snow slides off.

## 3. The stages (C1, C2) and the five's finishes (C3 of the plan)

- **Each stage dressed as its own place** (`src/render/stagedress.ts`, new; five hunks in `world.ts`). The sort's
  finding was that a stage's last frame and the next one's first are one place, because the places change mid-stage. So
  every stage carries a dressing of its own down its banks from its line to its end, a form and colours from the
  mountain's own things, different from the stage before, and a taller pair at its threshold:
  - Pinecrest: the glades' trail-marker pennants, the lake's regatta banners, the old town's green banners.
  - Frostfang: the gate's ice cairns with a cold beacon, the station's survey pennants, the Fang's violet dawn banners.
  - Ember: the mine's lamps, the caldera's ash cairns with a fire at the top, the forge town's plum banners.
  - Sakura: the steps' stone lanterns, the torii's wine nobori, the temple town's pink streamers.
  - Lanternfall: the cloud's lilac streamers, the road's indigo banners, Firstlight's paper lamps.
  - The Old Run (on its crests): the hotel's green and cream banners, the Labyrinth's slate marker pennants, the
    Horseshoe's iron lamps.
  - Gullhaven (on the moor's side; seaward is the cliff): the Cape's daymark pennants, the Geos' blue storm streamers,
    the harbour's lamps.
  - Gablefall: pennants out from the house fronts over the street, the church's lilac, the market's green, the river's
    blue, hung clear of a rider's head (a test reads every vertex in the street).
  - Never a locked role's colour, poles pale (never a dark hazard's silhouette): `tests/stagedress.test.ts`.
  - Cost: one merged mesh a stage, built at `setCourse`, drawn only while the rider is within 320 m of it: one draw,
    two at a line, on every tier.
  - First pass (`v2`): at 4.2 m past the edge, 46 m apart a bank and 6.6 m tall, the dressing was in no stage frame I
    looked at (Pinecrest's corridor is 34 m wide: a post was a speck at the frame's side). Now 1.4 m past the edge, 24 m
    apart a bank (alternating, so one every 12 m), 11 m tall (15 m at a threshold), banners 2.8 m wide: in `v3`
    Ember's three stages read as mine lamps, ash cairns and banners frame by frame, Sakura's as stone lanterns, wine
    nobori and pink streamers.
- **The five's finishes as five places** (`src/render/places.ts` `finishCrown`, over the board, which already clears the
  air at the line): Pinecrest a town hall's gable with its clock, belfry and spire; Frostfang an arch of ice blocks from
  tower to tower with a lamp at its keystone; Ember a basalt lintel on columns with the melt in its joints; Sakura the
  torii's round black posts under the kasagi; Lanternfall keeps its lantern crowns and the great lantern. Pinecrest's
  finish on Low is held under its 78,000-triangle budget (`tests/setpieces.test.ts`).

## 4. The re-sort (C3)

Course0's method (DECISIONS 435; `notes/r11-course0.md` section 4b and section 8 item 3): the same pool riders at the
same ticks (`plan-all.json`: course0's catalogue with its frames 0.67 s before each peak), High, 1280x720, the HUD
hidden; each set piece as course0's 3x2 sheet (tell, before the peak, the peak / won, lost, a dark tile); fresh critics
(general-purpose, opus, extra effort) given only the frames, one plain line a verb (or a mountain), and a neutral
question; the keys outside what a critic opens; scored by `scripts/playtest/r11-course1-score.mjs`.

- **The baseline, like for like.** My verb lines are my own (course0's prompt is not on file), so a fresh critic sorted
  course0's own sheets (`shots/r11/course0/sort/verbs2/`) with my prompt first: **18 of 24 (75.0%), 12 at medium or
  better; the same verb on two mountains told apart 0 of 3** (course0's own second sort: 75%, 1 of 3). Wrong: Ash Market
  (read as steps), Old Town (race: "a row of five yellow hanging objects on a cable"), the Caldera Leap (collapse),
  Petal Steps (gates), the Blossom Leap (surge), Cinder Gate (flourish). Most alike, its words: Petal Steps and Temple
  Town ("the same yellow lanterns strung on a wire across the track"), Market Day and the Roof Run, the Sea Stacks and
  the Lighthouse. Answers in `shots/r11/course1/sort-base/`.
- A caveat on blindness: a subagent is handed the session's recent commit subjects, and one of the round's (course0's
  merge) names "the lantern-on-a-wire finding". The baseline critic said so itself and that it may have shaped its read
  of the lantern pieces. The same holds for the critics of the new frames; I cannot strip it.

### The first re-sort (`v4`, all 190 frames at commit cec2d6b)

All 190 frames shot at the same ticks as course0, no shot missed, the console clean in every run (no error or
warning), and the sim's own account at each shot (tick, count, won mask) identical to course0's logs wherever both
have one (63 shots): nothing here changes a ride. Answers in `shots/r11/course1/answers/`, keys in `keys/`.

| Sort | Bar | Baseline (course0's frames, my prompt) | Now (`v4`) |
| --- | --- | --- | --- |
| Set pieces by verb | 90% | 18 of 24 (75.0%), 12 at medium or better | 18 of 24 (75.0%), 13 at medium or better |
| The same verb on two mountains told apart | (part of the 90%) | 0 of 3 | 0 of 3 |
| Stages by mountain | 90% | (course0: 24 of 24, order 22 of 24) | 24 of 24, and every stage's place in its run 24 of 24 |
| Same stage or not (a fresh critic) | 90% | 82 of 120 pairwise (68.3%), 5 of 24 stages | 96 of 120 (80.0%), 12 of 24 stages |

- **Verbs: the same score, different misses.** Now read right that the baseline missed: Old Town (steps, from the
  marks on the landings), the Blossom Leap (flourish), Temple Town (shatter, medium: "a golden bell hangs in the
  street and the rider goes up under it"), the Serac Gate (collapse, medium-high: "debris bursting at its far end").
  Still wrong: Ash Market (read as surge), the Caldera Leap (collapse), Petal Steps (gates: "a pair of yellow lights on
  posts either side of the track", which is my stair banners, lit marigold at both sides: a gate's grammar), Cinder
  Gate (follow: the skip's glow read as a guide light). New misses: the Sea Stacks and the Great Geo read as each other
  (the clifftop cluster: "the same high view over the cliff-top road"). The critic's own pairs were gates (right
  pieces' half: the Ice Cavern and Petal Steps), follow (wrong) and collapse (wrong).
- **Same stage or not: 68% to 80% like for like, 5 to 12 stages grouped.** Pinecrest and the Old Run 3 of 3 (the Old
  Run was 1 of 3 for course0's critic: its crests' banners, pennants and lamps now say which stage). The critic said
  what held it back in its own words: "the end of one stage and the start of the next are often near-identical, so I
  did not treat looks alike as same stage on its own", and it paired by the ghosts' distances and the charm gate's
  icons; on Ember it noticed the ash cairns in two frames and still split them across a line.
- **Stages by mountain: the bar held, and the order within each mountain is now 24 of 24** (course0's critic: 22).

### The second pass and the second re-sort (`v5`, commit 7c97fc2; answers in `shots/r11/course1/r2/answers/`)

What the first re-sort's misses asked for, built and shot again (Ember, Sakura and Gullhaven's seven runs; the other
frames are `v4`'s, unchanged code): Petal Steps' banners one side a step in the blossom's pale paper (a pair of
marigold lights either side was a gate's grammar); Ash Market's fire baskets hung where a string's lowest lantern
hangs, so the two fires frame the gap at the rider's height; the Caldera's masts and its far line's columns measured
from the shelf (they stood down at the lava's level, out of every frame); each Sea Stacks gap its own stack close in
under the fence.

| Sort | Bar | Baseline | First (`v4`) | Second (`v5`) |
| --- | --- | --- | --- | --- |
| Set pieces by verb | 90% | 75.0% (18 of 24) | 75.0% | **87.5% (21 of 24)**, 14 at medium or better |
| The same verb on two mountains told apart | | 0 of 3 | 0 of 3 | **1 of 3** (the races) |
| Same stage or not, a fresh critic | 90% | 68.3% (5 of 24 stages) | 80.0% (12) | **86.7% (16)**, and 68.3% (5) |

- **Verbs, 21 of 24.** Still missed: Ash Market (read as steps: "an arms-out stomp with a white shockwave ring in a
  town street": the lantern gates' ring, seen from behind the sled, lay round it like a stomp's ripple; since taken
  off the baskets, commit d9ead9b), the Caldera Leap (collapse: "a narrow causeway over lava with debris flying"; the
  frames before the peak are in the air past the lip, the far line below the near crest), Petal Steps (surge: "a pink
  curved line or ring on the snow at the landing": the stomp's ripple was seen and not read as a stomp). Now right:
  the Sea Stacks, the Great Geo, Cinder Gate (race, a guess: "a dark box with an orange glow overhead"), Old Town, the
  Blossom Leap, Temple Town, the Serac Gate.
- **Same stage or not: the measure is not stable with one critic.** Two fresh critics on the very same `v5` sheets
  scored 86.7% (16 of 24 stages: Pinecrest, Frostfang, Ember, the Old Run and Gullhaven all 3 of 3) and 68.3% (5 of 24).
  The second said how: "a stage's end and the next stage's start are only seconds apart, so they should look nearly
  the same: I looked for the two lookalike pairs" and put each across a line. A critic that reasons so pairs a stage's
  own dressing apart by design; one that pairs what looks alike scores the dressing. The base frames reward the second
  strategy (their seams do look alike), the dressed frames the first.

### The third verb sort, and where the re-sort stands (answers in `shots/r11/course1/r3/answers/`)

Ash Market shot again after two more changes (commits d9ead9b, 3f799a8, dc422b5: the lantern gates' ring, pulse and
white-gold pool flare taken off its baskets); every other frame `v5`'s. A third fresh critic: **20 of 24 (83.3%),
12 at medium or better, the races told apart (1 of 3).** Missed: Ash Market (steps again: the white ring round the
rider in its frame before the peak is the pool rider's own landing, the game's landing ring, not the set piece's),
the Caldera Leap (collapse), Petal Steps (follow: "pink V-shaped wake lines"), and the Cloud Sea (surge: a piece I did
not change, read right by the other two critics).

**The scores against section 2's bars, every critic counted:**

| Sort | Bar | Baseline (my prompt) | My frames: each fresh critic | Their mean |
| --- | --- | --- | --- | --- |
| Set pieces by verb | 90% | 75.0% | 75.0%, 87.5%, 83.3% | 81.9% |
| The same verb on two mountains told apart | | 0 of 3 | 0, 1, 1 of 3 (the races) | |
| Stages by mountain | 90% | (course0: 100%) | 100%, and every stage's order 24 of 24 | |
| Same stage or not | 90% | 68.3% | 80.0%, 86.7%, 68.3% | 78.3% |

**What stands in the way of 90%** (my reading, with the evidence):
- **Verbs.** Four pieces carry the misses across the three critics: the Caldera Leap (missed by all three: its beats
  before and at the peak are in the air past the lip, and the far line lies below the near crest; its forge gate is
  behind the lens by then), Ash Market (missed by all three: the rider's own landing ring in its frames, and a street of
  lit windows that drowns its fires at 40 m), Petal Steps (missed by all three, three different readings: its stair is
  under the lens at every beat, and the stomp's ripple reads as a line or a wake), and the clifftop pair (the Sea Stacks
  and the Great Geo swapped once). Every other piece was read right by at least two of three. The verb sort's frames are
  fixed ticks of pool riders' runs; for these three the ticks show the sled's air or a street, not the object. Two
  routes: frame the object at those beats (course0's S10, the lens toward the verb's focus, which its sketch found did
  nothing at the legend look's caps; with caps of its own it may), or change the beat the sort shoots (a frame at the
  lip for a leap).
- **The same verb twice.** The races are now told apart by two critics of three. Gates (the Ice Cavern and Ash Market)
  and steps (Old Town and Petal Steps) are never paired, because one of each pair is misread (Ash Market, Petal Steps).
- **Same stage or not.** Not stable with one critic: three fresh critics on nearly the same sheets scored 80.0%, 86.7%
  and 68.3%, and their own words say why: a critic who pairs what looks alike scores the dressing; one who assumes "the
  end of one stage and the start of the next are seconds apart, so they look alike" pairs lookalikes across the line
  and scores it backwards. The measure as written rewards the second strategy on undressed frames. **Recommend** the
  main lane take the bar as the mean of three critics, or shoot the pairs away from the seams (each stage's middle and
  one more inside frame), so the sort measures places and not a guess about where the seams fall.
- **Gullhaven's stage 2 shape** (DECISIONS 435): the re-sort tells the Cape from the Geos (the second critic grouped
  all three of Gullhaven's stages right; the stages-by-mountain critic placed all three in order). **Recommend: keep the
  shape.**

### The blind pairs (each look I changed against course0's frame of the same tick)

42 pairs, `scripts/playtest/blind-pairs.mjs` (seed 11; `shots/r11/course1/pairs/set/`, the key outside it), two fresh
critics, 21 each, asked which version "shows more clearly what the rider is doing there, or what this place's challenge
is", what differs, and whether either looks broken. **The new frame picked 24 times, the old 6, the same 12; the old
picked at most once in any look's three** (the bar: at most 1 of 3). Per look (new, old, same): Temple Town 2 1 0, the
Ice Cavern 1 0 2, the Lighthouse 3 0 0, the Labyrinth 2 0 1, the Sea Stacks 2 1 0, the Serac Gate 3 0 0, the First
Drop 2 0 1, the Washing Lines 1 0 2, Market Day 3 0 0, Ash Market 0 1 2, Old Town 2 1 0, Petal Steps 0 1 2, the stage
dressing 2 0 1, the finishes 1 1 1. Two of the old picks were for the old lantern strings ("a string of lanterns
between two poles spans the track, a clear gate to thread"): the prop that made the steps read as gates.
- **What they found wrong in the new frames, and what was done** (commit 9f4a412): Ash Market's fires overhead washed
  the frame's top half orange (now held small over the lens); the cavern's flight bunched in one clump (spread wide); the
  lighthouse's shaft lay on the snow as a hard-edged patch (its wide end fades out first); Gablefall's flags read as
  floating boxes (pennants now). Left as they are, minor: a stage post close to the lens leans at the frame's edge (the
  wide lens), Sakura's climax bunting is large where it crosses the top of the frame, a ghost's tag can sit over a gate.

## 4b. Text for ART.md (14 and 15) for the main lane

> **The set pieces' own things (round 11).** No two verbs hang the same prop. Lantern gates keep their paper lanterns
> on a yoke (the Ice Cavern); a forge town's gates are baskets of fire on chains, a flame as tall as a lantern string,
> flaring white-hot when threaded and going out in smoke for a loss (Ash Market). Steps hang nothing across the run:
> each landing carries its mark on the snow, a ring round a pool that breathes and sends a ripple out like a drum's
> skin, and the light stands at the sides (a stair's lit paper banners on lacquer posts; a street's flag poles in the
> town's blue and cream). A shatter's bells are bronze, large and alone, only the mouth's rim lit. The climax strings
> hang each mountain's own thing: Frostfang ice lamps, Ember braziers, Lanternfall paper lanterns, the rest bunting in
> their colours. Every set piece is won and lost in its own objects as well as on the rider: a ring that flies off down
> the valley, a cavern's lanterns rising into the dawn, a street's braziers roaring down to the square, a temple
> town's bells swinging together, a span's far beacons blazing or going out, a resort's hats thrown, a lighthouse
> flashing three times, gulls lifting off the stacks, the market's bunting and the washing flying. The Lighthouse's beam
> is seen by day: its pools in the lantern's marigold over the snow, its shaft a cool white. The Labyrinth's split is a
> line of mint light across the track at its pace, a post of light on each crest: the time to beat, ahead or behind.
>
> **Each stage its own place (round 11).** Every stage is dressed down its banks from its line to its end in a form and
> colours of its own, from the mountain's own things, never the one before's, a taller pair at its threshold: Pinecrest
> trail markers, regatta banners, the old town's green banners; Frostfang ice cairns, survey pennants, violet dawn
> banners; Ember mine lamps, ash cairns with a fire at the top, plum forge banners; Sakura stone lanterns, wine nobori,
> pink streamers; Lanternfall lilac streamers, indigo banners, paper lamps; the Old Run's crests the hotel's cream and
> green banners, slate marker pennants, iron lamps; Gullhaven's moor side daymarks, blue storm streamers, harbour lamps;
> Gablefall flags out from the fronts over the street in lilac, green and blue. Poles are pale, never a hazard's dark
> silhouette, and nothing stands on the snow a sled rides. The five's finishes are five gateways over the board: a town
> hall's gable and spire, an arch of ice blocks, a basalt lintel with the melt in its joints, the torii's black posts,
> Lanternfall's lantern crowns.
>
> **Heard (round 11).** Each set piece has a sound of its own: every step of the ten that played silent is voiced in
> its own material, every win and loss has a sting in that material over the shared motif, and the machines (a
> gondola's cable, an ore skip, a span groaning, a lighthouse's horn, the guide light, the forge masts, the pinwheels)
> are heard from the card to the decision.

## 5. Shared files and every hunk

- `src/audio/sfx.ts`: the import of `PieceSounds`; a `pieces` getter after `sled`; `reset()` lets a machine go;
  `frame()` lets it go at the finish; `moment()` takes the piece's key, stings at won and lost, the Labyrinth's clock at
  lead and trail, and the silent verbs' steps at the end of the step chain; the marquee beat starts and stops the
  machine; the moment beat passes its key.
- `src/render/world.ts` (seven lines, none in smooth1's warm, prime or `beginRun`): the `StageDress` import; a
  `stageDress` field after `speedPosts`; `stageDress.setCourse(this.course)` after the constructor's
  `marquee.setCourse`; its root in the scene's add list after `speedPosts.mesh`; `stageDress.setCourse(c)` after
  `speedPosts.setCourse(c)` in the course switch; `stageDress.update(s.z)` after `speedPosts.update(s.z)`.
- `src/render/spirit.ts` (not on the shared list): the street show not under the Ice Cavern's ice; Ash Market's gate
  burst in ember.
- `src/render/places.ts` (the finish town's file, not on the shared list): one call at the end of `finishArch` and the
  new `finishCrown` after it.
- `src/render/momentkit.ts` (mine): `spout`, things thrown up by a win (particles only), appended.
- `scripts/playtest/r11-course0-sp.js` (course0's capture): each shot's log also says how many stage-dressing meshes
  were drawn (`dress`), for the Low counts.
- Not touched: `director.ts`, `marquee.ts`, `finales.ts`, `app.ts`, `save.ts`, `contract.ts`, `ui.ts`, the sim.

## 6. Draws at Low

Measured, not estimated: the set pieces' beats on Low, this branch against the round's base (my files checked out at
b42ecab for the run, then put back), the same pool riders at the same ticks (`scripts/playtest/r11-course1-low.sh`,
`-low3.sh`, `r11-course1-lowdiff.mjs`; logs in `shots/r11/course1/low-*`, `low3-*`, `low-diff.txt`).
- **No new draw per set piece on Low.** The set pieces' kit (every verb's glows, decals and pools, the legends and the
  climax) drew the same number of draws before and after at every one of the 24 shots logged with it (Frostfang's
  three pieces, the First Flame, the Old Run's peal and glaze: 3, 1, 2, 4 or 0 before and after alike). By construction
  the same holds elsewhere: no verb uses a new pool, the climax's bunting replaces a lantern pool's draw with pennants
  merged into its wires (one draw fewer on Pinecrest, Sakura and the new mountains), and the new mountains' pieces add
  only parts merged into the meshes they already drew (the Sea Stacks' stacks, Gablefall's awnings and washing).
- **The stage dressing is +1 draw on Low, +2 within reach of a line** (one merged mesh a stage, drawn within 320 m of
  it). That is a stage's, not a set piece's; on Low its triangles are about 2,000 to 20,000 a frame (`low-diff.txt`).
- Whole-frame draw counts over all 107 shots differ by -5 to +6 from the base, and the per-root counts say why: one
  scene root (the landmark pieces built on idle time, `Object3D:17` in `low3-*`) shows 1 or 6 visible draw objects at
  the same tick in either build, as its idle building falls; the rest is the dressing. Frame times are not given (the
  machine is shared); the main lane's quiet sitting should time Low with the dressing on.

## 6b. A fault of mine in the slot's use (for the main lane to know)

At 04:20 to 04:34 on 1 December two of my capture scripts ran at once. Stopping a backgrounded capture with the
harness's task stop killed only its wrapper shell, not the `r11-course0-sp.sh` loop under it, so the loop went on
taking the slot under my lane's name. A second capture under the same name then took the slot at once (a take is
re-entrant for its own lane), the two drove one session's browser, and one gave the slot back while the other was still
running: from about 04:33:07 to 04:34 my browser was open while r11-mech1 held the slot. Nothing crashed. Since then I
stop a capture by the loop's own process id and its children, and run one capture at a time. Recommend for
`browser-slot.sh`: a take that writes its caller's process id, so a second take under one name can be refused.

- **The 04:28 open smooth1 reported** was the first of these: the orphaned `v2` loop (its task stopped at about 04:28,
  the loop itself still running) took the slot at 04:28:35 and opened a browser for Ember. It took it with
  `slot-take.sh`, which course0's capture script used: a quick poll, but a 90-minute stale rule (browser-slot.sh's is four
  hours), no 15-second wait after a lane's own give, and no read-back against `who`. My logs cannot say whether
  smooth1 had given the slot a moment before or the take overrode a hold; either way the loop should not have been
  running.
- **Fixed** (commit d9ead9b): `r11-course0-sp.sh` and `r11-course0-pairs.sh` take the slot with `browser-slot.sh take`
  under the script's own lane name, check it printed `slot1`, confirm with `who` that slot1 is that lane's, and only
  then open a browser; they give it back as each browser closes. Recommend `slot-take.sh` be retired or given
  browser-slot.sh's rules.

## 7. What is still short, and what the main lane must decide

**Built, in course0's order:** S1 (a sound of its own: steps, stings, machines), S2 (a win and a loss in each piece's
own things), S11 (the clusters: each verb its own hanging thing, the beam by day, the Labyrinth's split line, the
clifftop three apart, Gablefall's roofs apart), C1 and C2 (each stage dressed as its own place on all eight, a taller
pair at each threshold), S7 (tells where they were missing: the First Drop's ring poles, Mirror Lake's ice-edge lamps,
the Caldera's far columns, the Sea Stacks' spray and stacks), C3 (the five's finishes as five gateways), the re-sort.

**Not built:** S10 (frame it: the lens toward the verb's focus with caps of its own), S8 (the aurora and dawn light
beats), S9 (a glyph a verb on the card: teach1's card), C1's landmark pinning (each stage's first landmark site
pinned to its own kind in `landmarks.ts` SitePlan; the dressing does the threshold's work instead), C2's place pieces
(the hotel's facade in the first straight, the squall arriving in the Geos, the church behind the first roofs), C4 (the
glacier's second ravine dressed as the Crevasse's own).

**Decisions, each with my recommendation:**
1. **Take this lane's work as milestone 4's C1 to C3, the bars not met.** Verbs 75% to a mean of 82% (best 87.5%), the
   same verb told apart 0 to 1 of 3, same stage 68% to a mean of 78% (best 86.7%), stages by mountain 100% with their
   order 24 of 24, the blind pairs passed for every look, no new draw per set piece on Low. **Recommend yes.**
2. **The re-sort's protocol.** One critic is not a measure for "same stage or not" (80.0, 86.7 and 68.3% on nearly the
   same sheets). **Recommend** the bar be the mean of three fresh critics, and the pairs shot from inside each stage
   rather than at its seams.
3. **The three verbs still misread** (the Caldera Leap, Ash Market, Petal Steps): their beats show the sled's air or
   a street, not the object. **Recommend** S10 next, the lens drawn toward the verb's focus at those beats with caps of
   its own (course0's sketch used the legend look's 0.14 rad and moved nothing), measured by the same sort.
4. **Gullhaven's stage 2 shape: keep it** (the re-sort tells the Cape from the Geos).
5. **The stage dressing's draw on Low** (+1, +2 at a line). **Recommend keep it on every tier**; if the quiet sitting
   finds Low short of its target, draw it from Medium up and keep the thresholds' pairs on Low.
6. **Listening.** No one has heard the set pieces' new sounds. **Recommend** the main lane's listening pass hears each
   machine and each sting on the produced score and the live band before the release (LISTENING.md).
7. **Merging beside mech1.** mech1's two cases sit beside my cues in `sfx.ts` on round-11; my hunks are in `moment()`, the
   marquee case, `reset()`, `frame()` and the new `pieces` getter. **Recommend** merging this branch after mech1's,
   keeping both sets of cases.
8. **`slot-take.sh`.** Its 90-minute stale rule and missing read-back let an orphaned capture of mine open a browser
   (section 6b). **Recommend** it be retired, or given browser-slot.sh's rules.

**Tests:** `npx tsc --noEmit -p .` clean at every commit; the full suite (`npx vitest run --maxWorkers=3`, heavy slot)
134 files, 2,363 tests, all passed at cec2d6b, and again at 936a18a (the last change under `src/` is 9f4a412).

**The last fixes** (9f4a412, from the blind pairs' notes) were looked at by me in their frames (`shots/r11/course1/fixframes/`,
`look/fixes.png`: Ash Market's two fires frame the street at the peak, the cavern's lanterns rise apart, the shaft's foot
is gone from the snow) and not sorted again. The final frame set is `shots/r11/course1/final/` (190 frames, the console
clean in every run). My server on 4950 is stopped and no browser of mine is open.
