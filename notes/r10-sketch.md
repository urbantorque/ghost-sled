# Round 10, the sketch lane (D0's design half)

Status: the four pages are built and shot at every size; the critics' rounds are in section 8 as they land. Pages,
rules and copy here are what the owner approves at the stop; milestone 3 builds from them.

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
  mark, desk and phone, and the rows every quarter second in `desk-ride-first.json`), `pages/` (every prototype state
  at every size, and the owner's pages whole), `pairs*/` (the critics' blind pairs; keys in `keys/`).
- **Landscape sizes share one frame.** Every CrazyGames size is 16:9, so one 1280 x 720 frame covers them all; the
  canvas's own labels are drawn at that frame's scale (a little small at 800 x 450, a little soft at 1920 x 1080).

## 2. What the other lanes' notes gave this, and which version

- **The play lane's inventory** (`r10-play` at 4b725f7, version 1, from the code): every HUD element and card, when it
  shows and why. Its table is the "today" this design replaces, element by element (section 3's last list). Also from
  it: CrazyGames' smallest desktop iframe is 821 x 462, not 907 x 510 (the pages hold at 800 x 450, below it).
- **The words lane's word list and voice** (`r10-words` at e7c6ded, its draft before its critic): level (not Rider
  Rank), boost (not dash), perfect landing, lights, rings, "Stay up" for what a combo has at stake, "Race to the
  banner" for a showdown, "You passed Old Wren", "2 falls left", "2 more ghosts open Frostfang", "Tricks and lights fill
  your lantern", "Your lantern saved you", "What it paid" as a sum and one line. Every string on the pages is in its
  voice: second person, verbs first on buttons, numbers with their words, no em dashes, no exclamation marks.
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
| The lantern | top right, before pause; on touch a round button over the right thumb | three cells 0.7 by 1.15 hu on an ink pill 2.5 hu tall; the key (E, X) beside them once the boost is taught; touch button 60 to 78 px | run 2, the moment it is first lit |
| Pause | top right corner | a pill at least 44 px, its glyph and its key (P, Start); on touch the glyph alone | always |

**Everything else shows when it matters and is gone within 2 s:**

| What | Where | When it shows | When it goes | Words |
| --- | --- | --- | --- | --- |
| A place change | an arrow and a count beside the place | a pass or being passed | 1.5 s | "1" |
| The score | under the time, 0.86 hu | a combo pays into it (the callout says "Combo paid +4,296") | 2 s | "15,942 points" |
| The line to the finish | under the time, an ink chip with the flag, 0.95 hu | the last 300 m | the line | "120 m to the line" |
| The race pill | top centre | a rider within 10 m, a race to a line of light on, or the last 300 m | 2 s after none of these holds | "Juno Vale 3 m ahead"; under it in a race "Race ends in 140 m" and a bar |
| One card | top centre (the pill waits under it) | a danger, a set piece, a race starting, a thing met for the first time, a stage | section 6 | section 6 |
| One callout line | under the card or pill | a pass, a landing, a trick, a fall | 1.5 s; the next waits its turn or is dropped | four words or fewer: "You passed Old Wren", "Good jump", "Combo paid +4,296", "2 falls left" |
| The combo | the callout line's place | 3 moves or 1,500 at stake | when it pays or is lost | "×3 3,291 points"; amber with "Don't fall" while a big one's clock runs out |
| A lesson | the lane under the rider (keys, pad); over its thumb (touch) | section 4 | section 4 | three words or fewer |
| Touch zones | left 60% drag, right 40% hold, a soft pool each, each ring with its word | from the start | each zone's pool and word once that zone has been used | "Drag to steer", "Hold" |
| The lantern button (touch) | over the right thumb, its word under it | run 2, first lit | never | "Lantern", then "Boost" |

**What leaves the HUD** (the play lane's table, each now said once or not at all): the bare score figure (waits for a
bank), the distance (gone; the line to the finish in the last 300 m), the stage line (a card at each stage), the get-up
pips (a callout after a fall, "2 falls left"), the mood chip and the event countdown (a danger card when it matters),
"AT STAKE" ("Don't fall"), "FLOW" (nothing until run 11), the landing stamp across the middle (a callout line), the drift
and slipstream pills (the moves are callouts), "level", "neck and neck" and "SHOWDOWN" (the pill's gap and the race
card), "Best in 240 m" (a callout at 100 m, gold-white).

**States shown, each over its own frame:** a first ride quiet (run 1, 4 s, three things on screen), a pass (3 s), a
race with a rider (12 s), the lantern first lit (run 2, 13.5 s), a set piece (25 s, The First Drop), a combo about to pay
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

- **0 s, the gate:** "Steer" (A D; touch "Drag to steer" over the left thumb; a pad's stick). Goes the moment the
  player steers past a third of full lock (this rider at 1.2 s), or after 8 s.
- **2 s:** a pass, "You passed Old Wren", the place's arrow.
- **3 to 5 s:** a charm arch and the first lights: nothing said on run 1.
- **5 s, the first long straight:** "Hold to crouch" (Space; touch "Hold to crouch" over the right thumb; A). Goes
  once held 0.4 s; the crouch is about 3 m/s faster on a straight, so it pays at once.
- **7.5 s, the drop 1 s ahead, still holding:** "Release to jump" (touch "Lift to jump"). Goes when the sled leaves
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
| steer | A D "Steer" | drag ring "Drag to steer" | stick "Steer" |
| crouch | Space "Hold to crouch" | hold ring "Hold to crouch" | A "Hold to crouch" |
| jump | Space "Release to jump" | lift ring "Lift to jump" | A "Release to jump" |
| boost (run 2) | E "Press to boost" | the lantern button "Tap to boost" | X "Press to boost" |
| land (run 3) | Space "Tap to land" | tap ring "Tap to land" | A "Tap to land" |
| drift (run 4 on) | Space D "Hold and turn" | hold and drag "Hold and drag" | A and stick "Hold and turn" |

**Glyphs,** drawn in CSS and the game's own icon paths (no image or font files): a key is a pill at least half again as
wide as it is tall with its lip; a pad's face button a round cap with a 2 px rim and no lip; the stick bare; a touch
glyph a ring on an ink disc (drag with its arrows, hold filled, tap a dot, lift a ring with a lip above).

**Sizes:** a lesson is an ink pill 2.6 em tall at 1.12 hu (16 px at 450, 18.5 at 720, 23.5 at 1080); a keycap 1.95 em
tall. Keys and pad: centred in the lane under the rider, the safe edge plus 2 px from the bottom. Touch: over its
thumb's ring (3.6 hu), landscape at 15% and 85% across and 9% up; upright at 24% and 76% across and 7% up, so the
lesson stands just over the thumbs' band (ART.md 10).

## 5. The first results (`prototypes/r10/results/`)

Round 9's three beats stand (how you did at 0 ms, the card turning at 380 ms, the button at 760 ms, the rest at 912 ms;
reduced motion shows the end). The rules, on the page, in short: a first finish's one button is Run Again with the
next goal as its reason ("2 more ghosts open Frostfang"); its card names only what the run showed (the next mountain,
2 of 4 ghosts passed in mint, the gifts picked up); its other buttons are Home and Details, quiet. Run 5: the new
mountain is the card and the button ("Ride Frostfang"), Run Again and Garage (with the gifts to spend) secondary, the
level's bar at the card's foot. Run 50: a level reward (an hour), the day's goal as Run Again's reason, Double Gifts
(the ad) and Photo. Details: the race, "What it paid" as a sum and one line ("+77 gifts, +401 XP. Most of it for your
new best."), and at run 50 keeping the run.

Sizes: the place clamp(64 px, 15 vmin, 150 px) italic 900, gold-white for a win and the silver step for a podium; the
time clamp(26 px, 5 vmin, 52 px); the column min(440 px, 38 vw) at the bottom right; the button 64 px tall (56 px under
520 px tall); every other button 44 px tall; upright, the head at the top and the column across the foot.

## 6. One card system (`prototypes/r10/cards/`)

- **Sizes:** small (a stage, a notice, a race starting, a danger: a title and one line), middle (a thing met for the
  first time: its glyph on a marigold-tinted disc, its name, one line of what it does), large (a set piece: its name,
  what to do in marigold, the count as dots and words, a marigold hairline). One card shape: ink at 86%, the 18 px
  radius, the inner hairline; the title 1.3 hu italic 900 (1.15 hu with a glyph), the line 0.9 hu 800.
- **Glyphs:** the game's own family (`src/ui/icons.ts`), one a card at most, each meaning one thing everywhere.
- **Motion:** in from the top edge, 10 px and from nothing, 240 ms ease-out; held 2.5 s (first time, danger), 2 s (a
  race, a stage, a notice), or until its piece starts (a set piece, which then settles into its chip at 82% in 320 ms);
  out the way it came, 200 ms ease-in. Transform and opacity only; reduced motion keeps the times and drops the move.
- **One at a time:** a danger, a set piece, a race starting, a first time, a stage or notice. A higher card takes the
  slot (the lower goes up and waits); a lower one waits. A first-time card or a set piece always shows; a race, stage
  or notice that has waited 3 s is dropped. Missions, rewards, the level, stickers and challenges never show in a run:
  they wait for the results.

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

(Pending: two rounds, each page.)

## 9. The web-design-guidelines check

(Pending.)

## 10. For milestone 3, by file

(Pending: written once the critics' fixes settle.)

## 11. What the owner must decide, and what this lane could not

(Pending.)
