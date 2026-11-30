# Round 11, the mech0 lane: three candidate mechanics, measured (milestone 0, N0)

Working notes, written as the lane goes. The brief is `notes/r11-briefs/mech0.md`; the rules `notes/r11-lanes.md`.

Status: the prototype is built and committed behind its flag; the lab sweep is running; storyboards and the critic,
the combo's payoff and the sim opening's costs follow. Figures land in sections 3 to 6 as they come.

## 0. What I found before designing

- **The steal already exists.** Round 8 built "a ghost's offering" in a small form: pass a ghost within 0.6 m, both
  riding and you clean, and a wisp is taken (a third of a lantern, 300 points), once a ghost and twice a run
  (`src/sim/rivals.ts`, `LogEvent.Steal`, `Sim.stealWisp`). The HUD says "Light stolen". So the brief's second candidate
  is not new: done as written it would be two systems with one job. Here it is designed as the steal's replacement.
- **The field is already played differently.** The pacer (`src/game/pacer.ts`, `ghosts.ts` warps) retimes a ghost that
  "reads" you on a first run, and slow riders play under rate 1. So "the recording played differently" is not new to
  the game either. That matters for decision 4 (section 7).
- **Risk lines already exist as lights.** A great light squeezed between two trunks, the fork's ice line, a line that
  tempts you off the safe one (`course.ts placeLights`). They pay a spark or a great light each. A lamplit line that
  pays a whole lantern, all or nothing, is new; a line of lights is not.
- **The input byte is full.** Bits 0 to 3 steer, 4 the crouch, 5 the draft, 6 the spirit key; bit 7 marks a log token.
  A held power with a key of its own would need a token (as a revive or a showdown is). So every candidate here works
  with the keys a player already has: steer, crouch, E.
- **A run record has room for the flag.** `replay.ts` packs the charm pool, the gates, the carry and the first run into a
  u32; bits 28 to 31 are free. That is what makes the sim opening cheaper than the brief assumed (section 6).

## 1. The three candidates

All three act on you and the course. None touches a ghost: a ghost is a recording, and every candidate leaves its
playback exactly as recorded. All three are deterministic: the same course seed, run roll, tick and riding give the
same outcome, so a replay replays and a Daily is the same rule for everyone.

### A. Snow moths (the brief's spirit pickups, made a moth to the lantern's light)

- **What it is.** Pale moths of light that come to the lantern, as moths do. Two rows a stage cross the run, three moths
  a row (one on the safe line, one 3.6 m either side where the snow is open). Ride into one and it gives a short power.
  One moth a row: the row is spent once you take one.
- **The three powers** (each lasts seconds and goes; a new moth replaces a power still running):
  - **Gust:** the wind at your back. +5 m/s over a third of a second, the air's drag cut to 0.6 for 2.5 s, up to 3 m/s
    over the cap. The sled stays solid: a gust is speed you must steer, where a boost is speed you ride through things
    with.
  - **Cloak:** for 10 s, the next hit that would floor you is a stumble instead (speed x0.9, the combo banked, a moment
    as a spirit to get clear), and your lantern is not spent. Then it is gone.
  - **Lure:** for 6 s, every spirit light within 6 m flies to you.
- **The roll.** Which power a moth gives is a hash of the course seed, the run's roll seed, the row and the lane, read
  through weights for where you stand: front 20/30/50 (gust, cloak, lure), middle 35/35/30, back 50/35/15. Where you
  stand is the run's own riding, not the field: at the back with a fall in the last 15 s or under 0.9 of the mountain's
  cruise since the gate (its first 3 s, the push off, left out); in front at 1.1 or over; the middle between. The lab
  puts the clumsy pilot at the back, the novice in the middle and the mid and expert pilots mostly in front.
  - *Why not the place in the field.* The field differs from player to player (field.ts lays it round your own runs;
    your best, a grudge and a friend's link ride on top even on a Daily). A roll by place would give two equal riders on
    one Daily different powers because their histories differ. The run's own pace gives everyone the same rule, needs
    no token in the record, and still helps the rider who is struggling. A Daily and a Cup share the roll seed, so the
    same moth from the same standing is the same power for every player.
- **With the rest.** The lantern is still the only thing E spends; a moth needs no key. The gust borrows the boost's
  speed but not its spirit; the cloak borrows the ward's job for a few seconds and saves the lantern doing it (it acts
  before the ward, and before Guardian Wisp; Comet's Tail riders, who never ward, get a real ward from it); the lure
  feeds the lantern as lights do. A moth is not a style move: it pays no points and no link. A power never stacks.
- **Ghosts.** Untouched. Pool riders take moths once the bot is given the lab's hands (section 6).
- **Look.** A moth is a white-gold body with four pale wings edged in marigold (the lantern's colour, "a good thing you
  take"), its light warm on the snow under it, fluttering in a small figure of eight 1.1 m up. Told from a spirit light
  by its wings and its flutter, at speed by the row of three. Taken, it bursts and streaks to the lantern.
- **Sound.** A paper-wing flutter that grows as you close; a bright chime as you take one; then the power's own note (a
  rising whoosh, a muffled bell, a glassy shimmer).
- **HUD.** No fifth thing: while a power runs, a small disc stands at the lantern's left edge with its glyph and a ring
  that runs down; it goes when the power ends. One callout line names it ("Gust", "Cloak", "Lure").
- **Words.** The tip: "Ride into a moth". Callouts: "Gust", "Cloak", "Lure". The sheet: "Gust: a burst of speed".
  "Cloak: your next crash is a stumble". "Lure: lights come to you".
- **Taught.** By T3's tip, the first time a row stands on the run (3 s before it, on its straight), once a save. The
  callout says what the moth gave the first time each power comes.

### B. The ghosts' gift (the steal, widened and paid once a ghost)

- **What it is.** Pass a ghost close while you ride clean and it gives you a light: within 1.5 m across the run
  (centre to centre, about a sled and a half; the steal asks 0.6), both riding. 15 lantern units (a sixth of a
  lantern) and 150 points, once a ghost, up to 8 a run. Being passed gives nothing.
- **It replaces the steal.** One job, one system: the steal's 0.6 m, twice a run, a third of a lantern becomes this. The
  same token carries it (`LogEvent.Steal`), decided outside the sim from where both riders were, as now.
- **With the rest.** Lantern fill only, from racing near the field: it pays the rider who rides with the ghosts rather
  than away from them, beside the slipstream's slingshot and the showdown. A gift is a style move (a link).
- **Ghosts.** Nothing is taken. The ghost rides on as recorded.
- **Balance.** It depends on the field you meet. A Daily and a Cup share their field, but your best and a grudge ride
  on top of it, so two players' gifts can differ by one or two a run. The cap holds it.
- **Look and sound.** A small mint light at the ghost's hand as you close; as you pass it leaves the ghost and arcs to
  you, turning marigold as it reaches you (mint is the ghosts', marigold what you take), then flies to the lantern. Two
  soft notes from the ghost's side, panned with it.
- **HUD.** Nothing new: the light to the lantern, and the callout line "Gift from {name}".
- **Words.** The tip: "Pass ghosts close". Callout: "Gift from {name}" (the deck's "Light stolen" retires).
- **Taught.** The first time a riding ghost comes within 3 m of you.

### C. The lamplit line (a risk line that lights a whole lantern)

- **What it is.** Once a stage, five small lamps hang 1 m over the snow in a line off the safe line, 8 m apart, through
  the tightest gap near the line: the window and offset (1.5 to 8.5 m off, either side) whose path passes most hard
  things within 0.5 to 2 m with nothing nearer. Take all five in order, clean (no bump, no scrape, no fall, no ward, no
  boost on the way), and a whole lantern lights at once with 600 points. Miss a lamp or touch anything and the rest go
  dark. A lamp alone pays nothing.
- **Where it cannot stand.** On the three newer mountains the hard things stand few and far from the line outside their
  set pieces. A stage with no gap to thread hangs its line along the bank's edge (where a scrape puts it out): Gullhaven
  has three edge lines, the Old Run one, Gablefall none (its set pieces leave no room). Frostfang and Lanternfall have
  one edge line each.
- **With the rest.** A spirit lights no lamp: a boost breaks the line, so the line asks you to keep your lantern for a
  moment, which teaches what the lantern is for. A ward is a touch: the line goes dark. The near misses on the way build
  the combo as they always did. Bark Skin keeps a bumped combo, not the line.
- **Ghosts.** Untouched.
- **Balance.** Placed by the course, the same for every player; skill decides it.
- **Look and sound.** Small paper lamps, marigold body, dark cap and foot, dim until taken; each lights with a step up a
  five-note scale; the fifth resolves into a chord and the lantern's lit sting. Out: the rest snuff with a soft hiss.
- **HUD.** The set pieces' card ("Lamplit line", "Take all five") and chip ("3 of 5"): the card and chip the HUD
  already has, used only between set pieces.
- **Words.** Card "Lamplit line", "Take all five"; chip "3 of 5"; callout "Lantern lit".
- **Taught.** By its card, the first time; T3's tip "Thread the lamps" if a first line is missed.

### Also measured: a banked combo pays a part of a lantern (section 8 item 5)

Not a candidate: the owner's question, measured in the same lab. Every combo banked (at its end, by a bump or by a ward)
lights `comboPays` lantern units for every 100 points banked, raw (the same for every sled), up to 50 (half a lantern).
Two strengths: 0.5 and 1 unit a hundred points.

## 2. The prototype (what it touched)

- `src/sim/mech.ts` (new): the candidates' placements (moth rows, lamplit lines) from a stream of their own
  (`hash32(seed, 0x6d0cb11e, ...)`), the roll, the tuning, the run's state (`MechState`) and the gift's watch
  (`GiftWatch`, the steal's watch widened). Pure: no DOM, render or audio.
- `src/sim/sim.ts`: `SimConfig.mech` (optional; absent everywhere the game builds a Sim); `Sim.mx` set in the
  constructor's body (null without the flag); one new event type (`'mech'`); and these hooks, each behind
  `this.mx !== null`, with no new arithmetic and no new draw on the flag-off path:
  - `step`: the candidate's tick after `pickups`; a timer-banked combo's pay.
  - `groundStep`: the gust's drag, after the dash's.
  - `capSpeed`: the gust's allowance over the cap, between the dash's and the ease.
  - `wipeout`: the cloak's stumble, after the get-up's grace and before the ward.
  - `bumpCombo` and the ward: a banked combo's pay.
  - New methods: `gift`, `mechStep`, `standing`, `mothStep`, `lureStep`, `cloakHit`, `riskStep`, `comboPaid`.
- `tests/r11mech.test.ts` (new): a config naming nothing rides exactly as no config; each candidate rides the same twice
  and changes the ride (the lamplit line only when a lamp is taken); placements are pure in the course and leave its
  digest as it was; every mountain stands at least three rows; the roll is the same for the same inputs and the back
  draws more gusts; a ghost gives once, close, to a clean rider.
- `tests/five.test.ts` green with the flag off (19 of 19; run after each sim edit).
- Nothing outside `src/sim/` changes: no game, render, audio or UI file. A release built from this branch differs from
  `round-11` only by `mech.ts` and the dead branches in `sim.ts` (a few kilobytes in the sim's chunk; nothing runs).
- The lab: `scripts/r11/` (`mechlib.ts` the harness, `mech-lab.ts` the sweep, `mech-tables.ts` the tables,
  `mech-daily.ts` the Dailies, `mech-cost.ts` the cost a tick, `mech-pooltime.ts` the pools, `mech-probe.ts`
  the placements). Raw output under the main checkout's `shots/r11/mech0/`.
