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
  - `sort/` what the critics saw (`verbs/`, `verbs2/`, `stages/`, `same/`, `sketches/`), and their answers
    (`answers-*.json`); `keys/` which is which (never opened by a critic).
  - `sketch/` the sketches' before and after frames and logs (High and Low).
  - The plans: `plan.json` (the catalogue), `plan-pre.json` (the frames 0.67 s before each peak), `plan-sketch*.json`
    and `plan-look-pairs.json` (the sketches). The pre-peak runs wrote their logs over the catalogue's logs of the same
    runs in `raw/`; the catalogue's frames are untouched, and their logs were checked (the won mask and the count
    against the replay, every shot) before that.
- Scripts (in this worktree, nothing in the game imports them):
  - `scripts/playtest/r11-course0-stages.ts` the stages measured one by one (the lab's measures, cut at the stage
    lines), and each stage against the one before it.
  - `scripts/playtest/r11-course0-pool.ts` every pool rider's set pieces, replayed headless: who wins, who loses, and
    the ticks of the card, the peak and the decision.
  - `scripts/playtest/r11-course0-pick.mjs` the fewest plain-sky pool riders that between them win and lose every set
    piece, and the shots each run takes.
  - `scripts/playtest/r11-course0-sp.js` and `.sh` the capture: a pool rider replayed as the player (`?demo=N`) on a
    virtual clock, fast-forwarded and then stepped tick by tick into each shot, the HUD's DOM hidden;
    `r11-course0-pairs.sh` a plan whose runs carry their own query and folder, in one take of the slot.
  - `scripts/playtest/r11-course0-sheet.mjs` a grid of frames with ffmpeg (no browser), `r11-course0-sort.mjs` the
    contact sheets and the critics' blind sets.

Nothing a player sees has changed: the game files touched here are dev-only (the `?demo` fix and the `?debug&c11`
sketches, section 8).

**In short.** Today the set pieces are named by verb 62.5% of the time from their four beats, 75% with a frame before
the peak (bar 90%); one of the three verbs played twice is told apart. The stages are placed on their mountain 24 of
24, but "same stage or not" is 80% (bar 90%), and the lab finds two back-to-back shape repeats (Gullhaven 1 to 2,
Frostfang 1 to 2). The alike: one win, one loss and one miss sound for all 21 verbs and ten silent pieces; no set piece
shows a win or a loss in its own objects; the lantern on a wire hung for three verbs; the clifftop three, the Old
Run's three and Gablefall's roofs; the five's one finish stadium; a stage's place changing mid-stage, not at its line.
The plan (section 5) leads with sound, wins and losses in the world, and the clusters (the beam by day, picked blind),
then the stage lines and the new mountains' stages. Keep the five's course shapes (section 6).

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
- What the frames show, looked at by me before any critic: at the card's moment most set pieces are not yet in the
  frame (the First Drop's rings past the brow, the Ice Cavern's mouth, the Cinder Gate's skip); at the peak a gate or a
  bell is overhead, so out of the frame's top; the races' machines are slivers at the edge; the Old Run's three are the
  same white trough; Gablefall's awnings and washing barely show; the five's finish is one stadium (stands, spired
  gate, balloon, banners) in five grades.
- The First Flame is won on the line, where the run turns to its finish coast: its won frame was shot in the sketch
  batch (`c11` touches nothing of Lanternfall's) and copied to `raw/`.
- Caveat: the canvas draws some words of its own that the hidden HUD does not take with it (a trick's name over the
  rider, "N ghosts fell here", the in-world FINISH banner). A critic saw them in four strips.

## 4. The sorts, blind

Fresh critics (general-purpose, opus, extra effort), given only the frames, the verbs' or mountains' descriptions
(ART.md 15 for the mountains, as DECISIONS 405 gave it) and a neutral question. The keys are in `keys/`, outside what a
critic opened. Their full answers are summarised here; the numbers are mine against the keys.

### The set pieces, by verb (section 2's bar: 90%)

24 shuffled 2x2 sheets (tell, peak, won, lost), the 21 verbs listed with one plain line each.

- **Verbs named right: 15 of 24 (62.5%).** Three of the fifteen were guesses or got by elimination within a setting
  (Market Day "low", the Labyrinth "by elimination on the ice-track mountain", Cinder Gate "guess"): **12 of 24 read
  with medium confidence or better (50%).**
- **Read right:** the First Drop (rings, high), the Bend Bells (peal, high), the Lamp Road (kindle, high), the Roof Run
  (chain, high), Mirror Lake (slide, high), the Washing Lines, the Horseshoe, the First Flame, the Lighthouse, the Great
  Geo, the Sea Stacks, the Cloud Sea.
- **Read wrong:** Ash Market (gates, read as flourish), Old Town (steps, read as gates: its lanterns "could just as well
  be gondola cabins"), the Blossom Leap (flourish, read as steps, a guess), Petal Steps (steps, read as surge), the
  Crevasse Fields (race, read as shatter, a guess), Temple Town (shatter, read as gates), the Serac Gate (collapse, read
  as slide), the Caldera Leap (surge, read as collapse), the Ice Cavern (gates, read as race).
- **The same verb on two mountains told apart: 0 of 3.** The critic found none of the three real pairs (race, gates,
  steps); its own pairs were wrong (gates for Old Town and Temple Town, slide for Mirror Lake and the Serac Gate) or
  half right (race at Cinder Gate, by guess).
- **Most alike, its words:** the Lighthouse and the Sea Stacks ("almost the same high shot ... the lighthouse is a
  speck, no beam shows, and the stack is one black block"; the Great Geo shares the same approach and result frames);
  the Horseshoe and the Labyrinth ("same trough, same bare trees and low sun"); the Roof Run and the Washing Lines
  (both ride roof ridges in the same pale town, near-identical won frames); runner-up the Blossom Leap and Petal Steps.
- **Do not read at all:** the Labyrinth (no timer, maze or bends visible), Cinder Gate (no machine), the Ice Cavern
  ("race with no machine"), the Crevasse Fields, the Serac Gate, the Blossom Leap, Old Town; weak: Market Day (the
  awnings are never used), the Lighthouse (no beam), the Cloud Sea (the guide light lost in the fog), the Sea Stacks,
  Petal Steps, Ash Market.
- **Tells:** two of 24 announce themselves at the card's moment (Temple Town's lantern rows, the Lamp Road's dark
  lamp); six weakly; **16 give no sign of what is coming.**
- **Wins in the world:** "no set piece shows its own objects changing between winning and losing": the difference,
  where there is one, is the rider (upright or tumbling, on the roof or in the street, on the wall or the floor).

What this says: the props are mostly not in the frame at the beats a player looks at (overhead at the peak, past the
brow or round the bend at the tell, at the frame's edge), and the eight that live on the three new mountains share a
setting and a grammar. These are stills; motion helps. But section 2's bar is a critic shown frames, and today is 62.5%
against 90%.

### The stages, by mountain (section 2's bar: 90%)

24 shuffled strips (a stage's start, middle and end), eight mountains of three.

- **Mountain named right: 24 of 24 (100%)**, every one with high confidence. The bar is met for "which mountain".
- **Order within a mountain: 22 of 24 stages placed** (Sakura's first two swapped; Ember, Sakura, the Old Run and
  Gullhaven's first two only medium-low).
- **Most alike across mountains:** Frostfang's and Lanternfall's first stages (two night starts, one cold light low in
  the sky); Frostfang's and Pinecrest's last (a gold or rose sun behind a peak, then "the same finish stadium"); their
  second stages (blue-violet night runs lined with amber lights). "The five finish frames are one stadium with a
  different colour grade." The five-lantern string over the run is in five strips on four mountains.

### Same stage or not (section 2's bar: 90%)

Each mountain's start and end of each stage, six frames lettered and shuffled; group them into the three stages.

- **A fresh critic that had seen no strips: 96 of 120 pairwise calls right (80%), 12 of 24 stages paired right
  (50%).** By mountain, stages paired: Pinecrest 3/3, Gullhaven 3/3 and Gablefall 3/3 (both "low" confidence), the Old
  Run 1/3, Frostfang 1/3, Lanternfall 1/3, Ember 0/3, Sakura 0/3. (Chance is about 68% pairwise, 20% of stages.)
- The first critic, asked the same after its strips, scored 100%, but said itself it "recognised every frame on
  these sheets from the 24 strips, so I could not judge them blind": its figure does not count.
- **What both found:** a stage's last frame and the next one's first are a few hundred metres apart and always look
  like one place; "the places themselves change in the middle of a stage, not at the gate", and the charm gate's three
  icons are the only stage marker on screen. **Read as one long stretch:** the Old Run (worst: "all six frames are the
  same trough, and only the sun's colour moves"), Gablefall, Gullhaven (stages 1 and 2 "are one clifftop"), Ember (1
  and 2 both run open slope then canyon), Lanternfall (2 and 3 "one Lamp Road"). **Read as three places:** Frostfang
  and Pinecrest by light more than place, Sakura best for the fresh critic.
- The places that would tell a stage apart never appear in a start, middle or end frame: Mirror Lake's black ice, the
  Caldera's lava lake, the Thousand Torii's bars of light, the Ice Cavern, the beacon, the lighthouse at the Cape, the
  squall, the Great Geo's column, the hotel and the Labyrinth's dial, the church and the market's awnings.

### 4b. The set pieces again, with a frame before the peak

The sketches (section 7) showed the peak was shot at the moment a gate or bell passes overhead, while 0.67 s earlier
the props are in the frame. So the verb sort was run again by a second fresh critic, each set piece as a 3x2 (tell,
0.67 s before the peak, the peak / won, lost), shuffled under new names (`sort/verbs2/`, `keys/verbs2.json`,
`sort/answers-verbs2.json`). Same verbs list, same questions.

- **Verbs named right: 18 of 24 (75%)**, 14 of them with medium-low confidence or better.
- **Read wrong:** Ash Market (gates, read as steps), the Ice Cavern (gates, read as surge), Old Town (steps, read as
  gates), Petal Steps (steps, read as shatter), Temple Town (shatter, read as gates), the Caldera Leap (surge, read as
  collapse). Now read right that the first sort missed: the Crevasse Fields and Cinder Gate (both races, the gondola
  and the skip in the frame), the Serac Gate (by its span, low), the Blossom Leap (the rider upside down over the jump).
- **The same verb on two mountains told apart: 1 of 3** (the races; gates and steps not found).
- **The cause it names, in one line:** "the same yellow lantern model strung across the run ... nothing tells you
  whether to thread the gap or pop up and ring". Gates, steps' arches and shatter's bells all hang lanterns on a wire
  across the run (and the climax strings hang them again on every mountain): the three verbs share one prop.
- **Most alike:** the Washing Lines and the Roof Run ("a player sees 'ride the roofs' in both"); the Sea Stacks and the
  Lighthouse ("identical approach ... only the lighthouse separates them"); Petal Steps and Temple Town with Old Town
  close behind (the lantern strings).
- **Do not read:** the Labyrinth ("just an ice channel with bunting"), the Ice Cavern ("a dark gorge or tunnel"), the
  Serac Gate ("an intact bridge ... nothing falling or chasing"), the Sea Stacks ("no sea stacks visible"), Cinder Gate
  (the skip "a box at the frame edge"), Petal Steps; weak: the First Flame, the Great Geo, the Lighthouse.

**Today's scores against section 2's bars:**
- **Set pieces by verb: 62.5%** at the four beats (tell, peak, won, lost), **75%** with a frame before the peak added.
  Bar 90%. The same verb on two mountains told apart: 0 of 3, then 1 of 3.
- **Stages by mountain: 100%** (bar met).
- **Same stage or not: 80% pairwise, 50% of stages** (a fresh critic; bar 90%).
- **The lab:** two mountains repeat a shape back to back (Gullhaven 1 to 2, Frostfang 1 to 2), and the Dailies
  inherit Frostfang's in 6 of 56 stage pairs.

## 5. The plan

Each item says what changes, where in the code, its frame cost on Low and whether it touches the sim. None touches the
sim: every hook reads `sim.mo`, `sim.plays` and the director's beats, as the set pieces' worlds already do. Costs on
Low are estimates from the code (the kit's glows and decals are one draw each whatever their count, up to 72 and 56;
particles are free of draws and thinned to 0.45 on Low; Low has no post, no bloom, and lit forms clip at 1, so a Low
win must change hue, size or motion, not brightness alone). The larger ones are measured in section 7.

### Ranked by gain against cost

Gain is what the sorts and the catalogue say an item fixes; cost is its frame cost on Low and its build size. All are
render or audio side; none touches the sim, the courses or a saved best.

| Rank | Item | What it fixes (the evidence) | Low cost | Size |
| --- | --- | --- | --- | --- |
| 1 | **S1. A sound of its own** for every verb: the silent ten voiced, a sting a verb at the win and the loss, the machines heard | One win, one loss, one miss for all 21; ten pieces silent while they play | none (audio) | M |
| 2 | **S2. A win and a loss in the world**, the set piece's own objects changing | "No set piece shows its own objects changing between winning and losing" (the sort); the sketches' won and lost frames show none either | particles, pooled props: 0 to 1 draw | M |
| 3 | **S11. The alike clusters made apart**, the beam first: the clifftop three (S5), the Old Run's three, Gablefall's roofs, Ash Market and the Ice Cavern (S3), Old Town and Petal Steps (S4) | The critic's most alike pairs; 0 of 3 same-verb pairs told apart; the beam by day the one sketch picked cleanly | per cluster, 0 to 1 draw (beam 0, pace 0, measured) | M |
| 4 | **C1. Mark the stage line**: each stage opens on its own signature place, in sight from its threshold | The places change mid-stage, not at the gate; same stage or not 80% (bar 90%) | merged statics: 0 to 1 draw | M |
| 5 | **C2. The three new mountains' stages by dressing and light** | The Old Run, Gablefall and Gullhaven "read as one long stretch"; the lab's Gullhaven 1 to 2 repeat | statics within each kit's merged mesh: 0 draws | M |
| 6 | **S7. A tell before the card** for the 16 that show none | 16 of 24 approach frames "give no sign of what is coming" | merged statics, glows: 0 draws | S |
| 7 | **C3. The five's finish, five places** | "One stadium with a different colour grade" | one span piece in view: +1 draw on Low at the line | S |
| 8 | **S10. Frame it**: props in the lens's band and the `side` lens on the place's side; a lens look only with caps of its own | Sketched as the legend look: 15 of 16 pairs "same"; the props are in frame 0.67 s before the peak already | CPU only, 0 draws | S |
| 9 | **S8. The light beats that do nothing** | `aurora` unused, `dawn` unseen on Low | 0 to a glow | S |
| 10 | **S9. A glyph a verb on the card** | The card is the same for all 24 | DOM only | S (teach0's card) |

The details, item by item:

### The set pieces

- **S10. Frame it** (rank 8 after the sketches; section 7). First ranked the largest cause of the misreads; the
  sketch showed the props are in frame a moment before the peak, so most of that cause was the sort's own beat. At the beats a player looks at, the set piece's own
  objects are mostly out of the frame: a gate or a bell is overhead when it is threaded or rung (the low lens looks
  under it), the machine is a sliver at the edge, the guide light is lost in the cloud, and at the card's moment the
  place is still past the brow.
  - A look toward the verb's focus while it plays, eased as the legend look is (`camera.ts` `stepLegend`, :1438, fed
    from `world.ts` :2052 beside `legendShot()` and `showdownLook()`): the next gate or bell a second before it is
    reached (a lift as well as a turn, so it is in the frame's top third), the machine on its cable, the guide light,
    the lighthouse's lantern, the next dark lamp. Its focus comes from the play (`gateX`, `machineZ`, `pathX`,
    `targets`, `lamps`: all in `sim/moments.ts`, read only).
  - The `side` lens takes the place's side (the machine's cable, the wall a bell hangs on, the sea) instead of
    `key.length % 2` (`camera.ts` :815).
  - The legend look's turn is capped at 0.14 rad and its lift at 0.2; a set piece wants a little more lift (its props
    hang at 6 to 11 m), so its own caps.
  - Cost: CPU only, no draw, no shader; fully seen on Low. Off under reduced motion, halved in portrait, gives way in
    the air (as every lens move does).
- **S11. The alike clusters.** Each its own world, its own read:
  - *The clifftop three* (the Lighthouse, the Sea Stacks, the Great Geo share one approach, one sun, one fence): the
    beam's pool is laid additively on sunlit snow, so by day it is white on white and the beam never shows; lay it as
    the lantern's marigold over the snow and draw the shaft over the dark sea (sketched, section 7). The Sea Stacks:
    spray thrown up through each gap as it is threaded; the stacks themselves nearer the line. The Great Geo: its
    lit column and spindrift (ART.md 15) in sight from its approach.
  - *The Old Run's three* (one trough, one wood, one sun): the Labyrinth's split as a thing to beat, a mint light at
    the split's pace, the split's own ghost (sketched); the Horseshoe's glaze held lit as a band of light on the wall
    where it is held; the Bend Bells already read.
  - *Gablefall's roofs* (the Roof Run and the Washing Lines ride the same ridges): the washing lines and sheets
    larger and lower in the frame, flapping when rung; Market Day's awnings out over the street where a rider meets
    them (the critic never saw one used).
  - *The lantern on a wire, three verbs* (the second sort's main cause): gates, steps' arches and shatter's bells all
    hang the same paper lanterns across the run. Give each verb its own hanging thing: gates keep the paper lanterns
    and their gap; steps lose the wire across the run (each landing marked on the ground, the arches' posts as
    banners at the sides); shatter's bells grow and stand alone on their wires, no lanterns beside them; and the last
    stage's climax strings take each mountain's own hanging (`climaxworld.ts` :120) so the yellow lantern string stops
    being everywhere. Where: `verbworld.ts` gates (:408), steps (:852), shatter (:493), statics (:200).
  - *Ash Market and the Ice Cavern* (S3) and *Old Town and Petal Steps* (S4): as below, read through the line above;
    the brazier sketch showed dark baskets read as nothing, so Ash Market's own must be a light.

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

- **C1. Mark the stage line.** Today every stage opens on the same 190 m threshold with the same charm gate, and the
  place a stage is named for comes somewhere in its middle, so a stage's end and the next one's start read as one
  place. Give each stage's opening its own signature, in sight from the threshold:
  - the five: the stage's named place seen ahead from the gate (Mirror Lake's black ice and the cable car below the
    gate on Pinecrest's 2; the Fang's spire and the cavern's mouth on Frostfang's 3; the caldera's smoke column on
    Ember's 2; the first torii of the Thousand on Sakura's 2; Firstlight's paper roofs on Lanternfall's 3), by placing
    the stage's first landmark site (`landmarks.ts` SitePlan, the span and bank pieces already in each kit) within the
    first 300 m and pinning its kind per stage, so no two stages of a mountain open on the same kind;
  - the threshold's own dressing in the stage's motif (a banner or an arch over the charm gate in the next stage's
    colours: `charmgates.ts`), so the gate itself says "a new place".
  - Cost on Low: the pieces are drawn already (three a time, `landmarks.ts`); pinning a kind moves a site, it adds
    none. 0 to 1 draw where a span piece replaces a bank piece.
- **C2. The three new mountains' stages by dressing and light.** Both critics: these read as one long stretch.
  - *The Old Run:* the hotel's facade and towers in sight down the first straight; the Labyrinth's deep walls in
    shade, its banded posts and pennant wires over the track at each bend, so its entry is a gate; the Horseshoe's lake
    opening below on the outside of the hook and the two stands. Its colour script already moves from gold to rose; the
    frames show only the sun's colour moving.
  - *Gullhaven:* the lighthouse in the Cape's frames (it stands at the Cape's end but is out of shot); the squall
    actually arriving in the Geos (snow driving in, the far sea hazed, the deck lowered); the Great Geo's lit column
    and spindrift from its approach; the rose sunset and the stacks for the Harbour Road.
  - *Gablefall:* the church and its pinnacles behind and below the first roofs; the market's awnings, galleries and
    arcades over the Market's street; the river and the viaduct from the Water Stairs' first ridge.
  - Cost on Low: statics inside each world's merged meshes (`oldrunworld.ts`, `gullhavenworld.ts`,
    `gablefallworld.ts`): triangles, no draws; the squall is the weather's own (particles).
- **C3. The five's finish, five places.** One stadium kit (stands, a spired gate, a balloon, banners) graded five
  ways. Each mountain's own piece over or beside the line from its own kit: Frostfang's ice arch, Ember's basalt
  gateway, Sakura's great torii, Lanternfall's great lantern (there already, banked low), Pinecrest's spired town
  hall. Where: `landmarks.ts`, the 'finish' site (:550) and the kits' span pieces (`SPAN_KINDS`). Cost: one more piece
  mesh in view at the line, +1 draw on Low there.
- **C4. Frostfang's repeated ravine.** "Leap, ravine, bridge" is written twice (Serac Gate and the Crevasse Fields),
  but the critics read Frostfang's stages apart (blue hour and the span; the station street and the aurora). Dress
  the second ravine as the Crevasse's own (the cable and pylons overhead, the aurora) and leave the shape: see
  section 6.
- **C5. Stage order.** The named mountains' stage order is fixed by their acts; no shape repeats back to back on the
  five except Frostfang's run of three, and the Dailies inherit that one (6 of 56 stage pairs in 28 days). If the main
  lane opens the courses at all (section 6), the one change worth making is Daily-only: the deal (`course.ts`
  `compose`, :1425) refusing an order that puts the glacier's two ravine acts back to back. It changes Daily courses,
  so it rides with N1's one opening of the sim or not at all.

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

**What the sorts say.** The critics told every stage's mountain (24 of 24) and named Frostfang among the mountains
that read as three places ("blue hour and the span, then station street and aurora, then dawn"): the written repeat
is not one a player meets. What fails the bar is dressing at the seams (a stage's end and the next one's start look
like one place, on every mountain) and the three new mountains reading as one long stretch. Neither is a shape.

**Recommendation: keep the five's course shapes** (section 8's default). Opening them buys one written repeat on
Frostfang and the Dailies' copies of it, which the frames already read apart; it costs every saved best and ghost on
the mountain, the five's digests, a pool, the ladders, The Twelve's times and the Dailies' comparability. The same
money spent render-side (C1, C4) fixes what the sorts actually found.

**On the three new mountains:** Gullhaven's Cape and Geos are the one place where the lab and both critics agree (6
of 7 measures, the same alternation of cliff path and geo, "stages 1 and 2 are one clifftop"). Section 8 allows a
shape change there "only if the lab shows a gain". Recommend render first (C2: the lighthouse in the Cape's frames,
the squall arriving in the Geos, the Great Geo's column), then C3's re-sort; open Gullhaven's stage 2 shape only if
the re-sort still cannot tell the Cape from the Geos. Its cost then: Gullhaven's saved bests and ghosts archived,
its pool generated again, `tests/gullhaven.test.ts` and `gullhavenworld.test.ts` checked, and any Trial calibrated
there. The Old Run's and Gablefall's stages differ in their places already (the lab's informative measures do not
call them repeats); theirs is a dressing job.

## 7. The sketches, blind

Debug-only changes in this worktree, switched on with `?debug&c11=<name>` and off otherwise (section 8), shot at the
same ticks of the same pool runs with and without the switch, paired with `blind-pairs.mjs` (seed 11, the new side
seeded, the key in `keys/sketches.json` outside the folder shown) and judged by a fresh critic told each pair's set
piece and task and asked which version "reads more as its own", or "same".

What was sketched, and why: the top of the plan as it first stood. S10 (frame it) as the cheapest form, the legend
look pointed at the set piece's focus (`look`); and three of S11's clusters, each of which also gives its piece a
tell and a peak of its own: the beam seen by day (`beam`, the Lighthouse), the split's ghost (`pace`, the Labyrinth),
Ash Market's fire baskets (`brazier`). Sound (S1, rank 2) cannot be shown in a frame; S2 (a win in the world) is
partly in `beam` (the lantern flashes) and `pace` (the light ahead or behind).

**Result: the new frame picked in 3 of 24 pairs, the old in 1, "same" in 20** (`sort/answers-sketches.json`).

| Sketch | Pairs | New picked | Old picked | Same | The critic, in short |
| --- | --- | --- | --- | --- | --- |
| `beam`, the Lighthouse | 3 (tell, peak, lost) | 1 (the peak) | 0 | 2 | "turns a lighthouse in the scenery into 'ride in this light'"; a cooler or whiter beam would part it from the sun's gold rays |
| `pace`, the Labyrinth | 1 (peak) | 1, narrowly | 0 | 0 | sets it apart from the Bend Bells, but "a heavy colour cast ... reads like a filter or a fault", and mint may be taken for a ghost effect |
| `brazier`, Ash Market | 4 | 0 | 1 (the peak) | 3 | in the sketch the gate's lanterns are "missing": the dark baskets do not read at all |
| `look`, eight set pieces | 16 (0.67 s before the peak, and the peak) | 1 (by chance: a ghost moved off the guide light) | 0 | 15 | "camera framing shifts of a few dozen pixels ... none changes how the set piece reads" |

What it teaches, worst first:
- **The cheap lens move does nothing.** At the legend look's caps (0.14 rad, 0.16 NDC) the frames shift a few
  dozen pixels. And at 0.67 s before the peak the gates, bells, skip and gondola are already in the frame without it:
  the props are mostly out of the sort's frames because the peak was shot at the moment of passing under them, not
  because the game's lens hides them. So S10's gain was overstated, and the verb sort's 62.5% is partly a property of
  the beats chosen. **The plan moves S10 down (section 5) and C3's re-sort should add the pre-peak beat;** a second
  sort with it is in section 4b.
- **The brazier sketch hurt:** dark iron baskets with an ember read as nothing against a lit street. Ash Market's own
  read must be a light, not an object: lit baskets the size of the paper lanterns, flaming, or keep the lanterns and
  give the street its own win (S2).
- **The pace light reads apart but costs the picture:** a local light washes the near ice cyan. Keep the idea (the
  split's own ghost, a thing to beat), draw it as a small bright mote with a short trail at the crest's height, no
  wash, and say ahead or behind with its distance, not with colour on the snow.
- **The beam is the one clean win:** a cone from the lamp onto a pool ahead turns scenery into a task. Build it, in a
  cooler white than the sun's rays.

**Low counts** (`C0_TIER=low`, the same ticks, `renderer.info` over the last frame's passes; this laptop is shared, so
frame times are not given): `look` +0 draws; `pace` +0 draws (+2 to +600 triangles of particles); `beam` +0 draws
(+20 to +80 triangles); `brazier` +1 draw at the tell and the peak (the bell pool, unused on Ember until then, now
non-empty) and +28 to +466 triangles. Raw logs in `sketch/low-before/` and `sketch/low-after/`.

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
- **The sketches, dev only** (`?debug&c11=<names>`; `src/render/c11sketch.ts` reads the switch, off unless asked
  for): `brazier` in `verbworld.ts` (a basket form in the gates' per-side loop, two lines in beats) and `spirit.ts`
  (one condition on the street show); `beam` in `gullhavenpieces.ts` (the pool's blending and colours under the
  switch, the shaft's width and strength, a lantern flash); `pace` in `oldrunpieces.ts` (one block before the
  Horseshoe's lanterns); `look` in `world.ts` (`momentLook`, one more `??` in the legend chain, two imports). With no
  `c11` every one of them is a constant false and the frame is the base's. **A release built from this branch is not
  the base byte for byte:** it carries these dev-gated lines and the demo fix. Recommend: merge the demo fix (every
  capture tool's `?demo` depends on it), and leave the sketches unmerged (milestone 4 builds the real items from the
  plan; the sketches are scaffolding for section 7's pairs).
- **Shared files touched:** `src/game/app.ts` (the demo fix, three hunks as above). Not on the shared list but read by
  other lanes: `src/render/world.ts` (the look sketch). No change to `save.ts`, `contract.ts`, `ui.ts` or
  `vite.config.ts`.
- **Tests:** `npx tsc --noEmit -p .` clean at every commit. The full suite (`npx vitest run --maxWorkers=3`, heavy
  slot) after the last change under `src/`: 132 files, 2,347 tests, all passed (`shots/r11/course0/vitest.log`).

### What the main lane must decide (with my recommendation)

1. **The marquee and course plan for milestone 4 (C1 to C3):** take section 5's ranking as the order of work: a sound
   of its own (S1), a win and a loss in the world (S2), the alike clusters with the beam first (S11), mark the stage
   line (C1), the new mountains' stages (C2), a tell before the card (S7), the five's finishes (C3), then frame it
   (S10). **Recommend yes, in that order;** S8 and S9 if time allows, S9 with teach0's card.
2. **The course shapes (section 8 item 6):** **keep the five's shapes** (the default). On the three new mountains,
   change nothing yet: render first, and open Gullhaven's stage 2 shape only if C3's re-sort still cannot tell the
   Cape from the Geos. No Daily deal change (C5) unless N1 opens the sim for another reason.
3. **How C3 re-sorts:** the same sets, the same questions, the same seeds (the shots are deterministic: the same pool
   riders at the same ticks), so the before and after are like for like. **Recommend** the 3x2 sheet of section 4b
   (with the frame 0.67 s before the peak) as the bar's measure, today 75%, since the peak tick puts a gate or a bell
   overhead; and a fresh critic for "same stage or not" who has not seen the strips (the first one recognised them).
   To re-shoot: `r11-course0-pool.ts`, `r11-course0-pick.mjs`, `r11-course0-sp.sh` (and `r11-course0-pairs.sh` with
   `plan-pre.json` for the pre-peak frames), then `r11-course0-sort.mjs`.
4. **What "repeats a shape back to back" means** for section 2's lab bar: **recommend** the reading in section 2 (the
   same parts, a shared run of three kinds, or 85% of the informative measures alike).
5. **The set pieces the field never wins or never loses** (no pool rider wins the Lighthouse, 0 of 53; none loses the
   Serac Gate, 50 of 50; the Roof Run is won by 1 of 53): not a C0 item and a sim matter (the variants' tunes), so
   **recommend** noting it for the round's balance pass and leaving the sim closed for it this round; the win moments
   of S2 matter little where nobody wins.
6. **Low's budget for this work:** P5 allows 0.5 ms a frame at Low for milestone 4's refinements. The sketches'
   counts on Low (section 7) are 0 draws for the look, the pace light and the beam, and +1 for the brazier (its basket
   pool): **recommend** holding milestone 4 to 0 new draws per set piece on Low, pooled forms and particles only.

### Text the main lane may take for DECISIONS

> **C0, the set pieces and stages catalogued and sorted blind** (`r11-course0`, `notes/r11-course0.md`; frames and
> raw output in `shots/r11/course0/`). Every set piece shot won and lost by pool riders replayed as the player, every
> stage at its start, middle and end, High, 1280x720, on a virtual clock. Fresh critics, blind: the set pieces named by
> verb 62.5% at four beats and 75% with a frame before the peak (bar 90%), one of three twice-played verbs told apart;
> the stages placed on their mountain 24 of 24; same stage or not 80% (bar 90%). The lab, stage by stage: Gullhaven's
> Cape and Geos and Frostfang's two ravine acts repeat a shape back to back, and the Dailies inherit the second. The
> code: one win, one loss and one miss sound for every verb, ten pieces silent; no win or loss in a set piece's own
> objects; three verbs hang one lantern on a wire. The plan, ranked by gain against cost, all render or audio side, 0
> new draws a set piece on Low: a sound of its own, a win and a loss in the world, the alike clusters (the beam by day
> picked blind), the stage lines, the new mountains' stages, tells, the five's finishes, then the lens. The five's
> course shapes kept; Gullhaven's stage 2 opened only if C3's re-sort still fails after its dressing. A dev-only fix:
> `?demo` replays its record's own tokens, so captures show the run the record holds.
