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

(Filled in at the end.)

## 7. The proof (T5)

(In progress.)
