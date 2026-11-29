# Round 10, the deck2 lane (W1 to W4 for what is left)

Status: in progress. Every string a player reads lives in the deck (`src/ui/deck/`), and the closed data's words are
shown only through it, by key. The deck bar and the three other source bars it met are plain `it`s now. The reader
test is section 6.

## 1. The deck's share, before and after

Measured the way `tests/r10plain.test.ts` measures it ("one copy deck"): the strings a player can read, by the inventory
(`scripts/playtest/r10-words.ts`), and how many of them live under `src/ui/deck/`.

| | Strings a player reads | Outside the deck | In the deck |
|---|---:|---:|---:|
| Before: `round-10` at `d43db23` (wave A merged) | 2,894 | 1,802 | 37.7% |
| After: `r10-deck2` at `f3ef507` | 2,153 | 0 | 100% |

- Before, the 1,802 outside were: `src/game` 585, `src/sim` 482, `src/bot` 392, `src/ui` 315, `src/render` 21,
  `index.html` 5, `src/main.ts` 1, `src/platform` 1. Of them, 874 were the closed data's (`src/sim`, `src/bot`).
- After, the closed data keeps its words, and none of them reaches a screen. The TypeScript checker finds no read of a
  closed display field outside the closed files and the deck's mapper (section 2). So those strings are no player's
  any more, and the inventory leaves them out (`shown()` in `r10-plain.ts`). That is why the total fell by 741.
- The page's own words (its title, description and boot screen) were the last five in `index.html`. They are in
  `src/ui/deck/boot.ts` now, and a Vite plugin writes them in (section 7, `vite.config.ts`).

## 2. The closed data, by key (for the other lanes)

`src/ui/deck/names.ts` holds the words for the data under `src/sim`, `src/bot` and `src/data/ghosts`, by key. The data
is not edited. A screen asks the deck with the key the data carries:

| What | Ask | Example |
|---|---|---|
| A mountain, its short name, its line | `mountainName(id)`, `mountainShort(id)`, `mountainLine(id)` | "Frostfang Glacier", "Frostfang" |
| Mirrored | `nm('mountain.mirrored', { name })` | "Frostfang Glacier, mirrored" |
| A mountain's other hour | `hourWords(mountainId)` | "Dusk", "at dusk" |
| A stage | `stageName(stage)` | by the stage's own name, slugged |
| A set piece, its goal, its ask | `pieceName(key)`, `pieceGoal(key, verb)`, `piecePlay(play)` | asks four words or fewer |
| A legend | `legendWords(legend)` | its name and line |
| A charm | `charmName(key)`, `charmWords(key, 'does' or 'gist')` | "Comet’s Tail", "long boosts" |
| A pair of charms | `synergyWords(key)` | "Comet Chain" |
| A trick, a trick's call | `trickName(key)`, `trickCallWords(...)` | "Paper Wheel 540" |
| A way of scoring | `styleWords(key)` | "Ghost wake", "Boosted jump" |
| A sled, its own move | `sledName(key)`, `sledMove(key)` | "Tea Tray", "Teacup" |
| A mood, an event | `moodWords(key)`, `eventWords(key)` | name, rule, the card's line, the warning |
| A rider's quips | `riderSaid(rider, 'pass' or 'passed' or 'won' or 'lost')` | The Twelve's and the home riders' |
| The Twelve's bios | `twelveBio(key)` (deck/twelve.ts) | |
| An Almanac title, a graveyard | `titleName(title)`, `graveName(name)` | |
| The Trial | `trialWords(trial)` (deck/trial.ts) | "Fastest without a fall", "Most points" |

- **The guard.** `scripts/playtest/r10-held.ts` lists every closed display field (a charm's `name`, `does` and
  `signal`, a mountain's `name` and `tagline`, a rider's `bio` and `says`, a trial's `name` and `rule`, and the rest)
  and asks the TypeScript checker for every read of one. `tests/decknames.test.ts` holds that list empty outside the
  closed files and `deck/names.ts`, and that every key a screen can meet has its words.
- **Held, not closed.** Four lists outside the closed folders keep their words because a test or a hash reads them:
  the Trial's `NAMES`, `HOURS`, `MOOD_WORDS`, `EVENT_WORDS` and `RULE_WORDS` (five.test.ts digests `trialFor()`), the
  graveyards' `GRAVE_NAMES` and `GRAVE_MORE` (a mountain's graveyard is picked by hashing them), and the palette's
  `ALT_HOURS` (render). `r10-held.ts` names them, and no screen reads them.
- **People's names stay data.** The ghosts' handles, The Twelve's names and the player's own name are names, not
  words. The deck says "Race {name}", never a name itself.
- **Two riders share the key `wren`.** Old Wren of The Twelve and Gablefall's Wren Slater. `riderSaid` tells them
  apart by the roster, so each says their own.

## 3. One power, one name

The word list says boost for the act and lantern for the meter. Every screen and card says so now:

- No "dash" or "ward" on any screen. A charm that "wards" now says the lantern "saves you". A mission or goal that
  counts dashes says "Boost 8 times on Pinecrest."
- The touch button says "Boost" once the boost is taught (the hud lane's), and its read-out says "Lantern: 2 of 3
  lit. Press E to boost".
- Comet's Tail is one charm and nothing else. The Comet Bob's own trick was "Comet Tail" and is "Windsock" now (its
  pose streams the rider out flat behind the sled). The garage trail was "Comet Tail" and is "Comet Ribbons" now. The
  charm says what it does where it is taken: "Comet’s Tail: long boosts".

## 4. What wave A left

- **Photo mode's words**: `src/ui/deck/photo.ts`, after the cg lane's change ("Reset View", "Save With Card", its help
  rows in the player's own keys).
- **The unlock notice** in `notices.ts`: "{name} is open", then "Pick it under Ride".
- **"Race The Hollow King"**, four words: the button says "Race the King" (`twelve.button.crown`), and the aria says
  the whole name. Every other rider's button is "Race" with their name (`raceName()`).
- **The HUD's set-piece names and asks** read the deck by key (`deck/pieces.ts` for the chips, `piecePlay()` for the
  asks, four words or fewer).

## 5. The bars turned over

In `tests/r10plain.test.ts`, each in the commit that met it (`f3ef507`):

| Bar | Before (wave A) | Now |
|---|---|---|
| One copy deck: every string a player reads lives in the deck | `it.fails`, 37.7% | `it`, 100% |
| Short lines: no sentence over 14 words | `it.fails` | `it` |
| Short lines: HUD callouts, hints and cards 4 words or fewer | `it.fails` | `it` |
| No slop: section 6 has no hits | `it.fails` | `it` |

- Buttons 3 words or fewer and no tier numeral were plain `it`s already (the deck lane's, wave A).
- **The ad offers are counted** (DECISIONS 419): `r10-plain.ts` no longer filters them out of the captures. Round 9's
  bars (`r9-screenbars.ts`) still do, so its figures hold.
- **Title Case**: a name, a heading or a button may be Title Case when it is four words or fewer with no full stop, as
  ART.md 10 has it ("The Crevasse Fields", "Keep This Run"). The source bar and `deckscreens.test.ts` read it the same
  way. A longer line in Title Case is still caught.
- **The HUD bar** reads a deck entry with "sr" or "aria" in its id as read out, not shown.
- `tests/deckscreens.test.ts` holds the new decks to the same bars: names, pieces, trial, photo, keys, boot, and the
  run's, the results' and Details' decks.

## 6. The reader test (W4)

**How.** `scripts/playtest/r10-deck2-read.sh` runs the words lane's `r10-words-runs.js` on a frozen copy of the branch
(served on 4960, so no edit reloads it mid-capture). It visits the title, the rooms and their views, the garage and its
shelves, settings, a ride (every line sampled each 250 ms), the pause card, the results, Details and the title after,
for the fresh save (run 1) and the mid pilot after 2, 10 and 20 runs (runs 3, 11 and 21). The fixtures for runs 3 and
11 are made with `r9-fixtures.ts --at 2,10` and kept out of the repo (the fixture count test holds eleven). A packet
per run lists each screen's words in order, buttons in brackets. The raw JSON is in the main checkout's
`shots/r10/deck2/<round>/raw/`.

Each critic is a fresh general-purpose agent (opus, effort xhigh). It is given the game in one line and the packets,
and asked, as a 12-year-old CrazyGames player, what each screen means, what to do next, and which words confuse. It is
never told what changed. One critic reads runs 1 and 3. Another skims those two and answers for runs 11 and 21. I
score each screen 1 when its meaning and its next step are both right, and 0.5 when one is.

**Round 1** (`read1`, `f3ef507`). 53.5 of 62 screens, 86%.

| Run | Screens | Score | Half right |
|---:|---:|---:|---|
| 1 | 6 | 6 | none |
| 3 | 17 | 14 | title (what the Daily is), Progress (missions read as for all runs), The Twelve (order), Medals (headings), sounds (its note), Details (gifts) |
| 11 | 18 | 16 | title ("Swift Kenji is 1.9 s ahead"), Daily room ("Choose"), sounds, results ("Your goal: boost 11 times") |
| 21 | 21 | 17.5 | title and title after ("Day" beside "Noon"), Daily room ("Choose"), board ("lantern save", slide), level rewards (Lanternfall two ways), sounds, results (evensong's level) |

The worst lines, and what changed (`12de999`, `f231697`):

- "Pass 1 more ghost to open Frostfang Glacier" on the title beside "Overtake 1 more ghost to open Frostfang" on the
  results, two verbs for one count. The title says "Overtake" now.
- "Mirror Lake: No slide held": nothing taught a slide; the HUD and touch call it a drift. "Drift both ways", "No drift
  held", "Hold one long drift across the ice".
- "0 of 46 lights · Clean": "Lights 3 of 46 · No falls". Clear Skies' "A clean run" is "Normal snow".
- "Old Town: 0 of 3 landed" beside "Perfect landings 6": "0 of 3 perfect", "Perfect 2 of 3".
- "Race with Juno Vale" read as one team: "Neck and neck: Juno Vale". "You passed Your best": "your best" in a sentence.
- "New Spin 180" on run 3 for a trick done on run 1: "First Spin 180" (the run's first).
- "Choose" in the Daily room: "Pick the Daily", "Pick the Cup", "Pick the Trial".
- "Swift Kenji is 1.9 s ahead" (a ladder rider, not in the race): "is 1.9 s faster".
- "Day" beside "Noon" on Frostfang: its own hour is "Twilight" now (its day rides a blue hour into night and dawn).
  "Evensong" is "Day's End". The Great Geo is the Great Gap, in the Cliff Gaps.
- "Your goal: boost 11 times." under Run Again: "Extra goal: ...", the Daily room's name for it.
- "Sounds that tell you something never change.": "Warnings always sound the same." The scarf "stays red", not
  vermillion. "Every sled rides the same in any paint.": "Paint changes how a sled looks, never how it rides."
- "Finish a run 0 of 1" after two finishes: "Finish your next run". "A row opens its stars.": "Pick a row to see its
  stars." "Stages" and "Run" over the medal wall: "Stage medals", "Run medal".
- "Finish without a fall or a lantern save": "without your lantern saving you".
- "Opened: ..., The title Rider, ...": 'The “Rider” title'.
- Charm gists that said nothing: "Owl's Breath: longer combos", "Hearthstone: lantern back".

What round 1 read that is not a word fault:

- **The capture's.** A short ride moves the rider on to near the finish at 45 s, so runs 3 to 21 finished in 47 s with
  every pass at once (round 2 rides in full). The page's text also held the screen reader's lines (the lone ".",
  "Rematch Bram Oakhollow. You race Bram Oakhollow every run. Bram Oakhollow beat you last time."), which no one sees;
  round 2's packets leave them out. At run 3 the Daily's new door was not there to press at 3.5 s, so the Daily room
  went unread (the capture tries again now).
- **The fixtures'.** Each stage is its own save, so the run 11 reader had beaten Bram on run 3 and still met him next,
  and topped Gullhaven on run 11 but read "No run yet" there on run 21. The fixtures hold no `tracks`, so "You have
  ridden 0 stages on it" after 20 runs (the deck lane saw it too).
- **Not this lane's to fix** (section 9): the charm offers line on run 1, the gifts that do not add up, the level
  reward card's level, Lanternfall's two ways in.

**Round 2** (`read2`, `f231697`, every ride in full; two fresh critics). 56.5 of 63 screens, 90% to one place
(89.7%).

| Run | Screens | Score | Half right |
|---:|---:|---:|---|
| 1 | 6 | 6 | none |
| 3 | 18 | 16 | title (the quiet line named The Twelve, a bug, below), Progress (missions per run), The Twelve (order), Details ("You beat FlurrySpruce back" with FlurrySpruce ahead) |
| 11 | 18 | 16.5 | title ("Swift Kenji"), results ("Gold in stage 1: a whisker faster"), Details ("You beat Bram Oakhollow back" with Bram 2nd) |
| 21 | 21 | 18 | Daily room (no Cup button), board ("your lantern saving you"), level rewards (Lanternfall two ways), sounds ("as your lantern fills"), results ("held you off by 2.8 s", the gap 8.7 s), Details (+57 against +127 gifts) |

Fixed after it (`e066840`, `26d86c2`):

- **A bug the round found.** The title read a locked mountain's figure back from its words, and those said "Pass".
  After round 1's "Overtake" it read nothing, so run 3's quiet line fell through to "Lanternfall: beat 11 more of The
  Twelve" (round 1 had "Pass 3 more ghosts to open Ember Peak"). It reads the figure by what follows it now.
- "You beat Mila back" said a win where the grudge settles on a pass: "You got past Mila this time. Rematch Tess next."
- "Pip Thistle held you off by 2.8 s" gave the gap to whoever was just ahead: the gap now shows only when that rider is
  the one of The Twelve.
- "Gold in stage 1: a whisker faster" read as a gold won: "Ride a little faster for gold in stage 1".
- "+57 gifts" in Details beside "+127" on the results: "+57 gifts from the run", the page's 70 listed under it.
- "3 of 4 ghosts overtaken" in a race of five ghosts (both run 1 critics, and three of the first lane's): "3 of 4
  ghosts it needs", under the next mountain's name.
- Missions: "Each is done in one run and pays gifts."; "Finish your next run" read wrong mid-run: "Ride to the finish".
- "Town Lanterns" in the garage beside the lantern the boost spends: "Town Lamps" (`57a2a35`, after round 2's freeze).

**Between rounds 2 and 3, the sizes lane's ask** (DECISIONS 423): a figure never wraps away from what it counts. The
deck joins a figure to its "of" and to its word with a non-breaking space in 333 values across 15 files ("11 of 12
down.", "12 stars", "600 gifts"); `tests/deckscreens.test.ts` holds every entry of every deck to it. Four parsers that
read a figure back now read across either space, and the tests that expect those words write the space as ` `.

**Round 3** (`read3`, `95f63c6`; run 2 captured too and given to the run 3 reader as memory, not scored, since a real
run 3 player has seen it). 59 of 63 screens, 94%.

| Run | Screens | Score | Half right |
|---:|---:|---:|---|
| 1 | 6 | 6 | none |
| 3 | 18 | 16 | Progress (what a charm is), The Twelve (order, who they are), results ("Level 4" beside "Level 5": the capture's, below), Details ("You got past FlurrySpruce this time" with FlurrySpruce ahead) |
| 11 | 18 | 17.5 | Details ("You got past Bram Oakhollow this time. Rematch Juno Vale next.") |
| 21 | 21 | 19.5 | Daily room (no Cup button), level rewards (Lanternfall two ways), results (the level row read as the reward's) |

Fixed after it (`8a1735c`):

- The grudge line still read as a win, in both reads: "You passed Bram Oakhollow on the way down. Next run, catch Juno
  Vale." ("Catch Juno Vale" is what the next run's card says.)
- On Gullhaven "gap" was three things: the jump is the Great Leap, its stage the Sea Cliffs; the stacks keep "Gap 2 of
  7".
- "1 of 8 lit" read as eight towns: "1 of 8 lamps lit".

What round 3 read that is not a word fault: the results were grabbed while the level row counted up, so its lines held
"Level 4" and the read-out's "Level 5, 651 XP this run." at once. The Cup's block had no button at run 21 (its field
was not in when the capture opened the room). The rest of the round's notes were nits: "Earned in play" without a how,
"Warnings" (which?), chullo, lacquer, "Mark 0 of 4", "Survived Last Orders".

**Round 4** (`read4`, `8a1735c`, as round 3). 59.5 of 63 screens, 94%.

| Run | Screens | Score | Half right |
|---:|---:|---:|---|
| 1 | 6 | 6 | none |
| 3 | 18 | 16.5 | Progress (what a charm is), The Twelve (order), results (the level row counting up) |
| 11 | 18 | 18 | none |
| 21 | 21 | 19 | Daily room (no Cup button), level rewards (Lanternfall two ways), results ("A level reward" with no level gained), Details ("The Lodge Toboggan is ready in the garage": given, or affordable?) |

The grudge line read right this time ("It says I passed FlurrySpruce"); the readers asked only why it is said. Fixed
after it (`d97470d`):

- "What's a charm?" (every run 3 read): the take says "Guardian Wisp charm: a free hit".
- "The Lodge Toboggan is ready in the garage.": "You can buy the Lodge Toboggan now."
- "Swift Kenji is 1.9 s faster" (who?): "Swift Kenji's best: 1.9 s faster".
- The Great Leap missed, beside a perfect landing: "Short of the cliff".

(Round 5 follows.)

## 7. Every hunk in a shared file

Line numbers are the base's (`d43db23`).

### `src/game/app.ts`

| Line | Hunk |
|---:|---|
| 56 | `revealGoal` no longer imported from `./progress` (the event's goal is the deck's). |
| 80 | Imports added: names, twelve, results (`trR`), reel (`tl`), night (`tn`), missions (`tm`), trial decks. |
| 433 | `titleVeil` gets `mountainName(id)`. |
| 660-667 | The Trial's model: `trialWords(t).name`, `.rule`; its unit from `ttr('trial.unit.*')`. |
| 709 | The Twelve's model: `bio: twelveBio(key)`, `mountain: mountainName(...)`. |
| 721 | The final's mountain by `mountainName`. |
| 1049 | The title's Trial news by `trialWords`. |
| 1063-1064 | Mountain chips: `mountainName(m.id)`, `mountainLine(m.id)`. |
| 1092 | `sledName` by key. |
| 1101 | `titleGreeting(..., mountainName(...))`. |
| 1113-1114 | The Cup's mood and event by `moodWords`, `eventWords`. |
| 1174, 1197, 1262 | Garage toasts from `tg('garage.toast.*')`. |
| 1281 | A sled bought: `tg('garage.bought')` and `sledLine(key)`. |
| 1634 | `sledLine(s.key)` (no fallback from the data). |
| 1672 | The sled cards: `sledName(key)`, `sledLine(key)`. |
| 1805 | `hourHere` returns `hourWords(mountainId)` (the palette's own name stays the render's). |
| 1953 | The results' Trial by `trialWords`. |
| 1976-1985 | The Long Night's again button and line from `tn('night.*')`. |
| 1995-1997 | The Trial's again button and line from `ttr('trial.again.*')`, its medal by `medalWord`. |
| 2251-2253 | The reveal card's mood, event, goal and reel by `moodWords`, `eventWords`. |
| 2354 | The unlock ladder's names by `mountainName`. |
| 2566 | Riding home as a spirit: `trR('results.home')`, `.sub`. |
| 2745-2746 | The photo card: mirrored by `nm('mountain.mirrored')`, the place by `trR('results.card.place')`. |
| 2761 | The photo's file name by `mountainName`. |
| 2919-2990 | Clip toasts and share title from `tl('reel.*')`; the clip's file name by `mountainName`. |
| 2998 | "your best" from `trR('results.yourBest')`. |
| 3061 | Reel load toasts from `tl`. |
| 3080-3100 | Reel and challenge share titles and toasts from `tl`, mountain by `mountainName`. |
| 3391-3392, 3418-3419, 3453-3455 | Unlocked mountains: `mountainName`, `mountainLine`. |
| 3423, 3486 | A rider's words by `riderSaid(r, 'won' or 'lost')`. |
| 3478 | "Your best" from `trR('results.yourBestCap')`. |
| 3505-3506 | The Last Race and the race button from `trR('results.button.*')`, the rider by `raceName`. |
| 3516 | Split rows by `stageName`. |
| 3539-3540 | The run card's mountain and mood by `mountainName`, `moodWords`. |
| 3584 | `climbMoment(..., mountainName(...))`. |
| 3667 | A set piece's mountain by `mountainName`. |
| 3790 | "Mission swapped" from `tm('missions.swapped')`. |
| 3860 | Stage rows: `nm('stage.n', { n })`. |
| 3884 | "your best" from `trR`. |
| 3928-3947 | `crashText`: `trR('results.crash.' + cause)`, `trR('results.crash.other')`; the case labels kept. |
| 4662 | An event's warning by `eventWords(key).warn`. |

### `src/game/spineview.ts`

| Line | Hunk |
|---:|---|
| 17 | `import { mountainName } from '../ui/deck/names'`. |
| 178 | The album's sections by `mountainName(m.id)`. |

### `src/ui/ui.ts`

| Line | Hunk |
|---:|---|
| 43 | `import { tbo } from './deck/boot'`. |
| 187 | The loading screen's aria by `tbo('boot.wait')`. |

### `vite.config.ts`

| Line | Hunk |
|---:|---|
| 3 | `import { BOOT } from './src/ui/deck/boot'`. |
| 26 | `deckHtml()`: fills `%deck:<id>%` in `index.html` from the boot deck, for the dev server and the build. An id the deck does not hold fails the build. |
| 108 | `plugins: [deckHtml(), saveFixtures(), glslTrim()]`. |

### Other files more than one lane may meet

- `index.html`: the title, description and boot words are `%deck:boot.*%` placeholders.
- `scripts/playtest/r10-words.ts`: `DEV_FILES` exported; code shapes and judge rules for the deck's own entries; every
  deck file has its screen (`FILE_SCREEN`); a plural form's id carries its entry's.
- `scripts/playtest/r10-plain.ts`: section 5's changes.
- `scripts/playtest/r9-fixtures.ts`: `--at 2,10` writes saves at the runs asked for (mid-2 and mid-10 are not
  committed; the fixture count test holds eleven).
- `src/render/ghosts.ts` (`riderSaid`), `src/render/graves.ts` (`graveName`), `src/audio/sfx.ts` (the race call ids
  lower case), `src/audio/probe.ts` (dev), `src/game/beats.ts` (types).
- After the bars (the reader test's rounds and the sizes lane's ask), outside the shared list: `src/ui/title.ts` (the
  lock's parse, the hour pair's own name), `src/ui/rooms.ts` (the Pick buttons), `src/ui/hud.ts` (`flashPass`: "your
  best" inside a sentence), `src/ui/sequence.ts` (the held-off gap, two parsers), `src/game/goals.ts` (the small gap
  and the rematch gap from the deck, the XP parse).
- `scripts/playtest/r10-words-runs.js` (the words lane's capture): one more try at a title door after 1.5 s.
- `tests/guards.test.ts`: a pure game module may import `src/ui/deck/`; a new `it` holds every deck file to no DOM,
  no UI runtime, render or audio (it imports only the deck, `src/sim`, `src/bot`, `src/data` and types from
  `src/game`).

No shared file changed after `f3ef507`.

## 8. Tests whose words changed

Each in the commit that changed the words, with why in a comment beside it:

- `84133c2` (names): `hours`, `modes`, `progress`, `wiring`.
- `ce0bc4b` (the run): `beatsui`, `director`, `ghosttags`, `moments`, `r8play`, `race`, `stake`, `streak`.
- `80d2d44` (the Trial, sleds, riders): `moments`, `rivalry`, `trials`.
- `04ec0b5` (results, Details, toasts): `ladder`, `moment`, `progress`, `r9words`, `rivalry`, `sequence`, `settle`,
  `shop`.
- `13a1bf2` (The Twelve's race): `beatsui`, `twelve`.
- `f3ef507` (the bars): `beatsui`, `cup`, `deckscreens`, `graves`, `r10plain`, `sequence`; new `decknames`.
- `aabc51f` (the deck in pure modules): `guards`.
- `12de999` (reader round 1): `beatsui`, `director`, `moments`, `r9words`, `twelve`, `wiring`.
- `e066840` (figures joined): 22 files whose expected words hold a figure, the joined space written ` `;
  `hours` (Gablefall's own hour); `deckscreens` (the new rule).
- `26d86c2` (reader round 2): `settle`.

`tests/five.test.ts` is untouched and passes: `trialFor()` keeps its words. The full suite (heavy slot,
`--maxWorkers=3`) at `e066840`: 130 files, 2,328 passed.

## 9. What is still short, and what the main lane must decide

**For the main lane to decide:**

- **The lantern has no name on the HUD after run 2.** The meter's word is "Lantern" until the boost is taught, then
  "Boost" beside the key (the hud lane's design: the key says what it does). So from run 3 on, nothing on screen is
  called the lantern, and every line that says "your lantern" ("Your lantern saves you", "Hearthstone: lantern back",
  "A warm hum that grows as your lantern fills") has no thing to point at. Both run 21 readers asked "what lantern?".
  One way: "Lantern" stays under the cells and the key cap reads "E Boost". The words are in the deck either way
  (`hud.lantern`, `hud.lantern.boost`); the layout is the hud lane's.
- **The charm offers line on run 1** ("Owl’s Breath: longer combos · Guardian Wisp: a free hit · Long Stride: a deep
  crouch") is the worst line of run 1 in all four reads, as it was for the hud lane. Nothing says these are charms or
  that riding through an arch picks one. What it shows and when is the first and hud lanes'.
- **Lanternfall opens two ways** (level 22, and The Twelve), and each screen names one (the deck lane flagged it too).
- **The gifts do not add up across screens.** The results' "+120 gifts" is the run and a page's gifts; the title then
  shows hundreds more: the ladder's top prize pays before the ladder is named (run 11), and missions pay after.
  Details now says "+57 gifts from the run" and lists the rest, but the ladder's prize is silent before run 11.
- **The level reward card** shows the level reached beside a reward from the level before ("A level reward, Gablefall
  at day's end, Level 18", listed under level 17), when a save past its page is told the hour on its next results.
- **The fixtures** hold no `tracks` ("You have ridden 0 stages on it" after 20 runs), and each stage is its own save.
  `mid-2` and `mid-10` (made with `r9-fixtures.ts --at 2,10`) are not committed; the fixture count test holds eleven.
  The main lane may want them as yardsticks for runs 3 and 11.
- **The browser slot starves a waiter.** A take asks every 20 s, and a lane's 100 ms watcher (the sizes lane's
  `slotwatch.mjs`) wins every give. This lane waited three hours; load2's smoke five. `browser-slot.sh` could keep a
  queue (a ticket file each, served in order). This lane's capture now watches every 100 ms too.
- **Title Case**: a name, a heading or a button may be Title Case when it is four words or fewer with no full stop.
  The source bar and the deck test read it that way. It belongs in ART.md 10 if the main lane agrees.

**Still short (this lane's, not done):**

- People's names stay data: the ghosts' handles, The Twelve's names, the player's name. The deck says "Race {name}".
- `Graveyard.name` is not under the guard (its words are mapped by slug, and its lists are hashed); the guard holds
  the readers of every other closed display field.
- `books.reward.*.name` keep their old shapes ("Title: Night Rider") because `prizeWords` parses them; no screen shows
  them raw.
- Some names a 12-year-old did not know remain: Serac Gate, the ropeway, chullo, lacquer, Bell Peals. They are names
  (ART.md 10 keeps a name's flavour); each is shown beside the thing it names.
- "Earned in play" on a garage tile does not say how. The item's own card does; the tile has no room.

## 10. Text for DECISIONS and ART.md 10

**For DECISIONS (the main lane numbers it):** The deck2 lane merged. Every string a player reads lives in
`src/ui/deck/` (100% by the source bar, from 37.7% at the wave A merge). The closed data's words are shown only by key
through `deck/names.ts`; the TypeScript checker holds that no reader of a closed display field is left outside it
(`tests/decknames.test.ts`). One power, one name: boost is the act and the lantern is the meter; Comet's Tail is a
charm and nothing else (the Comet Bob's trick is the Windsock, its trail Comet Ribbons); the garage's town lamps are
lamps. The four source bars of round 10 still failing (one copy deck, 14-word sentences, 4-word HUD lines, no slop)
are plain `it`s, and the ad offers' words are counted. A figure is joined to its word by a non-breaking space in the
deck (the sizes lane's ask, DECISIONS 423). The reader test at runs 1, 3, 11 and 21: (scores in section 6).

**For ART.md 10 (the voice):**

- One thing, one name, on every screen: the boost is the act, the lantern the meter; a slide on ice is a drift; a
  ghost passed toward a mountain is "overtaken" on the title and the results alike.
- A line says what happened, and no more: a grudge settled by a pass says "You got past Mila", not "You beat Mila".
- A goal says what to do first: "Ride 0.4 s faster for gold in stage 1", not "Gold in stage 1: 0.4 s faster".
- Plain words over metaphor even when short: "a little", not "a whisker".
- A name may be Title Case at four words or fewer with no full stop; a sentence never is.
- A figure is joined to its "of" and its word by a non-breaking space in the entry itself.
- The page's own words (its title, description and boot screen) are deck entries too, written into `index.html` by
  the build.
