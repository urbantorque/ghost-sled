# Round 10, the play lane: the first ten minutes at CrazyGames' sizes

Milestone 0, D0's audit half. This file grows as the work lands. Status at the top of each section says what is from
the code and what is from captures. A finding from the code is marked (code); one a capture showed is marked (seen,
with the frame); one that only a script counted is marked (script).

Milestone 0 changes nothing a player sees. This lane adds scripts and headless configs only:
`scripts/playtest/r10-play.js`, `r10-play.sh`, `r10-play-bars.mjs` and `.playwright/cg-*-headless.config.json`. No
file under `src/` or `tests/` is touched, so a release built from this branch is the round's base byte for byte.

Output: frames and raw JSON under the main checkout's `shots/r10/play/` (git-ignored), named
`<form>-run<n>-<moment>.png`, one JSON per form and part in `shots/r10/play/raw/`.

## 1. The sizes, and what the layout keys on

Status: code; the layout each size gets is checked in the captures (section 5).

The headless configs (in this worktree, beside the two we had):

| Form | Config | Viewport | DPR | Input | Tier forced |
| --- | --- | --- | --- | --- | --- |
| cg907 | `cg-907-headless.config.json` | 907 x 510 | 1 | mouse, keys | High |
| cg1920 | `cg-1920-headless.config.json` | 1920 x 1080 | 1 | mouse, keys | High |
| cg800 | `cg-800-headless.config.json` | 800 x 450 | 1 | touch, a phone's user agent (`isMobile`) | Medium |
| cg1080 | `cg-1080-headless.config.json` | 1080 x 607 | 1 | touch, a tablet's user agent (`isMobile`) | Medium |
| desk | `cli-headless.config.json` | 1280 x 720 | 1 | mouse, keys | High |
| phone | `mobile-headless.config.json` | 390 x 844 | 2 | touch | Medium |

CrazyGames' gameplay page lists more sizes than the brief does
(https://docs.crazygames.com/requirements/gameplay/): desktop in the page 907x510, 1216x684, 1077x606 and 821x462;
desktop fullscreen 1366x768, 1920x1080, 1536x864 and 1280x720; mobile 800x450; tablet 1080x607. The smallest desktop
size is 821 x 462, not 907 x 510. D4 should add it: it is between our two short-landscape breakpoints (below).

What the layout keys on (code):

- **Aspect, first.** `(max-aspect-ratio: 1/1)` is the portrait layout (12 rules), `(min-aspect-ratio: 1/1)` the
  landscape one. In script, `innerWidth < innerHeight` is "tall" (`app.ts:119` the title reel, `hud.ts:1674` the HUD,
  `reelshow.ts:317`, `chaos.ts:506`). Every CrazyGames size is landscape, so every one gets the desk layout.
- **Height, in landscape.** `max-height: 560px` (`style.css:5125`, `6132`), `max-height: 520px` (`screens.css:936`,
  `story.css:570`), `max-height: 460px` (`photo.css:327`), `min-height: 561px` (`style.css:4113`). So 800x450 gets
  all three short rules; 907x510 gets the 560 and 520 rules; 1080x607 and up get none.
- **Width.** `min-width: 901px` in landscape (`style.css:3982`), `min-width: 1700px` (`story.css:595`), and four
  narrow-portrait rules (520, 420, 389, 339 px). 800x450 misses the 901 rule; 907x510 just makes it.
- **The type unit.** `--u` on the overlay is `clamp(14px, 8px + 0.9vmin, 18px)`; on the HUD, the notices and the fx
  layer in landscape it is `clamp(14px, 7.5px + 1.25vh, 22px)` (`style.css:592-601`, `hud.ts:1258-1268`). So the HUD's
  unit is 14 px at 450 and 510 high, 15.1 at 607, 16.5 at 720 and 21 at 1080. The overlay's unit is 14 px at every
  CrazyGames size but 1920x1080 (17.7). The smallest size class, `--fs-xs: max(11px, 0.76em)` (`tokens.css:83`, a
  tag or a keycap), is 11 px wherever the unit is under 15.8 px: at 907x510, 800x450, 1080x607 and the phone. That is
  under the brief's 12 px bar by design.
- **Pointer, not device.** `(pointer: coarse)` picks the input mode at boot (`input.ts:63`: touch, else keyboard),
  the quality guess (`quality.ts:45`: touch starts on Medium), hides Ultra in settings (`app.ts:1582`), and gives the
  garage's tabs 44 px (`style.css:5918`). `(hover: hover)` gates hover styles (9 rules). After boot the mode follows
  the last input used (`input.ts` pointerDown, keydown).
- **The SDK's device type** (`systemInfo.device.type`, `crazygames.ts:214`) is read but used only to pick
  `navigator.share` for a challenge link (`app.ts:2934`, `2950`). Nothing in the layout reads it. CrazyGames asks for
  the reverse: use systemInfo for device-specific layouts and not touch detection
  (https://docs.crazygames.com/requirements/technical/). `pointer: coarse` is not the `ontouchstart` or
  `maxTouchPoints` test the page names, and a touch laptop's primary pointer is fine, so the risk is small.

## 2. The HUD

Status: version 2. The measured table is from the captures at 907x510 (script, and the frames looked at); the table
after it is version 1, from the code, for what triggers each element. 800x450 and the other sizes are added as they
land.

### What the captures saw at 907x510 (High, the dev server, CrazyGames' local SDK)

The rides (pilots in the script's header): run 1 is a fresh save's first ride, the pinned rider and the responder,
ridden to the line (2:29.9, 6th of 6; 748 samples); runs 2 to 5 are 35 s each of the pool's replay (run 2 a second
first ride, as the save did not carry over the reload; runs 3 to 5 where the results' primary sent it: the Daily, then
two duels); mid-5, mid-20 and mid-50 are 30 s each of the replay on those fixtures. "On screen" is the share of a ride's 200 ms
samples with the element drawn (opacity 0.15 or more).

| Element | Box at 907x510 (x, y, w, h) | Type (px) | On screen: first ride / runs 2-5 / mid-50 | Words seen |
| --- | --- | --- | --- | --- |
| Score | 12, 12, 40 to 70, 37 | 39.2 | 100% / 100% / 100% | a bare figure |
| Clock | 12, 51, 69, 25 | 22.4 | 100% | "0:09.3" |
| Distance | 90, 54, 38, 20 | 16.8 | 100% | "278 m" |
| Stage line | 12, 79, 132, 13 | **11** | 100% | "Stage 1 of 3" |
| Lantern | 739, 12, 104, 44 | **10.1** (the "E") | 100% | "E" |
| Pause | 851, 12, 44, 44 | icon | 100% | none |
| Place pill | 309, 12, 89, 36 | 12 to 37.8 | 68% / 58 to 72% / 90% | "6th of 6"; hidden under a banner |
| Rival pill | 403, 12, 195, 36 | 11 to 15.4 | 68% / 59 to 73% / 91% | "Juno Vale 8 m behind", "Chase Old Wren", "Passed Juno Vale", "Old Wren passed you", "Duel Your best neck and neck", "Slung past Old Wren", "Triple pass Pip Thistle" |
| Combo meter | 389 to 424, 53, 60 to 130, 24 | 19.6 to 24.5 | 100% / 43 to 47% / 25% | "+510", "+5,695 x3" |
| Combo bar | 399, 81, 109, 6 | none | 100% / 46% / 28% | none |
| Stake | 400, 89 to 104, 98 to 106, 17 | **11** to 15 | 86% / 19 to 47% / 25% | "17,085 at stake" |
| Callout line | 49 to 365, 106 to 110, up to 810, 26 | 16 to 21 | 19% / 23 to 31% / 20% | "Slingshot +98", "1 km", "Showdown: Old Wren", "Survived Tumbler's Gate", "Guardian Wisp: a wisp takes the first hit", "Stone Lantern: a ward costs half a lantern", "Whisker", "Sketchy", "Best combo pace", "Wipeout. 2 left" |
| Slipstream pill | 467, 418, 165, 34 | 11.2 | 14% / rare / rare | "Slipstream" |
| Get-up pips | 152, 81, 35, 9 | none | 0 / 0 / 37% (from the first wipeout) | none |

Counts (script, `r10-play-bars.mjs`):

- **Always on screen** (80% or more of the ride): **six on every ride** (score, clock, distance, stage line, lantern,
  pause), **eight once the field is settled** (the place and rival pills join at mid-5 and up, and on the first ride
  whenever no banner covers them). On the pinned first ride the combo meter and stake were up 86 to 100% as well:
  the safe line collects wisps and slings without a break, so a combo runs all ride. The bar is four, position and
  time first. **Today: 6 to 8, and the score leads**: the score's type is 39.2 px, the place numeral 37.8, the clock
  22.4.
- **Busiest moment:** 13 to 15 DOM elements at once in every ride (the six, the two pills, the combo meter, bar and
  stake, a callout, a stamp or two, a lesson). The first ride's busiest, at 29.9 s: score, clock, distance, stage,
  lantern, pause, "3rd of 6", "Slung past Old Wren", "+1,068 x4", the bar, "4,272 at stake", "Slingshot +98" and the
  drift lesson ("Space + A D Hold while turning to drift"). Riders' name tags and the edge chip come on top, in the
  canvas.
- The frame `cg907-run1-21s.png` shows a first ride 21 s in: a set piece's card over the race row ("THE FIRST DROP /
  Missed a ring"), "+750 x2" and "1,500 AT STAKE", "SLINGSHOT +200", a rider's edge chip, and the dash lesson at the
  bottom. Four things to read in the top centre, one at the bottom.

Type under 12 px on the HUD at 907x510 (800x450 has the same 14 px unit; its figures follow): the stage line (11),
the lantern's "E" (10.1), the stake's "at stake" (11), the rival pill's gap word (11), the slipstream pill (11.2).

Corners, as built (`hud.ts:776-1025`): top left the score block; top right the lantern and pause; top centre the race
row, the combo meter and the callout line; bottom centre the drift and slipstream pills; the avalanche unit top right
under the lantern during a chase. Labels on riders are drawn in the canvas (`render/labels.ts`), not the DOM; on Low
the score, clock and distance are drawn there too.

| Element | Class | Where | Shows | Goes | Words | What a new player can tell |
| --- | --- | --- | --- | --- | --- | --- |
| Score | `.gs-score` | top left, the largest type (`clamp(32px, 2.8u, 54px)`) | always, from the HUD's arrival | never | a bare figure ("776"); "Score" for screen readers only | a number, not what it counts |
| Clock | `.gs-clock` | top left, under the score (`clamp(18px, 1.6u, 30px)`) | always; stops on the line | never | "0:09.2" | yes |
| Distance | `.gs-dist` | beside the clock | always | never | "226 m" | yes |
| Best in | `.gs-best-in` | under the distance, gold-white | within 250 m of your best distance here (`hud.ts:2122-2125`); never on a first run | past it | "Best in 240 m" | yes |
| Stage line | `.gs-leg` | under the clock | always | never | "Stage 1 of 3" and a hairline a stage; a Trial's next target instead | yes |
| Get-up pips | `.gs-wipe` | beside the stage line | from the first wipeout the run survives (`hud.ts:1857`) | never | three rings, no word | no |
| Mood chip | `.gs-mood` | under the stage line | the run has a mood (never a session's first run, `chaos.ts:158`), after the reveal card | never | the mood's name | the name only |
| Event countdown | `.gs-cd` | beside the mood chip | a rolled event 400 m or less ahead (`hud.ts:2137-2140`) | at its warning | "Avalanche in 380 m" | yes |
| Lantern | `.gs-lantern` | top right; a big round button by the right thumb on touch | always | never | three cells and an "E" keycap; no word | no, until the dash lesson |
| Pause | `.gs-pausebtn` | top right, a round icon | always | never | none (aria "Pause") | the icon |
| Place pill | `.gs-place` | top centre, left | once the field's count settles (`hud.ts:1884-1894`) | never | "2nd of 6", an arrow and a count on a change | yes |
| Rival pill | `.gs-next` | top centre, right of the place | while a rider is near ahead (or just behind if you lead) | when none is | "Juno Vale 3 m ahead"; also passes ("DOUBLE PASS Mika", 1.3 to 1.5 s), "Mika PASSED YOU" (1 s), news (1.3 s), the start call ("REMATCH Mila", 2.6 s), a duel ("DUEL Mika") and its result (1.5 s) | the name and the gap; not "level", "duel" or "showdown" |
| Combo meter | `.gs-combo-row`, `.gs-combo-track` | top centre, under the race row | while a combo runs (`hud.ts:2062`) | when it banks or is lost | "+425" and "x3", a draining bar; "Flow" on the chip in the flow | no lesson names it |
| Stake | `.gs-stake` | under the combo meter | the combo's multiplier is 2 or more (`hud.ts:2102`) | with the combo | "1,275 AT STAKE" | no |
| Callout line | `.gs-callouts` | under the combo meter (one line) | a trick, a carve, a gift, race words while a duel holds the pill | 1.15 s, out in 0.22 s (`fx.ts:80-81`) | "DEEP CARVE +192", "BACKFLIP +600", "In the flow" | the trick's name |
| Avalanche unit | `.gs-av-mirror`, `.gs-danger` | top right, under the lantern | an avalanche chase | when it ends | "Avalanche", the gap in m | yes |
| Drift pill | `.gs-drift` | bottom centre | while drifting, tier 1 or more; not on Low | when the drift ends (fade 160 ms) | "Drift" and three pips | the word |
| Slipstream pill | `.gs-draft` | bottom centre | while drafting a rider | when it ends | "Slipstream" and chevrons | the word |
| Name tags (canvas) | `render/labels.ts` | over each rider in view | always, every rider | when out of view | the rider's name, a mint pill | a name |
| Edge chip (canvas) | `render/labels.ts` | the screen's edge | the run's rival off screen | when back in view | the name | yes |

## 3. The cards

Status: version 2: what the captures saw at 907x510 first, then version 1 from the code (`notices.ts`, `fx.ts`,
`beatsui.ts`, `reveal.ts`, `hint.ts`) for what triggers each.

### What the captures saw at 907x510

| Card | Box at 907x510 | Type (px) | On screen: first ride / runs 2-5 / mid-50 | Longest stay seen | Words seen |
| --- | --- | --- | --- | --- | --- |
| Banner (the band over the race row) | 247 to 332, 6 to 12, 244 to 413, 35 to 55 | 11.8 to 20.3 | 32% / 26 to 39% / 7% | **19 s** (a set piece's chip, "Old Town: Stomp 0 of 3") | "Old Town / Pop and stomp your landings, one after another", then "Stomp 0 of 3", then "0 of 3 stomped"; "Mirror Lake / Slide both ways across the ice", "Slide 0 of 2", "No slide held"; "Timberline Glades 0:48.3 / 0.1 s ahead of Old Wren" (a stage line); "Mission done: Ride 800 m in one run / +25 gifts"; "The First Drop / Pop off the lip and fly the high rings"; "Frostfang Glacier unlocked / Ride it from the title"; "Duel: Bram Oakhollow / Finish ahead of 2:23.6 on Pinecrest" |
| Landing stamp, cash-in | 431 to 436, 169 to 220, 368, 98 | 14 to 34 | 0 / 20 to 25% / 27% | 1.8 s | "Perfect landing / Stomp +1,400 New Crane Fold +2,743 · New Late Crosswind +683", "Double stomp / Perfect +304 · New Spin 180 +315", "Massive +21,468", "New best combo +23,163" |
| Lesson | 283 to 342, 456 to 459, 223 to 341, 42 | 11.2 to 14.3 | 13% / 22 to 81% / 7% | 6 s | section 4 |
| Callout line | see section 2 | 16 to 21 | 19% / 23 to 31% / 20% | 1.4 s | see section 2 |

Counts (script):

- **Cards of different kinds on screen at once** (a banner, a stamp or cash-in, a lesson, a callout): on the first
  ride, 0 in 50% of samples, 1 in 38%, 2 in 11%, 3 in 1%. In runs 2 to 5: up to 3 in every run and 4 once; two or more
  in 23 to 56% of samples. **The bar is one at a time. Today: up to 3 on a first ride, up to 4 by run 5.**
- **Transients that stay over 2 s:** on the first ride 32 of 151 (the set piece's chip holds the band while its verb
  plays, up to 19 s; a lesson up to 6 s; the slipstream pill up to 3.6 s; the stake for as long as a combo runs, 21 s).
  In runs 2 to 5, 20 to 27 a run. Only the callout line and the stamps keep under 2 s every time (1.4 and 1.8 s).
- The band covers the place and rival pills while it is up (`notices.ts:9-12`), so on the first ride the race row is
  hidden for a third of the ride.

Rules today: one banner at a time on the band over the race row, in a priority queue (an event's telegraph, then a
finale, then a celebration, then a caution, then info; `notices.ts:60-68`); a banner on stage is cut short when
something waits, but stays at least 0.9 s (a legend's card 2.6 s). The stamp, the cash-in, the callout line, a lesson
and the band are separate layers, so they can all be up at once.

| Card | Layer | Shows | Stays | Words (examples) |
| --- | --- | --- | --- | --- |
| The reveal card | `.gs-slot` over the band | a run with a mood or an event, at the start | until it collapses into the mood chip | the mood's name and rule; the event and its goal ("Outrun it: +2,000") |
| A toast | `.gs-stage` (the band) | an app moment (a Trial's rule, a grudge's start line, "Riding home as a spirit", a clip saved) | 2.2 s | "Riding home as a spirit" / "Out of the race. The town is waiting." |
| The start-line call | the rival pill | a rival named at the start (`beatsui.ts:162`) | 2.6 s, its ring pulsing | "REMATCH Mila" |
| A duel's or grudge's start line | the band, a toast (`app.ts:2153-2163`) | a run with a duel or a grudge, 0.7 s in (after the reveal card if any) | 2.0 to 2.2 s | "Chase Suki Ember." / "Your rival this run." |
| A showdown | the callout line (`beatsui.ts:83-87`) | a rider of the field named as the run's showdown | as a callout, 1.15 s | "SHOWDOWN: Juno Vale" (on a first ride, in the review's frame `desk-02`) |
| A set piece's lights, a mission's tease | the callout line or the band | | | "Frostfang Lift: every light, clean", "Mission done: ..." |
| A stage line's card | the band | crossing a stage line | 2.4 s | the stage, the clock, the split against the rider ahead and your best |
| A set piece's chip | the band | a set piece's verb starts | while it plays (up to 30 s), then its result 1.8 s | the set piece's name and verb |
| A finale | the band, in the event's colour | an event ends | 2.6 s | "Outran the avalanche +2,000 style", "Caught 31 of 48" |
| An event's warning | the band | an event triggers | 2.6 s | the event's name |
| Grudge settled, nemesis down | the band, rose | the grudge rider beaten | 2.0 s, 2.6 s | "GRUDGE SETTLED Mila +20 gifts", "Beat Mila after 3 runs" |
| A mission or unlock pop | the band | a mission done or a mountain opened mid-run | 2.2 s | the mission's words; "1 more ghost opens Frostfang Glacier" |
| A legend's card | the band | about one run in ten | 3.6 s | the word, the name, the line |
| The finish card | the band, the largest | the line | 3.4 s, until the results | the time and the place |
| The landing stamp | `.gs-fx` beside the rider | a perfect landing | 1.5 s, out in 0.15 s | "PERFECT +490 · BACKFLIP +600", "DOUBLE STOMP", "2 IN A ROW" |
| The cash-in | `.gs-fx` | a combo banks | 0.35 to 0.9 s roll, then flies to the score | "+80"; a big one "+1,275" with "x4" |
| A lost combo | `.gs-fx` | a combo lost | longer the more it cost (0.5 s fall) | "COMBO LOST" and the figure, cracked |
| A lesson | `.gs-hintlayer`, bottom | section 4 | at least 1.6 s; steer up to 8 s; until done | "Steer" (A D or arrows), "Hold, release at the lip" (Space), touch zones |
| Thumb rings | `.gs-touch` | a finger down on touch | while held | none |

## 4. The teaching

Status: code (`src/game/hints.ts`, `src/ui/hint.ts`) and the captures at 907x510; touch from 800x450 follows.

**The rules (code).** One lesson at a time, at the bottom, chosen each frame by `HintCoach.want()` (`hints.ts:154-215`):
steer at once on a first ride (up 8 s at most, back only to a rider off the corridor who has never steered); the
lip ("Hold, release at the lip") with a kicker ahead, up to three a run; "Release to pop" only while the button is
already held on the snow; the landing ring ("Tap as the ring closes") 1.2 s before touchdown on a real flight once the
lip has been taught or after 450 m; drift after 6 s and, on a first ride, past 800 m; spin and flip on long flights
once the ring has shown; dash the first time a lantern is lit; slipstream after 20 s with a rider 2 to 25 m ahead.
Each goes once the player does it (the save counts it); a lesson shown in two runs and never taken up is not shown
again (the ring four). Nothing pauses the game. Settings has a switch for the lessons. **"Hold to crouch" is written
(`hint.ts:17`) but never asked for.** There is no lesson before the run, no lesson for the combo, the stake or the
race pills.

**Glyphs.** Keys on a keyboard (A, D or the arrows; Space; E), a mouse's glyphs once the mouse has moved ("Move to
steer", "Move in the air to spin", "Right click to dash, or keep it as a ward"), a pad's (the stick, A, X), and on a
touch screen the two input zones drawn along the bottom with their words ("Drag to steer", "Hold to drift", "Hold,
release at the lip"). The glyphs follow the last input used. On a desk the captures moved the mouse to press Run
Again, and from run 3 every lesson was in the mouse's words: a desk player who plays with the mouse is taught the
mouse, and one who clicks with the mouse and steers with keys sees the glyphs change between lessons.

**The first ride at 907x510** (fresh save; the pinned rider with the responder; keyboard glyphs):

| At | Lesson | Up for | Words |
| --- | --- | --- | --- |
| 0.4 s | steer | 1.3 s (the responder steered) | keycaps A, D, or the arrows: "Steer" |
| 8.5 to 13.5 s | the landing ring, six times | 0.8 s each | Space: "Tap as the ring closes" |
| 16.2 s | spin | | A, D or the arrows: "Steer in the air to spin" |
| 19.7 s, 21.5 s | dash | 1.6 s, 3.2 s | E: "Dash: spend a lantern, or keep it as a ward" |
| 26.7 s | drift | 4.8 s | Space + A D: "Hold while turning to drift" |

The ring is asked for six times in the first 14 s, before the player has been asked to pop: the pinned rider hops
off the course's rollers, and the coach counts those as flights once 450 m are ridden. "Hold, release at the lip"
showed for 0.6 s in the whole ride. "Release to pop" never showed: it waits for the button to be held.

**Runs 2 to 5** (the replay, the same save): "Release to pop" at 1.5 s of run 2, the lip at 8.9 s, the ring, spin,
dash and drift again until each was done; by run 4 the new lesson is the slipstream ("Tuck in behind a ghost", from
20 s). Lessons were up 22 to 81% of each 35 s ride.

**Against the bar** (steer, pop and crouch within 20 s, on the snow, keyboard and touch glyphs, skippable, never
blocking): steer, yes (0.4 s). Pop, no: a first ride never asks for a pop by itself; the lip lesson needs a kicker,
and the first ride's first ask in the first 20 s was the landing ring. Crouch, no: never asked. Keyboard and touch
glyphs: yes, one or the other by the last input, never both. Skippable and never blocking: yes (a lesson never
pauses, and Settings turns them off).

## 5. The first results, and every screen at the four sizes

### The first results (907x510; seen, frames `cg907-run1-results.png` and `cg907-run1-details.png`)

A real first finish: the pinned rider rode the whole of Pinecrest, 2:29.9, 6th of 6.

- **First view, 35 words:** "6th of 6", "Across the line 2:29.9", the fact "Your first finish here"; the reward card
  "Reached Rider Rank 1 / A second charm gate" with the rank's bar and "+66 gifts"; the primary **"Today's Daily /
  Keeps your flame lit"** with its Space key; then Home, Photo, **Watch Ad: Double Gifts** and Details. Five
  controls; the four under the primary are 44 px high.
- **What it names, and what the player had met before it** (the title's words and every word the first ride's HUD and
  cards showed; script): Rider Rank, charm gate, gifts, the Daily, the flame and an ad. Met before: gifts only (a
  mission's banner, "+25 gifts", mid-ride). Not met: Rider Rank, charm gate, the Daily, the flame.
- **Where the primary sends a new player.** The captures pressed it each time, as a new player would. After the
  first ride: Today's Daily. After the Daily: "Next Duel: Bram Oakhollow / On Pinecrest". After that duel: the next
  duel (Old Wren), then the next (Juno Vale), with "Old Wren beaten. 2 of 12 down." on the card: The Twelve by run 5.
  The reward cards named "New mountain / Frostfang Glacier" (run 3) and "New mountain / Ember Peak" (run 5), with
  Rider Rank's bar. At no point was the primary "Run Again".
- **Details, 54 words:** the race (six rows), "“Got them all.” Juno Vale", "0.2 s from KestrelHailstone and Rank 50."
  (a ladder's rung, never met), "You lost 12.4 s to Old Wren in Stage 3.", and the primary again.
- At 907x510 the run 3 results' primary is cut: "NEXT DUEL: BRAM OAK..." with an ellipsis, its words running under
  the Space keycap (`cg907-run3-results.png`). The results card is otherwise whole at this size.

**Against the bar** (the first finish's one button is Run Again or the obvious next goal, never a system the player has
not met; a reward card names what the player knows): **no**. The button is the Daily and the flame, neither met; the
card is Rider Rank and a charm gate, neither met; four secondary buttons, one an ad.

### Every screen at 907x510 (the mid-50 fixture; script, frames looked at)

| Screen | Words | Type under 12 px | Cut or overlapping | Controls under 44 px | Primary in view |
| --- | --- | --- | --- | --- | --- |
| Title | 38 | 5 at 11 px ("Best 1:52.2" on the picked chip, Ride's "Space", the doors' "13-day flame" and "90 gifts") | none | 3: the hour's two halves (69x36, 80x36) and the mirror switch (115x42) | yes |
| Daily and Cup room | 87 | 7 at 11 px (the flame's seven day labels) | none | none | (no primary) |
| Progress room | 68 | none | none (the last row sits under the sheet's fold) | none | |
| Almanac | 79 | none | none (fold) | 1: a mirror's switch (69x36) | |
| Spirit Album | 43 | none | none | none | |
| The Twelve | 75 | 6 at 11 px ("Beaten" under five busts, "Rides Now") | none | none | |
| Medals | 85 | 2 at 11 px ("Stages", "Run") | none | none | |
| League | 55 | none | none | none | |
| Garage | 65 | none | none (the tile strip's rim and the track's line are folds, by design) | 7: the five shelf tabs (44 to 67 x 36), Lantern Row (118x36), Watch (81x36) | |
| Settings | 23 | none | none | 5: the quality pills (72x36 each) | |
| HUD, 6 s in | 27 | 5 (the stage line 11, the lantern's "E" 10.1, the stake's and the rival's words 11) | none | none (the pause button is 44x44) | |
| Pause card | 33 | none | none | none | yes ("Resume P") |
| Photo mode | 26 | none | **yes: "LENS 26 mm" and "TILT Level" run into each other ("26LT")** (`cg907-mid-50-photo.png`) | none | yes |
| Results | 42 | none | none (at mid-50; run 3's "NEXT DUEL: BRAM OAK..." is cut, section above) | none | yes |
| Details | 46 | none | none | none | yes |

### 1080x607 (touch, Medium) and 1920x1080 (High), the same screens

At 1080x607 the type is the same as at 907x510 where it is small: 11 px on the title (4), the Daily room's flame days
(7), The Twelve (8), medals (2) and the HUD (2). At 1920x1080 nothing is under 12 px. At both:

- **Targets at 36 px on a touch screen.** The garage's shelf tabs (44 to 85 x 36), Lantern Row and Watch (36 high),
  settings' quality pills (107 to 111 x 36), the hour's two halves and the mirror switch on the title (36 and 42
  high), a mirror's and the Long Night's switches in the Almanac (36 high). A `(pointer: coarse)` rule gives the
  garage's tabs 44 px (`style.css:5918`), but it is written for `.gs-gtab`, which round 9's garage no longer uses: at
  1080x607 with a touch pointer they are 36 px.
- **The garage's sixth shelf is cut.** Its tab strip ends in "Sou" (Sounds) at 1080x607 and 1920x1080
  (`cg1920-mid-50-garage.png`); at 907x510 it is out of sight. The garage's sheet keeps about 440 px wide at 1920x1080
  while the room's sheets grow.
- Nothing else is cut or overlapping, and every primary is in view without a scroll. The rooms and books carry more
  words at the larger sizes (the Almanac 79 at 907x510, 158 at 1920x1080), as more rows fit.
- At 1080x607 the first ride's lessons are the touch zones (`cg1080-run1-00s.png`: "Drag to steer" on the left,
  "Hold to drift" on the right, each with its glyph on an ink disc), and the lantern is a round button on the right
  edge at mid-height.
- The flow trail's two arcs fill the left half of the frame and cross the course ahead at mid-50 on every size
  (`cg1080-mid-50-hud-6s.png`, `cg907-mid-50-hud-6s.png`).

A note on the captures: the save did not survive the reload between run 1 and run 2, so "run 2" was a second first
ride, by the replay. That is the fixture tool, not the game: `?save=<name>` holds the save in the page's memory and
leaves the real save alone (`devsave.ts:106-118`), so a reload without it reads the real save, which was empty. The
probe at 1080x607 shows the real path works: after the reload the game wrote its save into CrazyGames' local SDK data
(541 characters under `ghostsled.save.v1`, kept in localStorage as `SDK_DATA_local`).

## 6. Escape

Status: code, with the key checks in the captures to come.

No custom fullscreen button: nothing in `src/`, `index.html` or `public/` calls `requestFullscreen` (code).

| Surface | Escape | Backspace | P | On screen | Code |
| --- | --- | --- | --- | --- | --- |
| Title | nothing | nothing | nothing | the doors and Ride | `ui.ts:155-162` back() finds nothing to close |
| A room (Daily and Cup, Progress) | closes it | closes it | nothing | Close (`close-room`) | `ui.ts:161`, `kit9.ts:67` closeTopSheet |
| A view pushed in a room (league, The Twelve, medals, a mountain's board) | back to the room | back to the room | nothing | Back (`close-view`) | `kit9.ts:67` |
| The books (Almanac, Spirit Album; an album page over its contents) | closes the top one | the same | nothing | Close or Back (`close-books`, `close-page`) | `menus.ts:982-999` closeTop |
| Settings (from the title or the pause card) | closes it | closes it | nothing | Close or Back (`close-settings`) | `menus.ts:982` |
| The garage | closes it (its own handler) | closes it (back()) | nothing | Close | `garage.ts:115-121` (Escape only), `menus.ts:986` |
| The garage's purchase moment | any key or tap skips it | the same | the same | a tap | `garage.ts:115` comment |
| A run | nothing | nothing | pauses | the pause button (icon only, `aria-label` Pause) | `app.ts:749`, `hud.ts:836` |
| The pause card | nothing | nothing | resumes | Resume (with its P key on it), Settings, Photo, Home | `app.ts:749`, `menus.ts:286`, `menus.ts:982` (the pause card is not a sheet) |
| Photo mode | leaves | leaves | leaves | Done | `photo.ts:389`; its help lists "Esc done" (`photo.ts:238`), the one place the game teaches Escape |
| The results, first view | nothing | nothing | nothing | Run Again (Space, Enter), Home, Photo, Details | `app.ts:752-755` |
| Details | closes it | closes it | nothing | Back (`close-details`) | `results.ts:251`, `kit9.ts:67` |
| Watch Your Run (the reel) | skips it | skips it | nothing (Space and K pause it) | Skip | `reelui.ts:64-75` |
| Save Clip, recording | (the reel's keys) | | | Cancel | `reelui.ts` |
| The ride home as a spirit | ends it | nothing | ends it | none; it ends by itself at the town | `app.ts:751`, `app.ts:2494` |
| The pad | B closes the top sheet; Start pauses | | | | `padnav.ts`, `input.ts` header |

What this means for CrazyGames (code):

- **Nothing needs Escape.** Every surface that Escape closes also closes with Backspace and its own on-screen button,
  and the pause card has never answered Escape. The one surface with no on-screen way out is the ride home as a
  spirit: Escape or P end it, Backspace does not, and on touch it plays to the town (a few seconds over the line,
  `app.ts:2494`). It ends by itself, so it does not trap a player, but it is the one place Backspace does not work.
- **In fullscreen Escape leaves fullscreen first** (the browser takes it), so a player who uses it presses it twice.
  That is the brief's section 1 line, and it holds.
- **Photo mode's help teaches Escape** ("Esc done", `photo.ts:238`). Under section 8 item 9's default it should teach
  Backspace or P (both work there).
- **The pause button is a lone icon** with no word or key on it (`hud.ts:836-843`). It is the only way to pause on
  touch.

## 7. The SDK against the docs

Status: code, checked against https://docs.crazygames.com/sdk/game/, `/sdk/intro/`, `/sdk/video-ads/`, `/sdk/data/`,
`/sdk/user/` and `/sdk/banners/` (read 29 November 2026). Captures to come check what the dev server's platform is
and what the ad offers do.

| Call | What the docs ask | Where the game calls it, and when | Matches |
| --- | --- | --- | --- |
| SDK script | `crazygames-sdk-v3.js` in the page head, before the game | injected by `loadCrazySdk` (`crazygames.ts:90-103`) after the first frame, 2.5 s timeout | yes; the game falls back to the mock if it is late |
| `init()` | await it, on the loading screen | `facade.ts:179` (3 s timeout), from `app.ts:467` | yes |
| `environment` | call the SDK only in `local` or `crazygames`; in `disabled` every call throws | `facade.ts:188-197`: anything else keeps the mock | yes |
| `loadingStart()` | when loading begins | `app.ts:470`, once init has settled | late: the first course is already building by then (up to 5.5 s if the SDK is slow). Optional in the docs |
| `loadingStop()` | when loading is done and play is about to start | `app.ts:484`, when the title is interactive | yes |
| `gameplayStart()` | whenever play starts or resumes: start, resume, revive, next level | `app.ts:2179` (every run start: Ride, Run Again, a night's next leg), `2330` (unpause), `2361` (revive); the facade holds it while an ad is asked for or plays (`facade.ts:240-246`) | yes. Not sent for the ride home as a spirit (`app.ts:2425`), which the player steers outside the race: a judgement call |
| `gameplayStop()` | at every break: a menu, a level's end, pause; never on focus loss | `app.ts:3006` (the finish line), `3020` (a crash), `2314` (Home), `2325` (a pause the player asked for; a hidden tab pauses without it, `app.ts:765`), `facade.ts:222` (before any ad) | yes |
| `happytime()` | special achievements, sparingly; not level completions | `app.ts:3105` (a best that beats an older best, once a run), `app.ts:4283` (a grudge settled); at most once in 120 s (`facade.ts:117-122`) | mostly. A new player's early runs are bests nearly every time, so it fires about every other run then |
| `reportGameCompletedPercentage(n)` | 0 to 100; forward-moving; 100 at a meaningful end; the corrected value on game start | not called | missing. Milestone 4 asks for it from Rider Rank or mastery |
| `settings.muteAudio` and `addSettingsChangeListener` | the SDK's mute wins over the game's own sound toggle | `app.ts:477` at boot, `app.ts:778` the listener, both as the `'sdk'` mute reason; mutes stack (`engine.ts:471`), so Sound On cannot lift it | yes |
| `settings.disableChat` | disable chat if there is one | no chat | n/a |
| `ad.requestAd('midgame')` | at natural breaks; mute and pause on adStarted, resume on adFinished or adError; block the UI until one of them | `app.ts:2301-2307`, only on Run Again, paced by `pacing.ts` (none in a session's first 3 runs, then 4 runs and 3.5 min apart) | mostly. The results go, but Run Again's keys are not blocked while the ad is asked for (to check in the captures) |
| `ad.requestAd('rewarded')` | opt-in; reward only on adFinished; never on a gameplay screen; never on adError | Revive (`app.ts:2334`, a wreck's results past 120 m, once a run) and Double Gifts (`app.ts:2365`, any results with gifts) | reward only on adFinished: yes. See the ads facts below |
| adError codes | `adsDisabled` (replaces `adsDisabledBasicLaunch`), `unfilled`, `adblock`, `adCooldown`, `other` | `facade.ts:16` skips `adCooldown`, `unfilled`, `adsDisabledBasicLaunch` | a stale name: `adsDisabled` now counts as an error. It only changes the result's label: Run Again goes on either way |
| `ad.hasAdblock()` | the game must still work; a feature may be turned off for adblock users with a notice saying why (not a popup) | `app.ts:482` once at boot; the two offers hide (`app.ts:3382-3383`) | the offers hide with no notice |
| `data` getItem, setItem, removeItem | rely on the Data Module; read before writing; 1 MB; the "Progress Save" toggle must be on at submission | `crazygames.ts:117-189`: a one-time copy of `ghostsled.*` keys, then every save through it, spilling to localStorage on a failed write | yes. The owner ticks Progress Save at submission. The save is one key (`ghostsled.save.v1`): 54 KB at the mid-50 fixture and 66 KB at mid-100 (script), under a tenth of the 1 MB limit |
| `user.isUserAccountAvailable`, `getUser()` | show the username; null is a guest | `app.ts:479`: names the save's rider on a first run | yes |
| `user.systemInfo` | device type and locale for device-specific play | `crazygames.ts:207-215`; see section 1 | partly |
| `game.inviteLink`, `getInviteParam` | | `app.ts:2931`, `2941`, `790` | yes |
| `game.isOfflineMode`, `setGameContext`, banners | optional | not used | n/a (no banners is section 8's default) |

What the mock does that the real SDK does not (code, `mock.ts`):

- It has ads only on the dev build or with `?mockAds=1` (`mock.ts:147`). The CrazyGames backend has them always
  (`crazygames.ts:193`).
- Its ad is a 2 s overlay that always fills and starts at once (`mock.ts:177-207`). It never answers `adCooldown` or
  `unfilled` unless asked (`?mockAdFail=<code>`), and never answers with the SDK's own cooldown.
- Its adblock check is false unless `?mockAdFail=adblock`.
- Its happytime draws confetti (`mockfx.ts`); the site does that on CrazyGames.
- Its storage is localStorage alone: no 1 MB limit, no sync, no save debounce.
- Its device type is guessed from the user agent; its mute comes from `?mockMute=1` and never changes.

**Would "Watch Ad: Double Gifts" show on CrazyGames today? Yes** (code, and seen with CrazyGames' own SDK). On
127.0.0.1 the dev server loads CrazyGames' real SDK, whose environment there is `local`, so the game runs on the
CrazyGames backend (`[platform] init: crazygames-local`, ads available) and not on the mock: the offer in the
first results' frame `cg907-run1-results.png` is the CrazyGames backend's. The CrazyGames backend reports ads available
whatever the launch stage (`crazygames.ts:193`), and the offer shows on every results screen that paid gifts
(`app.ts:3383`) unless the adblock check said yes. It does not show on the live gh-pages build only because the SDK's
environment there is `disabled`, so the game keeps the mock, and the mock has no ads outside the dev build.

- In Full Launch it works as the docs ask: the reward only on adFinished, a toast on adError, one ad a reward. Seen
  with the local SDK at 1920x1080 (`cg1920-ads-*.png`, script): a wreck's results offered **"Watch Ad: Revive" and
  "Watch Ad: Double Gifts" together**; a finish's offered Double Gifts; pressing it ran `requestAd rewarded`,
  `adStarted`, `adFinished`, then the button read "Gifts Doubled". The rewarded ad also reset the midgame's pacing
  (`app.ts:2375`), so the next Run Again asked for no midgame.
- A midgame did play on the dev server: on the third Run Again of a page's session (907x510, after run 4), as the
  pacing says (none before three runs have ended), `requestAd midgame`,
  `adStarted`, `adFinished`, then `gameplayStart` (that Run Again took 5.2 s, the local SDK's ad).
- In **Basic Launch** CrazyGames serves no ads: the SDK answers `adsDisabled`. The game then shows "No ad available.
  Try again in a moment." and puts the button back (`app.ts:2368-2373`). Revive says "No ad available, so no revive
  this run" and goes. The ads page says a Basic Launch game with the ads SDK must run as if ads were off, with "no
  rewarded buttons without effect", or it is rejected (https://docs.crazygames.com/requirements/ads/). Today that is
  a rejection risk for a Basic Launch.

**iOS audio** (code). CrazyGames asks for `AudioContext.resume()` inside a user gesture, touchend or click, after an
interruption (https://docs.crazygames.com/requirements/technical/). The game calls `audio.unlock()` on `pointerdown`
at capture (`app.ts:757`), on `keydown` (`app.ts:748`), on the input's presses (`app.ts:737`) and on every button's
click through its UI sound (`dom.ts:79-81`, `app.ts:450-453`). `unlock()` resumes a context that is not running
(`engine.ts:382-406`). For a touch, the HTML spec counts `pointerup` and `touchend` as activation, not `pointerdown`,
so mid-run, where the only touches are steering on the canvas, a suspended context is asked to resume outside an
activation and Safari may refuse. It comes back on the next button press (pause, a results button). A `touchend` or
`pointerup` unlock would close the gap. Chrome lets a page with sticky activation resume without a fresh gesture, so a
Chrome test cannot show this; it needs an iPhone.

## 8. CrazyGames' requirements that bite

Status: code and docs (read 29 November 2026). "Meets" is today's answer from the code or the captures named.

Technical (https://docs.crazygames.com/requirements/technical/):

| Requirement | Meets today? |
| --- | --- |
| Initial download 50 MB or less, 20 MB or less for the mobile homepage, measured from load to the first `gameplayStart` | likely yes: 11.72 MB to the title (brief section 1); to the first gameplayStart adds the first mountain's assets (the perf lane measures it) |
| Total 250 MB or less, 1,500 files or fewer | yes: round 9's release is 59 files, 95 MB (`dist/game`) |
| Relative paths only | yes: `vite.config.ts` `base: './'` |
| Chrome and Edge; Safari or the game is turned off there | Chrome yes (every capture); Edge and Safari untested |
| Runs smoothly on a 4 GB Chromebook, or it is turned off on Chromium OS | unknown: the perf lane's Low at 6x throttle is the stand-in, and section 1 says it is short |
| Mouse and keyboard, and touch if mobile | yes |
| Use systemInfo for device-specific play, not touch detection | partly: the layout keys on `pointer: coarse` (section 1 above) |
| `user-select: none` on the body (and the webkit forms) for tablets | partly: on `.gs-ui` (`style.css:66-67`), not the body, and no `-webkit-touch-callout` |
| Works in the CrazyGames app (fullscreen, safe areas) | likely: `viewport-fit=cover` and `safe-area-inset` in six style sheets; untested |
| iOS audio resumes in a gesture (touchend or click) after an interruption | partly: section 7's iOS note |
| SDK, Full: gameplayStart and gameplayStop, the Data Module, the mute setting | yes |

Gameplay (https://docs.crazygames.com/requirements/gameplay/):

| Requirement | Meets today? |
| --- | --- |
| Legible at DPR 1 at the iframe sizes (the ten listed in section 1) | to measure: section 5. By design, the 11 px size class is under 12 px at 907x510, 800x450 and 1080x607 |
| Physics the same at 144 and 165 Hz | the sim steps at a fixed 60 Hz; render timing is the perf lane's |
| English | yes |
| No custom fullscreen button | yes (section 6) |
| No cross-promotion | yes: no links out (the only URL the game builds is its own challenge link) |
| Full: new players land in play, or one click at most | yes: a first visit is the title with Ride, one click |

Ads (https://docs.crazygames.com/requirements/ads/):

| Requirement | Meets today? |
| --- | --- |
| Only SDK ads | yes |
| Basic Launch: the game runs as if ads were off; no rewarded button without effect | **no**: Double Gifts and Revive show and do nothing but a toast (section 7) |
| Midgame at logical points, never on a menu, settings or shop button | yes: only on Run Again |
| Pause the game and mute during an ad; mute only once it starts | yes: `onAdPlaying` mutes (`app.ts:773-777`), the frame freezes (`app.ts:4202`), the mute waits for adStarted |
| Block the UI while the ad is asked for and shown, until adFinished or adError | to check: the results go, but Run Again's keys still reach `runAgain()` (`app.ts:752-755`, `2277`) |
| An unfilled ad: the game goes on | yes: Run Again goes on to the run (`app.ts:2303-2306`) |
| Rewarded ads are special, not on every death and not too often; hide or time the offer | **no**: Revive is offered on every wreck past 120 m (once a run), Double Gifts on every results screen with gifts |
| Between two levels, a midgame then a restart, or a rewarded ad to keep playing; not both | **no**: a wreck's results offer Revive, and from a session's fourth run Run Again can play a midgame |
| No rewarded offer on a gameplay screen | yes: the results only |
| The offer says it is an ad and optional; the skip matches it | yes: "Watch Ad:" with the video glyph; the other buttons are the same rank |
| An alternative to watching | partly: gifts are earned anyway; the double has no other way |
| Show the reward on adFinished; never reward on adError | yes: the gift figure doubles with a coin (`app.ts:2377-2386`); adError pays nothing |
| Adblock: never penalise; a feature turned off says why, not in a popup | partly: nothing is penalised; the offers hide with no word |

Quality guidelines (https://docs.crazygames.com/requirements/quality/; guidelines, not rules):

| Guideline | Today |
| --- | --- |
| Onboarding in play, skippable, visuals over text, a key overlay | partly: the lessons are pills (keys) and drawn zones (touch) at the moment; section 4 |
| Avoid Escape (it leaves fullscreen) | Escape is an extra Back; Backspace does every job; photo mode's help teaches "Esc" |
| Bindings that adapt to the layout (ZQSD on AZERTY) | the keys are physical (`input.ts` uses `e.code`), so AZERTY players get Z/Q/S/D positions; but the lesson's keycaps print "A" and "D" (`hint.ts:143`), which on AZERTY are the Q and D keys |

## 9. The clear bars, and today's figures

Status: script, over the captures in `shots/r10/play/raw/` (20 jobs at six sizes). Run by the main lane after the lane
stopped at a usage limit: `node scripts/playtest/r10-play-bars.mjs --json <out>`. The full print is in the main
checkout's `shots/r10/play/bars.txt` and `bars.json`. Every bar is short today except the three CrazyGames rules that
were already met.

| Bar | Today | Verdict |
| --- | --- | --- |
| At most four things always on the HUD, position and time first | 6 to 9 always on. A first run at 907x510 and 800x450: 9 (score, clock, distance, stage, lantern, pause, combo row, combo bar, stake). Runs 2 to 5: 6. Mid-5 to mid-50: 8 (adds place and rival). The score is the biggest type at every size (39 px at 907x510, 54 px at 1920x1080); the clock is 22 to 30 px; place is 38 px when it shows | Short everywhere |
| Transients gone within 2 s | 7 to 32 transients a ride over 2 s. The longest: place 5 to 11 s, the first set piece's banner 6.6 to 7.2 s, combo row and bar 5 to 15 s, stake up to 7.4 s, a hint up to 6.8 s | Short |
| At most one card at a time mid-run | Up to 3 cards at once on every first run, 4 on the phone, 5 once on the desk's run 3. Over one card in 6 to 69% of samples; 54 to 66% on runs 2 and 3 | Short |
| Steer, pop and crouch within 20 s, on the snow, with keyboard and touch glyphs | Steer is asked at 0.1 to 0.4 s and done at about 2 s. Pop's hold and release came at 9 to 29 s. Crouch is never asked by name. Touch shows drawn zones with words; the keyboard shows keycaps (A D, Space, E). The stomp lesson repeats up to six times in 6 s | Short on pop and crouch |
| The first finish's one button is Run Again or the next goal | "Ride today's Daily" at every size, with four more controls (Home, Photo, Watch Ad: Double Gifts, Details). The results name Rider Rank, gift, flame, charm, charm gate and Daily; five of the six were never met before | Short |
| Every screen readable at the four sizes | 907x510 worst: 7 screens with cut text, 7 with overlaps, 9 with type under 12 px (the Almanac, the Progress room, the garage's track line, medals' rows, the HUD's 1,326 over 0:06.3). 800x450: 1, 1 and 7. 1080x607: 1 cut ("Sounds" on the garage's shelf), 6 under 12 px. 1920x1080: 1 cut, none under 12 px. "Next Duel: Bram Oakhollow" cuts on results and Details at three sizes | Short at 907x510 and 800x450 |
| Touch targets 44 px or more | 16 to 29 controls under 44 px at each size, most 36 px tall: the garage's shelf tabs, settings' quality buttons, the title's mountain variants, the Almanac's ride buttons | Short |
| No custom fullscreen button | Nothing calls `requestFullscreen` | Meets |
| Nothing relies on Escape | Six Escape handlers (`app.ts:751`, `garage.ts:117`, `photo.ts:182`, `photo.ts:389`, `reelui.ts:68`, `ui.ts:158`). Backspace failed to close three surfaces in the 907x510 captures: The Twelve, medals and the league. That corrects section 6's "Backspace does every job": it does on the sheets the code lists, but these three did not close in the key checks. Photo mode's help still teaches "Esc" | Short |
| No console errors | 0 over 20 jobs (page errors and `console.error`, the dev server) | Meets on the dev server; the release build and CrazyGames' iframe are not checked |

What the scripts cannot tell: canvas labels (riders' name tags, the edge chip), so the HUD counts are a floor; a fault
that shows only mid-animation; real fullscreen (headless has none); whether a player understood a word they met. The
pilot is the pool's replay with the review script's carry to the line, so what happens in a ride is the pilot's.

## 10. Section 1 "Design", line by line

Status: code first; the frames are added as the captures land.

- **"The HUD leads with the wrong number. On a first ride the score is the biggest figure on screen."** Right (code).
  The score is `clamp(32px, 2.8u, 54px)` (`style.css:886-888`): 39 px at 907x510 and 800x450, 46 px at 1280x720, 54
  px at 1920x1080. The place numeral is 2.7em of its pill (`style.css:1134-1135`) and the clock `clamp(18px, 1.6u,
  30px)` (`style.css:710-713`): 22 px at the two small sizes. And the score is a bare figure: no word on it, only a
  screen reader's "Score" (`hud.ts:829`).
- **"Around them sit the time, distance, stage, a position pill, a duel pill ("level"), ghost name tags and the lantern
  meter."** Right, and it missed the pause button, which is always there too.
- **"At run 50, "+425 ×3" and "1,275 AT STAKE" join them, never explained."** Right (code): the combo meter shows while
  a combo runs and the stake once its multiplier is 2 or more (`hud.ts:2062`, `2102-2103`). No lesson names either:
  the lesson kinds are steer, crouch, drift, pop, stomp, draft, spin, flip, the boosted pop, dash and flip-spin
  (`contract.ts:561`).
- **"Teaching is thin ... controls are taught only by small pills at the moment ... and touch controls are not shown."**
  Half right. The pills are small and at the moment, yes. But touch is drawn: on a touch screen a lesson is the two
  input zones along the bottom, each with its glyph and its words ("Drag to steer", "Hold to drift"), a soft pool until
  that zone has been used (`hint.ts:186-226`). What is missing is any lesson before the first moment, and "crouch":
  its words exist (`hint.ts:17`) but the coach never asks for it (`hints.ts` `want()`). "Release to pop" shows only
  once the button is already held (`hints.ts:184`).
- **"The results send a new player away. A first finish leads to the Daily."** Right (code): the primary's rule puts
  Today's Daily fourth, after a rematch, a near mission and a duel in reach, and a fresh save has none of those, so a
  first finish says "Today's Daily: Keeps your flame lit" (`goals.ts:155`, `goals.ts:243`).
- **"Four secondary buttons sit under the primary."** Right on CrazyGames and the dev server (Home, Photo, Watch Ad:
  Double Gifts, Details, `sequence.ts:449-458`); three on the live gh-pages build, which has no ads.
- **"Escape is Back ... a player in fullscreen still has to press Escape twice."** Right (section 6).
- **"No ads ... "Watch Ad: Double Gifts" shows only on the dev build's mock platform."** Wrong for CrazyGames. The
  ad calls are wired and would run there: a paced midgame on Run Again and two rewarded offers. The offers show on
  CrazyGames today (section 7). They are hidden only off CrazyGames, where the SDK is `disabled`.

What it missed (code; the captures add to it):

- The ad rules the game breaks today: the rewarded offers in a Basic Launch, Revive on every wreck, Revive beside a
  possible midgame (section 8).
- `reportGameCompletedPercentage` is not called; the adblock check hides the offers with no word; the SDK's
  `adsDisabled` code is under its old name.
- The smallest size class is 11 px at three of the four CrazyGames sizes (section 1).
- CrazyGames lists 821 x 462 as a desktop size; it is smaller than 907 x 510.
- The lesson keycaps say A and D on every keyboard layout.
- Photo mode's help teaches "Esc".

## 11. How to run it again

1. Serve the worktree: `npx vite --port 4930 --host 127.0.0.1 --strictPort` (in the background).
2. One size at a time, each job a part of `r10-play.js` (the script takes the browser slot as `r10-play` and gives it
   back; frames and raw JSON go to the main checkout's `shots/r10/play/`):

   ```
   bash scripts/playtest/r10-play.sh cg907 first="{ part: 'first', ride1: 150, ride: 35 }" \
     stage-mid5="{ part: 'stage', stage: 'mid-5' }" stage-mid20="{ part: 'stage', stage: 'mid-20' }" \
     stage-mid50="{ part: 'stage', stage: 'mid-50' }" screens="{ part: 'screens', stage: 'mid-50' }" \
     ads="{ part: 'ads', stage: 'mid-5' }"
   bash scripts/playtest/r10-play.sh cg800 ...     # the same jobs, touch
   bash scripts/playtest/r10-play.sh cg1080 first="{ part: 'first', runs: 1, ride1: 20 }" screens="{ part: 'screens' }"
   bash scripts/playtest/r10-play.sh cg1920 ...    # as cg1080
   bash scripts/playtest/r10-play.sh desk first="{ part: 'first', ride1: 45, ride: 35 }"
   bash scripts/playtest/r10-play.sh phone ...     # as desk
   ```

   Forms: `cg907`, `cg1920`, `cg800`, `cg1080`, `desk`, `phone` (section 1). Config keys: `part`, `stage` (a fixture),
   `runs` (the first part's runs, default 5), `ride1` and `ride` (seconds ridden before the carry to the line), `demo`
   (which pool rider replays, default 2), `every` (seconds between frames, default 3), `q` (more URL switches, for
   example `&platform=mock&mockAdFail=adsDisabled`).
3. The bars: `node scripts/playtest/r10-play-bars.mjs` (reads `shots/r10/play/raw/`; `--json <file>` keeps them).
