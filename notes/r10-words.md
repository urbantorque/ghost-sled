# Round 10, the words lane (W0)

Status: done for milestone 0. The word list (section 1), the voice (section 2) and the sample (section 3) are for the
owner at the round's stop; the sample was read by two fresh critics (17 of 20, then 19.5 of 20). The sketch lane may
write its copy from them. Nothing a player sees changed on this branch: no file under `src/` was touched, so a release
built from it is the round's base byte for byte.

## 1. The word list (for the owner)

### How to read it

- A **term** is a name for a game thing a player has to learn: a system, a currency, a measure, a move with its own
  name. Plain words are not terms: Ride, Home, Score, Stage, Place, Garage, a trick's name, a mountain's name, a rider's
  name.
- **Save keys and ids stay as they are.** Only the words on screen change. `riderRank`, `flame`, `dash`, `ward`,
  `contracts` and the rest keep their names in the save and the code.
- Each term is introduced **once, in one short line, when it first matters**. Until then no screen names it.

### The first 10 runs: 12 terms

| # | Term (today's name) | The one line that introduces it | When it first matters |
|---|---|---|---|
| 1 | **ghosts** | Ghosts are other players' runs. Race them. | Run 1, the title and the start line |
| 2 | **charm** | Steer through an arch to pick a charm. | Run 1, the arch at the start |
| 3 | **perfect landing** (stomp, perfects) | Tap as the ring closes to land perfectly. | Run 1, the first jump |
| 4 | **lantern** | Tricks and lights fill your lantern. You can hold 3. | Run 1, the first cell lit (said on run 2 if run 1 never lights one) |
| 5 | **boost** (dash) | Press E to boost. It uses one lantern. | The first full lantern |
| 6 | **medal** | Gold, silver or bronze for your time. | Run 1, the first finish |
| 7 | **gifts** | Gifts buy sleds, hats and scarves in the garage. | Run 1, the first results |
| 8 | **level** (Rider Rank) | Every run raises your level. | Run 1, the first results (shown from level 1 on a fresh save, so the first finish reads "Level 2") |
| 9 | **XP** | Your level goes up with XP. | Run 1, Details (the sum) |
| 10 | **missions** | Three goals at a time. Each one pays gifts. | Run 1 or 2, the first mission done |
| 11 | **the Daily** | A new mountain every day, the same for everyone. | Run 3, its door and Ride's reason |
| 12 | **The Twelve** (duels) | Twelve named riders. Beat each one on their mountain. | Run 3, the first duel |

Why these names:

- **Level, not Rider Rank.** "Rank" also means your place on a mountain ("Rank 9 of 87"), so the two read as one.
  A 12-year-old knows "level". The place on a mountain becomes "9th of 87".
- **Boost, not dash.** It is a speed boost, and every racing game says so.
- **Perfect landing, not stomp or perfects.** The callout already says "Perfect".
- **The ward is not named.** It is the lantern's second job, said when it happens: "Your lantern saved you."
- **The Twelve, not duels.** The button says what to do ("Race Bram Oakhollow"); the set has one name.

### Said without a name in the first 10 runs

These show up early today. They keep working; the screens say what happens, in plain words, and give no name.

| Today | What a screen says instead |
|---|---|
| "at stake" (a combo's figure) | "+1,275 unless you fall" |
| showdown | "Race to the banner" (the rival pill names the rider) |
| rival ("Your rival this run") | "Catch Suki Ember" |
| flow ("FLOW" tag) | nothing: the ring and "×2" on the chip |
| ward | "Your lantern saved you" |
| the flame | "2 days in a row" (on day 2 only) |
| contracts and the form contract | goals in words: "Pass 7 ghosts" |
| the ladder ("The Pinecrest ladder") | "Fastest of 6 here" |
| set pieces | the place's name and its ask: "The First Drop: fly all three rings" |
| get-ups | "1 fall left" |
| spirit lights, wisps | "lights" |
| sky gates, spirit gates | "rings", "gates" |
| the dash hint's ward ("or keep it as a ward") | the boost alone: "[E] Boost: uses one lantern" |
| "Warded" (a ward fires) | "Your lantern saved you" |
| "Slipstream" (drafting a ghost) | "In Juno's wake" |
| "Stomp", "Double stomp", "Stomp 0 of 3" | "Perfect", "2 perfect in a row", "Land 0 of 3" |
| the duel pill's "Duel" and "Duel with Old Wren" | the rider's name and the gap alone |
| "Second Wind: a fall costs no get-up" | "Second Wind: one fall for free" |
| "Best combo", "Style score" (Details) | "Best trick chain", "Points" |
| "Daily and Cup" (the title's door) | "Daily" until the Cup is named |
| "Run mood: Comet Night." (the chaos reveal) | "Comet Night: low gravity and huge air" |

### Later systems: the name, when it is reached, and its one line

Each waits until the player reaches it. Nothing is taken from a save: a system the save has opened keeps working,
and only its name waits. The mid pilot reaches levels 8 to 10 around runs 8 to 12, so a level reached inside the
first 10 runs is said from run 11.

| System (today's name) | Name on screen | Reached | Its one line |
|---|---|---|---|
| flame | **streak** | Day 2 of play | Ride every day to grow your streak. |
| ember | **spare day** | The first one earned | A spare day keeps your streak if you miss one. |
| contracts | **today's goals** | With the Daily (run 3) | Three goals today. Each pays XP. |
| Spirit Album, stickers | **album**, **stickers** | Run 11 (level 3 opens it today) | A sticker for each thing you find. You have 30. |
| mastery, stars | **stars** | Run 11, or the first board opened | Each mountain has goals. Each goal is a star. |
| sets (garage) | **[Mountain] set** | The first star | Stars open each mountain's set in the garage. |
| the ladder | **ladder** | Run 11 | Every rider here, fastest first. |
| Call your rival | **rival** | Level 6, said from run 11 | Pick one ghost to race every run. |
| the Cup | **the Cup** | Run 11 | One mountain all week. The same for everyone. |
| the league | **league** | With the Cup | The top 4 move up a division each week. |
| hours | the hour's own name ("Pinecrest at night") | Level 8, said from run 11 | Pinecrest at night is open. Pick it under Ride. |
| mirrors | **mirrored** | Level 9, said from run 11 | The same mountain, turned around. |
| the Long Night | **the Long Night** | Level 10, said from run 11 | Mountains back to back, in one run. |
| the Almanac and chapters | **level rewards**, **this month** | Run 11 (the book) | What each level gives you. / Ten rewards for this month only. |
| flow | **flow** | Run 11, the first time it lights | Keep tricking: your points double. |
| showdown | (stays unnamed) | | |
| combos | **combo** | The first mission that asks for one | Chain tricks for a combo. Stay up to keep it. |
| tracks (sled parts) | **parts** | The garage's sled shelf | Ride this sled to open its parts. |
| the Lantern Row | **town lanterns** | The garage, once gifts allow one | Light a lantern in each town with gifts. |
| grudge | (unnamed) "the ghost who beat you" | A ghost that beats you | Beat Old Wren. They beat you last run. |
| Trials | **Trial** | Level 35 or all of The Twelve | A new rule each week, with its own medal. |
| moods and events (the chaos reveal) | the mood's own name | Run 1 | Its rule in a few words: "Powder Day: fast snow". |
| titles, flourishes | the prize's own name | The level that gives one | "The title Night Rider", "A new spin style". |

### What may never name itself before it is reached

- **Today's Daily** on a first finish's button. The button is Run Again, with a reason the run serves: "2 more ghosts
  open Frostfang".
- **The flame** on any screen before day 2.
- **Stickers and the album** in Details before run 11. Today run 1 says "13 stickers for the album".
- **Stars and mastery** in Details before run 11. Today run 1 says "3 of 13 stars, 3 new".
- **The ladder** before run 11. Today run 1 says "The Pinecrest ladder: Top of the ladder".
- **The Twelve** in the Progress room before run 3. Today mid-1 shows "The Twelve: 0 of 12 Beaten".
- **This month's chapter** before run 11. Today mid-1 shows "New this month: First Snow".
- **Contracts** before the Daily. Today they open on level 2, at run 2 for the mid pilot.
- **The ward, drafting, get-ups and stomps** on a first ride's HUD. Today run 1 names all four by 30 s (section 5).
- **The Cup and the league** before run 11. Today the title's door says "Daily and Cup" from run 2.

With the list above, the counter in section 6 would read exactly the 12 terms (and "stage", a plain word) on every
screen of a player's first 10 runs.

## 2. The voice (for the owner, and for ART.md 10 in W1)

Written as ART.md 10 would hold it. Each rule has a do and a don't.

- **Plain words.** The word a 12-year-old would use.
  Do: "Pass 2 more ghosts to open Frostfang." Don't: "The glass waits on two more passes."
- **Short.** One idea a sentence. No sentence over 14 words. HUD callouts 4 words or fewer, buttons 3 or fewer, a
  garage tier 5 or fewer.
  Do: "Two tall handles." Don't: "The runner tails sweep up behind the seat into two tall handles."
- **Second person, present tense.** The player is "you".
  Do: "You passed Old Wren." Don't: "Old Wren is overtaken."
- **Verbs first on buttons.** A button that does something starts with its verb. A door may be its room's name.
  Do: "Run Again", "Buy for 600 gifts", "Watch Your Run". Don't: "Today's Daily", "Lodge Toboggan".
- **Numbers keep their words.** Every figure says what it counts.
  Do: "3 of 4 rings", "52 gifts", "9th of 87". Don't: "(II)", "+1", "14 /212".
- **No jargon before it is taught.** A term appears only after its one line (the word list says when).
  Do (run 1): "Now two charms a run." Don't (run 1): "13 stickers for the album".
- **One name for one thing.** The same word on the HUD, the card, the room and the book.
  Do: "level" everywhere. Don't: "Rider Rank" on the card and "Page 26" in the book.
- **Say what it does, not what it is like.**
  Do: "Spins 20% faster." Don't: "Burns with your scarf in the flow."
- **Instructions are sentences, not poems.**
  Do: "Boosts the moment a lantern fills." Don't: "Lights a lantern, spends it. Lights another. Spends it."
- **One possessive at a time.**
  Do: "The best shot of your run." Don't: "The run's reel's best shot."
- **Plain punctuation.** No em dashes, no exclamation marks, one full stop. Title Case only for headings and names.
  Do: "Run again." Don't: "Run again!" or "Run Again Now For Gifts".
- **Names keep their capitals; common nouns do not.** The Twelve, Pinecrest, Suki Ember. level, gifts, lantern.
- **British spelling, as the game has it.** colour, metres, travelled. Units as figures: m, s, m/s.

## 3. The sample: 20 real strings, before and after

The id is the string's file and line today (from `strings.json`); the deck id is the one proposed for W1.
Words are counted as the bars count them (a figure is one word).

| # | Screen | Today (id) | Before | After | Deck id |
|---|---|---|---|---|---|
| 1 | HUD callout | src/ui/hud.ts:960 | "1,275 AT STAKE" | "Stay up: +1,275" | `hud.combo.waiting` |
| 2 | HUD callout | src/game/director.ts:1978 | "SHOWDOWN: Juno Vale" | "Race to the banner" | `hud.showdown.start` |
| 3 | HUD rival pill | src/ui/hud.ts:2044 | "level" (phone), "neck and neck" (desk) | "Side by side" | `hud.pill.even` |
| 4 | HUD start call | src/game/race.ts:366, director.ts:1789 | "Chase Suki Ember. Your rival this run." | "Catch Suki Ember" | `hud.call.chase` |
| 5 | HUD combo chip | src/ui/hud.ts:953 | "FLOW" | (no word before run 11; then once: "In the flow: ×2") | `hud.flow.first` |
| 6 | HUD style callout | src/sim/scoring.ts:38 (by key) | "DEEP CARVE +192" | "Carve +192" | `style.carve` |
| 7 | Reward card | src/ui/sequence.ts:260, src/game/almanac.ts:276 | "Reached Rider Rank 1 / A second charm gate" | "Level 1 / Pick 2 charms each run now" | `results.card.level`, `prize.gate2` |
| 8 | First finish's button | src/game/goals.ts:243 | "TODAY'S DAILY / Keeps your flame lit" | "Run Again / Pass 2 more ghosts to open Frostfang" | `results.button.again`, `reason.unlock` |
| 9 | Mission | src/game/missions.ts:109, :132 | "Ride through 4 spirit gates (II)" | "Ride through 4 gates on Sakura" | `mission.gates` |
| 10 | Mission | src/game/missions.ts:102, :132 | "Land 4 perfect landings (III)" | "Land 4 jumps perfectly" | `mission.perfect` |
| 11 | The Twelve's bio (Suki Ember) | src/bot/roster.ts:76 (by key) | "Lights a lantern, spends it. Lights another. Spends it." | "Boosts the moment a lantern fills." | `twelve.suki.bio` |
| 12 | Garage tier (Pine Flyer) | src/game/tracks.ts:51 | "A red diamond and scrolls inlaid on the crest, and red down the runners, that burn with your scarf in the flow" | "Red patterns that glow" | `track.pine.inlay` |
| 13 | Garage, the sled's track | src/ui/garage.ts:392 | "0 stages ridden on this sled. Each part opens once you have ridden enough of them; then you fit it for gifts." | "Ride this sled to open its parts. Then buy each one with gifts." | `garage.track.how` |
| 14 | First-run hint | src/ui/hint.ts:29 | "Hold, release at the lip" | two steps as the jump comes: "Hold" (the key held), then "Let go now" at the edge | `hint.lip` |
| 15 | First-run hint | src/ui/hint.ts:32 | "Dash: spend a lantern, or keep it as a ward" | "[E] Boost: uses one lantern" (the key is the glyph: right click, the lantern on touch, X on a pad) | `hint.boost` |
| 16 | Details, What it paid | src/ui/results.ts:445-473, src/game/rank.ts | ten rows: "Finished 110 XP", "5 behind you 40 XP", ... "Calendar day 1 20 XP", "The day's first run 200 XP" | "617 XP / Most of it for your first run today." | `details.paid.sum`, `details.paid.line` |
| 17 | Results, screen-reader line | src/ui/sequence.ts:215 and its sr line | "1st of 9. First down the mountain, 0:29.1. Suki Ember beaten. 11 of 12 down.." | "1st of 9 in 0:29.1. You beat Suki Ember. Only The Hollow King is left." | `results.sr.place` |
| 18 | Details, the race | src/game/ladder.ts:296 | "You took 48.4 s from Old Wren in Stage 2." | "Stage 2: you were 48.4 s faster than Old Wren." | `details.race.gain` |
| 19 | Daily and Cup room, the flame | src/ui/rooms.ts:155-156 | "Your Flame: 13 Days / Lit today. Any run tomorrow keeps it going. You hold an ember: it keeps the flame through one missed day." | "13 days in a row / Ride tomorrow for 14. Miss a day and your spare day saves it." | `rooms.streak.head`, `rooms.streak.line` |
| 20 | Daily and Cup room, the league | src/ui/rooms.ts:182, :232 | "Division 5 of 5, the first: you are 1st of 20. The top 4 go up when the week turns." | "Bottom division. You are 1st of 20. The top 4 move up on Monday." | `rooms.league.place` |

Every after string passes the plain bars by `r10-plain.ts`'s own detectors: no sentence over 14 words, the HUD's
lines 4 words or fewer, the buttons 3, the tier 4, and no slop rule tripped.

### The reader test

A fresh critic (opus, extra-high effort) got only the after strings, each with its screen and when it shows, and the
game in one line ("a downhill sled racing game you play in the browser on CrazyGames"). It was told to read as a
12-year-old CrazyGames player and say, for each, what it means, what to do next and which word is unclear. It was not
told what changed, what the strings were before, or what any term means. Each answer is scored against what the line
is meant to say: 1 when the meaning and the next step are both right, 0.5 for one, 0 for neither.

- **Round 1: 17 of 20 (85%).** Wrong or half right: "Stay up: +1,275" (an order or a reward? does a fall lose it?),
  "2 more ghosts open Frostfang" (collect, beat or race the ghosts?), "11 of The Twelve beaten" after what it took for
  a first run, "Let go at the lip" ("lip" unknown, and nothing said to hold first), "Two charms a run now" (where do
  I pick them?), "Division 5" (good or bad?).
- **The fixes:** "+1,275 unless you fall" (a fall or a crash loses a combo, sim.ts; a bump banks it); "Pass 2 more
  ghosts to open Frostfang"; "1 of The Twelve left to beat"; the lip hint as two steps, "Hold" then "Let go now";
  "Pick 2 charms each run now"; "Bottom division"; "Land 4 jumps perfectly" ("Land 4 perfect landings" read as
  clumsy); "Red patterns that glow" ("inlay" may be unknown).
- **Round 2, a second fresh critic, the same brief (as a player who has played a few times): 19.5 of 20 (97.5%).** Half
  right: "1 of The Twelve left to beat" (who are they, and which one is left?). Raised but not wrong: "Level 1" read as a
  reward when "everyone starts at level 1"; "parts", "fit" and "gifts" together in the track line; "What it paid" as
  a heading.
- **After round 2** (not read again by a critic): the screen-reader line names who is left ("Only The Hollow King is
  left."); the track line says "buy" for "fit" ("Then buy each one with gifts.").
- **What the critics could not have known**, and the word list teaches before these lines show: ghosts, charms, the
  lantern, gifts and The Twelve, each by its one line. Both critics named the lantern as the term that most needs its
  line ("what fills it, how many do I have"): the lantern's intro should say both, "Tricks fill your lantern. You can
  hold 3."
- **For the owner, from the critics:** a fresh save is at level 0 and the first finish "reaches level 1", which a
  player reads as no reward. Either the first level is 1 on a fresh save (shown as the page plus one, the save
  untouched) or the first card says "Level up". Default: shown from 1, so the first finish says "Level 2".
- The 48.4 s gain on a 29 s run is the fixture's (the review carried the rider to the line); in a real run of about two
  minutes it reads as it should.

## 4. Every string, listed

`scripts/playtest/r10-words.ts` reads every `.ts` file under `src/` (264 files) with the TypeScript compiler API, and
`index.html`. A string is a literal, a template, or a whole chain of `+` with a string in it, so
`` `${n} behind you` `` and `def.say(target) + ROMAN[t]` are each found. Its output is in the main checkout's
`shots/r10/words/`: `strings.json` (every string with its file and line, the function it sits in, its text with each
slot written `{expr}`, its kind, whether a slot is a figure, whether a plural is chosen, its word count, its screen and
moment, and why it was kept), `by-screen.md` and `missed.json`.

**2,852 strings a player can read, 10,626 words.** 1,010 of them are four words or more (the brief's "about 1,000
sentences"). 553 are templates, 278 of them with figures. 566 more are dev-only (the UI harness, the dev save loader,
the jukebox, the audio probe, the mock platform, the fps readout, the round 6 garage sheet the harness opens) and are
left out of every count.

| Screen | Strings | Sure | Templates | With figures | Words | In a copy file | Closed data | Screen guessed |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| data (names, bios, lines from the sim and the bot) | 874 | 432 | 2 | 2 | 3,409 | 0 | 874 | 874 |
| garage | 387 | 94 | 27 | 17 | 2,029 | 0 | 0 | 313 |
| rooms | 295 | 40 | 136 | 59 | 1,161 | 0 | 0 | 154 |
| HUD | 265 | 122 | 77 | 33 | 739 | 48 | 0 | 168 |
| books | 176 | 73 | 44 | 21 | 541 | 0 | 0 | 144 |
| results | 164 | 53 | 68 | 25 | 524 | 0 | 0 | 62 |
| HUD cards (set pieces, the chaos reveal) | 126 | 124 | 55 | 45 | 474 | 123 | 0 | 0 |
| title | 125 | 60 | 39 | 13 | 399 | 0 | 0 | 3 |
| Details | 113 | 31 | 57 | 39 | 386 | 0 | 0 | 44 |
| reel and clip | 64 | 44 | 11 | 5 | 215 | 15 | 0 | 15 |
| world (cairns, tags in the canvas) | 60 | 10 | 6 | 5 | 133 | 0 | 0 | 60 |
| hints | 46 | 44 | 0 | 0 | 166 | 44 | 0 | 2 |
| photo mode | 38 | 23 | 3 | 2 | 82 | 0 | 0 | 1 |
| shared helpers | 29 | 23 | 9 | 1 | 148 | 9 | 0 | 14 |
| notices | 27 | 14 | 11 | 8 | 73 | 0 | 0 | 14 |
| pause | 23 | 11 | 1 | 0 | 35 | 0 | 0 | 0 |
| settings | 21 | 7 | 2 | 0 | 36 | 0 | 0 | 0 |
| the Long Night's beat | 12 | 11 | 5 | 3 | 45 | 0 | 0 | 0 |
| loading | 6 | 6 | 0 | 0 | 30 | 0 | 0 | 0 |
| platform | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 1 |
| **all** | **2,852** | 1,222 | 553 | 278 | 10,626 | 239 | 874 | 1,869 |

How a string is kept:

- **sure** (1,222): set as text (a kid of `h()`, `sr()`, `kbd()`, `Txt.str()`, `.textContent`, an aria-label or a title
  attribute, a button's label), under a key that holds words (`text`, `line`, `bio`, `does`, ...), or in a copy file;
- **likely** (1,630): it reads as words (two words or more, or a capitalised word) in a place that is not code (not a
  class, a key, an id, a selector, a comparison, a case label, a type, an import, a CSS value, GLSL, a console line).

How the screen is decided: by the enclosing function where a rule names it (`results.ts detailsBody` is Details,
`menus.ts showPause` the pause card), else by the UI file (`hud.ts` is the HUD), else **guessed** from what a game or
data file is for (1,869 strings: `game/garage.ts`, the rooms' models in `spineview.ts`, the sim's names). Each guess
is marked `screenHow: 'guess'` in the JSON. The moment is the screen's, or the rule's ("a first visit" for Sound On).

How good it is:

- **Checked against the captures**: 18,278 rendered chunks, 6,580 distinct, from this lane's captures of every screen
  at six save stages, round 9's last capture (`shots/r9/feelui/bars/after/`) and the review. Every chunk is accounted
  for but one: 409 match a string exactly, 2,772 a template, 67 are a piece of a string the DOM split or two strings
  side by side ("Hit 40 m/s" and " (III)"), 3,330 are figures or names from data. The one miss is a ghost's handle
  ("Nils_on_Snow"). One shown string was read as code: "Phased" (`sim/scoring.ts:57`, under a key that holds ids
  elsewhere).
- **Precision**, by a seeded sample of 120 kept strings read by hand: 2 are code ("xMidYMax slice", an SVG attribute,
  and "ch{month}orn", an id). About 98%.
- `shots/r9/truth/` is not used: its parts are from round 9's milestone 0 (23 November), the screens before round 9
  rebuilt them.

What it cannot tell:

- A string built from parts in a loop or a join: each part is listed, the whole is not ("Opened: A second charm gate,
  The Slipstream Lantern charm." is a template over a list).
- Names from data (The Twelve, the mountains, stages, set pieces, charms, tricks, moods, ghosts' handles): listed as
  data where they are literals, but the sentence they land in is the template that uses them.
- Text drawn by CSS (`::before`) or in the canvas (riders' tags, cairn tags, the Low HUD's figures): listed where the
  string is in the source (`render/ghosts.ts`, `render/graves.ts`), never seen in a DOM capture.
- A choice inside one template (`${a ? 'x' : 'y'}`): the template is listed with a slot, and the two words as strings
  of their own where they read as words.
- Whether a screen ever shows a string: a listed string may be dead code. The captures show which ones render.

Today's nearest thing to a deck is six copy files (`momentcopy.ts`, `reelcopy.ts`, `hint.ts`, `charmcopy.ts`,
`hints.ts`, `words.ts`): **239 strings, 8.4%**. The rest are inline in about 150 files. 874 strings (31%) are in the
closed sim and the bot (`sim/moments.ts` 238, `bot/names.ts` 232, `bot/roster.ts` 160, `sim/charms.ts` 86,
`sim/tricks.ts` 58): W2 cannot edit them there, so the deck must hold their display words by key (section 8).

## 5. The named terms

`r10-plain.ts` holds the terms (`TERMS`): the brief's 35 and 15 it missed. It reads each line for them after taking the
names from data out of it, so "Mirror Lake" is not a mirror and "avalanche29" is not the avalanche. A charm's name
names the charms (the offers line and the take are how a player meets them). A set piece's or a mood's name is a
place's or a weather's, like a mountain's, and names no term.

**Today: 31 terms on a first ride and its results, 50 across every screen of a player's first 10 runs, 27 on the path
every player walks** (the title, the ride and the results, no door opened). The bar is 12.

Counted from this lane's captures (desk, the dev server, a save fixture, a whole ride on the demo pilot):

| Save | The run | Terms on its screens |
|---|---|---:|
| fresh | 1 (and run 2's title) | 31 |
| mid-1 | 2 | 49 |
| novice-1 | 2 | 48 |
| mid-5 | 6 | 49 |
| novice-5 | 6 | 48 |
| mid-20 | 21 | 48 |
| runs 1 to 10, every screen | | **50** (51 with "stage") |
| runs 1 to 10, the path only | | **27** |

The fixtures stand at runs 1, 5 and 20, so runs 3 to 5 and 7 to 10 are not captured: the figures are a floor.

Term by term. "Named on" is from the source (the screens whose strings name it). "First run" is measured: the first
capture it renders in (run 1 is a fresh save's first ride, its results and the title after it; mid-1 is run 2):

| Term | Named on (source) | Mid pilot, first run | Novice, first run | Where first |
|---|---|---|---|---|
| ghosts | title, HUD, hints, results, Details, rooms, pause, reel | 1 | 1 | the first title |
| Rider Rank | results, Details, rooms, books, title | 1 | 1 | the first results' card |
| XP | results, rooms, books, title | 1 | 1 | the first results |
| gifts | results, Details, garage, HUD, notices, rooms, title | 1 | 1 | the first results |
| the flame | results, Details, rooms, title, HUD | 1 | 1 | the first results' button |
| the ember | rooms, results, title | 2 | 2 | the Daily and Cup room |
| charms | HUD, results, Details, rooms, books, title | 1 | 1 | the offers line at 0.5 s |
| charm gates | results, books, title | 1 | 1 | the first results' card |
| lanterns | HUD, hints, garage, books, title | 1 | 1 | the dash hint at 29 s |
| flow | HUD, garage | 2 | 2 | the garage ("in the flow") |
| "at stake" | HUD | 1 | 1 | the HUD at 13 s |
| stars | rooms, garage, title | 1 | 1 | Details ("1 of 13 stars") |
| medals | Details, results, rooms, books, garage | 1 | 1 | Details |
| mastery | Details, garage, title | 1 | 1 | Details |
| stickers | rooms, books | 1 | 1 | Details ("7 stickers for the album") |
| the Album | rooms, Details | 1 | 1 | Details |
| the Almanac | books, rooms, results, garage | 2 | 2 | the Progress room |
| chapters | books, rooms, results, garage | 2 | 2 | the Progress room ("New this month") |
| contracts | rooms, results, Details, books | 2 | 2 | the Almanac's list |
| missions | rooms, pause, Details, HUD | 1 | 1 | the pause card |
| form | rooms, results, Details | 2 | 6 | Details |
| The Twelve | rooms, books, results, title | 2 | 2 | the Progress room |
| duels | HUD, rooms, results, title | 1 | 1 | the HUD's pill ("Duel", read out "Duel with Old Wren") |
| the grudge | rooms, results, Details, pause, notices | 51 | 2 | a mission ("Beat your grudge ghost") |
| the rival | HUD, results, title | 1 | 1 | the start call, read out ("Your rival this run") |
| showdowns | HUD | 1 | 1 | the review's first ride ("SHOWDOWN: Juno Vale") |
| the Daily | results, rooms, title, HUD | 1 | 1 | the first results' button |
| the Cup | rooms, results, title | 2 | 2 | the title's door |
| the league | rooms | 2 | 2 | the Daily and Cup room |
| Trials | rooms, books, title, HUD | 2 | 2 | the Almanac's list (level 35) |
| the Long Night | rooms, books | 2 | 2 | the Almanac's list (level 10) |
| mirrors | rooms, books, title | 2 | 2 | the Almanac's list (level 9) |
| hours | rooms, books, title | 21 | 21 | the title's Day and Night |
| stages (plain) | HUD, Details, rooms, title | 1 | 1 | the HUD ("Stage 1 of 3") |
| tracks | garage | 2 | 2 | the garage ("Its Track") |
| sets | garage, books, rooms | 2 | 2 | a mastery board |
| the Lantern Row | garage | 2 | 2 | the garage's tab |
| wards | HUD, hints, books | 1 | 1 | the dash hint; "Warded" |
| dashes | HUD, hints | 1 | 1 | the offers line; the dash hint |
| stomps | HUD, cards | 1 | 1 | "Stomp", "Double stomp" at 63 s |
| perfects | HUD, Details, results, rooms | 1 | 1 | "Perfect landing" |
| + set pieces (the words) | HUD, cards, reel, rooms, garage | 1 | 1 | Details |
| + the ladder | Details, rooms, books, title | 1 | 1 | Details ("The Pinecrest ladder") |
| + combos, the multiplier | HUD, Details, rooms | 1 | 1 | Details ("Best combo") |
| + style score | Details, HUD | 1 | 1 | Details |
| + sky gates, spirit gates | rooms, Details, books | 2 | 2 | The Twelve's view |
| + spirit lights, wisps | HUD, Details, rooms | 1 | 1 | "Guardian Wisp: a wisp takes the first hit" |
| + get-ups | HUD, rooms, title | 1 | 1 | "Second Wind: a fall costs no get-up" |
| + drafting, slipstreams | HUD, Details, rooms | 1 | 1 | "Slipstream" at 25 s |
| + moods and events ("Run mood") | HUD, rooms, Details | 2 | 6 | the Daily and Cup room |
| + titles worn | rooms, notices | 2 | 2 | the Progress room |
| + flourishes | books, results | 2 | 2 | the Almanac's list |
| + home riders | rooms | 2 | 2 | a mastery board |
| + legends | books, notices, reel | not seen | not seen | |
| + the avalanche | HUD, notices, results | not seen | not seen | |
| + revive | results | not seen | not seen | |

Read from the code where a capture cannot reach: duels with The Twelve from run 3 (`twelve.ts FIRST_DUEL_RUN = 2`);
the second charm gate on level 1, contracts on 2, the album on 3, the third gate on 4, a sled on 5, the rival on 6, an
hour on 8, a mirror on 9, the Long Night on 10 and Trials on 35 (`almanac.ts ALMANAC`); the ember on a finished
calendar week of the flame (`flame.ts`); mountains by ghosts passed (Frostfang 4, Gablefall 8, Ember 12, the Old Run
18, Sakura 24, Gullhaven 32, Lanternfall by The Twelve). The mid pilot is at Rider Rank 2 after run 1, 6 after run 5 and
16 after run 20; the novice at 1, 5 and 13 (`fixtures/index.json`).

The full table, every screen and capture, is `shots/r10/words/terms.md`.

**What a new player reads on their first ride** (desk, a fresh save, the demo pilot, sampled every 250 ms: the second
it first showed and how long it held). The HUD's own story, for the sketch lane:

| s | Held | Text |
|---:|---:|---|
| 0.5 | 0.3 s | "Owl's Breath: near misses · Guardian Wisp: a free hit · Long Stride: a deep tuck" (14 words, at the start) |
| 0.5 | 5 s | "Steer" with A, D, or the arrows |
| 0.5 | 4.5 s | "neck and neck" (the duel pill) |
| 0.8 | 2.5 s | "Chase" (read out: "Chase Old Wren. Your rival this run.") |
| 5.3 | 1.3 s | "Guardian Wisp: a wisp takes the first hit" |
| 9.5 | 7.3 s | "Hold, release at the lip" |
| 12.3 | 6.5 s | "Tap as the ring closes" |
| 13.5 | 50 s | "at stake" |
| 13.5 | 1.3 s | "New Spin 180" |
| 16.0 | 4 s | "passed you" (read out: "Old Wren passed you") |
| 16.8 | 1.3 s | "Survived Tumbler's Gate" (a cairn's name) |
| 20.0 | 5 s | "Tuck in behind a ghost" |
| 22.0 | 7 s | "The First Drop" / "Fly all three rings, on the far side" |
| 25.0 | 11 s | "Slipstream" |
| 25.5 | 3.8 s | "Steer in the air to spin" |
| 26.3 | 5.8 s | "Slingshot" |
| 27.0 | 2 s | "All three rings · Lantern lit" |
| 28.5 | 0.5 s | "Warded" |
| 29.3 | 7.5 s | "Dash: spend a lantern, or keep it as a ward" |
| 30.3 | 4 s | "Duel" |
| 31.5 | 16 s | "Hold while turning to drift" |
| 32.5 | 2.3 s | "Mission done: Ride 800 m in one run" / "+25 gifts" |
| 43.0 | 1 s | "Owl's Breath: near misses · Second Wind: free get-ups · Long Stride: a deep tuck" |
| 49.5 | 0.8 s | "Second Wind: a fall costs no get-up" |
| 53.0 | 2.3 s | "Mirror Lake" / "Slide both ways across the ice" |
| 63.5 | 7 s | "Perfect landing", "Stomp" |
| 68.8 | 3.3 s | "Double stomp", "Perfect" |
| 73.5 | 1.8 s | "Whisker" |
| 100.3 | 0.5 s | "Phased" |
| 104.0 | 2.3 s | "Old Town" / "Pop and stomp your landings down the street" |

By 30 s the first ride has named charms, a wisp, the ward, the lantern, the dash, a duel, a rival (read out), a
slipstream and a slingshot. The score shows no word on screen; "Score" is only read out.

## 6. The plain bars, and today's figures

Run with `npx tsx scripts/playtest/r10-plain.ts` (the captures) and `npx vitest run tests/r10plain.test.ts` (the
source). The vitest bars are `it.fails`: they fail today, the suite stays green, and each prints its figure. When W1
and W2 turn one over, its `it.fails` fails, and it becomes a plain `it`.

| Bar (section 2) | How it is checked | Today |
|---|---|---|
| **One copy deck** | Source (vitest): every player string lives in the deck. Screens (script): every rendered line traces to a deck string. | Source: 239 of 2,852 in a copy file (8.4%). Screens: 109 of 1,316 distinct rendered lines (8.3%). The bar is 100%. |
| **The word list** | Script: the term counter over this lane's captures of a fresh save's first run, the mid-1, mid-5, novice-1 and novice-5 saves (runs 2 and 6), and mid-20 (run 21). | 50 terms in the first 10 runs (27 on the path alone); 31 on run 1; 48 at run 21. The bar is 12. |
| **Short lines: sentences** | Both: no sentence over 14 words. | Source: 31 (the longest 22 words, the Pine Flyer's inlay). Screens: 14 (Details 8, the album's sticker line up to 24 words; the garage 4; the rooms 4, The Twelve's bios). |
| **Short lines: the HUD** | Both: HUD callouts, hints and cards 4 words or fewer. | Source: 78 strings. Screens: 79 distinct HUD lines, the worst the charm offers line (14 words), "Hit the lip at 44 m/s and clear to the shelf" (11), the dash hint (10; 11 on touch). |
| **Short lines: buttons** | Source: a button's label (`btn` and `b9` labels). Screens: each button's own words, its keycap and reason line apart. | Source: 4 ("Buy for 600 Gifts", "Fit for 80 Gifts", "Light One for 600 Gifts", "Ride Home as a Spirit"). Screens (round 9's capture of the title, the rooms and the results at every stage, a button's first line its words): 2 of 54 distinct labels, "Next Duel: Tavi Rook" on a desk and a phone. The reasons inside the buttons run longer: Ride's reason is up to 9 words ("A sea cape: pop gully lips, ride the wind"). |
| **Every number with its word** | Both: no tier numeral; no figure without a word (r9-screenbars `bareFigures`). | Source: " (II)" and " (III)" (`missions.ts:132`), on every tiered mission. Screens: 17 slots, 11 of them the numerals on missions in the rooms and the pause card; the HUD's score with no word on screen; the combo's "+403" with no word; a read-out node that says only "." after "Mission done". |
| **No slop** | Both: section 6's list (below). | Source: fragments 18, metaphors 25, exclamation marks 31, comma chains 15, Title Case 14, triplets 16, numerals 2. Screens (distinct lines): Title Case 32, comma chains 17, metaphors 17, fragments 15, numerals 15, triplets 10, an exclamation mark 1. |
| **A reader test** | A fresh critic as a 12-year-old player (section 3 did it for the sample). | The sample's after strings: 17 of 20, then 19.5 of 20. Today's screens: W4 runs it. |

Slop by screen (distinct rendered lines): the title (Title Case 16, triplets 6, fragments 4, metaphors 2), the rooms
(numerals 11, metaphors 10, Title Case 8, fragments 4), Details (comma chains 14, fragments 4, Title Case 3, triplets 2,
an exclamation mark), the results (Title Case 3, a metaphor), the garage (comma chains 2), the HUD (a metaphor,
"Whisker"; Title Case, "Survived Tumbler's Gate").

What each slop rule catches, and what it cannot (`SLOP` in `r10-plain.ts`):

| Rule | Catches | Cannot |
|---|---|---|
| poetic fragments | two sentences of two words or fewer with no figure ("Lights another. Spends it."), or two clauses that open on one word ("Rides it slow, rides it all") | a poetic line that is one whole sentence ("Under the mountain's breath") |
| triplets for rhythm | three short items in a row, each three words or fewer ("Pine forest, soft powder, snowmen") | tell a real list from one made for rhythm: both are counted |
| "not X, but Y" | "not X, but Y", "X, not Y", "never X, only Y" | the same contrast in other words ("rather than") |
| stacked possessives | two possessives within two words ("the run's reel's best shot") | a chain of "of" |
| comma chains over 14 words | a sentence over 14 words with two commas, or any sentence with three | a long sentence chained by "and" (the 14-word bar catches that) |
| metaphors | the figures today's copy uses: a whisker, breath, burns with, pages turned, the week turns, a flame kept lit, an ember held, gutters, goes on alone | a new metaphor: a critic finds those |
| em dashes | an em dash, an en dash, a spaced hyphen | a dash drawn by CSS |
| exclamation marks | "!" | shouting by capitals (the HUD sets some lines in capitals by CSS) |
| Title Case sentences | three words or more, two capitalised past the first, no lower-case word but small ones ("Watch Your Run", "Your Flame: 1 Day") | tell a heading (Title Case by ART.md 10) from a sentence: headings are counted |
| jargon before it is taught | the word list's counter: a term on a screen before its run | whether a player understood it: the reader test does |
| a numeral with no word | a tier numeral ("(II)") and r9's bare figures ("+1", "/212", "Page 5", a lone count) | a figure whose word is a picture |

The deck test reads the source and the captures, and leaves the harness out, for three reasons. Vitest has no DOM in
this repo (no jsdom in `node_modules`, and milestone 0 adds no dependency). `ui-harness.html` renders fake models of
its own, so a pass there says nothing about what a player sees. The captures are the game at every save stage, and the
inventory is every string in the source: between them they catch a string a screen renders that is not from the deck.
W1 points the vitest test's `DECK` at the deck, and `r10-plain.ts` at it.

## 7. Section 1 "Words", line by line

| The brief says | Right or wrong | File and line |
|---|---|---|
| "About 1,000 player-facing sentences" | Right: 1,010 strings of four words or more. 2,852 strings and 10,626 words in all. | `strings.json` |
| "...spread over five copy files ... and strings inline in every screen" | Right, but there are six (`words.ts` too), and they hold only 8.4%. 31% is in the closed sim and the bot. | `ui/words.ts`; `sim/moments.ts`, `bot/roster.ts`, `sim/charms.ts`, `sim/tricks.ts` |
| "About 35 named things" | Right, and 15 more (section 5, marked +), XP among them. | `TERMS` in `r10-plain.ts` |
| "Most of them reach a new player within the first few runs, by name" | Right, and sooner: 31 on run 1, 50 by run 2 on the screens a player can open, 27 on the path alone. | section 5 |
| A first finish's button: "Today's Daily: keeps your flame lit" | Right. The Daily outranks Run Again: a first finish leaves no mission near, and the Daily is ready. | `game/goals.ts:243` (`primaryButton`) |
| The first reward card: "Reached Rider Rank 1: A second charm gate" | Right. | `ui/sequence.ts:260`, `game/almanac.ts:276` |
| "What it paid" lists ten XP lines | Right: nine rows and the total. The section lists 15 lines with the gifts, what opened, the stickers, the flame and the next mountain. | `ui/results.ts:445-473`, `game/rank.ts:177-330` |
| The bio "Lights a lantern, spends it. Lights another. Spends it." | Right: Suki Ember's, in the Progress room when she rides next. | `bot/roster.ts:76`, `ui/rooms.ts` |
| The garage tier "A red diamond and scrolls ..." | Right: the Pine Flyer's Spirit inlay. | `game/tracks.ts:51` |
| The track line "0 stages ridden on this sled ..." | Right. | `ui/garage.ts:392` |
| HUD: "AT STAKE" | Right ("at stake", set in capitals by CSS). | `ui/hud.ts:960` |
| HUD: "level" | Right on a phone held upright only. A desk says "neck and neck". | `ui/hud.ts:2044` |
| HUD: "SHOWDOWN: Juno Vale" | Right. | `game/director.ts:1978` |
| HUD: "Chase Suki Ember. Your rival this run." | Half right. "Chase" and the name show; "Your rival this run." is only read out. | `game/race.ts:366`, `game/director.ts:1789` |
| Missions: "Ride through 4 spirit gates (II)" | Right, and on every tiered mission (" (II)", " (III)"). | `game/missions.ts:109`, `:132` |
| The read-out line "11 of 12 down.." | Right. The fact ends in a full stop and the line adds another. | `ui/sequence.ts:215`, `:394` |
| Details: "You took 48.4 s from Old Wren in Stage 2." | Right as a line. The 48.4 s is the review's: it carried the rider to the line. | `game/ladder.ts:296` |
| "The project's decision log ... has leaked into the game" | Not testable as a cause. Consistent with it: the garage's blurbs read as ART.md's descriptions of the models, and the comma chains gather there. | `game/garage.ts`, `game/tracks.ts` |

What it missed:

- **The first ride's HUD names nine systems by 30 s** (section 5): the charm offers line at 0.5 s (14 words, three
  charms), the wisp, the ward, the dash, a duel, the rival (read out), a slipstream, a slingshot, then get-ups and
  stomps. `game/charmcopy.ts` (`offersGistLine`), `ui/hint.ts:32`, `game/director.ts`.
- **The dash hint teaches the ward** on run 1, in 10 words (11 on touch: "Tap the lantern to dash, or keep it as a
  ward"). `ui/hint.ts:32`, `:154`.
- **Details on run 1** names the album, stickers, mastery, stars, the ladder, the style score and the best combo, and
  holds the longest sentences in the game: "15 stickers for the album: The Crevasse Fields, 2 of 3, Comet Night on
  Frostfang Glacier, The Hollow King on Frostfang Glacier and more." (24 words). `ui/results.ts`, `game/spineview.ts`.
- **Two meanings of "rank"**: "Rider Rank 25" and "Rank 9 of 87" (the ladder). **Two of "level"**: the phone's duel
  pill.
- **Title Case beside sentence case**: "Your Flame: 13 Days", "This Week's Cup", "Watch Your Run", "Ride This Sled",
  "Light One for 600 Gifts", "Survived Tumbler's Gate".
- **Exclamation marks** in The Twelve's quips (31 in the source), one shown in Details ("“Didn’t even fall!” Pip
  Thistle"). `bot/roster.ts`.
- **The score has no word on screen.** "Score" is only read out. `ui/hud.ts:828`.
- **A read-out "."** after "Mission done": a screen-reader node with only a full stop.
- **Ride's reason is often a sentence** inside the button: "An old ice track: ride high on the glaze" (10 words with
  "Ride"). `ui/title.ts`, the taglines in `sim/mountains.ts`.
- **The cairns' names on the HUD** ("Survived Tumbler's Gate", "Survived Quiet Drop") and in the world.
  `game/graveyards.ts`.

## 8. A plan for W1 and W2

### Where the deck lives

- **One folder, `src/ui/deck/`**, a file a screen (`hud.ts`, `hint.ts`, `title.ts`, `results.ts`, `details.ts`,
  `rooms.ts`, `books.ts`, `garage.ts`, `pause.ts`, `settings.ts`, `photo.ts`, `reel.ts`, `notices.ts`, `night.ts`,
  `world.ts`, `platform.ts`), `names.ts` for the display words of data, and `index.ts` with `t()`. It is one place,
  under ids. Each screen's file loads with its screen, so P2's lighter first load keeps the words of the rooms, the
  books and the garage out of the first script.
- **Ids are `screen.block.item`**: `hud.combo.waiting`, `results.button.again`, `rooms.streak.line`, `twelve.suki.bio`,
  `charm.owl.gist`. Code asks for the id; the words change with no code edit.
- **An entry is data, never code**: a whole sentence with named slots, `'Pass {n} more ghosts to open {mountain}'`.
  `t(id, { n, mountain })` fills it. Figures go through one formatter (`Intl.NumberFormat('en-GB')`; today the source
  mixes `en-US` and `en-GB`), times through `clock()`, a figure and its unit joined by a non-breaking space (`nb()`).
- **Plurals by `Intl.PluralRules('en-GB')`**: an entry may be `{ one: '1 ghost left', other: '{n} ghosts left' }`.
  Today 278 templates with figures choose their plurals in code (`n === 1 ? 'stage' : 'stages'`); W1 moves each
  choice into its entry.
- **Ready for translation without a second language**: English only this round (section 8 item 7's default). Every
  entry is a whole sentence. No sentence is built from fragments in code: today `prizesLine`, the results' fact and
  Ride's reason join parts, and W1 makes each a template. A later language is a second set of the same ids.
- **The sim's and the bot's words stay where they are.** The sim is closed. Their display words (charm names and
  lines, set-piece names and asks, trick names, mood names and rules, style labels, mountain taglines, The Twelve's
  names, bios and quips) get deck entries by key (`charm.<key>.name`, `moment.<key>.line`, `style.<kind>`,
  `twelve.<key>.bio`). The UI asks the deck, never `CHARMS[id].name`. The sim keeps its strings, unused for display. A
  test holds it: no file under `src/ui` or `src/game` reads the `.name`, `.does`, `.line`, `.bio`, `.rule` or
  `.tagline` of the sim's or the bot's data for a screen.
- **Canvas text too**: `render/labels.ts`, `render/ghosts.ts` and `render/graves.ts` ask `t()` for their words.

### How strings move in without breaking round 9's bars and tests

- **W1 moves, W2 rewrites.** W1 moves every string into the deck word for word, one screen a commit, so every test and
  every round 9 bar holds at every commit. 31 test files hold 152 copy strings today (`director.test.ts` 29,
  `graveyards.test.ts` 19, `beatsui.test.ts` 18, `r9words.test.ts` 12, `progress.test.ts` 10, `sequence.test.ts` 9,
  and 25 more). None changes in W1.
- **W2 changes the words in the deck and the tests' expected strings in the same commit**, one screen a commit. The
  round 9 screen bars (`r9-screenbars.ts`: the title at 40 words, results at 35, one primary, no bare figures) and
  `tests/r9screens.test.ts`, `r9words.test.ts` and `r9u4.test.ts` run at every commit. The rewrite only lowers words.
- **The bars here turn over one at a time.** The deck test in `tests/r10plain.test.ts` points at `src/ui/deck/`. Each
  W1 commit lowers its figure, and the last one makes it pass. `r10-plain.ts` runs again after each screen, with fresh
  captures from `r10-words-runs.sh`.
- **The closed data** is mapped in W1 by key. `five.test.ts` and the ghost pools never see a word.

### The rewrite, in the brief's order, with a size for each part

Sizes are from the inventory: strings and words a player can read, the closed data apart. A day is one lane's day
with its critic.

| Part | Strings | Words | Templates | Size |
|---|---:|---:|---:|---|
| W1: the deck, `t()`, plurals and figures, the closed data by key, the tests pointed at it | 2,852 | 10,626 | 553 | 2 days (mechanical, one screen a commit) |
| 1. The HUD and its callouts, with notices | 292 | 812 | 88 | 1 day (after D2's HUD) |
| 2. The first-run hints | 46 | 166 | 0 | half a day (after D1's teaching) |
| 3. The results and Details ("What it paid" a sum and one line) | 277 | 910 | 125 | 1 day |
| 4. Set-piece and reward cards, and the 238 set-piece names and asks by key | 126 (+238) | 474 (+1,212) | 55 | 1 day |
| 5. The rooms and books | 471 | 1,702 | 180 | 1.5 days |
| 6. Missions (no bare numerals) | 45 | 212 | | an hour |
| 7. The Twelve's bios, and their quips | 21 bios, 139 quips | 275 in the bios | | half a day |
| 8. The garage (a tier in five words or fewer) | 387 | 2,029 | 27 | 1 day (the most words in the game) |
| 9. Settings, pause, photo, the reel, the Long Night's beat, notices, the platform | 225 | 577 | 28 | half a day |
| W3: systems arrive when reached (the gates in section 1) | | | | 1 day, with D1 |
| W4: reader tests, the fixes, again | | | | 1 day |

## 9. What the owner and the main lane must decide

For the owner, at the stop:

1. **The word list** (section 1): the 12 terms of the first 10 runs; "level", "boost" and "perfect landing" for
   Rider Rank, the dash and the stomp; when each later system is named.
2. **The voice** (section 2) and **the sample** (section 3).
3. **The first level**: shown from 1 on a fresh save, so the first finish says "Level 2" (the default), or kept at 0.
4. **When the Daily arrives**: from run 3 (the default), or from the first finish as today.

For the main lane:

- **The first run's charm arch** stands at the start line today, before the steer lesson (`charmGatesOf` gives a fresh
  save one gate). The word list names charms on run 1 because of it. D1 decides whether the first arch is the steer
  lesson ("Steer through an arch") or waits for run 2. That is a game-layer choice: the sim's code is untouched, but a
  run's config changes.
- **Hints are HUD lines**: the bar of four words holds them too. The sketch lane writes three.
- **Systems arrive by run count as well as by level** (W3). A level that opens a system early (contracts on 2, the
  album on 3) keeps it open, and its name waits until run 11. That needs a save field for "named", per system, or the
  run count; round 9's `intros` and `introsSeen` may serve.
- **The deck folder** is new shared ground. W1 owns it.
- **Text for ART.md 10 (W1):** the voice rules in section 2, as they stand.

## 10. Files, output, and how to re-run

On `r10-words`:

- `scripts/playtest/r10-words.ts`: the inventory. `npx tsx scripts/playtest/r10-words.ts` writes `strings.json`,
  `by-screen.md` and `missed.json` to the main checkout's `shots/r10/words/`, and prints the table and the cross-check
  (about 5 s).
- `scripts/playtest/r10-words-runs.js` and `r10-words-runs.sh`: the captures. Start the dev server
  (`npx vite --port 4920 --host 127.0.0.1 --strictPort`), then
  `bash scripts/playtest/r10-words-runs.sh desk fresh mid-1 mid-5 mid-20:short novice-1:short novice-5:short` (14 min;
  it takes and gives back the browser slot) and `... phone fresh mid-5:short` (5 min). Each stage writes
  `shots/r10/words/raw/<form>-<stage>.json`. `W10_OUT=<folder>` writes elsewhere. A buttons pass for the garage, settings, pause and the books
  (`W10_OUT=.../shots/r10/words/controls/ ... desk fresh:short mid-1:short mid-5:short`) did not get the slot in 40
  minutes and was stopped: `r10-plain.ts` reads it when it exists, and reads round 9's title, rooms and results until
  then.
- `scripts/playtest/r10-plain.ts`: the bars over the captures. `npx tsx scripts/playtest/r10-plain.ts` prints every bar
  and writes `plain.json` and `terms.md`.
- `tests/r10plain.test.ts`: the detectors (they pass) and the source bars (`it.fails`).
  `npx vitest run tests/r10plain.test.ts`.
- `notes/r10-words.md`: this file.

No file under `src/` changed, and no shared file. The console was clean on every capture (`errors: []` in every raw
file).
