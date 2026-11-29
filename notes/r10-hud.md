# Round 10, the hud lane (milestone 3's D2 and D3 in the run)

Status: done for this lane (wave A). What is still short is section 10.

The job (`notes/r10-briefs/hud.md`): the HUD a racer reads at a glance, and one card system with at most one card at a
time. The design is the sketch lane's (`notes/r10-sketch.md` 3 and 6, `prototypes/r10/hud/`, `prototypes/r10/cards/`)
with the owner's word (DECISIONS 413: the score shows for 2 s after a combo pays, not always on).

## 1. The rules as built

### The four things always on

- **The place**, top left, the biggest type on the HUD: the numeral at 2.9 units, its suffix at 1.45, "of 6" at 1 unit
  and a step quieter. Gold-white in first. It waits, unseen but holding its room, until the field's count settles
  (about a second). A place change is an arrow and a count in the "of 6" slot for 1.5 s (mint up, dim down).
- **The time**, under the place, 1.55 units, italic 900, tabular. On Low the canvas draws it (figures.ts), as before.
- **The lantern**, top right: off the HUD on run 1 (it still works, and a ward says "Your lantern saved you"); on run 2
  it arrives the moment it is first lit, with its first-time card; from run 3 always on. Once the boost is taught (its
  lesson shown on run 2, or run 3 on) it says "Boost" with its key (E, or X on a pad) beside the cells. On touch it is a
  round button over the right thumb (40% up, 44% upright), 60 to 78 px, its word under it ("Lantern", then "Boost").
- **Pause**, top right: a pill at least 44 px, its glyph and its key (P, or Start on a pad); on touch the glyph alone.

### What shows when it matters

| What | Where | Shows | Goes | Words |
| --- | --- | --- | --- | --- |
| The score | under the time | a combo pays into it, or a mid-run new best (gold-white) | 2 s | "15,942 points" |
| The line to the finish | under the time, an ink chip with the flag | the last 300 m, in 10 m steps | the line | "120 m to the line" |
| The race pill | top centre | a rider within 10 m, a race to a line of light, or the last 300 m | 2 s after none holds | "Juno Vale 3 m ahead", "Old Wren 10 m behind you" |
| The race line | under the pill | a race to a line of light runs | it is decided | "Beat Juno in 140 m" and a bar |
| The combo | under the pill | 3 moves, or 1,500 at stake | it pays or is lost | "×3 3,291 points", "Don't fall" (amber) on the fuse |
| One callout line | under the combo or the pill | a pass, a landing, a trick, a fall, a combo paid | about 1.2 s (a paid combo 1.75 s; a repeat folded in never keeps it past 1.8 s) | "You passed Old Wren", "Good landing", "Combo +4,296", "2 falls left" |
| One card | top centre, docked over the pill | section 1's card rules | 2 s (a set piece's chip while it runs) | the card's words |

- While the combo shows, a trick's points fold into its figure and the trick takes no line of its own; words with no
  points ("1 km") still speak.
- A perfect landing is "Good landing" on runs 1 and 2 and "Perfect landing" from run 3 (413: perfect landings are taught
  on run 3), "2 perfect landings" for a streak.
- The flow is named from run 11 (the word list): before then neither "In the flow" nor the "Flow" tag shows.
- "Your best in 100 m" once, in gold-white, as your best distance here comes within 100 m.
- A drafting spell is said once: "In a ghost's wake".
- A fall: "Wipeout" (on an ink pill), then "2 falls left" once the rider is up (a free fall says no more).
- Hush: in the air with nothing new, the combo fades to half. The callout line no longer hushes (it faded to 30%, and
  the second blind pairs’ critic found the faded lines neither read nor gone).

What left the HUD: the bare score, the distance, the stage line, the get-up pips, the mood chip, the event countdown,
"at stake", "FLOW" before run 11, the drift and slipstream pills, the landing stamp beside the rider, the cash-in's
flying figure and its cracked twin, the crown, "neck and neck" and "Duel" on the pill. The avalanche unit (the mirror
and its meter) stays as it was: a chase's own instrument, top right.

### The one card slot (D3)

- **One shape:** ink at 86%, the 18 px radius, the inner hairline; at most 30 em wide. **Three sizes and a danger:**
  small (a stage, a race starting, a notice: the title at --fs-xl, a line at --fs-s), middle (a thing met for the first
  time: its glyph on a marigold disc, the name at --fs-l, a line at --fs-m), large (a set piece: its name, what to do in
  marigold, then its chip a step down while it runs; won rimmed in marigold, lost said plainly), and a danger (solid
  ink, the full off-white edge, its glyph bare). The card sizes follow the HUD's own unit (`--fs-xl` and `--fs-2xl` are
  set again on `.gs-hud` and `.gs-notices`).
- **One motion:** in from the top edge, 10 px and from nothing, over 240 ms (`--dur-enter`; a danger 140 ms,
  `--dur-tap`), out the way it came. Transform and opacity only.
- **The order:** a danger; a set piece (and an event's finale, a legend, the finish); a race starting; a first time; a
  stage or a notice. A higher card takes the slot and the lower goes back and waits; a lower one waits.
- **Stale:** a race, a stage or a notice that has waited 3 s is dropped; a first time waits up to 5 s for the snow and
  for the slot to be clear of a set piece, then goes. Under a set piece's live chip only a danger or a set piece's own
  result keeps waiting.
- **Holds:** every card 2 s, but a set piece's chip (while its piece runs), a legend (2.6 s, about one run in ten) and
  the finish (until the results).
- **Never in a run:** missions, rewards, unlocks (and the unlock tease "1 more ghost opens Frostfang"), a grudge's
  settle and its gifts. They wait for the results. Outside a run the slot still carries the game's feedback.
- **Race starting:** a rider named at the start is "Catch Old Wren"; a race to a line of light is "Beat Juno in 300 m"
  with "Be first to the light"; it ends as a line ("You beat Juno Vale", "Juno Vale beat you"). "Showdown" and "Duel" are
  never said. A "Catch" card goes the moment its rider is passed (muted start-line jostles included), and no call is made
  for a rider already behind you. A line names a rider in passing by the first word of the name unless that word is no
  name on its own ("Beat Juno in 140 m", "Beat Old Wren in 240 m", "Beat Your best in 140 m").
- **The lead:** "You took the lead" steps the place to 1st on its own frame (no 180 ms settle), so the two never
  disagree.
- **No reveal card on a first ride** (app.ts): a rolled event is said by its danger card when it comes.

### The view ahead

- The chase lens holds its height through a hard carve (it dropped 9 cm toward the snow) and its straight-line distance
  through a carve and a wall ride (the wall ride's 0.5 m step off the bank is gone; the horizon still leans with the
  bank). Held by `holdDistance` in `camera.ts`: on a straight it learns the distance; turning, it keeps 99.5% of it at
  least. `tests/viewahead.test.ts` holds both. Measured on the lens alone (a synthetic ride at 26 m/s, 3 s straight then
  1.5 s of carve; script, not a frame):

  | Case | Straight: distance, height | Before: nearest, lowest | After: nearest, lowest |
  | --- | --- | --- | --- |
  | carve at 1.3 rad/s, desk | 3.32 m, 1.43 m | 3.24 m, 1.34 m | 3.30 m, 1.42 m |
  | carve at 2.2 rad/s, desk | 3.32 m, 1.43 m | 3.10 m, 1.34 m | 3.30 m, 1.42 m |
  | wall ride, desk | 3.32 m, 1.43 m | 3.32 m (out to 3.74 m sideways), 1.34 m | 3.30 m (out to 3.32 m), 1.42 m |
  | carve at 1.3 rad/s, phone upright | 4.21 m, 3.10 m | 4.09 m, 3.09 m | 4.19 m, 3.09 m |
- The garage trails keep under the rider's shoulder line, so the course ahead shows over them (`trailforms.ts`): the
  ribbons arc to the hat (a rise of 1.15 m where it was 1.9, the sway 0.12 where it was 0.16) and ease per second (the
  144 Hz fix: 0.08 a frame folded them 2.4 times faster at 144 Hz); the flakes are drawn under a soft ceiling 1.05 m over
  the sled (a quarter of anything over it is kept: `underShoulder`); a kite's string streams back past 1.4 m instead of
  climbing; the moths loop at the chest (0.95 m, where they looped at the hat, 1.35 m); the keeper's lantern rides at
  1.1 m (it rode at 1.5 m). The flow's flame (`spiritflow.ts`): a tongue climbs no higher than a hand (0.1 m) over the
  scarf's knot before the same soft ceiling. These are looks a player sees: the blind pairs are in section 8.

### Canvas words

- The edge chip names its rider as the tag over the rider does ("Juno Vale 13 m", "Old Wren 11 m"; your best "Your
  best"): the whole name up to 16 letters (every rider and legend in the data), past that its first word cut at ten
  letters and an ellipsis.
- Riders' tags, the bands' tags, the crash markers and the graveyards' tags take their words from the deck. The
  grudge's kind word is "beat you" (the grudge is not named before run 11), a nemesis "beat you 3 times".

## 2. Where everything is

- The deck: `src/ui/deck/hud.ts` (the HUD, the callout line, the cards, the canvas words).
- The HUD: `src/ui/hud.ts`; the callout line: `src/ui/fx.ts`; the card slot: `src/ui/notices.ts`; the beat router:
  `src/ui/beatsui.ts`; the reveal: `src/ui/reveal.ts`; the CSS: `src/ui/style.css` (its "Round 10: the HUD a racer reads
  at a glance" block, with the dead HUD rules taken out).
- Frames: the main checkout's `shots/r10/hud/` (git-ignored).

## 3. Every hunk in a shared file

- `src/game/app.ts` (startRun): `this.ui.showHud(d.runs + 1)` and the reveal gated `&& d.runs > 0`, with a comment. The
  revive's `showHud()` is unchanged (the HUD keeps the run's number).
- `src/ui/contract.ts` (GameUI): `showHud(run?: number)` with its doc line.
- `src/ui/ui.ts`:
  - the constructor's wiring: `onPassFlash` and `bannerName` gone; `onCallout` (to `fx.pop`) and `onFirst` (to
    `notices.first`) added;
  - `measureOcc`: the stamp's and the cash-in's rects gone (they are callout lines, measured with the HUD);
  - `showHud(run?)`: passes the run on, and `notices.setRun(true)`;
  - `updateHud`: `fx.syncTotal` gone; `if (this.hintKind === 'dash') this.hud.setBoostTaught();` added.
- `src/ui/style.css`: the HUD's sections only (the HUD, the top centre, the place, the rival pill, the combo, the
  callouts, the fx layer, the notices and the cards, the lantern, and the HUD's rules inside the portrait, narrow and
  short-landscape blocks). No rule of another screen was changed.

Outside the brief's named files, and other lanes' scripts:

- `src/ui/beatsui.ts` (the beat router): rewritten where it routes to the HUD, the callout line and the card slot
  (sections 1's rules); the beats themselves (`src/game/beats.ts`, the director) are untouched.
- `src/ui/reveal.ts`: `MOOD_MOD` moved here from `hud.ts` word for word (the HUD has no mood chip now); the card leaves
  the way it came instead of collapsing into the chip.
- `src/ui/momentcopy.ts`: five lines' words in place ("Land 2 of 3", "All 3 landed", "2 of 3 landed", "All 6 awnings",
  never "Stomp"): the file is one of the copy files the deck lane maps by key in wave B, so they stay there with the rest.
- `src/render/graves.ts`: `graveCopy` takes its two words from the deck.
- `scripts/playtest/r10-play.js` (the play lane's sampler): two units, `toline` and `raceline`.
- `scripts/playtest/r10-play-bars.mjs` (the play lane's bars): the card slot alone (`SLOT_KEYS`), callout lines at once
  (a line in its exit fade not counted), lessons at once, and the line that prints them.
- `scripts/playtest/r10-sketch-frames.js` (the sketch lane's frames): every load given 120 s, and `field: true`, which
  waits for the field's replays with the game held on the virtual clock.

## 4. The web-design-guidelines check (hud.ts, notices.ts, fx.ts and the round 10 CSS block)

Run against Vercel's Web Interface Guidelines (fetched fresh). Found and fixed: pause had no `touch-action` or tap
highlight of its own; the place carried an `aria-label` on a plain `div` (no role, so meaningless: its visible words
read "2nd of 6"); the race line's bar and the combo's clock kept their transition under reduced motion. Passing:
labels on the icon-only controls (pause, the lantern's live label), decorative glyphs `aria-hidden`, one polite live
region for the HUD's lines and an assertive one for a danger, visible focus on pause and the lantern (the two-tone
ring), hover states on both, motion on transform and opacity only and reduced motion honoured (every `play()` falls
back to a fade), the curly apostrophe, the ellipsis, figures held to their units by a non-breaking space, tabular
figures on the time, the score, the combo and the line to the finish, balanced card titles, long names cut with an
ellipsis (the pill, the edge chip) or shrunk to fit (the callout line), numbers through `Intl.NumberFormat` (the deck),
handles kept from machine translation, safe-area insets on every corner, layout read only in the occluder pass after
the browser's own. Left as the project's voice has it: HUD lines and card titles are sentence case ("Lantern lit",
"Catch Old Wren"), where the guidelines ask Title Case for headings (ART.md 10's voice: Title Case only for headings and
names; a card's title is read as a line).

## 5. The text ART.md 10 needs (for the main lane)

To replace the HUD's paragraph ("The HUD's type grows with the screen height..."), "One banner at a time..." and "A
bank's chip slams...":

- **The HUD is four things, place and time first.** Top left the place as the lead figure, its numeral the biggest type
  on the HUD (2.9 of the HUD's unit), its suffix half that and "of 6" a step quieter, gold-white in first; the time under
  it (1.55 units, italic 900, tabular). Top right the lantern (from run 2, the moment it is first lit; "Boost" and its
  key beside it once the boost is taught; on touch a round button over the right thumb with its word under it) and pause
  (a pill with its key). The HUD's unit grows with the screen's height in landscape (14 px at 450 and 510 tall, 16.5 at
  720, 21 at 1080) and is 14 px on a phone held upright; nothing in the HUD is under 12 px at DPR 1, and every control is
  44 px or more.
- **Everything else comes when it matters and goes.** The score under the time for 2 s after a combo pays into it; the
  line to the finish, an ink chip with the flag, in the last 300 m; the race pill at top centre while a rider is within
  10 m, a race to a line of light is on, or in the last 300 m, and 2 s after (its gap a number and a word, "6 m ahead",
  "6 m behind you"); the combo once it is worth keeping (3 moves or 1,500 at stake: "×3 3,291 points" over its clock, "Don't
  fall" in amber while a big one's clock runs out). A place change is an arrow and a count beside the place.
- **One callout line** under the pill or the combo, four words or fewer, one size and one style (italic 900 with the
  ink halo; a minor line a step quieter; a loss on an ink pill), gone within 2 s: a pass ("You passed Old Wren"), a
  landing ("Good landing" on runs 1 and 2, "Perfect landing" from run 3), a trick, a combo paid ("Combo +4,296", its
  figure rolling up to what the multiplier made of it) or lost, a fall ("Wipeout", then "2 falls left"). While the combo
  shows, a trick's points go into its figure. Nothing crosses the middle of the screen.
- **One card at a time** in the slot at top centre, docked over the race pill (which waits under it). One shape (ink at
  86%, the 18 px radius, the inner hairline), three sizes and a danger: small for a stage, a race starting or a notice;
  middle, with its glyph on a marigold disc, for a thing met for the first time; large for a set piece, which settles
  into its chip, a step smaller, while its piece runs (won: rimmed in marigold; lost: said plainly); a danger solid ink
  with the full off-white edge and its glyph bare. In from the top edge, 10 px and from nothing, over --dur-enter (a
  danger --dur-tap), out the way it came. The order: a danger, a set piece (an event's finale, a legend, the finish), a
  race starting, a first time, a stage or notice; a higher one takes the slot and the lower waits; a race, stage or notice
  waiting 3 s is dropped. Missions, rewards and unlocks never show in a run: the results say them.
- **The view ahead stays open.** The chase lens holds its distance and height through a carve and a wall ride; a
  garage trail keeps under the rider's shoulder line (ribbons stop at the hat), and the flow's flame no higher than a
  hand over the scarf's knot.

## 6. The bars, before and after (`r10-play-bars.mjs`)

Before: the play lane's raw from round 10's base (`shots/r10/hud/bars/before.json`). After: this branch on its dev
server, `r10-play.js` through `scripts/playtest/r10-hud-play.sh` (first rides, runs 1 and 2 of a fresh save, 35 s each, at
907x510, 800x450 touch and the 390x844 phone; a mid-50 stage on the desk), raw in the main checkout's
`shots/r10/hud/play/raw/`, figures in `shots/r10/hud/bars/after.json`. The before rides ran longer (the play lane's own
lengths), so the counts of moments differ; the shares and the "at once" figures compare.

**Always on** (on screen in 80% or more of a ride's samples after its first 2.5 s; bar: at most four, place and time first):

| Ride | Before | After |
| --- | --- | --- |
| 800x450 touch, run 1 | 9: score, clock, distance, stage, lantern, pause, combo row, combo bar, "at stake"; the score leads (39.2 px) | 3: place, clock, pause; the place leads (40.6 px) |
| 800x450 touch, run 2 | 6: score, clock, distance, stage, lantern, pause | 3: place, clock, pause |
| 907x510, run 1 | 9 (as 800x450) | 3: place, clock, pause |
| 907x510, run 2 | 6 | 3 |
| 390x844 phone, run 1 | 8 | 3 |
| 390x844 phone, run 2 | 6 | 3 |
| mid-50 (before 907 and 800; after the desk) | 8: score, clock, distance, stage, lantern, pause, place, rival | 4: place (47.9 px), clock (25.6 px), lantern, pause |

On run 2 the lantern arrives the moment it is first lit, so in a 35 s ride it is on screen for less than 80% of it.

**At once and how long** (every unit in each 200 ms sample):

- Everything on screen at the busiest moment: 13 to 15 before, 8 or 9 after.
- The card slot: one card at a time before and after (it already was); what left is everything else that acted as a
  card (the landing stamp beside the rider, the cash-in's flying figure, the mood chip, the drift and slipstream pills).
  The "cards at once" figure (the slot, the callout line, the reveal and the lessons together) is still 2 to 4: the
  lessons are most of it (up to 3 at once on the 800x450 first ride; the first lane's).
- The callout line: one line at a time in every sample. (The bars counted 2 where the leaving line, in its 220 ms
  fade, sat under the one coming in; `r10-play-bars.mjs` now leaves out a line marked `is-gone`.)
- One-shot lines over 2 s: none on run 1 (the longest 1.4 to 1.8 s); on run 2 one in 34 (907x510, 2.0 s) and one in 19
  (phone, 2.4 s), both a repeated "Good landing" folded into its line. Fixed after (`0fcf17f`: a folded line still
  leaves by 1.8 s, a late repeat goes up on its own); not yet re-measured by a ride.
- Over 2 s by their rule, not one-shot: the race pill while a rider is within 10 m (up to 10.8 s), the combo while it
  runs (up to 14.8 s on a first ride), a set piece's chip while its piece runs (6.8 s), the race line while a race runs,
  and the lessons (the first lane's; up to 18 s on the phone).
- No console errors in any of the four jobs.

**Type and targets:** the HUD has no type under 12 px and no control under 44 px at any of these sizes. The play bars'
"type under 12 px" (11 px) are on the title, the home title and the Daily room ("Space", "1-day flame", "Day 1"...); the
targets under 44 px are the garage's tabs and the settings' segmented buttons (36 px tall). None is the HUD's.

## 7. Cheaper DOM: the page's work at Low 6x

`scripts/playtest/r10-hud-lowdom.sh`: `frametrace` on Pinecrest (m 0) at Low with the CPU throttled 6x, the round's base
release (port 4951) and this branch's release (4952) interleaved, three passes each; then `systime.js` once on each.
Raw in the main checkout's `shots/r10/hud/lowdom/`. This branch's release was built at `fe298ea`; the commits after it change
words, timing rules and the hush (now on the combo only), not what the HUD writes a frame. Milliseconds of main-thread
work per second of play:

| | Base: passes 1, 2, 3 (mean) | This branch: passes 1, 2, 3 (mean) | Change |
| --- | --- | --- | --- |
| The frame's lifecycle (UpdateLifecycle) | 188.5, 190.7, 171.4 (183.5) | 132.4, 153.2, 150.7 (145.4) | -21% |
| Style and layout | 90.1, 90.7, 75.1 (85.3) | 59.1, 71.2, 69.5 (66.6) | -22% |
| of which style (UpdateLayoutTree) | 52.3, 57.7, 43.2 (51.1) | 32.4, 44.2, 41.2 (39.3) | -23% |
| of which layout | 27.0, 22.3, 22.0 (23.8) | 18.7, 17.6, 18.4 (18.2) | -23% |
| Paint | 54.2, 53.7, 51.7 (53.2) | 37.0, 43.1, 44.6 (41.6) | -22% |
| Frames a second | 23.6, 29.8, 24.7 (26.0) | 28.1, 29.7, 28.6 (28.8) | +11% |

`systime.js` (one pass each, ms a frame): the HUD's script 0.60 before and 0.69 after, the labels 0.94 and 0.81, the
whole frame 22.48 and 24.01 (that pass ran about 7% slower overall, so the HUD's share is 2.7% and 2.9%: no saving
claimed for the script; the saving is in the page's style, layout and paint, where fewer and steadier units write less).
How: the time is the one figure that changes every frame (on Low the canvas draws it, as before); the place, the pill's
gap and the line to the finish write only on change, on the shared 48 ms beat; the combo's clock and the race line's bar
are transforms; nothing else is on screen to restyle.

## 8. The critics

Fresh critics (opus, extra effort), each given only the frames and a neutral question. Frames: the sketch lane's
`r10-sketch-frames.js` (a pool rider replayed as the player on a virtual clock, so a mark is the same tick on any build)
through `scripts/playtest/r10-hud-frames.sh`, which waits for the field's replays before the clock runs on. The base side
is the sketch lane's frames of the round's base (`shots/r10/sketch/frames/*-today.jpg`); this branch's are in the main
checkout's `shots/r10/hud/look1` to `look4`. Pairs by `blind-pairs.mjs`; the keys and the picks are in
`shots/r10/hud/keys/`.

**Blind pairs, round 1** (13 pairs, desk and phone: a run-50 ride, the last 300 m, a first ride's 3, 4, 12, 13 and 25 s;
the critic read ART.md 1 and 10 first): this HUD picked in **11 of 13**. The base was picked at the phone's run-50 quiet moment
and the phone's first ride at 3 s. A flaw in that round: its three desk frames on this side were shot before the
frames waited for the field, so the field was missing or part loaded on this side (the base's was whole); those three
picks are not worth much.
Round 2 has no such flaw (every frame on both sides has its field). The faults it found on this side, and what came of
them:

| Fault | Done |
| --- | --- |
| The touch lantern showed the E keycap and its cells ran out of their box | fixed (`2b5ef5a`) |
| "Catch Old Wren" up while Old Wren was already behind (the start-line jostle) | fixed: a "Catch" card goes when its rider is passed, and no call names a rider behind you (`a5c7d30`) |
| The edge chip cut "Old Wren" to "Old" | fixed: names whole up to 16 letters (`a5c7d30`) |
| "You took the lead" beside "2nd" (the place's 180 ms settle) | fixed: the lead steps the place on its frame (`a5c7d30`) |
| At 3 s the base said "PASSED Old Wren"; this side only "▲1" | left: the director mutes a pass in the first 6 s (a start-line jostle, `src/game/race.ts`); the place's arrow says it |
| No lantern near the finish | by design: that ride is a fresh save's run 1 (the lantern comes on run 2) |
| The phone's lantern button over a ghost's tag | left: the button's place is the touch layout's (40% up the right edge) |
| "1st" in mint for a moment | left: the gain's arrow and count, 1.5 s |

**Blind pairs, round 2**, after those fixes (10 pairs: the desk's and the phone's first ride at 3, 4, 12, 13 and 25 s; the
same prompt): this HUD picked in **10 of 10** (scores: this side 6 to 8 in every pair, the base 3 to 7). Its faults on
this side: the pill naming the rider behind ("Old Wren 10 m behind" read as the player behind: now "10 m behind you",
`6be45fd`); callout lines faded in the air ("You took the lead" at 30%: the hush now fades only the combo, by half,
`890e0dc`); "You missed some." over a rider's tag (a ghost's own line, `src/bot/roster.ts`, closed); and, on both sides,
the lessons' labels printed over each other on touch and "spend a lantern" taught on run 1 with no lantern on screen
(section 9).

**The view ahead, blind** (5 pairs on the phone held upright, the HUD hidden: a run-50 ride on Ember with the garage's
ribbon trail at 8 s, a combo and 44 s, and the last 300 m on Pinecrest; "which side lets a player see the course ahead
more clearly, and which looks better"): this branch picked in **3 of 5**. The critic named the change unprompted: "the
marigold arc effect off the sled's tail" held "low and flat behind the runners" where the base's climbed past the
shoulders "and in 01 right up to the horizon", "right where the road and the Mila Frost ghost sit". It called the two base
picks a hair and a tie (scores 7 to 7 and 8 to 8; the 300 m pairs have no ribbons on either side), and the lower arcs "a
slightly less spectacular burst". It saw the camera frame the course the same on both sides: four of these moments are on the
straight and one in a light turn, where the lens changes little (its change is in a hard carve, section 1's table).

**A new player** (17 frames at all six sizes, first rides, a second ride and run-50 rides; "a 12-year-old on CrazyGames
for the first time"): scores 4 to 8, mean 6.1. Its five worst, and what is whose:

1. Text faded or printed over other text: the hushed callout lines (fixed, `890e0dc`, after these frames were shot), a
   pill caught mid-fade at the 300 m mark; the lessons' touch labels crossfading over each other (the first lane's).
2. The touch buttons change what they say (Steer, "Drag in the air to spin", "Hold to flip", "Tap as the ring closes",
   "Release to pop", "Hold to drift"), none at the very start, and "Tap the lantern" with no lantern on run 1 (the first
   lane's lessons).
3. One power, five names: Boost, Lantern, Dash, ward, Comet's Tail. On the HUD the meter is "Lantern" and, once the
   boost is taught, its button or key says "Boost" (the word list: the lantern is the meter, boost is spending it);
   "Dash" and "ward" are the base's lesson words (the words lane's `hint.boost` replaces them) and "Comet's Tail" a charm's.
4. No sense of how far through the race: the distance and the stage line left the always-on HUD (DECISIONS 413); the
   line to the finish shows in the last 300 m. "X m behind" read the wrong way round (fixed, `6be45fd`).
5. Ember's haze over the snow, ghosts' tags stacked on the line ahead and tiny on 1920x1080 (the scene's and the tags'
   layout, not their words: not this lane's).

Also said: two "points" (the combo's running figure and the score after it pays) and the combo's figure "dropping" when
a new combo starts; the multiplier and the combo's clock never explained.

## 9. For the main lane (what crosses another lane)

- **The first lane's lessons on run 1** still teach the dash ("E Dash: spend a lantern, or keep it as a ward", 20 s in)
  while the lantern is off the HUD until run 2 (413). One of the two moves: the lesson waits for run 2, or the HUD shows
  the lantern on run 1 from its first lit cell. The touch lessons crossfade two labels over each other, and up to three
  lessons are up at once on the 800x450 first ride.
- **The charm gate's offers line** speaks on the callout line on run 1 ("Owl's Breath: near misses · Guardian Wisp: a
  free hit · Comet's Tail: long dashes", "Stone Lantern: a ward costs half a lantern"): 14 words where a callout is four,
  and a system the first brief says is not named on run 1. The words come from the game (`charmGate` beats'
  `say.label`, routed by `beatsui.ts` to `fx.gate`); the first lane or the words lane owns them.
- **No reveal card on a first ride** is a hunk in `app.ts` (section 3): only the card is gated; the event still rolls.
- **Looks a player sees in render:** the chase lens (`camera.ts`), the garage trails (ribbons, flakes, kites, moths, the
  keeper's lantern) and the flow's flame are lower or held (section 1); their blind pair is above.
- **Other screens' bars:** the play bars' type under 12 px is on the title, the home title and the Daily room, and the
  targets under 44 px are the garage's tabs and the settings' buttons (section 6).

**The suite** (the heavy slot, `--maxWorkers=3`) at `66a660b`: 122 files, 2,163 passed and the 6 expected fails (the
round's bars, `r10plain.test.ts`, none turned over by this lane); `tsc --noEmit` clean. Round 9's screen bars read no HUD
(`r9-truth.js` shoots the title, the rooms, the garage, the pause and photo sheets, the night's break and the results; on a
sheet only the sheet counts); their tests are in the suite and hold.

## 10. Still short

- **Blind pairs at two sizes.** The base's frames exist for the desk and the phone only, so the pairs are those two;
  907x510, 800x450 touch, 1080x607 touch and 1920x1080 were looked at (this lane's frames in `look2` and `look3`, and the
  new player's critic read all six sizes), not paired.
- **The run-1 lantern against the dash lesson** (section 9) waits for the main lane's word.
- **The pill names the rider the game names** (the model's `nextGhost`), which can be behind you; both critics wanted the
  leader's gap. Worded "behind you" now; which rider the pill follows is the game's, not the HUD's.
- **No pass line in a run's first 6 s:** the director mutes a start-line jostle; the place's arrow and count say it.
- **How far through the race** shows only in the last 300 m (413); the new player missed it.
- **The HUD's script time a frame** is not lower (0.60 ms before, 0.69 after, one pass each in a pass 7% slower overall);
  the saving is the page's style, layout and paint (about a fifth).
- **Not re-measured after their fix:** the hush (now the combo only, `890e0dc`) and "behind you" (`6be45fd`) have not had a
  blind pair of their own, and the fold cap (`0fcf17f`) no ride of the play bars. A last batch (the desk's and the
  phone's run-50 rides with the sketch lane's carve at 38 s, for a view pair of the lens in a carve, and the phone's
  first rides for the bars) waited 40 minutes for the browser slot behind other lanes' batches and was called off; it is
  one command: `bash scripts/playtest/r10-hud-session.sh frames desk look4 mid50 :: frames phone look4 mid50 :: play phone
  play2 first="{ part: 'first', runs: 2, ride: 35 }"`.
- **The lens in a carve** is measured by script (section 1's table, `tests/viewahead.test.ts`), not judged blind: the
  view pairs are on the straight or nearly.
