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

(The table and the back-to-back reading follow in section 4, with the frames.)
