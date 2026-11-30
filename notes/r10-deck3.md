# Round 10, the deck3 lane (W4's last rounds, and what DECISIONS 425 decided)

Status: in progress. The six changes DECISIONS 425 decided from deck2's section 9 are in (section 1). Reader round 5
runs on them (section 2). The brief is `notes/r10-briefs/deck3.md`; the method is deck2's (`notes/r10-deck2.md` 6).

## 1. What DECISIONS 425 decided, as built

Each in its own commit on `r10-deck3`, from `16e34f8`.

- **The lantern keeps its name on the HUD from run 3 on** (`118e209`). The word beside the cells (under the touch
  button) is "Lantern" on every run it shows (`hud.lantern`). Once the boost is taught, the key cap says what the key
  does: "E Boost" (`hud.lantern.boost`, `'{key} Boost'`). The letter is the player's own layout's: the lessons' layout
  map moved from `hint.ts` to a small `src/ui/keycaps.ts`, which both read (`hint.ts` imports `hud.ts`, so the HUD
  could not import the lessons). The pad's cap stays the round "X"; a round face cap has no room for a word. The layout
  is the hud and sizes lanes' as they left it: the pill is a word and a cap wider (section 6).
- **The charm offers line** (`58cef67`): "Ride through a charm: Drift Drum (faster drifts) · Guardian Wisp (a free
  hit) · Paper Kite (grabs pay)". Four words before the list say what the three are and how to take one. Each gist is
  in brackets, so the line holds one colon, not four. When it shows stays the first lane's (never on a first ride).
- **Lanternfall's two ways in, named together** (`57b4a8f`). Level 22 is the Almanac's page 21 and one
  (`twelve.ts LANTERNFALL_LEVEL`).
  - The quiet line: "Lanternfall: level 22 or 6 more of The Twelve" (nine words, the line's limit: "beat" is left to
    The Twelve's room, which teaches it).
  - The chip's lock (its title and read-out): "Reach level 22 or beat 6 more of The Twelve to unlock". The title reads
    both figures back from it (`title.ts lockOf`).
  - The Twelve's hook: "Beat 11 more or reach level 22 to open Lanternfall".
  - The level rewards row, until it is yours: "Lanternfall, open to ride (or beat 11 of The Twelve)".
  - Before run 3 the lock still says "Opens later in the game": neither way is named there.
- **Details names every gift the run paid** (`f9ba534`). Under the sum row ("+57 gifts from the run") and its XP line,
  a line each: "+70 gifts from level 17", "+80 gifts from a mission", "+40 gifts for your medals and place here" (the
  ladder's prizes; "for the fastest time here" for its top prize), "+20 gifts for 2 new stars" (before run 13, "for 2
  goals on Frostfang Glacier"), "+100 gifts for beating Bram Oakhollow", "+100 gifts for day 7 of riding", then
  "207 gifts in all". `src/ui/paid.ts` says only what the game already credited (app.ts, ladder.ts, rank.ts,
  settle.ts); a prize of gifts is said there, not under Opened. Nothing says "ladder" or "star" before its run.
- **The level reward card shows the level whose reward it is** (`f908af1`). The fault was the model's, in
  `src/ui/sequence.ts storyReward`: the kicker took the higher of the reward's page and the bar's page, so a reward
  listed under level 17 said "Level 18" when its page had waited a run (the one-a-run pace), and a new mountain's hour
  told late (`almanac.ts owedRewards`) said "A level reward" with no level gained. Now a reward of the level the bar
  stands at says "Level 18" alone, as before, and any other says "Level 17 reward" over the bar's own "Level 18". A
  mountain's set and the riders' mirror keep their own kicker.
- **The mid-2 and mid-10 fixtures** (`2714a52`): `r9-fixtures.ts --pilots mid --runs 10 --at 2,10`, byte for byte
  the deck2 lane's copies. `tests/devsave.test.ts` holds thirteen.

One fault found on the way, not this lane's: `tests/decknames.test.ts` failed on `round-10` at `16e34f8`. The boot
veil (the main lane's `7117960`, before deck2's merge) read `this.mountain.name`, a closed display field. It reads
`mountainName(id)` now (`b501873`).

## 2. The reader rounds

**How.** As deck2's section 6, with three changes:

- The capture is `scripts/playtest/r10-deck3-read.sh` (deck2's script under this lane's names: port 4965, the slot
  taken through `browser-slot.sh`, output in the main checkout's `shots/r10/deck3/<round>/`). It serves a frozen copy
  of the branch (`git archive` of the commit, `FROZEN_AT` beside it), so no edit reloads it mid-capture.
- The yardsticks for runs 3 and 11 are the committed `mid-2` and `mid-10`.
- From round 6 the capture waits for the Daily's Pick button (its rivals are made by the bot for seconds after a load)
  and for the results' story to land before it reads them (`r10-words-runs.js`).

The packets are deck2's `packet.mjs` (each stage's words in order, buttons in brackets, the screen reader's lines left
out). Two fresh critics a round (general-purpose, opus, extra effort), each given the game in one line and the
packets' paths and nothing else: one reads runs 1 and 3 with run 2 as memory; the other skims runs 1 and 3 and answers
for runs 11 and 21. I score a screen 1 when its meaning and its next step are both read right, and 0.5 when the reader
reads one wrong or cannot read a line that says what to do. With each round, `D3_LOOK=1` shoots the screens this lane
changed (`r10-deck3-look.js`, desk and phone at `mid-20`) in the same hold of the slot, and I look at them.

**Round 5** (`read5`, frozen at `3c19e9e`: DECISIONS 425's changes). 57 of 63 screens, 90.5%.

| Run | Screens | Score | Half right |
|---:|---:|---:|---|
| 1 | 6 | 5.5 | title after ("SnowdropYeti’s best: 2.1 s faster": who is that, will they be in my race?) |
| 3 | 18 | 16 | Daily room ("Three new goals today." over none), The Twelve (the order, a locked rider at the top), results (the level row read mid-count: the capture's), Details ("You passed FlurrySpruce on the way down" with FlurrySpruce ahead; "Next run, catch Tavi Rook" beside the title's "Race Old Wren"; "The Spirit Album" at run 3) |
| 11 | 18 | 16.5 | title and title after ("Swift Kenji’s best": who?), Details ("You passed Bram Oakhollow on the way down" with Bram 2nd) |
| 21 | 21 | 19 | Daily and Cup (no button to ride the Cup), level rewards ("Every leg of the Long Night" on three levels), results ("Level 17 reward" at level 17: why now?), Details ("Medal for your time: Bronze" beside "whole run gold") |

What DECISIONS 425's changes did, as read:

- **The lantern.** The run 3 reader read "Lantern" and "E Boost" as the meter and its key, and asked only what fills
  it. No reader asked "what lantern?" (both run 21 readers did in rounds 1 to 4). At run 21 "a warm hum that grows as
  your lantern fills" "actually helped".
- **The charm offers line.** Its words read: after "Guardian Wisp charm: a free hit" the run 1 reader knew they had
  taken one. But all three readers skip the line as too long for its time: it is on screen about 1.25 s (5 samples a
  250 ms apart) as the first gate comes up. How long it stays is the first and hud lanes' (section 9).
- **Lanternfall's two ways in** read right at runs 3, 11 and 21 ("Beating 11 more or reaching level 22 opens
  Lanternfall"; "Level 22 opens Lanternfall"). The run 11 reader got the quiet line's short form from run 3's long one.
- **Details' gifts.** Its total matches the Garage door at every stage: 0 + 112, 20 + 253, 80 + 262, 65 + 204, 140 +
  212. Each reader read the total. Two asked what "a goal on Pinecrest" is (the stars, unnamed before run 13), and the
  run 21 reader asked why the card's "+132 gifts" is not the total (the card's figure is the run and a page's prize).
- **The level reward card.** "Level 17 reward" read as the right level; the reader asked why it came now (a new hour on
  a level already passed). It says "New for level 17" now.

Fixed after it (`92146dd` to `4184266`):

- **A bug.** Level rewards said "Every leg of the Long Night" on levels 11, 23 and 34: the reader of a reward's legs read
  "3 legs" across a plain space, and deck2 joined the figure with a non-breaking one. It reads either now.
- Ride's reason for the rider above you: "Beat SnowdropYeti’s time here: 2.1 s faster" (a time on this mountain, not a
  rider in the race).
- "Three new goals today." over a room with none: "Your first run today brings three new goals." The day's goals are
  drawn on its first run.
- The grudge settled by a pass, the rider then passing you back: "You passed Bram Oakhollow on the way down, but they
  ended up ahead." The next ghost is said as what happened, "Tavi Rook beat you this time.", not "Next run, catch Tavi
  Rook", which stood beside the title's "Race Old Wren" as a second next.
- A reward new to a level already passed: "New for level 17".
- Details: "Your best medals here" (not "Medals held here", read as this run's beside "Bronze"); "+20 gifts for your
  medal here" for one; "+70 gifts from this month’s rewards", as level rewards name it ("chapter" was read as a new
  thing); Opened names a system only once it is named, in the word list's words ("The Spirit Album" at run 3, "Daily
  contracts" at run 2).
- "3 of 4 ghosts to open it" (not "it needs": who is it?).
- The Twelve: "Beat each rider on their own mountain, from the top. A locked rider waits for their mountain."
- Set pieces: "Beam 1 of 4" (not "Mark": what is a mark?), "The ropeway is moving" (not "is away", read as gone), "Keep
  flying" (not "On the wind") and "You missed the cliff" (not "Short of the cliff" beside "Perfect landing").
- Town Lamps: "Each town has 8 lamps to light with gifts. Lit ones hang over its finish." (one lamp or eight?)

Read in round 5, not a word fault:

- **The capture's.** A demo rides its own record's gates and mood, so run 1 met three charm gates and their offers
  line (a real first ride has one gate and no line), and "a third charm each run" read as already true. Every run
  finished in 2:15.7 on the same record. The run 2 demo never showed the boost's lesson, so the run 3 reader had to
  guess what E does. Icons and a chip's state are not in the words, so "which hour am I on?" and "the chips don't say
  locked" are the packets' (the frames show both).
- **The fixtures'.** They hold no `tracks`, so "You have ridden 0 stages on it" after twenty runs: all three readers
  thought it broken. `mid-20` comes from an older career than `mid-10` (no Gullhaven run), so "Gullhaven: No run yet"
  at run 21 after a Gullhaven best at run 11. Each stage is its own save, so Bram is "next" at run 11 after run 3's
  capture beat him.
- **Not this lane's** (section 9): the Cup's button waits for the session's first results, so a run 15 player who has
  not ridden a Cup reads "Ride the Cup once to join this week's league." over no button; the offers line's time.

**Round 6** (`read6`, frozen at `0803342`: round 5's fixes, the offers line's ask its own sentence, the cap's joined
space). 59.5 of 62 screens, 96%. The run 21 Daily room was read empty: the capture waited 12 s for its Pick and the
room had closed by then, so it is not scored (the capture reads it at once now, and again only if the Pick comes).

| Run | Screens | Score | Half right |
|---:|---:|---:|---|
| 1 | 6 | 5.5 | results ("You overtook 3 ghosts" beside a fall from 3rd to 4th: "the numbers don't add up") |
| 3 | 18 | 17.5 | results (Ember Peak opened with nothing saying how many ghosts were overtaken) |
| 11 | 18 | 17.5 | Details ("3 new medals" on a run slower than the best; "Juno Vale beat you this time": why only Juno?) |
| 21 | 20 | 19 | The Twelve ("1:58.3 on Frostfang" beside a best of 1:53.0 read as Pip already beaten), results ("New for level 17" at level 17: why now?; "+127 gifts" beside Details' "207 in all") |

What round 5's fixes did, as read: "Beat SnowdropYeti’s time here" read as a goal ("it wants me to beat SnowdropYeti",
who they are still asked); "3 of 4 ghosts to open it" read; the Town Lamps' eight lamps read; "Your best medals here"
read as the best held ("took a second"); the grudge line passed back read ("when did they pass me back?"); the legs read
as figures; "Beam 0 of 4" still asked whether one beam or four; "You missed the cliff" beside "Perfect landing" still
asked "did I make it?". Details' total and the Garage door still add up at every stage.

Fixed after it (`5638013` to `3b2254e`):

- The results' card shows every gift the run paid, Details' total (`paid.ts paidTotal`, `sequence.ts storyGifts`): the
  card, Details and the Garage door add up.
- "You overtook 3 ghosts on the way down" (a pass counts when it is made, though the ghost may pass you back), and
  Details says how many a run overtook ("You overtook 4 ghosts on the way down.") from the second finish on.
- "Good landings" in Details before run 3, as the HUD says "Good landing" then (perfect landings are taught on run 3;
  `reached.ts LANDING_RUN`, which `fx.ts` reads too).
- "Added to level 17" (not "New for level 17") for a reward new to a level already passed.
- The settled grudge line names only the settled ghost: "Tavi Rook beat you this time" read as why only Tavi of the
  six ahead. The Rematch button and the next run's card name the new one.
- The Twelve: "Race each one on their own mountain and finish ahead. Go down the list in order. Riders on a locked
  mountain wait." ("from the top" read as the top of the mountain, and a faster best as a rider beaten); the tag
  "Mountain locked" (a rider tagged "Locked" beside a race with them read as the rider locked).
- "New: the Daily. Pick it here, then press Ride." (the room's own line said the same as the intro).
- "Every scarf is red with its own pattern, so you can always spot yourself." ("stays red" beside "Cream Bar").
- The Great Leap missed: "You landed short" (4 words; "Landed short of the cliff" was 5).
- Tried and taken back: "a third charm to take each run" put the title's quiet line at ten words (its limit is nine,
  `tests/r9words.test.ts`), and the reader's question came from the capture's three gates on every run.

**The restart.** The main session restarted at about 12:15 with round 6's fixes uncommitted and the suite running.
They were checked, finished (the tests their words changed) and committed. Round-10 was merged in at `b591838` (low,
the sizes lane's second pass and load2: the run's UI, the results and the sheets behind seams), with no conflict.

**Round 7** (`read7`, frozen at `8b3d7b2`: round-10 merged, round 6's fixes). 62 of 63 screens, 98.4%.

| Run | Screens | Score | Half right |
|---:|---:|---:|---|
| 1 | 6 | 6 | none |
| 3 | 18 | 18 | none |
| 11 | 18 | 18 | none |
| 21 | 21 | 20 | Daily and Cup ("Ride the Cup once to join this week's league." with no button to ride it: not a word fault, below), results ("Added to level 17": why now? The fixture's, below) |

What round 6's fixes did, as read: "You overtook 3 ghosts on the way down" read ("does it count if they pass me back?"
is still asked, and answered by "on the way down"); the card's "+112 gifts" and "+206 gifts" match Details' totals and
the Garage door; "Race each one on their own mountain and finish ahead" read right at runs 3 and 21 ("I guess he has to
be in the same race"); "Riders on a locked mountain wait" read; the grudge line named only the settled ghost and was
read without a question; "Good landings" at run 1 read (the run 3 reader noticed "Perfect landings" there, the same run
replayed).

What is left from round 7, and why it is not a word fault:

- **"Added to level 17"** at run 21 is the fixture's. A new mountain's hour is told as its page turns (rank.ts), so a
  save made since round 9 never meets this card. `mid-20` is older than round 9's hours (it has no Gullhaven run
  either), so its next results tell Gablefall's hour late. A CrazyGames player starts after the release and never
  sees it.
- **The Cup's missing button** is the load lane's choice (DECISIONS 415): the Cup's rivals are made after the session's
  first results unless a save has ridden a Cup. So a player from run 15 who has not ridden one reads "Ride the Cup once
  to join this week's league." on the title with no way to ride it until after a run (section 9).

Fixed after it (`cf577a3` to `08653c3`), the last word faults the readers named:

- The Great Leap missed: "Great Leap missed" ("You landed short" beside "Perfect landing" still read as "which is
  true?").
- Ride's reason: "Beat Swift Kenji’s time here: 1.9 s faster than yours" ("1.9 s faster" read either way).
- "New: the Daily. Pick it here to ride it next." ("press Ride" beside a big button reading Race).
- The offers line's gists are joined by non-breaking spaces: the phone frame broke "Guardian Wisp (a" over "free hit)".

(Round 8 follows.)

## 7. Every hunk in a shared file

Line numbers are the base's (`16e34f8`).

### `src/game/app.ts`

| Line | Hunk |
|---:|---|
| 528 | The boot veil's name: `mountainName(this.mountain.id)`, not `this.mountain.name`. |

### `src/ui/hud.ts` (load2 is moving it behind a seam)

| Line | Hunk |
|---:|---|
| 7 | `import { keyOf } from './keycaps'` (after `./icons`, clear of load2's `./rects` import). |
| 241 | A field: `private readonly lanKey: Txt`. |
| 448 | The lantern's comment: "Lantern" and "E Boost". |
| 455-461 | The key cap is made from `hud.lantern.boost` with `keyOf('KeyE')`, kept as `lanKey`. |
| 585 | `show()`: the word is `hud.lantern` on every run, and the cap's letter is read again (the layout map answers late). |
| 617-622 | `setBoostTaught()`: its comment; the line that set the word to "Boost" is gone. |
| 1008 | The read-out's key: `keyOf('KeyE')`. |

### `src/ui/results.ts` (load2)

| Line | Hunk |
|---:|---|
| 8 | `import { paidLines } from './paid'`. |
| 12 | `import { prizeWords } from './deck/books'` (round 5's fix). |
| 486 | Details' paid section: `for (const l of paidLines(m, reach)) lines.push(notP(l))`. |
| 488 | Opened leaves out a prize of gifts (`r.kind !== 'gifts'`): paid.ts says it. A system opened (`kind === 'feature'`) is named by `prizeWords(r, reach)`, and left out until it is named (round 5's fix). |

### `src/ui/title.ts` (load2)

| Line | Hunk |
|---:|---|
| 589-596 | `lockOf` reads the new lock ("Reach level 22 or beat 6 more ...") and returns the level with the count. |
| 664 | A pressed chip's aim passes the level. |
| 673-677 | Lanternfall's aim: the locked chip found by its parsed lock, not by `/Twelve/`, and its level passed. |
| 692-697 | `twelveAim(n, level, name, r)` and its comment. |

### `src/ui/style.css` (the sizes lane's sheet)

| Line | Hunk |
|---:|---|
| 1699 | A comment only: the touch lantern's word is "Lantern" on every run. |

No hunk in `ui.ts`, `menus.ts`, `contract.ts`, `save.ts`, `spineview.ts` or `vite.config.ts`.

### Other files outside the deck

- `src/ui/keycaps.ts` (new), `src/ui/paid.ts` (new).
- `src/ui/hint.ts`: the layout map moved out to `keycaps.ts`, imported back.
- `src/game/charmcopy.ts`: the offers line wraps its list in `charm.offers`.
- `src/game/twelve.ts`: `LANTERNFALL_LEVEL`; the lock and the hook pass it.
- `src/ui/books.ts`: the level rewards row names The Twelve beside Lanternfall's level until it is yours.
- `src/ui/sequence.ts`: the reward card's kicker and its `own` flag.
- `src/ui/harness.ts` (dev): Lanternfall's lock in the new words.
- After round 5: `src/game/settle.ts` (the grudge passed back), `src/ui/garage.ts` (the lamp count from `ROW_LENGTH`),
  `scripts/playtest/r10-words-runs.js` (the capture waits for the Daily's Pick and for the story to land).

## 8. Tests whose words changed

Each in the commit that changed the words, with why in a comment beside it:

- `58cef67`: `r8play` (the offers line, and its fit sum with the ask).
- `57b4a8f`: `r9words`, `reached`, `twelve` (Lanternfall's lock, aim and hook).
- `f908af1`: `r10first` (the reward card's own level).
- `2714a52`: `devsave` (thirteen fixtures).
- New: `tests/r10paid.test.ts` (Details' gifts).
- After round 5: `b441a0c` `r9words` (Ride's reason for the rider above you); `88a1fdf` `settle` (the grudge passed
  back, and the next ghost said as what happened); `04c9c0d` `r10paid` (a medal counted, this month's rewards);
  `7a03108` `r8play` (the ask its own sentence).

## 6. Looked at, and the guidelines

- **Frames** (`shots/r10/deck3/read5/look/`, desk 1280x720 and phone 390x844 at `mid-20`; the console clean in
  both). The desk lantern pill reads "Lantern" and a marigold-lettered "E Boost" cap, in one pill beside pause, no
  wrap. The phone's touch button keeps "Lantern" under it. The title's quiet line, "Lanternfall: level 22 or 6 more of
  The Twelve", stands on one line under the hour chips. The level 22 row reads "Lanternfall, open to ride (or beat 11
  of The Twelve)" on one line at 1280. The reward card reads "Level 17 reward / Gablefall at day’s end / Level 18".
  Details' gift lines are plain lines under the gold sum row; the total is a line like the others (its weight is the
  sizes lane's to give, if wanted).
- **Web interface guidelines** (fetched fresh) over the changed UI files: one finding, fixed: the key cap could wrap
  between "E" and "Boost" (`0803342`, a non-breaking space). Figures keep their words by non-breaking spaces, quotes
  are curly, the gift figures are grouped by `Intl.NumberFormat` (fmt.ts). No layout, focus or motion changed.
