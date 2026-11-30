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

(To come.)

## 5. Shared files and every hunk

- `src/audio/sfx.ts`: the import of `PieceSounds`; a `pieces` getter after `sled`; `reset()` lets a machine go;
  `frame()` lets it go at the finish; `moment()` takes the piece's key, stings at won and lost, the Labyrinth's clock at
  lead and trail, and the silent verbs' steps at the end of the step chain; the marquee beat starts and stops the
  machine; the moment beat passes its key.
- `src/render/spirit.ts` (not on the shared list): the street show not under the Ice Cavern's ice; Ash Market's gate
  burst in ember.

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

## 7. What the main lane must decide

(To come.)
