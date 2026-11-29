# Round 10, the deck lane (W1 to W3 outside the run)

Status: done for wave A. Every screen outside the run is in the deck and rewritten, and each system is named only once
the player reaches it. On this lane's screens the first ten runs name exactly the word list's twelve terms (section 5).
Two fresh critics read the screens as a 12-year-old: 24.5 of 26, then 25.5 of 26 after the fixes (section 6). What is
left, and what the main lane must decide, is section 7.

## 1. For the other lanes: the reach (W3)

`src/game/reached.ts` says what a screen may name yet.

- `reachAt(run)` gives each system a yes or no for the run a screen belongs to. The title uses `reachOf(save)`, which
  is the run the player rides next (`runs + 1`). A results screen belongs to the run just ridden: `reachAt(save.runs)`.
- `TitleModel.reach`, `AlmanacModel.reach` and `AlbumModel.reach` carry it to the screens. A model without one names
  everything (round 9's tests and the harness read as before).
- `NAMED_FROM` is the schedule. The first ten runs name only the word list's twelve terms. The Daily, today's goals and
  The Twelve come on run 3. From run 11 one later system comes a run:

| Run | System named | Its one line (`title.new.*` in deck/title.ts) | Door |
|---:|---|---|---|
| 3 | the Daily | A new mountain every day, the same for everyone. | Daily |
| 3 | today's goals (contracts) | Three goals each day. Each pays XP. | Daily |
| 3 | The Twelve | Twelve named riders. Beat each one on their own mountain. | Progress |
| 11 | the ladder | Every rider on a mountain, fastest first. See it in Medals. | Progress |
| 11 | streak (the flame), once 2 days | Ride every day to make it grow. | Daily |
| 11 | spare day (the ember), once held | It keeps your streak if you miss a day. | Daily |
| 12 | the album (stickers) | A sticker for each thing you find. You have 9 stickers. | Progress |
| 13 | stars (mastery), and sets with them | Each mountain has goals, and each goal is a star. See them in Medals. | Progress |
| 14 | level rewards (the Almanac), this month (chapters) | See what each level gives you. | Progress |
| 15 | the Cup, the league, the Trial | One mountain all week, the same for everyone. / Ride the Cup to join. The top 4 move up each week. | Daily and Cup |
| 16 | hours | Pinecrest at dusk. Pick it under Ride. | Progress |
| 17 | mirrored | The same mountain, turned around. Switch it on under Ride. | Progress |
| 18 | the Long Night | Mountains back to back, in one run. | Progress |

- A system the save holds keeps working before it is named. Only its name, its door and its block wait.
- A system that opens after its run (the Long Night on level 10) is named, and said, when it opens.
- Each line is said once: the save's new optional `reached` list. A save from before round 10 has none, and everything it
  held that was named on the run before counts as said, so an old save is never told what it knows.
- **For the first lane:** a reward card on the results that names a system should ask `reachAt(save.runs)` first, and
  can name the prize with `prizeWords(card, reach)` (deck/books.ts), which says null while its system waits.

Why one a run from run 11, not all on run 11: the mid pilot is on level 10 by run 11 and holds the album, the goals,
hours, a mirror and the Long Night. Named all at once that is nine new names on one title, and the title's "New" shows
one at a time (round 9 keeps eight waiting), so most would never be said. One a run keeps the word list's rule (nothing
before run 11) and says each once. **The main lane may flatten it**: set every later `NAMED_FROM` to 11 and the rest
holds.

### Where each gate is (W3, screen by screen)

| Screen | Before its run | From its run |
|---|---|---|
| Title: the Daily's door | not drawn before run 3 (its room would hold nothing named) | "Daily" from 3, "Daily and Cup" from 15 |
| Title: the door's figure | your days in a row from the second day ("2 days in a row") | "5-day streak" from 11 |
| Title: the quiet line's prize | "120 XP to level 3" | the prize by name once its system is named ("120 XP to the album") |
| Title: Lanternfall's lock | "Lanternfall opens later in the game" | "Lanternfall: beat 9 more of The Twelve" from 3 |
| Title: a chip's place (read out) | "3rd of 12 here", "Fastest here" | "on its ladder" from 11 |
| Title: hour pair, mirror switch | not drawn | from 16 and 17 |
| Title: Ride for The Twelve | (duels wait for run 3 already) | "Race" and the rider's name |
| Title: the day's news | none of the flame, chapter, league | each from its system's run |
| Daily room: days in a row | a block from the second day, no calendar | the streak, its seven days and its spare day from 11 |
| Daily room: today's goals | not drawn | from 3 |
| Daily room: Cup, league, Trial | not drawn | from 15 |
| Progress: level | "Level 3 is next. 120 XP to go." | its prizes by name; the Rewards button and this month from 14 |
| Progress: The Twelve | not drawn | from 3 |
| Progress: album, Long Night | not drawn | from 12 and 18 |
| Progress: medals | "4 of 32 golds." | "...Your place on each mountain is inside." (11), "...place and stars" (13) |
| Medal wall | each mountain's medals, rows open nothing | your place from 11; stars and each row opening its board from 13; the week's Cup and Trial from 15 |
| A board's mirror line | not said | from 17 |
| Level rewards (the book) | (the book itself waits for 14) | a level ahead whose system waits says "Something new to ride" |
| Album page | (the book waits for 12) | a sticker of a mirror or the Long Night says "Keep riding to find this one." until named |
| Garage: a set piece | "Ride Pinecrest well to earn it" | "Pinecrest set: win a third of its stars" from 13 |

The renames on screen (DECISIONS 413), save keys and ids kept: Rider Rank is "level", shown from 1 (a page is the level
after it, so a first finish reads level 2); the dash is "boost" (goals, missions, sled lines); the stomp and "perfects"
are "jumps perfectly" or "perfect landing"; the Lantern Row is "Town Lanterns"; a sled's track is its parts; sky gates
are rings; spirit lights are lights; get-ups are falls left; duels are races with The Twelve.

## 2. Each screen, before and after

Counted by `r10-words.ts` over the source (round-10's inventory against this branch's, in the main checkout's
`shots/r10/deck/words/`). "In deck" is `src/ui/deck/<screen>.ts`; "outside" is what is left in the screen's own files.

| Screen | Before: strings, words | After: in the deck | After: outside | Deck file |
|---|---|---|---|---|
| title (with challenge.ts) | 124, 389 | 126, 657 | 15, 34 | title.ts |
| rooms (with contracts.ts) | 158, 643 | 162, 746 | 7, 15 | rooms.ts |
| The Twelve (twelve.ts) | 22, 115 | 20, 149 | 14, 77 | twelve.ts |
| books (with album.ts, mastery.ts) | 57, 248 | 73, 350 | 3, 3 | books.ts |
| garage (with game/garage, tracks, paints, sledsounds) | 368, 1,976 | 223, 1,269 | 158, 314 | garage.ts |
| missions | 45, 212 | 36, 185 | 0, 0 | missions.ts |
| settings | 21, 36 | 20, 33 | 1, 2 | settings.ts |
| pause (menus.ts) | 26, 39 | 12, 26 | 3, 3 | pause.ts |
| the Long Night's beat | 12, 45 | 14, 58 | 1, 1 | night.ts |
| the reel | 32, 74 | 27, 70 | 1, 2 | reel.ts |

- The title's deck is larger than its words were: it holds the fifteen lines that introduce each system once (W3) and
  the day's news, which lived in app.ts and spineview.ts.
- The garage lost a third of its words: the 22-word inlay is "Red patterns that glow", every part five words or fewer,
  every piece's line a dozen words or fewer.
- What is left outside: the names the game layer keeps as data (the mountains' short names, the Almanac's titles and
  chapters, the charms' and tricks' names copied from the sim, a set's mountain names, the sleds' names), the
  Twelve's lines that are the HUD's and the results' (`duelStartLine`, `outcomeLine`), and the keycaps' names. The
  closed data's names go into `names.ts` in wave B.

### Samples, before and after

| Screen | Before | After |
|---|---|---|
| Ride (The Twelve) | Duel / Suki Ember, head to head | Race / Suki Ember |
| Ride (Pinecrest) | Pine forest, soft powder, snowmen | Pine woods and big jumps |
| Ride (the Daily) | Today's Daily. Keeps your flame lit | Today's Daily |
| Daily room | Your Flame: 13 Days / Lit today. Any run tomorrow keeps it going. You hold an ember... | Your streak: 13 days / Ride tomorrow for 14. Miss a day and your spare day saves it. |
| League | Division 5 of 5, the first: you are 1st of 20. The top 4 go up when the week turns. | Bottom division. You are 1st of 20. The top 4 move up on Monday. |
| A goal | Dash 3 times on Frostfang. | Boost 3 times on Frostfang. |
| Progress | Rider Rank 4 / Next: A third charm gate and the Paper Kite charm. 300 XP to go. | Level 5 / Next: A third charm each run and the Paper Kite charm. 300 XP to go. |
| The Twelve | Lights a lantern, spends it. Lights another. Spends it. | Boosts the moment a lantern fills. |
| A star | Finish with no wipeout and no ward | Finish without a fall or a lantern save |
| Mission | Ride through 4 spirit gates (II) | Ride through 4 gates on Sakura |
| Garage part | A red diamond and scrolls inlaid on the crest, and red down the runners, that burn with your scarf in the flow | Red patterns that glow |
| Garage | 0 stages ridden on this sled. Each part opens once you have ridden enough of them; then you fit it for gifts. | Ride this sled to open its parts. Then buy each one with gifts. You have ridden 0 stages on it. |
| Garage button | Buy for 600 Gifts | Buy: 600 gifts |
| Sled line | Drafts 30% stronger, weaker light pull | Gains 30% more riding behind a ghost. Pulls in lights less. |
| Settings | Auto is running at High. | Auto picks High for this device. |
| Long Night | The night deepens ahead: Comet Night | Next: Comet Night |

## 3. Hunks in shared files

- `src/game/app.ts`:
  - imports `introOf`, `noteReached`, `reachOf` (reached.ts), `tt` (deck/title.ts), `sledLine` and `tg`
    (deck/garage.ts), beside the save import;
  - `keepIntros`: the system lines are gone (reached.ts says them); a sled and a garage piece take their words from the
    title deck;
  - `keepReached` (new, after `keepIntros`): notes what is due and says each on its door;
  - `titleIntro`: the day's goals news is matched as "goals today";
  - `refreshTitle`: calls `keepReached` first, once the save has a run; the Trial's news from the deck;
  - the title model: `reach: reachOf(d)`, after `firstVisit`;
  - `garageAct`: the three garage moments from the deck ("Yours: ", "Your Pine Flyer: deck fitted", "A lantern lit
    in");
  - `garageView`: `sourceLine(i.source, reachOf(d))`; a sled's line by key (`sledLine`); a sled found on a level
    through `sourceLine`.
- `src/game/save.ts`: `SaveData.reached?: string[]` after `introsSeen`; its reader at the end of `loadIntros`.
- `src/ui/contract.ts`: `TitleModel.reach?`, `AlmanacModel.reach?`, `AlbumModel.reach?`; the type import.
- `src/game/spineview.ts`: `whatsNew` gated and from the deck (imports `reachOf`, `tt`, `tb`); `almanacModel` and
  `albumModel` carry `reach`; the album's last four pages' names from the books' deck.
- `src/ui/menus.ts` (pause, settings and books share it): string swaps only, to deck lookups; the books' sheet head
  from the books' deck (`bk.tb`), an album page given the album's reach.
- `tests/r10plain.test.ts`: the deck folder counts as the deck; the tier numeral bar turned to a plain `it`; the
  detector test finds a template with a figure and a string built with + by kind. **Merge note:** the first lane edits
  the line just above (the "Dash: spend a lantern" example) in the same block, so the two hunks touch: take both.
- `scripts/playtest/r10-words.ts`: a file under `src/ui/deck/` is a copy file. `scripts/playtest/r10-plain.ts`:
  `R10_RAW` and `R10_ONLY` read another lane's captures.

Not edited, because another lane owns the lines: `src/ui/notices.ts` (the hud lane rewrote it; the unlock notice
"{name} unlocked / Ride it from the title" is there), `src/ui/photo.ts` (the cg lane changed its help and keys in the
same lines; its words move after the merge), the platform's messages (the cg lane's `deck/platform.ts`), and
`game/goals.ts`, `results.ts`, `sequence.ts` (the first lane).

## 4. The voice, for ART.md 10 (the main lane puts it there)

**Words (round 10).** Every word a player reads lives in the copy deck (`src/ui/deck/`), one file a screen, under ids;
code asks for an id and fills its slots. The voice:

- **Plain words**, the ones a 12-year-old uses. "Pass 2 more ghosts to open Frostfang", never "The glass waits on two
  more passes".
- **Short.** One idea a sentence, none over 14 words. A HUD line 4 words or fewer, a button 3 (a figure is a word:
  "Buy: 600 gifts"), a sled part 5.
- **You, now.** The player is "you", in the present tense: "You beat Suki Ember".
- **A button starts with its verb** ("Run Again", "Ride This Sled", "Race"); a door may be its room's name.
- **Every figure keeps its word**, joined by a non-breaking space: "3 of 4 rings", "52 gifts", "9th of 87", "800 m".
  No tier numerals, no bare "+1".
- **No term before its time.** The first ten runs name twelve things: ghosts, charm, perfect landing, lantern, boost,
  medal, gifts, level, XP, missions, the Daily and The Twelve. Every later system waits until it is reached
  (`game/reached.ts`) and is said once, in one line, on its door.
- **One name for one thing**, the same on every screen: level (never Rider Rank or page), boost (never dash), perfect
  landing, lights, rings, the album, stars, level rewards, Town Lanterns, parts.
- **Say what it does, not what it is like.** "Spins 20% faster", never "burns with your scarf in the flow".
- **Instructions are sentences, not poems**, and one possessive at a time.
- **Plain punctuation:** no em dashes, no exclamation marks, Title Case only for a heading, a button or a name.
- **Names keep their capitals; common nouns do not:** The Twelve, Pinecrest, Suki Ember; level, gifts, lantern.
- **British spelling**, as the game has it.

## 5. The bars over the captures

`scripts/playtest/r10-deck-shots.sh desk fresh mid-1 mid-5 novice-1 novice-5 mid-20 mid-50` and `... phone mid-5 mid-20`
on the dev server at 4960: the title, each room and the views in it, the books, the garage and its shelves, settings and
the pause card, at each save stage. Frames in the main checkout's `shots/r10/deck/desk/` and `phone/`, words in
`shots/r10/deck/raw/`. Then `R10_RAW=<that raw folder> R10_ONLY=1 npx tsx scripts/playtest/r10-plain.ts --json
.../shots/r10/deck/plain.json`. Seen by me in the frames (desk at 1280x720, the phone at 390x844): every screen at
every stage. **The console was clean in every capture** (`errors: []` in all nine files).

| Bar | Before (round-10) | After, on this lane's screens |
|---|---|---|
| Terms in the first ten runs (fresh, mid-1, mid-5, novice-1, novice-5) | 50 across every screen (the words lane's count) | **12**: ghosts, charm, perfect landing, lantern, boost, medal, gifts, level, XP, missions, the Daily, The Twelve (and "stage", plain) |
| ...by run | run 1: 31; run 2: 49; run 6: 49 | run 1: 2; run 2: 8 (mid) and 9 (novice); run 6: 13 with "stage" |
| Sentences over 14 words | 14 on screen | 0 |
| Buttons over 3 words | "Next Duel: Tavi Rook" and the garage's "Buy for 600 Gifts" | 0 action buttons. A row that is a button (a mountain's medals, an album page, a garage tile) reads a name over its status line, as round 9 counts it |
| Tier numerals | " (II)", " (III)" on every tiered mission | 0, and the source bar turned into a plain `it` |
| Bare figures | 17 slots | 1: a list's own order number in The Twelve ("1" to "12") |
| Slop | Title Case 32, comma chains 17, metaphors 17, fragments 15, triplets 10 | Title Case 2 (a hat's name, "Long Knit Cap", and the heading "This Month: First Snow"); nothing else |
| One copy deck | 8.4% of strings in a copy file; 8.3% of rendered lines | 37.8% of the game's strings (1,093 of 2,890); 62.1% of my screens' rendered lines (345 of 556; the rest are names from data and other lanes' words) |
| Round 9's title at 40 words | | 20 (first visit) to 37 (runs 6 to 51) |

- The first capture had 15 terms in the first ten runs: two garage pieces' names said the Almanac ("Almanac Knot",
  "Almanac Pages") and a paint said stars ("Midnight Stars", "cream stars on the tail"). Renamed on screen (Bow Knot,
  Ruled Pages, Midnight Sky); the ids stay. The second capture reads twelve.
- "Your rival this run" shows under the pause card at runs 2 and 6: it is the HUD's start call (the hud lane's), not
  this lane's screens. The board's set piece goals ("Pop and stomp your landings") are the closed data's (wave B).
- At runs 21 and 51 the screens name 29 terms: every later system, each from its run.
- `tests/deckscreens.test.ts` holds every entry of the ten deck files to the bars (no sentence over 14 words, no slop
  but a heading's, a button's or a name's Title Case). `tests/reached.test.ts` holds the reach and the gates.
- The full suite on this branch, in the heavy slot at --maxWorkers=3, after the last source commit (6dab967): 123 files,
  2,224 passed, 5 expected failures (the plain bars still short), none failed. `npx tsc --noEmit -p .` clean.

## 6. The reader test

Two fresh critics (opus, extra effort), each given only the game in one line, the words of 26 screens as captured at
runs 2, 6 and 21 (the title, the rooms and their views, the books, the garage, settings, the pause card), and the task:
read as a 12-year-old CrazyGames player who has played those runs; for each screen, what it means, what you would do
next, and which words confuse you. Neither was told what changed or why. Scored by me against what each screen is
for: 1 when its meaning and the next step are both right, 0.5 for one.

- **Round 1: 24.5 of 26 (94%).** Half right: the Daily room at run 6 ("Ride tomorrow for 3": 3 what?), an album page
  ("Each version comes on a different run": a version of what?), the trail shelf. Many of its other complaints were my
  text extraction's, not the screens': it dropped lines also on the title and repeated words ("Locked", ", held"), so
  rows read as nameless. Fixed: the capture keeps a sheet's own words in order.
- **The fixes after round 1:** "Pass 3 more ghosts to open Sakura Ridge" (what to do with the ghosts); "Ride tomorrow
  for 3 days in a row."; "Three garage pieces open at 5, 9 and 13 stars." (the garage has no "set" tab); "This week's
  Cup" in Medals as in the Daily room; Pip Thistle "goes flat out in bursts, then has to slow down" (his line said
  "fastest of all" beside a slow time); a trail "On your sled" on its tile as on its card; "Paint" for "Finishes";
  "Lamp post" for "Stern post"; "Win a challenge on Frostfang." and "Beat 8 more to open Lanternfall".
- **Round 2, a second fresh critic, cleaner captures: 25.5 of 26 (98%).** Half right: the Daily room at run 6 ("I
  don't know what a Daily is": the critic had not seen the Daily's one line, said once on its door at run 3; and
  "Silver today, best 1:58.6" read as a target). Fixed after: "You won silver today, best 1:58.6.", the pause card's
  "Missions" (not "This run's missions", which read as gone if not done now), and the month's "103 XP to its next
  one".
- **Raised by both, not this lane's words to fix:**
  - "You have ridden 0 stages on it" after 20 runs. The fixtures hold no `tracks` (r9-fixtures.ts does not credit a
    sled's lines), so every fixture reads 0. A real save counts its lines after each run. Not a word fault.
  - Lanternfall opens two ways: by level 22 ("Lanternfall, open to ride") and by The Twelve ("beat 6 more of The
    Twelve" on the title). Both are true; the title names the one nearer. The main lane may want one line that says
    both.
  - What a charm is. The word list introduces it on the run (the arch, run 2's offers line): the first lane's and the
    hud lane's.
  - "Day" beside "Noon" on Frostfang's hour pair: the hours' names are the palette's (render), and Frostfang's other
    hour is noon.

## 7. What is left, and what the main lane must decide

- **The schedule after run 10** (section 1): one system a run from run 11, not all on run 11. Flatten `NAMED_FROM` to 11
  if the owner wants the word list read literally.
- **The first lane's Details names the ladder, stars, stickers and the league from run 11** (its `LATER_RUNS`); this
  lane's rooms name the ladder from 11, the album from 12, stars from 13 and the league from 15. After the merge,
  Details should ask `reachAt(save.runs)` so the results never name what the rooms do not. The first lane also exports
  `levelOf(page)` and `DAILY_FROM_RUNS` (3) in `goals.ts`: this lane shows the level as `page + 1` and the Daily from
  run 3, the same figures; the main lane can point both at one helper.
- **The Trial's rule keeps "Fastest without a get-up" and "Most style points".** `tests/five.test.ts` digests
  `trialFor()`, its rule text included, so a new word there moves the five's fingerprint, which the test forbids a lane
  to capture again. The words are in the rooms' deck (`rooms.trial.rule.*`), ready for "Fastest without a fall" and
  "Most points" once the main lane decides the fingerprint.
- **Photo mode's words** stay in `photo.ts`: the cg lane changed its help and its keys in the same lines (Backspace for
  Esc), so they move after that merge. They are short labels and pass the bars.
- **The unlock notice** ("{name} unlocked / Ride it from the title") is in `notices.ts`, which the hud lane rewrote.
- **Wave B:** the closed data's display words by key (`names.ts`): the mountains' taglines (Ride now uses this lane's
  own line per mountain, `title.place.*`), the set pieces' names and goals ("Pop and stomp your landings"), the charms'
  and tricks' names the Almanac copies, The Twelve's quips. And the game layer's names still kept as data: the
  Almanac's titles, a set's mountain names, the sleds' and their moves' names.
- **The deck test** (`tests/r10plain.test.ts`, "one copy deck") stays an expected failure: 1,093 of 2,890 strings are in
  the deck. Wave B's closed data and the HUD's, the results' and the hints' decks (the other lanes) turn it over.

## 8. Files and output

- `src/game/reached.ts`, `tests/reached.test.ts`: the reach and its tests.
- `src/ui/deck/title.ts`, `rooms.ts`, `books.ts`, `twelve.ts`, `garage.ts`, `missions.ts`, `settings.ts`, `pause.ts`,
  `night.ts`, `reel.ts`; `tests/deckscreens.test.ts` holds every entry to the plain bars.
- `scripts/playtest/r10-deck-shots.js` and `.sh`: frames and words of the screens outside the run at each save stage,
  into the main checkout's `shots/r10/deck/<form>/` (the slot as `r10-deck-shots`, the dev server at 4960).
- The game layer's words, now read from the deck by id: `game/contracts.ts` (today's goals), `twelve.ts` (the lock
  lines, the tally, the hook), `missions.ts`, `garage.ts`, `tracks.ts`, `paints.ts`, `audio/sledsounds.ts`, `album.ts`,
  `mastery.ts`, `almanac.ts` (each month's chapter), `trial.ts` (the rule and days left), `challenge.ts`, `spineview.ts`
  (the day's news, the album's pages). The UI: `title.ts`, `rooms.ts`, `books.ts`, `garage.ts`, `settings.ts`,
  `menus.ts`, `nightbeat.ts`, `reelui.ts`, `reelcopy.ts`, `game/reelshow.ts`.
- Tests whose expected words changed, each said in its commit: `r9words` (Race and the rider for The Twelve, a
  mountain's plain line, "Today's Daily", "Pass 3 more ghosts to open"), `migration` (a figure joined to its unit),
  `shop` (a set's line in stars), `missions` and `progress` (the missions' words, no tier numeral), `reel` ("Best
  jump"), `twelve` (the hook), `wiring` (the album's mirror hint), `r10plain` (the deck folder, the numeral bar met).
