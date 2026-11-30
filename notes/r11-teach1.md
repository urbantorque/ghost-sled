# Round 11, teach1 (T1 to T5): the teaching map, built and proved

Status: in progress. Built (T1 to T4, the word list); being proved on captures of the game (T5).

This lane builds teach0's teaching map (`notes/r11-teach0.md` 7) as DECISIONS 435 has it. Nothing here touches the sim:
every number the map shows is already in the sim's events or its state, and run 1's charm pool is a game-layer mask the
record carries.

## 1. What a player now meets

### Run 1

- Steer, crouch and jump as round 10 taught them, one at a time.
- **The lantern comes onto the HUD** once those three are done (or the moment a cell first lights), from its corner,
  still four things on the HUD: the place, the time, the lantern, pause. From run 2 it is there from the start.
- **Motes:** every spirit light taken sends a soft marigold mote from the rider to the cell it fills; a style move's
  share of charge flies from the combo's own small lantern cell (or from the rider with no combo up). The filling cell's
  top edge is the lantern's white-hot core. Only charge that landed sends a mote (`sim.stats.litBySkill`, a light's
  `gain`): a full lantern takes nothing and shows nothing.
- **A cell lights** with a ring over it (and the existing lit sound, `sfx.ts lanternLit`). The save's first lit cell
  brings the middle card "Lantern lit / Gold lights fill it".
- **The boost tip** at the first quiet lit moment once run 1's lessons are done or spent: on the snow, out of a set
  piece, no rider within 10 m, no danger, set piece or first-time card in the slot (and 1.2 s after one has gone), in
  the player's own key. Keys, the mouse and a pad: it hangs under the lantern with a caret up at its key cap ("E Press
  to boost"); touch: beside the lantern button, "Tap here to boost". The key cap "E Boost" stays from then on, on any run.
- **A boost** sends the spent cell's light back to the sled (a white mote).
- **The first ward** of the save is the middle card "Your lantern saved you / It took the crash"; every ward cracks the
  cell it spent for a moment, arcs its light to the rider and rings round the sled. **Every later ward's line** ("Your
  lantern saved you", marigold) never loses the slot: it waits at most 0.6 s behind a race word, and the combo the ward
  banks waits 1 s behind it (in round 10 that combo's line took the slot in 5 of 6 missed wards).
- **The combo** wears a small lantern cell beside "points" (once the lantern is on the HUD) that fills with the charge
  its moves have sent. The save's first paid combo (worth 1,500 or more, once run 1's lessons are done) is the middle
  card "Combo +4,296 / Moves fill your lantern" in place of its callout.
- **The arches** give only Long Stride or Owl's Breath, the middle arch empty (see 3).

### Run 2 on

- **"Ride through one"** (an arch's glyph first) as a run's first charm gate comes up, 60 m out, until it is ridden.
  Each arch wears its charm's gist as a tag over its medallion ("a deep crouch", "longer combos", "a free hit"), ink with
  its family's colour as hairline and pointer, in the riders' tags' one batched draw. **The offers line is gone.**
- **"Stay in their wake"** (a ghost's glyph first) the first time in a ghost's wake; held 1.5 s, it is done. (It left
  round 10's run 4 lessons, where a player met it on run 7 at the earliest.)
- **The results** say where a paid combo's points went, once, under the fact: "Points 15,942 · your best here" or
  "Points 15,942 · 2,000 to your best".
- **"How to ride"** from the pause card (beside Settings) and from the foot of Settings: a sheet of the rows this save
  has been taught, in the words and glyphs it was taught in.
- **The lamplit line and the ghosts' gift** have tip slots (see 4).

## 2. The tips' rules (T3)

One system, in the lesson lane, with the lessons (`src/game/hints.ts`):

- One lesson or tip at a time, glyphs first; a tip four words or fewer (a lesson stays three).
- Quiet moments only: on the snow (a hop counts), out of a drift and a set piece, the card slot quiet (`Notices.tipQuiet`:
  no danger, set piece or first-time card on it or waiting, none gone in the last 1.2 s; a race card may stand), the
  avalanche not chasing, not tumbling; for the boost and the line also no rider within 10 m.
- 1.2 s after any lesson (`GAP_S`), never in the 6 s after itself (`REST_S`).
- A tip waits for its moment and drops when it passes: the boost while a cell is lit (a ward spends it: it goes and
  waits for the next); the gate until it is ridden; the wake while in it; the line and the gift up to 6 s after.
- Up 6 s, twice a run, three runs at most (`TIP_RETIRE_RUNS`); done once its act is done (a boost, a charm taken from
  run 2, a wake held, the line's or gift's tip read 2 s).
- Control Hints off turns every tip off; the first-time cards' news stays.
- Each first-time card once a save, kept in the lesson counts (`save.hints['card.lantern']` etc.: no new save field). A
  save past its first ten runs has met them all; a round 10 save past run 2 that has boosted has met the lantern's card.

**One rule bent, with the reason:** the gate's tip stands with a rider within 10 m. A run's first gate is 110 m from the
start (`START_GATE_Z`), about 5 s in, with the field still together; with the rule kept the tip would almost never show,
and a new save has one gate a run until the Almanac's first page.

## 3. Run 1's arches (435)

`src/game/charmpool.ts`: a save's first run offers `FIRST_RUN_POOL`, Long Stride and Owl's Breath, the two starters that
leave the lantern's rules alone (Comet's Tail never wards, Second Wind empties it on a fall, Guardian Wisp fills it
slower and takes the first hit, Hearthstone gives it back after a boost). With no survival charm the sim deals the middle
arch empty (`offersFor`), so the safe line rides through with nothing taken; the two side arches each give a charm, and
run 1 still says nothing of charms (413). The record carries the pool, so the run replays as dealt; the sim is untouched.

- **Noted for the main lane:** Long Stride steers at 60% while crouched (`sim.ts` 1423), on the run that teaches "Hold to
  crouch". It leaves the lantern alone, so 435 allows it; if a capture shows a new player struggling on it, Owl's Breath
  alone (two empty arches) is the fallback.

## 4. The mech1 lane's slots

`hints.ts` has two tips keyed on mech1's events, `{ type: 'mech', what: 'lamp' | 'lineOut' | 'lineLit' | 'gift' }`
(`game/teach.ts` reads them):

- `line`: the save's first lamp of a lamplit line (`what: 'lamp'`); shown within 6 s, once quiet; done once read 2 s.
  Glyph: the lantern. Placeholder words `hint.line` "Take every lamp".
- `gift`: the save's first gift (`what: 'gift'`); the same rules, but it may stand with a rider near (a gift is a ghost
  close by). Glyph: a ghost. Placeholder `hint.gift` "Pass ghosts close".
- "How to ride" rows `howto.line.*` and `howto.gift.*` (placeholders), shown once their tip has.

mech1 replaces the words from `src/ui/deck/mech.ts`: point `hint.line`, `hint.gift`, `howto.line.line` and
`howto.gift.line` at its entries at the merge (or move them), and retune `MOMENT_TIP_S` and the triggers if its moments
differ.

## 5. The word list

- "Combo" and the lamplit line count; **XP waits until run 11** (`game/reached.ts` `XP_RUN`, `xpNamed`): the title's aim
  line says "Level 2 opens the Kite String charm" or "Ride on for level 3", the results' reason "Ride on for level 3",
  the read-out "Level 2.", Details pays gifts alone, the Progress room says "Next: ..." and "Level 3 is next.", the
  Daily room's goals show Done alone, and the goals' intro says "Each one moves you toward your next level". The XP is
  earned and counted as before; only its word waits.
- The plain test's bar is 13 (`scripts/playtest/r10-plain.ts` `TERM_BAR`, tested in `tests/r10plain.test.ts`), with the
  lamplit line a term of its own.

## 6. Every hunk in a shared file

Shared by the lane rules (my own lines only, added, nothing reordered or reformatted):

- `src/game/app.ts` (11 hunks): the imports of `Teacher`, `taughtRows` and `FIRST_COMBO_POINTS`; the `teach` field; the
  settings model's `taught` rows; `teach.begin` just before `showHud` at a run's start; the results' `comboPaid`; in the
  frame's beat loop, two cases (a ward's callout and a bank ask for their first-time cards); `teach.frame` after the sim
  events; the HUD model's `combo.charge`; in `onSimEvent`, a charm taken from run 2 marks the gate's tip and a lantern lit
  asks for its card; `riderNear` (a new method) and the hint frame's five new fields; `teach.sync` after the lessons are
  counted.
- `src/game/director.ts` (3): the `offersGistLine` import dropped (now unused); the ward's callout becomes
  `source: 'ward'`, tone `big`; the gate's 'near' beat carries no `say` (its sound stays).
- `src/game/beats.ts` (1): `'ward'` added to the callout beat's `source` union.
- `src/render/world.ts` (3): the `ArchTags` import, its field, and one line drawing the tags between the two
  `mirrorView` calls round `ghosts.update` (into the labels' batch, so no new draw call).
- `src/ui/contract.ts` (5, all added): `TipKind` in `HintKind`, `FirstKind`, `HudTeach`, `HowToRow`;
  `HudModel.combo.charge`; `ResultsModel.comboPaid`; `SettingsModel.taught`; `GameUI`'s optional `teach`, `first`,
  `lanternGain` and `tipQuiet`.
- `src/ui/ui.ts` (6): the imports; the `taught` field; the `hud.onFirst` wiring removed (the HUD no longer raises the
  lantern's card) and `hud.teach` applied on mount; `performed` no longer hides the wake's tip while in a wake; the four
  new methods.

Not on the shared list (another lane's or nobody's), touched for this work, listed so the merge can check them:

- `src/ui/notices.ts`: `first(what, n)` for three kinds, returning whether the slot took it; `hasFirst`; `tipQuiet`;
  the `firstGoneAt` stamp in `advance`; `TIP_GAP_MS`; the `fmt` import.
- `src/ui/fx.ts`: `ward()`, `WARD_WAIT_MS`, `WARD_HOLD_MS`, the `ward` flag on a line, `cashIn` waiting behind a ward's
  line, the timers cleared in `clear`.
- `src/ui/beatsui.ts`: the ward's route (its card, or its line said politely too) and a first paid combo's card in place
  of its line.
- `src/ui/menus.ts`: How to Ride on the pause card and at the foot of Settings, `openHowTo`, `closeTop` closing it first,
  `hidePause` closing it.
- `src/ui/icons.ts`: the `arch` glyph.
- `src/ui/sequence.ts`, `src/ui/story.css`, `src/ui/deck/results.ts`: the results' points line and its read-out; the
  level read out without XP before run 11.
- `src/ui/title.ts`, `src/ui/deck/title.ts`, `src/ui/rooms.ts`, `src/ui/deck/rooms.ts`, `src/ui/results.ts`,
  `src/game/goals.ts`: XP's words gated on `xpNamed` (game/reached.ts) with their XP-free forms; the goals' intro line.
- `scripts/playtest/r10-plain.ts`: `TERM_BAR` and the lamplit line's term.
- Tests: `hints`, `hudlogic`, `director`, `beatsui`, `pacing`, `r10first`, `r10plain`, `deckscreens` brought to the map;
  `tests/r11teach.test.ts` new.

Owned, new: `src/game/teach.ts`, `src/ui/motes.ts`, `src/ui/teach.css`, `src/ui/howto.ts`, `src/ui/howto.css`,
`src/ui/deck/howto.ts`, `src/render/archtags.ts` (the arches' tags are drawn there; the arches themselves are
`src/render/charmgates.ts`, untouched). Owned, changed: `hud.ts`, `hint.ts`, `hint.css`, `hints.ts`, `reached.ts`,
`charmpool.ts` and the `hint`, `hud` and `results` decks.

## 7. The proof (T5)

(In progress.)

## 8. ART.md 10 text for the main lane (replacing the sentences named)

- In "The HUD is four things": "Top right the lantern (from run 2, the moment it is first lit; ..." becomes: "Top right the
  lantern (on run 1 once steer, crouch and jump are done or its first cell lights, from the start of every later run;
  "Lantern" stays under its cells, and once the boost's tip has shown the key cap beside it says the act in the player's
  own layout, "E Boost"; on touch a round button over the right thumb with its word under it)".
- New, after "Everything else comes when it matters and goes": "**Charge is seen reaching the lantern (round 11).** A
  spirit light taken sends a soft marigold mote from the rider to the cell it fills; a style move's share flies from the
  combo's own small lantern cell beside "points" (it fills with the charge the combo's moves have sent), or from the rider
  with no combo up; a full lantern takes nothing and shows nothing. The filling cell's top edge is the lantern's
  white-hot core; a cell that lights rings once. A boost sends the spent cell's light back to the sled; a ward cracks the
  cell it spent for a moment, arcs its light to the rider and rings round the sled. A dozen motes at most, transform and
  opacity only; reduced motion sends none."
- In "One callout line": add "a lantern's save ("Your lantern saved you", marigold), which never loses the slot: it waits
  at most 0.6 s behind a race word, and the combo it banks waits behind it".
- In "One card at a time", the middle card: "middle, with its glyph on a marigold disc (ink on it), for a thing met for
  the first time on the save: the first lit cell ("Lantern lit / Gold lights fill it"), the first ward ("Your lantern
  saved you / It took the crash"), the first paid combo ("Combo +4,296 / Moves fill your lantern", in place of its line)".
  A first time refused while a set piece holds the slot is said at the next one.
- In "A lesson stands at the foot of the screen": add "**First-time tips (round 11)** share the lesson lane, one at a time,
  four words or fewer, glyphs first, only in a quiet moment (on the snow, out of a set piece, the card slot clear of a
  danger, a set piece and a first time; for the boost no rider within 10 m) and dropped when their moment passes: the
  boost at the first quiet lit cell from run 1 (keys and a pad: under the lantern with a caret up at its key cap; touch:
  beside its button, "Tap here to boost"), "Ride through one" as a run's first charm gate comes up from run 2, "Stay in
  their wake" in the first wake from run 2, and the lamplit line's and the gift's first moments. Each up 6 s, twice a run,
  three runs at most, once a save."
- New: "**The charm arches wear their gists (round 11).** From 60 m out until ridden, each arch has a tag over its
  medallion in the riders' tags' style: ink, its family's colour as hairline and pointer, the gist in off-white ("a deep
  crouch", "longer combos", "a free hit"). Far off they stand in a row in the arches' order and part as the gate comes
  close; never on a save's first run. No line on the callout names the offers."
- In the results: "...then one fact on an ink chip ...": add "and, where a combo paid, one quiet line under the word
  saying where its points went ("Points 15,942 · your best here", or "· 2,000 to your best")".
- New: "**How to ride (round 11)** is a sheet from the pause card (beside Settings) and the foot of Settings, Back to
  where it was opened: a row for each thing the save has been taught, its glyphs in the player's way of playing, its
  name and its words as they were taught. Nothing on it is new to the player."
- In "Words (round 10)", the word list: "The first ten runs name thirteen things: ghosts, charm, perfect landing,
  lantern, boost, combo, medal, gifts, level, missions, the Daily, The Twelve and the lamplit line. XP waits until run
  11, as the later systems do."
