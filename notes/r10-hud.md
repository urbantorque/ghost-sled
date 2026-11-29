# Round 10, the hud lane (milestone 3's D2 and D3 in the run)

Status: in progress. This file grows as the work lands; other lanes may read it at any time.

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
| The race pill | top centre | a rider within 10 m, a race to a line of light, or the last 300 m | 2 s after none holds | "Juno Vale 3 m ahead" |
| The race line | under the pill | a race to a line of light runs | it is decided | "Beat Juno in 140 m" and a bar |
| The combo | under the pill | 3 moves, or 1,500 at stake | it pays or is lost | "×3 3,291 points", "Don't fall" (amber) on the fuse |
| One callout line | under the combo or the pill | a pass, a landing, a trick, a fall, a combo paid | about 1.2 s (a paid combo 1.75 s) | "You passed Old Wren", "Good landing", "Combo +4,296", "2 falls left" |
| One card | top centre, docked over the pill | section 1's card rules | 2 s (a set piece's chip while it runs) | the card's words |

- While the combo shows, a trick's points fold into its figure and the trick takes no line of its own; words with no
  points ("1 km") still speak.
- A perfect landing is "Good landing" on runs 1 and 2 and "Perfect landing" from run 3 (413: perfect landings are taught
  on run 3), "2 perfect landings" for a streak.
- The flow is named from run 11 (the word list): before then neither "In the flow" nor the "Flow" tag shows.
- "Your best in 100 m" once, in gold-white, as your best distance here comes within 100 m.
- A drafting spell is said once: "In a ghost's wake".
- A fall: "Wipeout" (on an ink pill), then "2 falls left" once the rider is up (a free fall says no more).
- Hush (kept): in the air with nothing new, the callout line and the combo fade to 30%.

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
  never said.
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
- The garage's ribbon trail stops at the hat's height (it arced to 2 m), and its ease is per second (the 144 Hz fix:
  0.08 a frame folded it 2.4 times faster at 144 Hz).

### Canvas words

- The edge chip names its rider ("Juno 13 m"; your best "Your best"; a long handle cut at ten letters).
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
  "6 m behind"); the combo once it is worth keeping (3 moves or 1,500 at stake: "×3 3,291 points" over its clock, "Don't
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

## 6. Still to do

(Being filled in.)
