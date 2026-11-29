# Round 10, the deck lane (W1 to W3 outside the run)

Status: in progress. This file grows as each screen lands.

## 1. For the other lanes: the reach (W3)

`src/game/reached.ts` says what a screen may name yet.

- `reachAt(run)` gives each system a yes or no for the run a screen belongs to. The title uses `reachOf(save)`, which
  is the run the player rides next (`runs + 1`). A results screen belongs to the run just ridden: `reachAt(save.runs)`.
- `TitleModel.reach` carries it to the title and its rooms. A model without one names everything (round 9's tests and
  the harness read as before).
- `NAMED_FROM` is the schedule. The first ten runs name only the word list's twelve terms. The Daily, today's goals and
  The Twelve come on run 3. From run 11 one later system comes a run:

| Run | System named | Its one line (title.ts deck, `title.new.*`) | Door |
|---:|---|---|---|
| 3 | the Daily | A new mountain every day, the same for everyone. | Daily |
| 3 | today's goals (contracts) | Three goals each day. Each pays XP. | Daily |
| 3 | The Twelve | Twelve named riders. Beat each one on their own mountain. | Progress |
| 11 | the ladder | Every rider on a mountain, fastest first. See it in Medals. | Progress |
| 11 | streak (the flame), once 2 days | Ride every day to make it grow. | Daily |
| 11 | spare day (the ember), once held | It keeps your streak if you miss a day. | Daily |
| 12 | the album (stickers) | A sticker for each thing you find. You have 9 stickers. | Progress |
| 13 | stars (mastery) | Each mountain has goals, and each goal is a star. See them in Medals. | Progress |
| 14 | level rewards (the Almanac) | See what each level gives you. | Progress |
| 15 | the Cup, the league, the Trial | One mountain all week, the same for everyone. / Ride the Cup to join. The top 4 move up each week. | Daily and Cup |
| 16 | hours | Pinecrest at dusk. Pick it under Ride. | Progress |
| 17 | mirrored | The same mountain, turned around. Switch it on under Ride. | Progress |
| 18 | the Long Night | Mountains back to back, in one run. | Progress |

- A system the save holds keeps working before it is named. Only its name, its door and its block wait.
- A system that opens after its run (the Long Night on level 10) is named, and said, when it opens.
- Each line is said once: the save's new optional `reached` list. A save from before round 10 has none, and everything it
  held that was named on the run before counts as said, so an old save is never told what it knows.
- **For the first lane:** a reward card on the results that names a system should ask `reachAt(save.runs)` first. The
  Almanac's reward names are mine (the books); I will give each a plain form for before its system is named.

Why one a run from run 11, not all on run 11: the mid pilot is on level 10 by run 11 and holds the album, the goals,
hours, a mirror and the Long Night. Named all at once that is nine new names on one title, and the title's "New" shows
one at a time, so most would never be said. One a run keeps the word list's rule (nothing before run 11) and says each
once. **The main lane may flatten it**: set every later `NAMED_FROM` to 11 and the rest holds.

## 2. Hunks in shared files

- `src/game/app.ts`:
  - imports `introOf`, `noteReached`, `reachOf` (reached.ts) and `tt` (deck/title.ts), beside the save import;
  - `keepIntros`: the system lines are gone (reached.ts says them); a sled and a garage piece take their words from the
    deck;
  - `keepReached` (new, after `keepIntros`): notes what is due and says each on its door;
  - `refreshTitle`: calls `keepReached` first, once the save has a run;
  - the title model: `reach: reachOf(d)`, after `firstVisit`.
- `src/game/save.ts`: `SaveData.reached?: string[]` after `introsSeen`; its reader at the end of `loadIntros`.
- `src/ui/contract.ts`: `TitleModel.reach?: Reach` after `firstVisit`; the type import.
