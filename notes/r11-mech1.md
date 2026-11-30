# Round 11, the mech1 lane: the lamplit line and the ghosts' gift, built (milestone 3, N1 to N4)

Working notes, written as the lane goes. The brief is `notes/r11-briefs/mech1.md`; the rules `notes/r11-lanes.md`; the
calls DECISIONS 435; the design `notes/r11-mech0.md` sections 1, 3, 6 and 7.

Status: done for wave A. The sim is opened by the record's bit and both rules ride in every mode; the look, sound and
words are in; the lab passes every depth bar on all eight (three sweeps); four fresh blind critics judged real captures;
the full suite is green (134 files, 2,370 tests); the console is clean in every capture.

## 1. The sim, opened once (N1)

- **The record says which rules a run rode.** `src/sim/replay.ts`: bit 28 of the u32 after the name is the new rules
  (the ghosts' gift in the steal's place), bit 29 that the run's lamplit lines stood too (run 6 on). The record's format
  byte is 4 when bit 28 is set, 3 otherwise. `SIM_VERSION` stays 10. A 3 with bit 28 set, a 4 without it, or a 4 with
  bits 30 or 31 is refused (no game wrote one). `readHeader` reads 2, 3 and 4, so a friend's link from either build
  still names its rider. `simConfigOf` carries the bits to `SimConfig.mech = { lines }`.
- **Round 10's records ride exactly.** With `mech` absent the sim runs round 10's statements: every new statement in
  `sim.ts` sits behind `this.mx !== null`, and the hash mixes the new state only then. Proof:
  - `tests/five.test.ts` green (19 of 19) after each sim edit.
  - `tests/r11open.test.ts`: two bundled records a mountain, each carrying a stolen wisp (the steal is what the gift
    replaces), replay to the hash they ended on before the sim was touched (captured by `scripts/r11/old-records.ts` on
    b42ecab); and a round 10 record encodes again to the very bytes it came in.
- **What changed in `sim.ts`** (all behind `mx`): the gift in `stealWisp` (the same `LogEvent.Steal` token; with the
  new rules it pays `giftUnits` raw and `giftPoints` as style kind `gift`); the line's step at the end of `step()` (after
  everything the tick did, so it reads the tick's own events); the blow of a bump kept for the line (`collide`, one
  line); the hash. mech0's moths, the cloak, the gust and the combo's payoff are gone, with their hooks in
  `groundStep`, `capSpeed`, `wipeout`, `bumpCombo` and the ward.
- **The lines are laid from the course alone** (`src/sim/mech.ts lampLines`), once a stage where there is room, from a
  stream of their own; cached per course. A run drops a line its own legend rides over (a runner or a ribbon; a legend
  in the sky leaves the snow to it). So a Daily hangs the same lines for every player.
  - **The five, every Daily and every Cup:** through the tightest gap, as mech0 laid them (the window and offset whose
    path passes most hard things 0.5 to 2 m off with nothing nearer), now threading two, else one, else along the bank's
    edge. Pinecrest, Ember and Sakura 3 gap lines each; Frostfang 2 gap and 1 edge; Lanternfall 2 (its first stage has
    no room clear of its set pieces).
  - **The Old Run: the top of the glaze.** Through the deepest free bend whose outside wall carries the glaze, five
    lamps across its held middle at 0.86 of the way up the wall, just under the lip: where only a sled carrying its speed
    settles, a hand's width from a scrape. One line (stage 3's lead S-bend): the Bend Bells and the Labyrinth take the
    other two stages' bends whole.
  - **Gullhaven: off a gully's lip.** Two lamps on the bold line along the shelf, then three rising over the mouth along
    the flight of a sled that pops off the lip into the sea wind (the lab's pilots pass 1.5, 3.8 and 5.7 m over the rim's
    line there at 24 to 41 m/s, within 0.6 m of each other; a sled that only rolls off drops under the first). Three
    lines, one a stage, never the Great Geo (its set piece).
  - **Gablefall: a ridge between chimneys.** Five lamps along a row's ridge, each on a house's roof clear of its ends,
    on the row the last corner drift before it climbs to (a rider coming up from the street lands on the line's row),
    threading the most chimneys. Two lines (the Market's and the Water Stairs' roofs); the Roof Run fills Church Hill.
- **Taking a line** (`Sim.mechStep`): a lamp is taken within 1.4 m along and across and within its own reach up and down
  (1.2 m on the snow; more on the Old Run's steep wall, the wall's own rise over a metre either side; 1.6 m over a
  Gullhaven mouth), riding clean (no boost, no ward's spirit, not down). The fifth lights a whole lantern (100 units,
  raw) and 600 points. Once the first is taken, the line goes dark on a hard knock: a bump whose blow square to the
  thing is 5 m/s or more (a brush is not), a scrape, a ward, a fall or a crash, or a boost; or a lamp passed. Each
  `lineOut` says why (`fall`, `ward`, `bump`, `scrape`, `boost`, `miss`); a line passed by with no lamp taken is said
  too, with n 0, for teach1's "first line missed" tip.
- **The gift** (`rivals.ts`): `RivalWatch` with `gifts` on decides a gift where it decided a steal, wider and more often:
  a rival passed within 1.5 m (the steal's 0.6), both riding and you clean, once a rival and 8 a run (the steal's 2),
  never in a run's first 3 s (the first stills showed the start's bunched field giving one or two at once, for nothing
  done). It pays 15 units (a sixth of a lantern) and 150 points. `canGive(i)` says whether a rival may still give.
- **Events** (teach1's tips key on them; names kept as the brief asks): `{ type: 'mech', what: 'lamp' | 'lineOut' |
  'lineLit' | 'gift', n, gain, line?, why? }`.
- **Laying is cheap now.** mech0's search took 72 to 84 ms a course. Each stage's path samples are read once (a metre
  apart, every offset) and every window reads those: 2 to 8 ms a course once its chunks are made (`scripts/r11/
  mech-laytime.ts`), and the chunks (3 to 7 ms) a run makes anyway as it goes. The Old Run and Gullhaven lay in 0.1 ms.
- **The bot and the pools stay round 10's** (435). The bot never rides the new rules: its pools, a Daily's field and a
  Trial's field are format 3 records with steals, so the five's bot fingerprint and every pinned pool test hold.
- **Tests:** `tests/r11open.test.ts` (the opening: old records' hashes, re-encoding, the format and its bits, refusals);
  `tests/r11mech.test.ts` (every mountain stands lines, the newer three from their own ground, the five through a gap on
  12 of 15 stages or more; a Daily's lines are the course's whatever the roll; laying leaves the course's digest; a
  legend over a line drops it; the mid pilot lights lines on Pinecrest, Ember, the Old Run and Gullhaven, five lamps in
  order then a lantern; a boost after the second lamp puts the line out named; a run with lines and gifts recorded,
  encoded and replayed ends on its own hash; the gift's watch, 1.5 m once a ghost, never to a rider not clean, 8 a run;
  the steal's token pays a gift on a run with the rules).

## 2. In the game (N2, N4)

- **Turned on** (`app.ts runExtra`): every run rides the new rules, the gift from run 1, the lines from run 6
  (`LINES_RUN` in mech.ts), in every mode: a Trial keeps them through its own config, a Long Night leg carries them, a
  demo replays its record's own. Dev: `?lamps` stands the lines on any run, `?r10rules` rides round 10's.
- **The line's card and callouts** go through the existing slots (`beatsui.ts` routes the director's new `lamplit`
  beat to `notices`): the card as the line comes into sight, about four seconds out (140 m at the least): "Lamplit
  line", "Clean, no boost"; it becomes the chip that counts ("Lamp 3 of 5"); then the result: "All five, lantern lit"
  in the set pieces' won style, or the break named ("Bumped: line dark", "Scraped: ...", "Crashed: ...", "Fell: ...",
  "Boosted: ...", "Missed a lamp"). A lit line says itself once on the callout line with its points ("Lamplit line
  +600"). A line passed by says nothing more.
- **The gift says who gave it, as light:** "Light from Mila" ("Light from your best" for your own ghost), on the
  callout line as the pass's own line, in place: a gift always comes with its pass, a few ticks before the pass's race
  word, and a plain style line stays out under a race word, so the first build never showed it (the stills). The beat
  router holds the gift up to 0.6 s for its pass and then says it in the pass's place; a muted or uncalled pass leaves
  it to say itself. Not "Gift from": gifts are the game's currency, paid for passes, and a ghost's gift is light for the
  lantern.
- **A result keeps its own least time on the card slot** (`notices.ts momentDone`): counted from when the chip first
  went up, a card waiting behind it (a race starting) cut a lit line's "All five, lantern lit" off the frame it came
  (a Gullhaven still). A set piece's result gains the same.
- **Every word** is in `src/ui/deck/mech.ts`, with the tips' words for teach1's slots (`tip.line` "Ride all five
  lamps", `tip.lineMissed` "Thread the lamps clean", `tip.gift` "Pass ghosts close") and the "How to ride" sheet's rows.
  `names.ts styleWords` reads the mech deck for the two new style kinds (`gift`, `lamplit`). The lamplit line joins the
  word list (`scripts/playtest/r10-plain.ts TERMS`).

## 3. The look and the sound (N2)

- **The lamps** (`src/render/lamplit.ts`): five small paper lamps of the lantern kit's own kind (a ribbed drum, a slate
  cap and foot, a tassel), floating where the sim lays them. Dim violet paper with an ember's warmth still to take; the
  next breathing marigold; lit marigold with a halo; grey and sunk a hand's width when the line goes dark; all five
  flaring and streaming their light to the rider when it lights. Each is about a metre tall and keeps at least 18 px of the frame's height; over the next lamp to take its halo is drawn out into a soft column of light four lamps tall; a lamp taken flares where it hangs.
- **The ghost's light** brightens as the rider closes on a ghost that can still give, inside its reach across
  (`render/ghosts.ts giftReach`: full from 3 m behind it to level and within 1.5 m across, easing to nothing at 16 m
  behind and 2.5 m wider). Its glass and its halo burn brighter; no new draw.
- **The sounds** (`src/audio/sfx.ts`, beside the set pieces' cues): a low bell as the card shows; a step up a five-note
  scale for each lamp with a breath of paper; the fifth resolving into a chord over the lantern's own lit sting; a soft
  hiss and a cut-short low bell for a line gone dark; for a gift, two soft notes of the ghosts' rounder bell from the
  ghost's side.

### 3.1 What it costs to draw

`scripts/playtest/r11-mech1-draws.js` rides Pinecrest with the lines standing and counts the renderer's draws over each
frame; while the lamps are drawn they are hidden every other frame, so two frames side by side differ only by the line's
own draws. **Low: 1 draw** (median of 522 frame pairs; mean 0.98). High: 1 for the lamps (the halos one more, by
construction). Nothing is drawn while no line is within 280 m ahead or 40 m behind (on Pinecrest the lamps were drawn
for z 735 to 1087, about 8 s of a 2 minute run). Raw: `shots/r11/mech1/draws-*.json`. (Indicative: other lanes shared
the GPU.)

## 3.2 The lab: the balance on all eight (N3)

How it was ridden (`scripts/r11/mech-lab.ts`, `mechlib.ts`, `mech-tables.ts`; mech0's harness, kept for the two chosen):
the lab's own pilots (expert, mid, novice, clumsy; `labpilots.ts` untouched) raced against eight riders of the
mountain's bundled pool laid round their own time, with the live field's rules (the slipstream bit, showdowns, the
steal or the gift). 16 seeds a pilot a mountain, the clumsy pilot 32: 2,688 raced rides and 144 bot runs a sweep. The hands go
for every lamplit line (the novice one in two, the clumsy pilot none), hold the lantern from 100 m before a line to its
end, pop off a Gullhaven lip, and on Gablefall take a roof line only from the row they are on, keeping their own hops.
Variants: `off` round 10's rules; `gifts` runs 1 to 5; `final` run 6 on; `placebo` the rules on with a gift of 1
unit and 1 point (the noise floor). Every change is paired: the same pilot, seed and mountain. Tables:
`shots/r11/mech1/lab-tables.md` (raw `lab/*.json`). Three sweeps: `lab-v1/` (8 seeds), `lab-v2/` (16 seeds, lamps 8 m
apart; gifts held off the start; the Gablefall hands fixed), and the final one below (16 seeds, lamps 13 m apart).

| variant | clumsy finish | bots p90/p10 | pilots p90/p10 | mid change s (median / mean) | novice change s (median / mean) | mid uses it every run (the line alone) | mid place moved (placebo 49%) | clean beats sloppy |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| off (round 10) | 98% | 1.188 | 1.321 | | | | | |
| gifts (runs 1 to 5) | 97% | | 1.308 | 0.00 / +0.52 | -1.01 / -2.13 | 100% | 51% | 8 of 8 |
| final (run 6 on) | 97% | 1.165 | 1.288 | -0.17 / -0.84 | -1.06 / -1.29 | 100% (89%) | 70% | 8 of 8 |

Against section 2's bars: the clumsy pilot's finish rate (97% against 98%) and the field's spread (both measures, 1%
tighter: 2% and 2.5%) within 10% of round 10's; a clean rider without it beats a sloppy rider with it on all eight (the
mid pilot with its hands off the line against the novice going for it: 15 or 16 of 16 paired seeds on every mountain);
the mid pilot uses the rules every run, and meets a lamplit line in 89% of its runs.

**The line, the mid pilot by mountain** (lines standing, met a run, lit a run, out a run, lantern units it lit a run,
and its own worth: the time with the final rules against the gift alone, same seed):

| mountain | lines | met | lit | out (all misses) | units | worth s (median / mean) |
| --- | --- | --- | --- | --- | --- | --- |
| Pinecrest | 3 | 2.56 | 2.44 | 0.13 | 170 | -4.78 / -4.08 |
| Frostfang | 3 | 2.63 | 2.44 | 0.19 | 212 | +2.19 / +0.69 |
| Ember | 3 | 1.56 | 1.56 | 0 | 107 | +0.19 / -0.64 |
| Sakura | 3 | 2.81 | 2.75 | 0.06 | 156 | -1.82 / -1.88 |
| Lanternfall | 2 | 1.50 | 1.50 | 0 | 59 | +0.37 / +0.28 |
| The Old Run | 1 | 1.00 | 0.63 | 0.38 | 55 | 0.00 / +0.05 |
| Gullhaven | 3 | 3.00 | 2.81 | 0.19 | 270 | -2.60 / -3.21 |
| Gablefall | 2 | 0.19 | 0 | 0.19 | 0 | 0.00 / -2.11 |
| all eight | 2.5 | 1.91 | 1.77 | 0.14 | 129 | -0.22 / -1.36 |

- **The line is a choice, not a must:** over the eight its worth is near nil (-0.22 s median, -1.36 mean): the detour
  costs about what the lantern it lights pays back. Frostfang's costs the mid pilot 2 s, Pinecrest's and Gullhaven's pay
  it 3 to 5.
- **Once met, a line is lit 93% of the time** by the mid pilot, 91% by the expert, 78% by the novice; the clumsy pilot,
  which aims at nothing, lights none. Almost every line that went out after its first lamp went out on a missed lamp
  (a ward broke 0.01 a run): no bump or boost broke one in the lab (`scripts/r11/mech-knocks.ts`: no bump met a line under way in 72 rides). The
  pilots steer to the lamps' path exactly; how often a player's hands bump or brush on the way is for the new-player
  sheet, not the lab.
- **The Old Run's glaze is the hard one** (the mid pilot lights 63% of the lines it meets, the expert 88%): the lamps sit
  at the glaze's top, where only a sled carrying its speed settles. **Gablefall's are met least** (0.19 a run): the
  pilots are on the line's row a tenth of the time, and with the lamps 13 m apart (one a roof, across steps and alleys)
  none of the lab's rides lit one. A player who rides the roofs meets them; one in the street does not. (8 m apart, the
  mid pilot lit 0.13 a run.)
- **The gift** (mid pilot): 3.16 a run, 45 lantern units, against round 10's steals' 1.34 a run and 46 units: the same
  light, given three times as often and seen. Holding gifts off the first 3 s took the clumsy pilot's from 6.6 a run to
  0.5 and the novice's from 6.8 to 3.6: the start's bunched field had been handing them out.
- **The race:** the mid pilot's place in its field of nine moves in 70% of races against the placebo's 49%, with no net
  change.
- **A Daily** (`scripts/r11/mech-daily.ts`, `shots/r11/mech1/daily-tables.md`; the six fairness Dailies, one roll and a
  shared field of twelve bot runs each, three rides of each pilot): pairs of riders of two skills whose order swaps
  against round 10: 14% (the gift alone 16%, the placebo 13%), nearly all the expert and the mid pilot, whose times sit
  close; the mid to novice gap 27.4 s against 26.9 (the novice gains nothing on the mid pilot); one pilot's three rides
  spread 14.5 s against 17.9. No Daily upset.
- **The cost a tick:** the gift does no work a tick; the line reads one lamp's distance a tick and the tick's own
  events (mech0's cost runs put the line's tick in the half-microsecond noise of this laptop once it read the ground
  only when level with a lamp, which it still does: the lamps' heights are laid with the line).

## 3.3 Judged blind (N3's critic)

**Critic 1** (a fresh general-purpose subagent, opus at extra effort; the brief `shots/r11/mech1/critic/prompt-1.md`, the
frames `shots/r11/mech1/critic/blind/`, the key outside it `critic/key.json`). It was given only a racing player's brief,
the game in a paragraph, the colour roles, four stretches of real runs at 800 x 450 (Pinecrest and Gullhaven, each with
and without the line: the same metres, the same run clock), what you hear where a sound plays, and a neutral sheet. It
was not told which build is which, or that either is new.

- **It told the builds apart, high confidence,** and named the line exactly: "an announced stretch with five lamps. You
  ride it clean without boosting, hear a rising bell per lamp and a chord at the end. The reward is +600 points and a
  lit lantern."
- **Readable 5 of 10, belongs 7 of 10, keep: "maybe, leaning yes".** "Right now it's texture with a good payoff sound,
  not yet a highlight, because I can't see what I'm hitting." Highlight: "All five, lantern lit over the chord. That is
  a real payoff." Not called noise.
- **Its findings, worst first, and what was done:**
  1. *The lamps are "mostly heard, not seen"*: tiny, warm on warm snow. Done: a third bigger, held at 18 px (from 13),
     a soft column of light over the next lamp, a flare where each is taken, the unlit paper warmer.
  2. *The card takes the top slot where the rival pill sits,* hiding the gap to a rival; it suggests five pips under the
     score instead. Not done: the line goes through the existing card slot as 435 and the brief ask (the set pieces'
     card does the same). For the main lane (section 6).
  3. *A stale "Beat Juno in 310 m"* came up again after the line's result: a race card that waited behind the line's
     chip. The card slot's (a set piece's chip does the same); for the main lane.
  4. *"No boost" and what breaks the line are not said on screen* beyond the card. The tips' words (`tip.lineMissed`)
     and the "How to ride" rows say it; teach1 places them.
  5. *Four warm-light words* (lamps, the light, the lantern, spirit lights): "Reach the light first" is the showdown's
     own card. For the main lane's word list.
  6. *Fairness against recordings:* the pools were recorded without the lines (435 keeps them). The lab puts the line's
     worth at nil over the eight, so a ghost is not outrun by the line alone.
  7. *Borrowed:* "an ascending note per pickup with an n of 5 counter is Mario's red coins"; the challenge card "SSX or
     Tony Hawk goals". The same echoes mech0's critics named (Sonic ring trails, Mario's red coins).

**Critic 2** (fresh, the same brief, `critic/prompt-2.md`, frames `critic/blind2/`, key `critic/key2.json`): six
stretches at 800 x 450, the line with the bigger lamps on Pinecrest, Gullhaven's first, a gift and a round 10 steal, and
their stretches without.

- **It told the builds apart:** high confidence on the line, medium on the gift; named both rules exactly ("five lamps,
  counted on the top card, with rising bells and a chord at the end"; "a ghost's gift when you pass one").
- **The gift: readable 5, belongs 8, "yes, it's a highlight".** "Mint light flowing to you from a named ghost is this
  game's own. The round 10 'Light stolen' is more generic arcade racer", and "taking light from a recording that can't
  react feels cheap; the gift is kinder." Lost: the sparkles on white snow at 800 x 450 (the callout carries it).
- **The line: readable 5, belongs 8, "maybe: texture, close to a highlight because of the chord".** Highlight: "All
  five, lantern lit with the bell chord. The sound is what would stay with me." Not called noise.
- **Its findings, worst first:** (1) the lamps are still lost, "small tan posts" in the spirit lights' warm family; done:
  their picture hangs over the rider's head (the chase lens saw them behind the rider) and the unlit paper is dark again;
  (2) the card covers the rival chip and runs during a duel (section 6, 1); (3) "Clean, no boost" small, "rule or
  praise?"; (4) the lantern's lighting is not seen (the captures are a fresh save's run with the lines forced on, where
  round 10's HUD has not yet shown the lantern; from run 6 it is on the HUD, and teach1's motes fly to it); (5) a duel
  and a line at once (the line is laid clear of set pieces, but a showdown starts where riders meet).

So against the bar ("names it as a highlight, and doesn't call it noise"): **the gift met it; the line is "close to a
highlight", "leaning yes", never noise, on both critics, with its lamps the thing in the way.**

**Critic 3** (fresh, `critic/prompt-3.md`, frames `critic/blind3/`: critic 2's set with Pinecrest's line taken again
after its lamps were hung over the rider's head and their unlit paper darkened):

- Told the builds apart (high on the line's pairs, low on the gift's). **The line: readable 4, belongs 7, "maybe: as
  captured it's texture; it's a highlight on the cliff, and then mostly by ear".** Never noise.
- Its worst findings: (1) "the lanterns are dark capsules on posts: dark, hard silhouettes, which is this game's hazard
  language. My instinct would be to steer away" (the darkened paper was wrong); (2) "five lamps in about 0.6 s can't be
  counted at a glance; spread them over about 2 s so each bell is its own beat" (critic 1 said the same); (3) the card
  ping-pongs with a duel's card; (4) "lantern lit" with no lantern seen (a run-1 capture, see critic 2's 4); (5) a ghost's
  "Ooh, shiny." at the lamps reads as if she took them (round 10's own rider lines).
- **Done:** a line's lamps stand 13 m apart, not 8 (a sim change, made before any build ships the bit: every mountain
  keeps its lines; the tests and the lab ran again); the unlit lamps glow warm from within at half strength with a soft
  halo, so a lamp is never a dark hard silhouette.

**Critic 4** (fresh, `critic/prompt-4.md`, `critic/blind4/`: the same set, Pinecrest's line taken again with the lamps
13 m apart and glowing):

- Told the builds apart, high confidence. **The line: readable 6, belongs 8, "Keep it: yes. It is texture that becomes a
  small highlight in the forest."** Highlights: "warm bulbs strung over the gantry", "All five landing with the bell
  chord". Its asks: each lamp flaring brighter as you pass, the lantern button visibly lit, the duel card waiting its
  turn, the lamps off the camera line ("a yellow lamp sits on the rider's head and reads as a glitch").
- **The gift: readable 3, belongs 7, "maybe: it needs a visible marigold mote flying from the ghost into your lantern;
  as it stands it is noise you would miss".** (Critic 2 had called the same frames "yes, a highlight"; critics 3 and 4
  could not tell the gift's stretch apart from the round 10 steal's.)
- **Done:** a lamp taken shrinks away sooner (it flares and throws its motes, then goes); a gift arcs marigold from the
  ghost's side into the rider beside the ghost's mint thread.

**Where the bar stands.** Over four fresh critics the line went from "texture, leaning yes" (5 readable) to "yes, a small
highlight" (6 readable), and none called it noise. The gift was "yes, a highlight" to one critic and "maybe, noise you
would miss" to another, on the same frames: in stills its moment is a few motes and a line that comes and goes with the
pass's race words. Not met cleanly for either; the line is closest. What stands in the way: the lamps at a phone's
size (now glowing, spread and over the rider's head; not yet judged after the last change), the lantern's lighting
unseen in the captures (a run-1 capture: from run 6 the lantern is on the HUD), and the card slot shared with a duel.

## 4. Shared files: every hunk I made

- `src/sim/sim.ts`: the import; the `mech` event's shape; `SimConfig.mech` and `mechTune`; `Sim.mx` built in the
  constructor; the line's step at the end of `step()`; `stealWisp`'s gift branch; the gift and the line's methods (in
  place of mech0's block); the bump's blow kept in `collide`; the hash. mech0's hooks removed.
- `src/game/director.ts`: a field (`lineCalled`) and its reset in `beginRun`; a gift's style event makes no callout
  of its own (the beat router says it); a `mech` case in the sim events' switch; `lineStep` and its call beside
  `marqueeStep`; the gift rival event as a `steal` beat with `gift`.
- `src/game/beats.ts`: the mech types' import; `steal` gains `gift?`; the `lamplit` beat; `lamplit` in NAMED.
- `src/game/app.ts`: the `LINES_RUN` import; `runExtra` sets `mech` (and the two dev switches); the demo's record keeps
  its own `mech`; a Trial keeps `mech` through its config; `rivalProbe` asks for gifts on a run with the rules.
- `src/game/run.ts`: `RunExtra` gains `mech`; a `gift` rival event queues the steal's token.
- `src/game/ghosts.ts`: `rivalProbe(finishZ, gifts)`.
- `src/render/world.ts`: the import; the `lamplit` field; `ghosts.giftsOn` set each frame; the lamps made, tiered,
  updated and given the frame's beats beside the Lantern Row's update.
- `src/render/ghosts.ts` (the ghosts' render): the gift constants' import; `giftK` on an item and its reset; `giftsOn`
  and `gifted`; the gift's `steal` beats noted; `giftReach`; the glass's and the halo's glow multiplied by it.
- `src/ui/beatsui.ts`: the mech deck import; `GIFT_WAIT_MS`; the `gift` field; the `lamplit` case and its
  method; a `steal` case (a gift waits for its pass); the pass case says a waiting gift in place; `sayGift`.
- `src/ui/notices.ts`: one line in `momentDone` (a result's least time counted from the result).
- `src/ui/deck/names.ts`: the mech deck import; `styleWords` reads it for `gift` and `lamplit`.
- `src/audio/sfx.ts`: two cases beside the set pieces' (`lamplit`, `steal` with `gift`) and their two methods.
- `src/sim/scoring.ts`: the style kinds `gift` and `lamplit`.
- `scripts/playtest/r10-plain.ts`: the lamplit line in `TERMS`.

## 5. Text for ART.md (the main lane's to place; a new section after 13)

> ## The lamplit line and the ghosts' gift (round 11)
>
> - **The lamplit line** is five small paper lamps of the lantern's own kind: a ribbed drum fuller at its waist, a
>   slate cap and foot, a tassel. They float where the line asks a rider to go (through the tightest gap near the
>   line, up the top of the Old Run's glaze, off a Gullhaven lip into the wind, along a Gablefall ridge), as spirit
>   lights float, and their shape tells them from a spirit light at once: a lamp is a lantern to come, a light is fuel.
>   Each is about a metre tall and holds at least 18 px of the frame's height, so a line reads as five lamps from about
>   four seconds out; over the next lamp to take, a soft column of marigold light stands four lamps tall.
> - **What a lamp says.** Still to take: dusky violet paper (the lantern kit's unlit paper) with an ember's warmth at
>   its waist. The next one to take: breathing marigold, a little larger. Taken: full marigold with a soft halo. All
>   five: they flare together and their light streams to the rider as the lantern lights. Gone dark: the paper greys,
>   the halo goes and the lamps sink a hand's width. Marigold here is the lantern's role (ART 1): a lamp is a good thing
>   you take, and it fills the lantern.
> - **The gap stays a hazard's.** Nothing of the line is drawn on the trunks, rocks or chimneys it threads: they keep
>   their dark, hard silhouettes, and the lamps are the only warm thing in the gap.
> - **The ghosts' gift** is drawn in the ghosts' own mint until it is yours: a ghost that can still give brightens as
>   you close on it within reach (its glass and its halo burn brighter, nothing new is drawn), and as you pass it a
>   thread of its light runs to you and turns marigold as it reaches the lantern.
> - **Sound.** A low bell as the line's card shows; a step up a five-note scale for each lamp, with a breath of paper;
>   the fifth resolves into a chord over the lantern's own lit sting; a line gone dark is a soft hiss and a low bell cut
>   short. A gift is two soft notes of the ghosts' rounder bell from the ghost's side.
> - **Tiers.** One draw for the lamps on every tier and one for their halos on Medium and up (Low's lit paper is its
>   own light); nothing while no line is near.

## 6. What the main lane must decide (each with my recommendation)

1. **The card over the rival pill.** A line's card and chip take the top slot for about 6 s a line, as a set piece's do,
   and hide the gap to the rider the pill names (critic 1). *Recommend:* keep it this round (it is the existing slot, and
   the line never stands in a set piece's stretch); if teach1's HUD gains a small progress mark under the score, the
   chip could move there later.
2. **The pools stay round 10's** (435), so no ghost ever rode a line or took a gift. *Recommend:* keep. Over the eight
   the line is worth nothing on the clock (its detour costs what its lantern pays back) and the gift lights what the
   steal did, so a field of round 10 runs is still a fair field.
3. **The gift's worth:** 15 units (a sixth of a lantern) and 150 points, 3.2 a run for the mid pilot: the steal's light
   (45 units a run against 46), three times as often and seen. *Recommend:* keep; 20 units if the main lane wants the gift
   felt as a gain, not only as texture.
4. **Gablefall's lines are met least** (0.19 a run for the mid pilot): a rider meets one only on the row it hangs on.
   *Recommend:* keep (the roofs' own dare); the new-player sheet will say whether a player finds the way up.
5. **The Old Run stands one line** (its stage 3 lead bend): the Bend Bells and the Labyrinth take the other stages' bends
   whole. *Recommend:* keep; a line in a set piece's stretch is two asks at once.
6. **A line's lamps now stand 13 m apart** (8 m until critics 1 and 3 found five lamps too quick to count): about 1.5 s
   a line at speed, a beat a bell. *Recommend:* keep 13 m; the new-player sheet should say whether a player reads five
   lamps, and whether a longer line (16 m) is worth its stretch (fewer gaps are clear for 64 m than for 52).
7. **The numbers freeze with the first build that ships bit 28:** a record with the bit replays on `MECH_TUNE` and the
   lines as laid; a change after that is a change to how those records replay (a `SIM_VERSION` bump after all). The
   bars pass on these numbers. *Recommend:* freeze them as they are.
8. **A gift's words are often crowded out** at a pass that also takes the lead or holds off a duel ("You took the lead",
   "You held off Juno"): the gift's line goes up first, in the pass's place, and the race words follow it. *Recommend:*
   keep; the thread of light, the chime and the lantern's fill carry the gift where its words are crowded.
9. **The word list:** the lamplit line is a term (in `TERMS`); "light" now names the spirit lights, a ghost's gift
   ("Light from Mila") and the showdown's marker ("Reach the light first"), and "lamp" the line's (critic 1 counted four
   warm-light words). *Recommend:* keep "Light from"; consider "Reach the line first" for the showdown's card if the
   sheet shows the two mixed up.

## 7. What is still short

- **Nobody has played it.** The lab's pilots and the in-page capture pilot ride with hands written here; the critics
  saw frames of real runs, not a player's.
- **The lab never breaks a line on a hard hit:** its pilots steer to the lamps exactly. How often a player's bump, scrape
  or boost puts one out is for the new-player sheet.
- **The Old Run's glaze line** was taken in a desk capture but missed by the capture pilot on two phone runs (its lamps
  sit at the glaze's top, where only speed carries a sled).
- **Frame rate:** the line's draw is measured (1 on Low); its frame time is not, beyond the lab's tick cost. The main
  lane's quiet sitting should include a run with a line in view.
- **The bot never rides the rules,** so a Daily's or a Trial's field never shows a lamp lit or a gift given.

## 8. Where the output is

- Code: `src/sim/mech.ts` (the rules, the lines, the state), `src/render/lamplit.ts` (the lamps), `src/ui/deck/mech.ts`
  (every word), and the hunks listed in section 4.
- Tests: `tests/r11open.test.ts`, `tests/r11mech.test.ts`.
- Lab: `scripts/r11/` (`mechlib.ts`, `mech-lab.ts`, `mech-tables.ts`, `mech-daily.ts`, `mech-probe.ts`, `mech-laytime.ts`,
  `mech-trace.ts`, `mech-knocks.ts`, `mech-sanity.ts`, `old-records.ts`); tables and raw JSON under
  `shots/r11/mech1/` (`lab-tables.md`, `lab/`, `lab-v1/`, `daily-tables.md`, `daily.json`).
- Captures: `scripts/playtest/r11-mech1-shots.js` and `.sh` (stills and strips), `r11-mech1-draws.js` (draws),
  `r11-mech1-take.sh` (the slot, polled every half second); frames under `shots/r11/mech1/look/`, `look2/`, `critic/`,
  `critic-gift/`, `critic2/`; draws `draws-*.json`; the critics' briefs, blind frames and key under
  `shots/r11/mech1/critic/`.
- The full suite: `shots/r11/mech1/vitest-full3.txt` (the last, on the final code).
- The last look (the final lamps and the gift, a phone at Medium, a desk at High and Low, the console clean):
  `shots/r11/mech1/final/`.
