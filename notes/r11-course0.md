# Round 11, milestone 0: the course0 lane (C0)

The set pieces and the stages, catalogued as a player sees and hears them, sorted blind, and a plan of small
refinements that make each read as its own. Written as the lane works; the newest findings are at the end of each
section.

Where the output is:

- Frames and raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/course0/` (git-ignored).
  - `raw/` the stills, one name a frame (`sp-<key>-1tell`, `-2peak`, `-3won`, `-4lost`; `st-<mountain>-<stage>-a`,
    `-b`, `-c` for a stage's start, middle and end), and a log per run.
  - `sheets/` the contact sheets (one a verb, one a mountain's stages).
  - `stages.txt` and `stages.json` the stage table; `pool.json` the pool riders' set pieces; `plan.json` the shots.
  - `sort/` what the critics saw, and their answers.
- Scripts (in this worktree, nothing in the game imports them):
  - `scripts/playtest/r11-course0-stages.ts` the stages measured one by one (the lab's measures, cut at the stage
    lines), and each stage against the one before it.
  - `scripts/playtest/r11-course0-pool.ts` every pool rider's set pieces, replayed headless: who wins, who loses, and
    the ticks of the card, the peak and the decision.
  - `scripts/playtest/r11-course0-pick.mjs` the fewest plain-sky pool riders that between them win and lose every set
    piece, and the shots each run takes.
  - `scripts/playtest/r11-course0-sp.js` and `.sh` the capture: a pool rider replayed as the player (`?demo=N`) on a
    virtual clock, fast-forwarded and then stepped tick by tick into each shot, the HUD's DOM hidden.

Nothing a player sees has changed. Milestone 0 changes no game file in this lane (see the last section).

## 1. How a set piece is staged today (read from the code)

Two read-only passes over the code, one for what is drawn and one for what is heard. File and line references are in
this worktree at 9936d40.

### What every set piece shares

- **The card.** About 2.2 s before the set piece (`director.ts:560`), one card for all 24: its name, and the variant's
  line in marigold (`ui/notices.ts:304`, `style.css:2136`). It becomes a chip with the count. A win gives the chip a
  marigold rim and a small pop; a loss greys the line. No verb has an icon, a colour or a layout of its own.
- **The camera.** One of three offsets, held from the card to the end: `wide` (back 1.6 m, up 1 m), `side` (aside
  1.4 m) or `low` (down 0.35 m, in 0.4 m) (`render/camera.ts:1470-1486`). A 0.25 FOV punch at the card. Nothing reacts
  to a step, a miss, a win or a loss. Which side the `side` lens takes is `key.length % 2` for all but the races: not
  the place. Nine pieces are `low`, eight `wide`, seven `side`.
- **The light.** `MomentLight` reaches only the spirit effects (`render/spirit.ts:181`, `:478`): `lanterns`, `embers`
  and `petals` are the same drifting sparkle in three colours; `dawn` is a flash on the way out, which Low never draws
  (no post); `aurora` has no consumer at all. Thirteen pieces have none. What lights a place is the palette's place
  grade, keyed to the section, not to the set piece.
- **The grammar.** The next target breathes, a taken one flares white-gold, a missed one dims. On a win the rider
  cheers or pumps and a white-gold sparkle rises at the sled; on a loss the rider slumps.
- **What is heard.** One chain for all 21 verbs: the band's build and drop at the start, a call at the card, the same
  miss (a sagging triangle), the same win (the motif over a held chord, and the lantern's bells) and the same loss
  (three bells down) (`audio/sfx.ts:1653`, `:1763`, `:1843`, `:1867`). On the produced score the card's call is the
  verb's own gesture in the mountain's instruments (`st.<verb>`); on the live band it is the same call for every
  verb. No machine is heard: not the ore train, the ropeway, the lighthouse, the guide light or the falling span.

### Each set piece: its tell, its peak, its win and loss, its sound

The tell is what in the world says the set piece is coming before the card. "Silent" is a step the sim sends that no
sound answers.

| Mountain | Set piece (verb, lens, light) | Tell in the world | Peak | Win in the world | Loss in the world | Heard during it |
| --- | --- | --- | --- | --- | --- | --- |
| Pinecrest | The First Drop (rings, wide) | Three sky rings over the flight, a dotted arc of glows from the lip, marigold chevrons; whip reveal at the lip | A ring bursts white-gold | The generic sparkle | Nothing | Ringing chords, each higher |
| Pinecrest | Mirror Lake (slide, side) | Flat white-gold line decals on the ice, from 420 m (weak at 150 m) | The drift scribed in ice blue behind the sled | The scribe turns white-gold and flares | It fades | Glassy bells, one a quarter |
| Pinecrest | Old Town (steps:hops, low, lanterns) | Rope arches of paper lanterns every 36 m, 6.4 m up | A wave of light runs ahead on each stomp | Arches flare white-gold | Arches dim | A taiko climbing two semitones a stomp |
| Frostfang | Serac Gate (collapse, side) | Lamp posts both edges, ice-blue lanterns | The fall line cracks and cornice chunks fall | Far variant: beacons flare; else the sparkle | Beacons dim | One thump as the fall closes; no sound of the fall |
| Frostfang | The Crevasse Fields (race:chase, side, aurora) | A red gondola on a cable, a station beacon | The car caught turns white-gold, a ring | The far line and beacon flare | The line dims | Silent: nothing between the card and the outcome |
| Frostfang | The Ice Cavern (gates:sit, low, dawn) | Lantern strings on a wire, a chevron, pools | Lanterns slip their strings and rise | Six firework shells over the street ahead | Nothing | A pluck and a bell climbing a step a gate |
| Ember | Cinder Gate (race:sprint, side, embers) | A signal mast, an ore skip on a cable, a beacon | Only the skip's glow changes | The far line flares | It dims | A brass stab and a falling pair as the lead flips |
| Ember | The Caldera Leap (surge, wide, embers) | A forge gate: iron masts with brazier bowls, flames climbing with speed | A roar off the lip: flames, ember columns, a ring | Far line and braziers flare | They dim | A roar off the lip (its own), or a gutter |
| Ember | Ash Market (gates:swing, low, lanterns) | As the Ice Cavern, the gates swung from 11 m pivots | Lanterns rise | The same six fireworks | Nothing | The same as the Ice Cavern |
| Sakura | Petal Steps (steps:stair, wide, petals) | A lantern arch on lacquer posts at each step's lip, pink rings on the treads | The arch behind flares, petals | Arches flare | Arches dim | The same as Old Town |
| Sakura | The Blossom Leap (flourish, wide, petals) | Two poles with paper pinwheels (flat for a spin, standing for a flip) | The wheels turn faster | Wheels spin fast, petal bursts | Wheels slow and dim | Silent |
| Sakura | Temple Town (shatter, low, lanterns) | Bronze bells on wires, chime bars, a thread of light to the snow | The bell swings, a ring and a star, chimes shatter | The generic sparkle | Nothing | A struck bronze bell, then its swing |
| Lanternfall | The Cloud Sea (follow, low) | The guide light 26 m ahead in the cloud | Its halo pulses; out of its wake it dims, violet | It climbs into the cloud and flares out | It gutters | Soft bells a step up each eighth of the wake |
| Lanternfall | The Lamp Road (kindle, low, lanterns) | Dark stone lamps among lit ones, a violet glint | A lamp catches | The road blazes, lanterns rise for 9 s | Dark lamps stay dark | A flame puff, a pluck and a bell |
| Lanternfall | The First Flame (carry, wide, lanterns) | The great lantern over the square from 760 m | The flame on its staff flares or gutters | The great lantern lights on the line | A smoke curl; it lights late, dim | Low-flame pulses, a gutter, a catch, the brazier |
| Old Run | The Bend Bells (peal, side) | Iron brackets on the bends' outside crests, bells, onlookers | A bell swings and flares | Nothing | Nothing | Silent |
| Old Run | The Labyrinth (split, low) | Banded posts and pennants at the entry, a timing board at the exit | The dial's hand sweeps; its lamp burns while you are ahead | The lamp flares | The lamp flickers out | The race's brass stab and falling pair |
| Old Run | The Horseshoe (glaze, wide) | Iron lantern posts along the hook's crest, deep crowds | The lanterns light down the line as you hold | All lit and flaring | The lit ones gutter | Silent |
| Gullhaven | The Lighthouse (beam, side) | The lighthouse, daymarks at each mark, a swinging pool of light | The pool flares | Nothing | Nothing | Silent |
| Gullhaven | The Great Geo (soar, wide) | Two banded poles with lamp heads, a dashed line on the far shelf | The lamps breathe harder in the air | The lamps flare | They flicker out | Silent |
| Gullhaven | The Sea Stacks (stacks, low) | Ink bars either side of each gap, pools | A pool flares | Nothing | Nothing | Silent |
| Gablefall | The Roof Run (chain, wide) | An iron lantern under every front eave | The roof's lantern lights | Lit lanterns brighten | Embers | Silent |
| Gablefall | Market Day (awnings, low) | Striped awnings in pairs, pools between | A frost puff off the awnings | Nothing | Pools capped low | Silent |
| Gablefall | The Washing Lines (washing, side) | Poles, ropes, sheets and a lilac scarf across each alley | The line jumps (not on Low) | Nothing | Nothing | Silent |

### What the code says is alike

- **The same kit twice.** The Ice Cavern and Ash Market: the same yoke lanterns, chevrons and pools, the same rising
  lanterns, the same fireworks, both `low`, the same sound. Old Town and Petal Steps: lantern arches lit by stomps,
  the same sound; and the last stage's climax strings are the same arches again on every mountain. The Crevasse
  Fields and Cinder Gate: the same cable, cabin and beacon kit, both `side`.
- **One pool for four verbs.** The Lighthouse, the Sea Stacks, Market Day and the Washing Lines draw the same pool of
  light (`gullhavenpieces.ts:49`, `gablefallpieces.ts:57`), flare and dim it the same way, show nothing in the world
  on a win or a loss, and are silent while they play.
- **Bells twice.** Temple Town and the Bend Bells: swinging bells that flare, the chip's words the same
  (`ui/momentcopy.ts:73`).
- **A row of lamps lit one by one, three times.** The Horseshoe, the Roof Run and the Lamp Road.
- **A far line that flares.** The Caldera, the Great Geo, both races' far ends, the Serac Gate's keystone.
- **Silent.** Eight of the nine round 9 pieces make no sound on a step (all but the Labyrinth), and so do the Crevasse
  Fields and the Blossom Leap.
- **Own looks.** The First Drop's rings, Mirror Lake's scribe, the Serac Gate's fall, the Blossom Leap's pinwheels,
  the Cloud Sea's guide light, the First Flame's great lantern, the Labyrinth's dial.
- **No win in the world beyond the sparkle.** The First Drop, Temple Town, the Serac Gate's chase, the Bend Bells, the
  Lighthouse, the Sea Stacks, Market Day, the Washing Lines.

## 2. The stages (the lab's measures, stage by stage)

`npx tsx scripts/playtest/r11-course0-stages.ts --rides 6` (the mid pilot, six seeds a mountain, heavy slot). The
course measures are the sim's own course sampled every metre, as r9-courselib.ts takes them, cut at the stage lines.
Air is the mid pilot's.

| Mountain | Stage | Metres | The parts in order (the stage line's threshold apart) | Set piece, legend | Bends/km | Turn °/km | Width m | Walled | Hazards/km | Kickers/km | Air % |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Pinecrest | 1 Timberline Glades | 0-1450 | start bowl cruise leap treerun fork | First Drop; the stag | 3.45 | 57 | 34.2 | 0% | 184 | 4.1 | 29.9 |
| Pinecrest | 2 Mirror Lake | 1450-2950 | chute lake bowl treerun leap | Mirror Lake; the fleet | 3.33 | 46 | 35.3 | 0% | 121 | 2.7 | 34.5 |
| Pinecrest | 3 Old Town Run | 2950-4500 | fork bridge street leap finish | Old Town | 1.29 | 29 | 24.3 | 44% | 76 | 0.7 | 37.0 |
| Frostfang | 1 Serac Gate | 0-1450 | start bowl cruise leap ravine bridge | Serac Gate | 3.45 | 48 | 30.2 | 36% | 27 | 4.1 | 34.6 |
| Frostfang | 2 The Crevasse Fields | 1450-2950 | street leap ravine bridge fork | Crevasse Fields | 1.33 | 24 | 25.0 | 42% | 69 | 1.3 | 34.0 |
| Frostfang | 3 The Fang | 2950-4500 | bowl tunnel bridge chute leap finish | Ice Cavern; aurora, herd | 3.23 | 37 | 26.4 | 40% | 51 | 1.3 | 25.4 |
| Ember | 1 Cinder Gate | 0-1450 | start bowl cruise leap ravine tunnel | Cinder Gate | 2.76 | 33 | 29.3 | 33% | 33 | 1.4 | 24.4 |
| Ember | 2 Ash Caldera | 1450-2950 | chute bridge fork leap ravine | Caldera Leap; eruption, wyrm | 2.67 | 30 | 24.3 | 25% | 77 | 2.0 | 42.5 |
| Ember | 3 Basalt Halls | 2950-4500 | tunnel bridge street leap finish | Ash Market | 1.94 | 13 | 20.3 | 63% | 21 | 0.0 | 13.7 |
| Sakura | 1 Petal Steps | 0-1450 | start bowl cruise leap terraces street | Petal Steps | 2.76 | 41 | 35.4 | 14% | 35 | 2.8 | 32.8 |
| Sakura | 2 The Thousand Torii | 1450-2950 | chute tunnel bridge fork leap | Blossom Leap; dragon | 2.67 | 32 | 25.4 | 29% | 117 | 0.7 | 19.3 |
| Sakura | 3 Temple Town | 2950-4500 | terraces fork leap street finish | Temple Town; cranes | 1.94 | 37 | 27.3 | 29% | 87 | 0.7 | 35.3 |
| Lanternfall | 1 The Cloud Sea | 0-1450 | start bowl cruise leap ravine switchbacks | Cloud Sea | 1.38 | 61 | 32.5 | 18% | 39 | 3.5 | 21.9 |
| Lanternfall | 2 The Lamp Road | 1450-2950 | leap fork street bridge treerun | Lamp Road; rising, lamplighter | 1.33 | 33 | 26.5 | 30% | 155 | 0.7 | 21.9 |
| Lanternfall | 3 Firstlight | 2950-4500 | benches bridge street chute leap finish | First Flame | 2.58 | 37 | 24.9 | 38% | 60 | 4.5 | 25.7 |
| Old Run | 1 The Hotel Straights | 0-950 | house, track (the Hotel's bends) | Bend Bells | 2.11 | 226 | 15.6 | 100% | 0 | 0 | 0 |
| Old Run | 2 The Labyrinth | 950-1950 | the labyrinth | Labyrinth; ballroom | 3.00 | 386 | 15.7 | 100% | 0 | 0 | 0 |
| Old Run | 3 The Horseshoe | 1950-3000 | track (the lead, the hook), outrun | Horseshoe; ghost bob | 2.86 | 230 | 15.5 | 100% | 0 | 0 | 0 |
| Gullhaven | 1 The Cape | 0-1550 | beacon, then cliff path and geo three times | Lighthouse; keeper | 4.52 | 156 | 29.6 | 100% | 0 | 0 | 33.6 |
| Gullhaven | 2 The Geos | 1550-3150 | cliff path and geo four times (the Great Geo the second) | Great Geo; fleet | 5.00 | 179 | 32.8 | 100% | 0 | 0 | 45.7 |
| Gullhaven | 3 The Harbour Road | 3150-4800 | cliff path and geo twice, descent, sheds, harbour | Sea Stacks | 2.42 | 83 | 27.3 | 100% | 0 | 0 | 20.7 |
| Gablefall | 1 Church Hill | 0-900 | nave, square, rooftops | Roof Run | 5.56 | 49 | 28.8 | 100% | 51 | 0 | 51.7 |
| Gablefall | 2 The Market | 900-1850 | rooftops (the market, the candles) | Market Day; candlemas | 4.21 | 47 | 30.4 | 100% | 66 | 0 | 45.6 |
| Gablefall | 3 The Water Stairs | 1850-2800 | rooftops (the stairs, the lamps), quay | Washing Lines; lamplighter | 5.26 | 49 | 29.8 | 100% | 44 | 0 | 38.7 |

How to read it: the three new mountains are walled the whole way (a track, a cliff path, a street of roofs), so walled
says nothing there, and the Old Run's and Gullhaven's walls are not colliders, so their hazards read 0. On those three
the stages differ in their places, not in these numbers.

**Back to back** (each stage against the one before; "alike" is within 15% on a measure, of seven: bends, turning,
width, hazards, walled, slope, air):

| Mountain | 1 to 2 | 2 to 3 | A run of kinds in both |
| --- | --- | --- | --- |
| Pinecrest | 4 of 7 | 2 of 7 | none |
| Frostfang | 3 of 7 | 3 of 7 | **leap, ravine, bridge** in stage 1 and stage 2 |
| Ember | 3 of 7 | 0 of 7 | leap, ravine (1 and 2) |
| Sakura | 1 of 7 | 3 of 7 | fork, leap (2 and 3) |
| Lanternfall | 2 of 7 | 4 of 7 | none |
| Old Run | 5 of 7 | 6 of 7 | none written (track, labyrinth, track); 1 and 3 are 6 of 7 alike |
| Gullhaven | **6 of 7** | 3 of 7 | **cliff path and geo, three times over**, in 1 and 2 |
| Gablefall | 5 of 7 | 4 of 7 | rooftops all three |

- **What "repeats a shape" means here** (my reading of section 2's bar, for the main lane to keep or change): two
  stages back to back repeat a shape if their parts as written are the same list, or share a run of three or more
  kinds in the same order, or are alike on at least 85% of the measures that say anything there (a measure both stages
  hold at 0 or at 100% is left out: walled on the three new mountains, hazards on the Old Run and Gullhaven, air on the
  Old Run). Read that way, the Old Run's 2 to 3 is 3 of 4 (its turning, 386 against 230 degrees a km, differs) and
  Gablefall's are 4 of 6 and 3 of 6: not repeats.
- **Today, by the lab, two mountains repeat a shape back to back:** Gullhaven's Cape and Geos (6 of 7 measures and the
  same alternation of cliff path and geo) and Frostfang's Serac Gate and Crevasse Fields (the same three parts in the
  same order: a leap into a ravine onto a bridge). Gablefall's three and the Old Run's two tracks are close in
  number by construction; whether they read alike is the frames' question (section 4).
- **The Dailies inherit it.** 28 Daily Mountains (one a day from 1 December, `--dailies 28`): of their 56 stage
  pairs, 6 repeat a run of three kinds back to back, every one "leap, ravine, bridge" from Frostfang's acts, and 10
  more a run of two ("leap ravine", "fork leap", "cruise leap"). The cause is the glacier's acts as written: both
  "Serac Gate" and "The Crevasse Fields" hold a ravine then a bridge (`course.ts` SCRIPTS, glacier).
- **The five's shared frame.** Every one of the five opens on the same run-in (start, bowl, cruise, leap: within 10 m
  of each other), crosses the same 190 m threshold at each stage line, and ends on a leap into the same 300 m square.
  These are the stretches a sort confuses (DECISIONS 405 found its only confusions among the five's finishes).

## 3. The contact sheets

How they were shot: the dev server at 4950, High, 1280x720, headless, one fresh browser a mountain. Each set piece is
ridden by a pool rider replayed as the player (`?demo=N`), the plainest sky only (no mood, no event), chosen by
`r11-course0-pick.mjs` so that between them the riders win and lose every set piece that any pool rider wins or loses
(20 runs over the eight). The page runs on a virtual clock once the run is going, fast-forwarded 100 ms a frame and
stepped one tick at a time for the last 2.5 s before each shot, so the lens has settled. The HUD's DOM is hidden; the
canvas's own name tags over the ghosts remain. Each log checks the sim's own account at the shot (the won mask, the
count) against the replay's.

- `sheets/verb-<verb>.png`, one a verb, each of its set pieces a row: tell (the card's moment, about 2.2 s before
  the start), peak, won (0.67 s after the decision), lost (the same, on the nearest miss among the pool's riders).
- `sheets/stages-<mountain>.png`, one a mountain, each stage a row: its start (170 m past its line, past the
  threshold), its middle, its end (80 m short of its last metre).
- Two set pieces have no frame for one outcome, because no pool rider gives it: **no pool rider ever loses the Serac
  Gate** (50 of 50 win it) and **no pool rider ever wins the Lighthouse** (0 of 53). Some are won by one or two of
  fifty: the Roof Run 1 of 53, the Blossom Leap 2, the Sea Stacks 2, Mirror Lake 3, Market Day 3, the Lamp Road 5. The
  pool is bots, not players, but a set piece nobody wins, or nobody loses, cannot show the field a win moment (see
  section 5).
- The pools' riders who win each set piece, of those who meet it (`r11-course0-pool.ts`): Pinecrest 23/50, 3/49,
  24/49; Frostfang 50/50, 48/50, 11/50; Ember 38/50, 21/50, 9/50; Sakura 28/50, 2/50, 21/50; Lanternfall 14/50, 5/50,
  39/50; the Old Run 24/49, 44/49, 17/49; Gullhaven 0/53, 10/53, 2/53; Gablefall 1/53, 3/53, 24/53 (each mountain's
  three in order down the descent).

## 4. The sorts, blind

(Written once the critics have answered.)

## 5. The plan

Each item says what changes, where in the code, its frame cost on Low and whether it touches the sim. None touches the
sim: every hook reads `sim.mo`, `sim.plays` and the director's beats, as the set pieces' worlds already do. Costs on
Low are estimates from the code (the kit's glows and decals are one draw each whatever their count, up to 72 and 56;
particles are free of draws and thinned to 0.45 on Low; Low has no post, no bloom, and lit forms clip at 1, so a Low
win must change hue, size or motion, not brightness alone). The larger ones are measured in section 7.

(Ranked by gain against cost once the sorts are in; the list below is the catalogue's.)

### The set pieces

- **S1. A sound of its own for every verb.** Today every verb shares one win, one loss and one miss; ten pieces are
  silent while they play; no machine is heard.
  - Steps voiced for the silent ten, each from its own world, in the mountain's key (`audio/sfx.ts` `moment`, the
    step branch at :1730): the Bend Bells a small brass bell (higher and drier than Temple Town's bronze); the
    Horseshoe a rising hum on the ice a quarter; the Lighthouse a low horn note at each mark; the Great Geo a wind swell
    off the lip; the Sea Stacks a surf hiss through each gap; the Roof Run a slate clack climbing a step a roof; Market
    Day a canvas thump; the Washing Lines a line's twang (a pluck bent down); the Crevasse Fields a cable's clank as a
    car is passed; the Blossom Leap the pinwheels' whirr at the lip.
  - A short sting a verb at the win, laid over the shared win (`moment` case 'won', :1843), so the motif still says
    "won" and the verb says what was won; and the live band's card call made per verb (`marqueeCue`, :1659), as the
    produced score's already is.
  - The machines heard: the ore skip's rumble, the gondola's cable hum, the span's crack and fall, the lighthouse's
    horn, the guide light's chime (one looped voice each, from the card to the decision).
  - Cost: no frame cost; one or two more voices while a set piece plays. Audio only; `tests/audioengine.test.ts`
    counts one call a card (:451), so the stings ride beside it.
- **S2. A win in the world for the eight that have none** (the First Drop, Temple Town, the Serac Gate's chase, the
  Bend Bells, the Lighthouse, the Sea Stacks, Market Day, the Washing Lines), each its own: the First Drop's three
  rings close into one ring that flies off down the valley; every bell in Temple Town swings at once; the span's lamps
  blaze behind the rider; the Old Run's onlookers throw their hats; the lighthouse's lamp flashes three times; gulls
  lift off the stacks; the market's bunting runs up the street; the washing lifts off the lines like flags.
  - Where: the 'won' branches of `verbworld.ts` beats (:325), `oldrunpieces.ts` (:253), `gullhavenpieces.ts` (:288),
    `gablefallpieces.ts` (:328).
  - Cost on Low: particles and pooled props, no new draw; the gulls reuse Gullhaven's instanced flock
    (`gullhavenworld.ts` :447). Hue and motion, not brightness.
- **S3. The most alike pair made two: the Ice Cavern and Ash Market.** Same yoke lanterns, same rising lanterns, same
  fireworks, same lens, same sound. Ash Market's gates become iron fire baskets swung on chains (the forge town's own
  light): threaded, a basket flares and spits embers; won, the street's braziers roar in turn down to the square.
  The Ice Cavern keeps its paper lanterns: won, they rise out of the cavern's mouth into the dawn, and no fireworks
  under a roof of ice.
  - Where: `verbworld.ts` gates (:408), a basket form beside `lan()`; `spirit.ts` beats (:185), the street show kept
    off a gates set piece in a tunnel.
  - Cost on Low: the basket is one pooled form (the bell pool's, flipped: no new draw); embers are particles. The
    fireworks the Ice Cavern no longer sends cost one instanced draw while up, so it saves a little.
- **S4. Old Town and Petal Steps made two** (and both apart from the last stage's climax strings, which hang the same
  lantern arches on every mountain). Old Town: bunting strung house to house in Pinecrest's colours, a stomp snapping
  a string taut and shaking the snow off the eaves; won, the windows light in a wave down the street. Petal Steps
  keeps its lacquer arches; won, a gust of petals runs up the steps past the rider.
  - Where: `verbworld.ts` steps (:852) and statics (:200, the arches); `climaxworld.ts` (:120) may take a mountain's
    own hanging (Pinecrest bunting, Frostfang ice lamps, Ember braziers, Sakura paper lanterns, Lanternfall its own).
  - Cost on Low: bunting is a merged static form a string (0 draws past the merged mesh); the wave is decals and
    glows.
- **S5. The pool of light, four times over, made four.** The Lighthouse, the Sea Stacks, Market Day and the Washing
  Lines draw the same pool and flare it the same way. Each its own mark: the Lighthouse's beam seen by day (its shaft
  today is 0.14 strong by day and plain only once the lamps are lit), sweeping onto the mark; the Sea Stacks a burst
  of spray through each gap; Market Day the awning squashing under the stomp and its snow sliding off; the Washing Lines
  the line jumping on Low too (today merged into the static mesh on Low) and its sheet flapping.
  - Where: `gullhavenpieces.ts` update (:310, the shaft's strength at :379), `gablefallpieces.ts` beats (:328).
  - Cost on Low: the shaft is one draw already present; spray is particles; the Low washing line is one small
    dynamic mesh (+1 draw while in reach).
- **S6. A camera beat a verb at the peak.** Today the lens takes one of three offsets for the whole set piece and
  never reacts. A look toward the verb's own focus, eased in and out as the legend look does (`camera.ts`
  `stepLegend`, :1438): the next bell for Temple Town and the Bend Bells, the machine for the races, the guide light,
  the lighthouse, the far shelf off a lip, the span falling behind for a glance back. And the `side` lens takes the
  place's own side (the machine's, the wall's, the sea's) instead of the key's length (`camera.ts` :815).
  - Where: `camera.ts` beats and a `moment` focus fed by each world's set piece (as `world.legendShot()` feeds the
    legend look, `world.ts` :2052).
  - Cost: CPU only, no draw, no shader: fully seen on Low. Off under reduced motion, halved in portrait, gives way in
    the air.
- **S7. A tell that is there before the card.** At the card's moment the First Drop's rings and Mirror Lake's lines
  are not yet in the frame (the rings hang past the brow; the lines are flat decals on the ice). A tall tell a verb
  where it is missing: a pair of ring-topped poles at the First Drop's lip, the lake's line as standing lanterns on
  the ice's edge.
  - Where: `verbworld.ts` statics (:200) and the kit's glows.
  - Cost on Low: a merged form and two to four glows: no new draw.
- **S8. The light beats that do nothing.** `aurora` has no consumer (the Crevasse Fields); `dawn` is a post flash,
  which Low never draws; `lanterns`, `embers` and `petals` are one sparkle in three colours, the last two over the
  mountain's own embers and petals. Wire `aurora` to the sky's aurora (a brightening while the race runs), give
  `dawn` a Low form (a glow at the cavern's mouth), and drop the sparkle where the weather already throws it.
  - Where: `spirit.ts` (:181, :478); the sky's aurora term (Frostfang's palette).
  - Cost on Low: none to a glow's worth.
- **S9. A glyph a verb on the card.** One glyph before the set piece's name (a ring, a bell, a gate, a flame, a
  machine): words unchanged, glyphs first (ART.md 10). A HUD change, so teach0's card design and the main lane's.
  - Where: `ui/notices.ts` marquee (:304), the icon set.
  - Cost: DOM only.

### The stages

- **C1. Each stage a landmark of its own, seen from its start.** (From the stage frames; written once they are in.)
- **C2. The five's shared frame.** (The run-in, the threshold, the square.)
- **C3. Gullhaven's Cape and Geos; Frostfang's two ravines.** (The lab's two back-to-back repeats.)

## 6. The course shapes

DECISIONS 433 lets the five's courses open if the gain is worth it. The case, measure by measure.

**What the lab says the five would gain.** The five's stages already differ back to back on most measures (at most 4
of 7 alike: Pinecrest 1 to 2, Lanternfall 2 to 3). Their one repeat is Frostfang's: "leap, ravine, bridge" in Serac
Gate and again in the Crevasse Fields, because the glacier's first two acts as written both hold a ravine then a
bridge. Ember's 1 to 2 ("leap, ravine") and Sakura's 2 to 3 ("fork, leap") share two kinds. A shape change on the five
would remove those runs, and with them the six "leap, ravine, bridge" repeats in 28 Dailies.

**What it would cost**, for each of the five whose course changed:
- every saved best and ghost on it archived (the save keeps old versions, but a player's best on that mountain stops
  being raced against);
- `tests/five.test.ts`'s course facts and ride digests captured again, with a note why;
- the mountain's ghost pool generated again (`npm run generate-ghosts`), and with it the ladders' medal times, the
  boards, The Twelve's times and duels on it, and any Trial calibrated there;
- the Dailies on that biome's acts change too (they deal the same acts), so a week of Dailies is not comparable
  across the change;
- the world's place grades and landmarks keyed to section kind and order (`palette.ts` PLACES, `landmarks.ts`) checked
  again on that mountain.

**What render-side work gives instead.** The Serac Gate and the Crevasse Fields are two set pieces with their own
props (lamp posts and a falling span; a gondola on a cable under the aurora), on two different ravines. If the frames
read apart (section 4), the written repeat is not a repeat a player meets.

(The recommendation follows the sort.)

## 7. The sketches, blind

(The best three, before and after, judged blind.)

## 8. What this lane changed, and what the main lane must decide

- **One dev-only fix, in two shared files** (`src/game/app.ts`, `src/game/run.ts`). `?demo=N` replays a pool record as
  the player, but fed the sim the record's inputs alone. Nearly every pool record also carries log tokens (a showdown
  won, a wisp stolen: 46 of Pinecrest's 50, 49 of Frostfang's 50), which `replayRecord` applies and the demo did not, so
  a demo left its record within seconds: Pinecrest's demo 14 won none of the three set pieces its record wins, and was
  72 m behind its record by tick 945. Now the demo queues the record's own tokens at the ticks it has them
  (`Run.queueToken`, five lines; app.ts, a `demoTokens` map and an `onStep` that chains any onStep already set). With it,
  demo 14 wins all three, as the record does. It runs only under `?demo` (dev, or `?debug`); a player's run never
  reaches it. Hunks: app.ts at the demo's `let demo = false;` (one line), at `const log = decodeLog(...)` (one line)
  and after `this.run.rivalProbe = ...` (thirteen lines); run.ts after `tokens` (five lines).
