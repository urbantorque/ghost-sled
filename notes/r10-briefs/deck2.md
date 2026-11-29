You are the `deck2` lane of round 10 of Ghost Sled: milestone 2's second pass, W1 to W4 for what is left. **Every
string a player reads lives in the deck, and a new player reads it right.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-deck2` on branch
`r10-deck2`, port 4960, cut from `round-10` with every wave A lane merged (DECISIONS 415 to 421). Read
`notes/r10-lanes.md` first (its build-lane rules hold), then DECISIONS 409 to 421. Then `notes/r10-words.md` (the word
list, the voice, the inventory) and the wave A notes on words: `notes/r10-deck.md` 1 and 7, `r10-hud.md`,
`r10-first.md` and `r10-cg.md` 2. The inventory script `scripts/playtest/r10-words.ts` lists every string with its
file, line and screen.

## Yours

- **The closed data's display words, by key** (`src/ui/deck/names.ts`). These are:
  - the mountains' taglines;
  - the set pieces' names and goals;
  - the charms' and tricks' names;
  - The Twelve's quips;
  - the Almanac's titles;
  - the sleds' and their moves' names;
  - the Trial's rules. Show "Fastest without a fall" and "Most points" by the rule's key; `trialFor()` keeps its words,
    because `tests/five.test.ts` digests them (418).

  Every reader switches to the deck. The data under `src/sim`, `src/bot` and `src/data/ghosts` is never edited: the deck
  maps its keys to words.
- **One power, one name.** The new-player critic met it as boost, lantern, dash, ward and Comet's Tail. The word list
  says boost for the act and lantern for the meter. Make every screen and card agree.
- **What wave A left you:**
  - photo mode's words (after the cg lane's change);
  - the unlock notice in `notices.ts`;
  - "Race The Hollow King" (a four-word button);
  - the HUD's set-piece names and asks, which still read the closed data.
- **The bars turn over:**
  - The deck bar in `tests/r10plain.test.ts` ("one copy deck") becomes a plain `it`.
  - So does every other bar that your work meets, in the commit that meets it.
  - The round 10 plain bars count the ad offers' words (419). Make `r10-plain.ts` count them, and leave round 9's bars
    as they are.
- **W4, the reader test.** Fresh critics (opus, extra effort) read every screen's words as a 12-year-old CrazyGames
  player at runs 1, 3, 11 and 21: for each, what it means and what to do next. 90% or more right. Fix the worst and read
  again, until a round has nothing worse than a nit.

**Not yours:** layout and sizes (the sizes lane, running beside you; it tells you if a line does not fit), what a
screen shows or when, anything under `src/sim` or `src/bot`.

## Deliver

Commits on `r10-deck2`, and `notes/r10-deck2.md`. It holds:
- the deck's share before and after;
- each bar turned over;
- the reader test's rounds and scores;
- every hunk in a shared file.

Then your final message.
