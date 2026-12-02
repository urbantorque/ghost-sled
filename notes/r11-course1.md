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
  - Steps hang nothing across the run. A stair (Petal Steps) keeps its lacquer posts, each with an arm and a long lit
    paper banner at the side; a street of hops (Old Town) has a flag pole each side at each landing, a banner in the
    town's blue and cream and a small lamp. What says "stomp here" is on the ground: a ring round a pool on each
    landing (deep marigold on the street, the blossom's pink on the treads), the next one breathing and sending a
    ripple out like a drum's skin, a stomped one white-gold. Old Town's stomps shake the snow off the eaves either side.
  - Gates keep their paper lanterns on the Ice Cavern; Ash Market's are fire baskets swung on their chains, each a big
    flame that burns tallest on the next gate, flares white-hot and spits embers when threaded, drops to a smoulder when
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
  - The Caldera Leap: lost, the far braziers smoke.
  - Mirror Lake: lost, the ice throws a glint of dust as the scribe fades.
  - The Bend Bells: won, every bell rings again at once and the onlookers throw their hats; lost, the unrung bells
    hang dark.
  - The Labyrinth: the split's own ghost, a mint mote riding the track at the split's pace from its first metre with a
    short trail (course0's `pace` sketch, redrawn without the wash: a 3.5 m light, not 9 m); beaten, it breaks into
    motes.
  - The Lighthouse: the beam by day (course0's sketch, the one picked blind): the pools laid over the snow in the
    lantern's marigold, the shaft a cool white, wider and plain by day; a mark ridden flashes the lantern, won it flashes
    three times.
  - The Sea Stacks: the next gap's spray rises through it every second or so (its tell); a gap threaded throws spray up
    through it; won, the gulls lift off seaward. Its pools are the spray's cool white, apart from the beam's marigold.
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
  - Gablefall: flags out from the house fronts over the street, the church's lilac, the market's green, the river's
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

(To come: measured on Low at the same ticks.)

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

## 7. What the main lane must decide

(To come.)
