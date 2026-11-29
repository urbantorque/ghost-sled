# Round 10, the sketch lane (D0's design half)

Status: done for the stop. The four pages are built, shot at every size (the last shots in `shots/r10/sketch/pages4/`,
the upright boost lesson in `pages5/`) and judged in two rounds each (section 8). Pages, rules and copy here are what
the owner approves at the stop; milestone 3 builds from them.

Milestone 0 changes nothing a player sees. This lane adds pages under `prototypes/r10/` (the game never imports from
there), three capture scripts (`scripts/playtest/r10-sketch-frames.js` and `.sh`, `r10-sketch-shots.js` and `.sh`) and
one additive option on a shared script (`blind-pairs.mjs --ext`, png by default, so a run without it is unchanged).
Nothing under `src/` or `tests/` changes, so a release built from this branch is the round's base byte for byte.

## 1. Where everything is

- **The pages** (dev server, `npx vite --port 4950 --host 127.0.0.1 --strictPort`, then
  `http://127.0.0.1:4950/prototypes/r10/index.html`):
  - `prototypes/r10/index.html`, a short index;
  - `prototypes/r10/hud/`, the HUD in eight states;
  - `prototypes/r10/first-minute/`, the storyboard by second, the lessons in every input, the beats live;
  - `prototypes/r10/results/`, a first, a fifth and a fiftieth finish, and Details;
  - `prototypes/r10/cards/`, the card system as a sheet, with a live slot that keeps the one-card rule.
  - Every state opens at its real size from a viewer (CrazyGames' 907 x 510, 800 x 450, 1080 x 607 and 1920 x 1080 at
    DPR 1, and our 1280 x 720 and 390 x 844), keys, touch or pad. `prototypes/r10/screen.html?page=<hud|teach|results>&s=<state>&input=<keys|touch|pad>`
    is one screen on its own.
- **The backdrops** (`prototypes/r10/frames/`, 32 JPEGs, 3.9 MB): captured on the dev server by
  `r10-sketch-frames.sh`. A pool rider is replayed as the player (`?demo=N`) on a virtual clock, as `stills.js` does,
  so a mark is the same tick on a desk and a phone. Each mark is shot twice: today's HUD as the game draws it, and the
  canvas alone (the DOM hidden; labels drawn in the canvas stay). The first ride is a fresh save on Pinecrest (the
  pool's slowest finisher, Clear Skies); run 50 is the `mid-50` fixture on Ember; the near-finish is Pinecrest
  (demo 3); the results are the review's pinned finish on a fresh save, `mid-5` and `mid-50`.
- **Everything captured** is in the main checkout's `shots/r10/sketch/` (git-ignored): `frames/` (both shots of every
  mark, desk and phone, and the rows every quarter second in `desk-ride-first.json`), `pages/` to `pages5/` (every
  prototype state at every size after each round of fixes, the owner's pages whole, and each shoot's report of words,
  clipping, small type, small targets and console errors in `land.json` and `tall.json`), `pairs1/` to `pairs3/` and
  `cards1/`, `cards2/` (the critics' folders; keys in `keys/`).
- **Landscape sizes share one frame.** Every CrazyGames size is 16:9, so one 1280 x 720 frame covers them all; the
  canvas's own labels are drawn at that frame's scale (a little small at 800 x 450, a little soft at 1920 x 1080).

## 2. What the other lanes' notes gave this, and which version

- **The play lane's inventory** (`r10-play` at 4b725f7, version 1, from the code): every HUD element and card, when it
  shows and why. Its table is the "today" this design replaces, element by element (section 3's last list). Also from
  it: CrazyGames' smallest desktop iframe is 821 x 462, not 907 x 510 (the pages hold at 800 x 450, below it).
- **The words lane's word list and voice** (`r10-words` at e7c6ded, its draft before its critic): level (not Rider
  Rank), boost (not dash), perfect landing, lights, rings, "You passed Old Wren", "2 falls left", "2 more ghosts open
  Frostfang", "Tricks and lights fill your lantern", "Your lantern saved you", "What it paid" as a sum and one line. Every
  string on the pages is in its voice: second person, verbs first on buttons, numbers with their words, no em dashes, no
  exclamation marks. Two of its draft strings did not survive this lane's critics: "Stay up" (read as "stay in the air";
  here "Don't fall") and "Race to the banner" (no banner on screen; here "Race ends in 140 m").
- **Where this design differs from the words lane's draft** (for the main lane):
  - *The charm.* The words lane names it on run 1 at the start arch. Here run 1 teaches only steer, crouch and jump
    in its first 20 s, and the arch comes at 4 to 5 s, between steer and crouch; so the arch says nothing on run 1 and
    its one line moves to run 2's arch.
  - *The lantern and the boost.* The words lane says the lantern when the first cell lights on run 1 and the boost at
    the first full lantern. The brief makes the lantern run 2's lesson, so here run 1 keeps the lantern off screen (it
    still works: "Your lantern saved you" when it takes a hit) and run 2 says it, then the boost.
  - *Level and XP on the first results.* The words lane introduces both there. Here a first finish's card names only
    what the run showed (the ghosts passed, the next mountain, the gifts picked up), and the level joins from run 2.
  - *The lip.* "Let go at the lip" is five words; a lesson here is three or fewer ("Release to jump").

## 3. The HUD (`prototypes/r10/hud/`)

**Four things stay on screen,** position and time first:

| Thing | Where | Size (the HUD's unit `--hu`: 14 px at 450 and 510 tall, 15.1 at 607, 16.5 at 720, 21 at 1080, 14 upright) | From |
| --- | --- | --- | --- |
| The place | top left, the biggest figure | the numeral 2.9 hu italic 900 (41 px at 450, 48 at 720, 61 at 1080), "nd" 1.45 hu, "of 6" 1 hu 800; gold-white in 1st | once the field settles (about 1 s) |
| The time | under the place | 1.55 hu italic 900, tabular | the start |
| The lantern | top right, before pause; on touch a round button over the right thumb (44% up when upright) | three cells 0.7 by 1.15 hu on an ink pill 2.5 hu tall; "Boost" and its key (E, X) beside them once the boost is taught; touch button 60 to 78 px, its word under it | run 2, the moment it is first lit |
| Pause | top right corner | a pill at least 44 px, its glyph and its key (P, Start); on touch the glyph alone | always |

**Everything else shows when it matters and is gone within 2 s:**

| What | Where | When it shows | When it goes | Words |
| --- | --- | --- | --- | --- |
| A place change | an arrow and a count beside the place | a pass or being passed | 1.5 s | "1" |
| The score | under the time, 0.86 hu | a combo pays into it (the callout says "Combo +4,296") | 2 s | "15,942 points" |
| The line to the finish | under the time, an ink chip with the flag, 0.95 hu | the last 300 m | the line | "120 m to the line" |
| The race pill | top centre | a rider within 10 m, a race to a line of light on, or the last 300 m | 2 s after none of these holds | "Juno Vale 3 m ahead"; under it in a race "Beat Juno in 140 m" and a bar |
| One card | top centre (the pill waits for it; upright, the top centre steps under the place and the time) | a danger, a set piece, a race starting, a thing met for the first time, a stage | section 6 | section 6 |
| One callout line | under the card or pill | a pass, a landing, a trick, a fall | 1.5 s; the next waits its turn or is dropped | four words or fewer: "You passed Old Wren", "Good jump", "Combo +4,296", "2 falls left" |
| The combo | the callout line's place | 3 moves or 1,500 at stake | when it pays or is lost | "×3 3,291 points"; amber with "Don't fall" while a big one's clock runs out |
| A lesson | the foot of the screen beside the sled, steer under it (keys, pad); over its thumb, pointing at it (touch) | section 4 | section 4 | three words or fewer |
| Touch zones | left 60% drag, right 40% hold, a soft pool each, each ring with its word while no lesson is up | from the start | each zone's pool and word once that zone has been used | "Drag to steer", "Hold to crouch" |
| The lantern button (touch) | over the right thumb, its word under it | run 2, first lit | never | "Lantern", then "Boost" |

**What leaves the HUD** (the play lane's table, each now said once or not at all): the bare score figure (waits for a
bank), the distance (gone; the line to the finish in the last 300 m), the stage line (a card at each stage), the get-up
pips (a callout after a fall, "2 falls left"), the mood chip and the event countdown (a danger card when it matters),
"AT STAKE" ("Don't fall"), "FLOW" (nothing until run 11), the landing stamp across the middle (a callout line), the drift
and slipstream pills (the moves are callouts), "level", "neck and neck" and "SHOWDOWN" (the pill's gap and the race
card), "Best in 240 m" (a callout at 100 m, gold-white).

**States shown, each over its own frame:** a first ride quiet (run 1, 4 s, three things on screen), a pass (3 s), a
race with a rider (12 s), the lantern first lit (run 2, 13 s), a set piece (25 s, The First Drop), a combo about to pay
(run 50, Ember mid-carve), the combo paid (44 s), the last 300 m (Pinecrest's finish street). Each at the six sizes.

**For milestone 1 (the scene, not the HUD):** the rider and a garage trail hide the course in the run-50 frames.
The camera should hold its straight-line distance and height through a wall ride and a hard carve (it steps in today),
so the rider stays a fifth of the frame's height (ART.md 5) and the road shows over the hat; a trail's shapes should
stay under the rider's shoulder line and out of the middle third, fading over their last 40% and at the lens; ribbons
off the runners stop at the hat's height. Owners: `src/render/camera.ts`, the trails in `src/render/` (the garage's
trail builders), ART.md 5's trail paragraph.

## 4. The first minute (`prototypes/r10/first-minute/`)

**The storyboard** is on the page, by second, from a captured first ride (its rows every quarter second are in
`shots/r10/sketch/frames/desk-ride-first.json`). In short, on Pinecrest:

- **0 s, the gate:** "Steer" (A, left, right, D; touch "Drag to steer" over the left thumb; a pad's stick). Goes the moment the
  player steers past a third of full lock (this rider at 1.2 s), or after 8 s.
- **2 s:** a pass, "You passed Old Wren", the place's arrow.
- **3 to 5 s:** a charm arch and the first lights: nothing said on run 1.
- **5 s, the first long straight:** "Hold to crouch" (Space; touch "Hold to crouch" over the right thumb; A). Goes
  once held 0.4 s; the crouch is about 3 m/s faster on a straight, so it pays at once.
- **7.5 s, the drop 1 s ahead, still holding:** "Release to jump" (every input). Goes when the sled leaves
  the snow (8.5 s). Released at the lip: "Good jump".
- **9 to 20 s:** no new lesson. The race pill for Juno Vale, "You took the lead" at 12.5 s, a fall at 14.5 s ("Wipeout",
  then "2 falls left"), riders passing.
- So by 8.5 s this rider has steered, crouched and jumped, inside the bar's 20 s.

**What happens when the player does or does not**, **the runs after** (run 2 the lantern and the boost, run 3 the
landing, run 4 on one lesson a run at most: the drift, a spin, a flip, riding behind ghosts) and **skipping** (today’s
Control Hints switch in Settings; nothing pauses or waits for a press) are on the page, as rules.

**Lessons, every input** (three words or fewer each):

| Lesson | Keys | Touch | Pad |
| --- | --- | --- | --- |
| steer | A, left, "Steer", right, D | drag ring "Drag to steer" | stick "Steer" |
| crouch | Space "Hold to crouch" | hold ring "Hold to crouch" | A "Hold to crouch" |
| jump | Space "Release to jump" | hold ring "Release to jump" | A "Release to jump" |
| boost (run 2) | E "Press to boost" | the lantern button "Tap to boost" | X "Press to boost" |
| land (run 3) | Space "Tap when landing" | tap ring "Tap when landing" | A "Tap when landing" |
| drift (run 4 on) | Space D "Hold and turn" | hold and drag "Hold and drag" | A and stick "Hold and turn" |

**Glyphs,** drawn in CSS and the game's own icon paths (no image or font files): a key is a pill at least half again as
wide as it is tall with its lip; a pad's face button a round cap with a 2 px rim and no lip; the stick bare; a touch
glyph a ring on an ink disc (drag with its arrows, hold filled, tap a dot, lift a ring with a lip above).

**Sizes and places:** a lesson is an ink pill 2.6 em tall at 1.25 hu (17.5 px at 450, 20.5 at 720, 26 at 1080); a
keycap 1.95 em tall and never under 11 px. Keys and pad: at the foot of the screen, the safe edge plus 2 px up; steer
centred under the rider (its keys either side), every other lesson beside the sled, its left edge at 61% across, so it
never meets the runners. Touch: the thumbs' rings (3.6 hu) rest at 15% and 85% across and 9% up in landscape, 24% and
76% across and 7% up upright, and never move. In landscape a lesson stands over its ring with a tail pointing down at
it. Upright it hangs from the screen's edge on its thumb's side, its foot at 23% of the height (clear of the thumbs'
band, ART.md 10), with a line down to its ring. The boost's lesson points at the lantern button from its left. A touch
lesson has no glyph of its own: its ring is its glyph.

## 5. The first results (`prototypes/r10/results/`)

Round 9's three beats stand (how you did at 0 ms, the card turning at 380 ms, the button at 760 ms, the rest at 912 ms;
reduced motion shows the end). The rules, on the page, in short: a first finish's one button is Run Again with the
next goal as its reason ("2 more ghosts open Frostfang"); its card names only what the run showed (the next mountain
with its picture, 2 of 4 ghosts passed in mint, the gifts picked up); its other buttons are Home and Details, quiet. Run
5: the new mountain is the card and the button ("Ride Frostfang"), the garage the one secondary, Run Again, Home and
Details quiet, the level's bar at the card's foot. Run 50: a new hour ("Gablefall at Evensong. Pick it under Ride."),
the day's goal as Run Again's reason, Double Gifts (with an "Ad" tag) and Photo. Details: the race, "What it paid" as a sum and one line ("+77 gifts, +401 XP. Most of it for your
new best."), and at run 50 keeping the run.

Sizes: the place clamp(64 px, 15 vmin, 150 px) italic 900 (upright clamp(56 px, 19 vw, 80 px)), gold-white for a win and
the silver step for a podium; the time clamp(26 px, 5 vmin, 52 px) with its fact beside it on one row, so the head
ends above the rider; the column min(440 px, 38 vw) at the bottom right; the card's picture 2:1, 88 to 132 px wide,
beside its name; the button 64 px tall (56 px under 520 px tall); every other button 44 px tall; upright, the head at
the top and the column across the foot. Details hides the column under it.

## 6. One card system (`prototypes/r10/cards/`)

- **Sizes (one shape: ink at 86%, the 18 px radius, the inner hairline; at most 30 em wide; hu is 16.5 px at 720):**
  small (a stage, a race starting, a notice: the title 1.3 hu italic 900, the line 0.9 hu 800, no glyph); middle (a
  thing met for the first time: its glyph on a 2.3 hu marigold-tinted disc, its name 1.15 hu, a line of what it does and
  its control at 1 hu, "Tricks and lights fill it. Press E to boost."); large (a set piece: its name 1.3 hu, what to do
  in marigold 0.9 hu, the count as dots and words, a marigold hairline, at least 15 em wide). A danger is solid ink with
  a 2 px off-white edge and its glyph on an off-white disc, in at 160 ms.
- **Glyphs:** the game's own family (`src/ui/icons.ts`), one a card at most (a first time and a danger wear one; a set
  piece, a race and a stage do not), one meaning each: the lantern, a rider you race (the ghost), the finish (the flag),
  an avalanche, any other danger, a boost, gifts, a place (the trophy), a time to beat, done. The star stays a signature
  rider's emblem.
- **Motion:** in from the top edge, 10 px and from nothing, 240 ms ease-out (a danger 160 ms); held 2.5 s (first time,
  danger), 2 s (a race starting, a stage, a notice), or until its piece starts (a set piece, which then settles into its
  chip: the same card a step down the type scale, its title at 1 hu, its line gone); out the way it came, 200 ms
  ease-in. Transform and opacity only; reduced motion keeps the times and drops the move.
- **One at a time:** a danger, a set piece, a race starting, a first time, a stage or notice. A higher card takes the
  slot (the lower goes up and waits); a lower one waits. A set piece's chip and a race's pill hold the slot while their
  piece runs; a race that starts during a set piece shows as its pill when the chip goes. A race, stage or notice that
  has waited 3 s is dropped; a first-time card shows only on the snow, out of a set piece, within 5 s of its moment, or
  waits for the next time that thing happens. Missions, rewards, the level, stickers and challenges never show in a run:
  they wait for the results (a change to ART.md 10, which lets a mission play after a landing's stamp).
- **The layers, and nothing else:** the slot (top centre), one callout line under it, one lesson lane, the corners.
  Today's stamps across the middle and the cash-in's figure become the callout line.

## 7. Today, counted (the first 30 s of a first ride, `desk-ride-first.json`)

What today's game puts on screen in a first ride's first 30 s, read from the DOM at each second: the charms' names
("CRANE'S MEMORY: NEW TRICKS PAY · LAST LAMP: A LAST WARD · COMET'S TAIL: LONG DASHES"), the mood reveal ("Run mood:
Clear Skies. A clean run. Watch for Avalanche. Outrun it: +2,000 style"), "Chase Old Wren. Your rival this run.",
"neck and neck", "PASSED", "Release to pop", "Tap as the ring closes", "+2,713 x2 FLOW 5,426 AT STAKE", "PERFECT LANDING
STOMP +809 · NEW PAPER WHEEL 540 +1,751", "DOUBLE STOMP", "WIPEOUT", "SURVIVED TUMBLER'S GATE", "Avalanche in 400 m",
"Dash: spend a lantern, or keep it as a ward", "Tuck in behind a ghost", "THE FIRST DROP Ring 0 of 3", "DUEL", "1 MORE
GHOST OPENS FROSTFANG GLACIER", "HELD OFF" and "Steer in the air to spin": six lessons (steer, pop, landing, spin,
dash, slipstream) in 30 s, two of them crossfading over each other at 12 s and 14 s (frames
`desk-s12-today.jpg`, `desk-s14-today.jpg`). A first ride also rolls an event (this one an avalanche at 18 s).

## 8. The critics

How they ran: a fresh general-purpose agent (opus, extra-high effort) per page and round, given only ART.md and a folder of
blind pairs (`scripts/playtest/r10-sketch-pairs.mjs` then `blind-pairs.mjs --ext jpg`: today's frame of a moment against
the prototype over the same tick's clean frame, desk 1280 x 720 and phone 390 x 844 at DPR 2, the prototype on a seeded
side, the keys in `shots/r10/sketch/keys/`), and a neutral question: which reads more clearly to a new player, what would
they do next, a score of 1 to 10 for each, the worst fault in each. They were told nothing of which side is which or what
changed.

**A caveat on today's results frames.** The capture carries the rider to the line to get a finish in seconds (as the
review did), so today's results read "0:06.3" and "a new best, 105.9 s quicker". The results critic named it and
scored today down for it; it also said today loses every pair on its words alone. Treat today's results scores as a little
low.

### Round 1 (frames in `shots/r10/sketch/pages/`, pairs in `pairs1/`)

| Page | Pairs | The prototype picked | Mean score, prototype | Mean score, today |
| --- | --- | --- | --- | --- |
| The HUD | 16 (8 desk, 8 phone) | 16 of 16 | 7.7 | 4.1 |
| The results | 6 (3 desk, 3 phone) | 6 of 6 | 8.0 | 4.3 |

What they found in the prototype, worst first, and what changed:

- **Touch controls had no words** (HUD, phone): a lone round button over the right thumb, and the thumbs' rings
  without a lesson said nothing. Now each ring wears its word while its zone wears its pool ("Drag to steer", "Hold"), and
  the lantern button has its word under it ("Lantern", then "Boost" once taught).
- **On a phone the callout met the place and pause** ("You passed Old Wren" over the place's arrow). Upright, the top
  centre now steps down under the place and the time.
- **The results' fact sat over the rider's face on a phone** (run 5 and 50). Upright, the time and its fact now share a
  row and the place is a step smaller, so the head block ends above the rider.
- **"Double Gifts" did not say it plays an ad.** It now carries an "Ad" tag (three words on the button stay three).
- **Bare figures:** "Garage 331" (now its glyph and "331 gifts"), "×3 3,291" (now "×3 3,291 points").
- **"Banked +4,296" was jargon and printed the figure twice.** The callout says "Combo paid +4,296"; the line under the
  time says only the score it made.
- **"Stay up" read as "stay in the air"** (the words lane's draft). The combo's risk now says "Don't fall", the game's own
  word for it ("2 falls left").
- **"140 m to the banner" with no banner on screen** (the words lane's draft). Now "Race ends in 140 m".
- **The lantern card said what fills it, not what it is for.** Now "Tricks and lights fill it. Use it to boost.", with
  the key on the meter as the boost lesson follows.
- **"120 m to the line" was thin type over a busy street.** Now an ink chip with the finish's flag.
- **The "st" floated away from a tall "1"** on the results. Tightened.
- Smaller, kept as designed: on run 1 the lantern is off screen though the run holds charge (the brief makes it run 2's
  lesson); the charm arch says nothing on run 1; a first finish reads "1st of 6" beside "2 of 4 ghosts passed" (true to
  the game: riders who started behind you do not count as passed). The canvas's edge chip shows a figure with no name
  ("13 m"): that is today's `render/labels.ts`, in the backdrop, for milestone 3.
- Also noted: a state's figures now follow the phone's own capture where the field differed (run 50 is 4th on the
  phone and 6th on the desk at the same tick), and every state's clock matches its frame's second.

### Round 2 (frames in `pages2/`, pairs in `pairs2/`; fresh critics; the first minute's first round; the cards' only)

| Page | Pairs | The prototype picked | Mean score, prototype | Mean score, today |
| --- | --- | --- | --- | --- |
| The HUD (round 2) | 16 | 16 of 16 | 8.2 | 4.5 |
| The results (round 2) | 6 | 6 of 6 | 8.0 | 4.0 |
| The first minute (round 1) | 12 (6 desk on keys, 6 phone on touch) | 12 of 12 | 7.1 | 3.1 |
| The cards (one critic: today's frames against this system's frames and its sheet) | | this system | 7 | 3; the sheet as a system to build from: 5 |

Faults found, worst first, and what changed after round 2:

- **The first minute: "Tap to land" stood under the lantern button's word on a phone**, so it read as "tap Boost to
  land". The lantern button now sits higher upright (44% up), the thumb ring stays on the thumb and only the lesson rises
  over it, and a touch lesson now points at its control with a small tail, so it reads as a label and not as a button.
- **The first minute: two things at the first second on a phone** (the steer lesson and a "Hold" word with its ring
  moved off the thumb). A ring's word now shows only while no lesson is up, and the ring stays on the thumb.
- **"Lift to jump" did not say lift what.** Touch now says "Release to jump" too. "Tap to land" read as "come down now":
  it is "Tap when landing".
- **The desktop lesson clipped the sled's runners** where the sled sits low. Every lesson but steer now stands beside the
  sled (its left edge at 57% across); steer stays under the rider with its keys either side.
- **The dashed line between the touch zones ran through the rider's scarf.** Gone; the pools say the zones.
- **The HUD: "Hold" on a phone, alone and far from its ring, said nothing of what holding does.** The ring's word is
  "Hold to crouch".
- **The HUD: the race pill covered "120 m to the line" on a phone.** Upright, the top centre steps further down when a
  third line is under the time.
- **The HUD: "Race ends in 140 m" read as the whole run ending.** Now "Beat Juno in 140 m".
- **The HUD: the lantern pill's E had no word.** Once the boost is taught the meter says "Boost" beside its key.
- **The HUD: "Combo paid" read oddly.** The callout is "Combo +4,296".
- **The results: the run-50 reward was opaque** ("Gablefall at Evensong", "Level 25" twice). The card says "New hour",
  its name and "Pick it under Ride."; the level is said once, on its bar.
- **The results: "1st of 6" beside "2 of 4 ghosts passed"** read as a contradiction. A first finish is now 4th of 6 with
  2 passed (a first rider's likely race; the backdrop's pose is a winner's, a capture limit).
- **The results: run 5 had too many pulls and two gift figures.** The garage is the one secondary, without its figure;
  Run Again, Home and Details are quiet.
- **The results: the picture band read as a placeholder.** The mountain's picture is now whole (2:1, as `art.ts` draws
  it) beside its name.
- **The results: on a desk the fact touched the rider's raised mitt.** The time and its fact share a row on every form.
- **The cards' sheet gave no sizes, put the chip between type steps, gave glyphs two meanings, and said nothing of the
  layers that collide today.** It now gives each size in the HUD's unit and in px, the chip as a step down the type
  scale (no scale transform), one meaning a glyph (no star, which is a signature rider's emblem), the danger card solid
  with a 2 px off-white edge and its glyph, in at 160 ms, what holds the slot (a set piece's chip, a race's pill) and what
  waits, when a first-time card may show (on the snow, not in a set piece, within 5 s of its moment), and the layers: the
  slot, one callout line, one lesson lane, the corners, nothing across the middle.
- **The cards: the first-time card did not name its control.** "Tricks and lights fill it." is followed by the control in
  the input in use: "Press E to boost.", "Tap it to boost.", "Press X to boost."
- Kept, for the owner: the lantern off screen on run 1 (both HUD critics flagged it again at the set piece; section 11).

### Round 3 (the first minute's second round, the cards' second; frames in `pages4/`, `pages5/`)

| Page | Pairs | The prototype picked | Mean score, prototype | Mean score, today |
| --- | --- | --- | --- | --- |
| The first minute (round 2) | 12 | 12 of 12 | 7.5 (round 1: 7.1) | 3.4 |
| The cards (round 2) | | this system | 7 | 3; the sheet as a system to build from: 6 (round 1: 5) |

Before this round, from the lane's own look at `pages3/`: on a phone "Tap when landing" ran off the screen beside the
right thumb, and "Tap to boost" stood over the rider's hat. Upright, a lesson now hangs from the screen's edge on its
thumb's side, its foot at 23% of the height, with a line down to its ring; the boost lesson stands over the lantern
button. Desk lessons start at 61% across, clear of the runners. Shot again at every size: no console errors, nothing
clipped, nothing under 11 px, no button under 44 px.

Not fixed here, carried to milestone 3 (the round was the last at the stop), worst first:

- **The first minute: on a phone the landing lesson covers part of the landing ring it times, and the marigold-ringed
  Boost button above it, the last thing taught to tap, invites the wrong tap.** Milestone 3: upright, the landing lesson
  hangs on the ring's far side from the landing shadow, and the lantern button dims while a landing lesson is up.
- **"Release to jump" assumes the hold.** The rule on the page covers it (not holding at the lip: "Hold to crouch"
  first), but the frames show only the held case; milestone 3 builds both. On a phone the lesson's foot grazes the sled's
  runner in two frames.
- **"Good jump" names no input, and in the air a phone shows no control.** Milestone 3: the callout flashes the key or
  the ring that made the jump.
- **The cards: the boost is taught by a once-a-save card of ten words.** The page's order is the card ("Lantern lit"),
  then the boost lesson in the lane (run 2) until it is done; the sheet should say so, and on touch the card should not
  carry the control ("Tap it to boost" sits far from the button). Milestone 3: the card names the thing, the lesson
  teaches the control.
- **The cards: a danger reads too like a first-time card** (ink, a glyph on a disc, a 2 px edge, 80 ms sooner).
  Milestone 3: its own shape cue (its edge the full off-white, no disc, the glyph bare) and the danger's lead time and
  list (an avalanche, the yeti) written down.
- **The cards: the sizes and times sit off the kit.** 1.3, 1.15, 1 and 0.9 hu are not `tokens.css`'s eight sizes, and
  160 ms, 200 ms and an ease-in are not its four durations and two easings. Milestone 3 maps them onto the kit
  (`--fs-xl`, `--fs-l`, `--fs-m`, `--fs-s`; `--dur-tap` for the danger, `--dur-enter` in and out).
- **The cards: outcomes and the phone are not on the sheet.** A set piece won or lost (ART.md 14: the chip rimmed in
  marigold, or the loss said plainly in off-white) and a race's result (ART.md 10: the pill holds it 1.5 s) stand as
  today. Upright, the slot steps under the place and the time (5.4 em, 7.6 em with a third line under the time; section
  3), which the sheet should repeat.
- **The cards: "Race Juno Vale / Be first in 300 m" and the pill's "Beat Juno in 140 m"** say one race two ways; one
  wording for both ("Beat Juno in 300 m", then the pill counts down).
- **Small:** a one-letter key at 11 px (P, E) is 1.33 times as wide as it is tall, under ART.md 10's half again; the
  canvas's edge chip ("13 m") carries no name or word (`render/labels.ts`); the avalanche mirror and its meter keep
  today's place during a chase, which the sheet does not name.

## 9. The web-design-guidelines check

Run against the pages' code (the skill fetches Vercel's Web Interface Guidelines; read file by file). Found and fixed:
keycaps in the lantern and pause pills drew at 9.8 px at 450 tall (now never under 11 px); the touch lantern button had
no focus ring, no `touch-action` and no hover; `.pause` and the results' buttons had no hover state; every lesson
carried `role="status"`, the storyboard's static ones too (now only a live one); a figure and its unit could part at a
line's end ("1.6 | s"; now a non-breaking space); the results' buttons were sentence case where the game's are Title Case
("Watch Your Run"); an unused world-cue style. Passing: `lang`, `theme-color` and `color-scheme`, labels on every
icon-only control, visible focus everywhere (the game's own two-tone ring), state in the URL (the viewer's hash), image
sizes and lazy loading, safe-area insets, motion on transform and opacity only, reduced motion honoured, no zoom
disabled. The shot script counts every frame's visible words, anything clipped or off screen, text under 11 px and
buttons under 44 px: after the fixes, none at any size (Details' rows below the fold scroll, as they should).

## 10. For milestone 1 and milestone 3, by file

Milestone 1 (the scene): section 3's camera and trail note (`src/render/camera.ts`, the trails' builders, ART.md 5).

Milestone 3 (the HUD, the teaching, the results, the cards). The words are the words lane's deck; the places, sizes and
rules are these pages':

- `src/ui/hud.ts` and `style.css` (the HUD's blocks): the place moves from the top-centre pill to the top-left block
  as the lead figure (2.9 hu), the clock under it; the score figure, the distance, the stage line, the mood chip and the
  event countdown leave the always-on set; the score shows under the clock for 2 s after a bank (`bankAnchor` and the
  cash-in's landing); the line to the finish in the last 300 m; the get-up pips become a callout; the rival pill's show
  rule (within 10 m, a showdown or duel on, the last 300 m); the combo's show rule (3 moves or 1,500 at stake), its
  figure with "points", the fuse's word; "FLOW" goes until the flow is named (run 11, the words lane).
- `src/ui/fx.ts`: the landing stamp and the cash-in move into the one callout line, one style; nothing crosses the
  middle of the screen.
- `src/ui/notices.ts`: one card slot in the order of section 6 (a danger, a set piece, a race starting, a first time,
  a stage or notice), a 3 s drop for a stale race, stage or notice, and nothing about missions, rewards or unlocks during
  a run (they wait for the results). `beatsui.ts`: the showdown as a race card, then the pill.
- `src/ui/reveal.ts`: no mood reveal on a first ride ("Run mood: Clear Skies. A clean run. Watch for Avalanche."); the
  app's chaos roll gives a first ride no event (`app.ts`, the roll, never the sim).
- `src/ui/charmcopy.ts` (and where a charm gate's callout is raised): silent on run 1.
- `src/game/hints.ts` and `app.ts` `updateHints`: the lessons gated by run (run 1 steer, crouch, jump; run 2 the
  boost; run 3 the landing; run 4 on one a run: drift, spin, flip, draft), the crouch lesson on a straight (its
  `HintKind` exists and is never wanted today), "Release to jump" from 1 s before a lip while held, today's caps and
  retirements kept. `src/ui/hint.ts`: the lane under the rider at 1.25 hu, the steer lesson's A, left, right, D; on touch
  the lesson over its thumb with no glyph of its own, each ring with its word, upright clear of the thumbs' band.
- `src/ui/hud.ts` (the lantern): off screen on run 1, its card on run 2's first lit, the key beside it from the boost
  lesson; on touch the button's word under it.
- `src/ui/touch.ts`: the rings' resting places (landscape 15% and 85% across, 9% up; upright 24% and 76%, 7% up).
- `src/game/goals.ts` (line 243, "Today's Daily" on a first finish) and `src/ui/sequence.ts`: a first finish's button
  is Run Again with the next mountain's ghosts as its reason; its card is the next mountain (`sequence.ts` picks it on run
  1); the secondary buttons by what the save has met (the garage from run 2, Photo with it, the ad once something has been bought there).
- `src/ui/results.ts` (Details, lines 445 to 473 today): "What it paid" as a sum and one line; on run 1 the gifts and
  their line only.
- `src/render/labels.ts`: the edge chip carries the rider's name, not only the gap.
- ART.md 10 (the main lane): the HUD's paragraph, "One banner at a time", the hint pill, "A touch lesson", the results'
  buttons, replaced by sections 3 to 6 here.

## 11. What the owner must decide, and what this lane could not

For the owner, at the stop:

1. **The score.** Here it shows under the time only for the 2 s after a combo pays (so a first ride shows three things:
   the place, the time, pause). The brief's default keeps it under the place and the time always; that makes it a fifth
   thing from run 2 (with the lantern). Pick one.
2. **The lantern on run 1.** Here it is off screen until run 2 (the brief's order). The words lane would say it at the
   first lit lantern on run 1. Either keeps the ward working on run 1.
3. **The charm arch on run 1.** Here it says nothing until run 2, so the first 20 s teach only steer, crouch and jump.
   The words lane names it at the start of run 1.
4. **A first finish's card.** Here the next mountain and the ghosts passed; the words lane's draft has "Level 1 / Two
   charms a run now".
5. **The ad.** Here Double Gifts is never on a first finish; it joins once the player has bought something in the
   garage, so gifts mean something (run 50 shows it), and it says "Ad" on it.
6. **A first ride's event and mood reveal.** Here neither (an avalanche was rolled on the captured first ride).
7. **1080 x 607 is drawn as a touch tablet** (CrazyGames calls it tablet); 907 x 510 and 1920 x 1080 as a desk.

8. **"Boost" for the dash, "level" for Rider Rank** are the words lane's draft, used here throughout; a critic noted
   the code and ART.md say "dash". The words lane's list decides.

What this lane could not decide or did not do:

- The show rules' figures (10 m for the pill, 3 moves or 1,500 for the combo, 300 m for the finish line, 6 s and 8 s for
  lessons) are design figures, not measured; milestone 3 tunes them in play.
- A world cue at a lip (the lip board lit for the jump lesson) needs the renderer; it is not drawn on the frames.
- The camera and trail note for milestone 1 is a direction with no figures; milestone 1 measures it with
  `readability.js`.
- No person has seen the pages; only scripts and critics. No real touch device, pad or screen reader.
- The pages are prototypes over still frames: the timings (the lessons' 6 s and 8 s, the cards' holds, the results'
  beats) run only in the card sheet's live slot and the results' entrance, never in a ride.
- Today's results frames carry the review's pinned finish ("0:06.3"); the critics marked today down for it (section 8).
- Today's word counts are not given: the DOM read includes today's screen-reader lines, so they are not a fair count.
  The prototype's visible words a screen: HUD 6 to 16, lessons 5 to 15, results 28 to 34 (round 9's bar for the results
  is 35).
