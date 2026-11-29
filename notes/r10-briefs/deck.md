You are the `deck` lane of round 10 of Ghost Sled. Your job is milestone 2's W1, W2 and W3 for every screen outside
the run and the first results: **every word in one deck, rewritten plain, and each system named only once the player
reaches it.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-deck` on branch
`r10-deck`, port 4960. Read `notes/r10-lanes.md` first (its build-lane rules hold), then DECISIONS 409 to 413, then
`notes/r10-words.md` all of it (the word list, the voice, the sample, the inventory, the bars, the W1 and W2 plan), and
`src/ui/deck/index.ts` (the deck's core). Then the brief `prompts/round-10-ready-for-crazygames.md` sections 2
("Plain"), 4 (W1 to W3) and 6. The inventory script `scripts/playtest/r10-words.ts` lists every string with its file,
line and screen.

## Yours

- **W1 and W2, screen by screen, one screen a commit:** the title, the rooms and books (Almanac, album, medals,
  missions, the flame, The Twelve, the league, Trials, the Long Night), the garage (a tier in five words or fewer),
  settings, pause, photo mode, the reel, notices outside a run, the Long Night's beat and the platform's messages. Move
  each screen's strings into its deck file (`src/ui/deck/title.ts`, `rooms.ts`, `books.ts`, `garage.ts`, `pause.ts`,
  `settings.ts`, `photo.ts`, `reel.ts`, `notices.ts`, `night.ts`, `platform.ts`, `missions.ts`, `twelve.ts`), rewrite
  them in the voice, and change the tests' expected words in the same commit. Templates with figures move their plural
  choices into the entry. Missions lose their bare numerals ("Ride through 4 gates on Sakura"). The Twelve's bios say
  what the rider does, plainly.
- **W3: systems arrive when reached.** The word list (DECISIONS 412 and 413, `notes/r10-words.md` 1) says which twelve
  terms a player meets in the first ten runs and when each later system is named. Add what the game needs to know that
  (an optional save field, or the run count; round 9's `intros` and `introsSeen` may serve) and gate every screen you
  own: before its moment a system does not name itself; at its moment it is introduced once, in one line. Nothing a
  save holds is taken away, and every system stays reachable.
- **The renames on screen** (413): level for Rider Rank, boost for the dash, perfect landing for the stomp. Save keys
  and ids stay.
- **The voice for ART.md 10**: write the text in your notes; the main lane puts it in ART.md.

Not yours this wave: the HUD, in-run cards and notices in a run (the hud lane), the teaching, the results and Details
(the first lane), and the closed data's display words by key (`src/ui/deck/names.ts`: wave B, after those lanes merge,
with the switch-over of every reader and the deck bar turned over). Don't edit `hud.ts`, `hint.ts`, `hints.ts`,
`sequence.ts`, `goals.ts` or `results.ts`.

## Prove it

After each screen: `npx tsx scripts/playtest/r10-words.ts` and `scripts/playtest/r10-plain.ts` over fresh captures of
that screen at mid-1, mid-5 and mid-20 and mid-50 (`scripts/playtest/r10-words-runs.sh`), and round 9's screen bars. The
plain bars for your screens: no sentence over 14 words, buttons 3 words or fewer, no slop, no bare numeral, and the
terms named on the first ten runs' screens within the word list. Then a fresh critic (opus, extra effort) reads your
screens' words as a 12-year-old CrazyGames player: for each, what it means and what to do next. 90% or more right; fix
the worst and read again.

## Deliver

Commits on `r10-deck`; `notes/r10-deck.md` (each screen's words before and after in counts, the W3 gates and where each
system is named, the critic's score, the ART.md 10 text, every hunk in a shared file); your final message.
