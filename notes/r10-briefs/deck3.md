You are the `deck3` lane of round 10 of Ghost Sled: the deck2 lane's last steps, from where it stopped (its process
ended with the main session's restart and cannot be resumed). **A new player reads every screen right, at runs 1, 3, 11
and 21.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-deck3` on branch
`r10-deck3`, port 4965, cut from `round-10` with deck2 merged (DECISIONS 424 and 425). Read `notes/r10-lanes.md`
first (its build-lane rules hold), then DECISIONS 409 to 425, then `notes/r10-deck2.md` whole: its method (section 6),
its tools (`scripts/playtest/` files the lane added; `git log --stat r10-deck2` lists them), its four reader rounds
(52 to 59.5 of 63) and its section 9. `notes/r10-words.md` holds the word list and the voice.

## Yours

- **W4's last rounds.** Run reader round 5 on round-10 as deck2 ran round 4: fresh critics (opus, extra effort), each a
  12-year-old CrazyGames player at runs 1, 3, 11 and 21, saying for every screen what it means and what to do next.
  Fix the worst and read again, until a round has nothing worse than a nit. Score each round as deck2 did.
- **What DECISIONS 425 decided from deck2's section 9:**
  - The lantern keeps its name on the HUD from run 3 on: "Lantern" stays under the cells, and the key cap says what the
    key does ("E Boost", the player's own key). The words are `hud.lantern` and `hud.lantern.boost`; keep the HUD's
    layout as the hud and sizes lanes left it.
  - The charm offers line says what the three are and how to take one, in four words or fewer before the list (for
    example "Ride through an arch:"). When it shows stays the first lane's.
  - Lanternfall's two ways in (level 22, and The Twelve) are named together wherever either is.
  - Details names every gift the run paid, the ladder's top prize too, before the ladder is named, in plain words.
  - The level reward card shows the level whose reward it is. If the card's model gives the wrong level, fix the model
    in the smallest change and say where in your notes.
  - Commit the `mid-2` and `mid-10` fixtures (`r9-fixtures.ts --at 2,10`), and move the fixture count test to thirteen.
- **The bars stay met:** the round 10 plain bars (`tests/r10plain.test.ts`), the deck tests, and round 9's.

**Not yours:**
- layout and sizes (the sizes lane is running; if a line does not fit, say so in your notes);
- what a screen shows or when, beyond the level card's level;
- anything under `src/sim`, `src/bot` or `src/data/ghosts`;
- the browser slot's script.
The load2 lane is moving `ui.ts`, `hud.ts`, `results.ts`, `menus.ts` and `title.ts` behind seams. Keep your hunks in
those files to words and say each in your notes.

## The slot

The browser slot is shared with the low, sizes and load2 lanes. One browser at a time, `browser-slot.sh take` and
`give`. Never two browsers of your own. Stop a capture's children when you stop it.

## Deliver

Commits on `r10-deck3`, and `notes/r10-deck3.md` with:
- each reader round's scores, the same table as deck2's;
- each fix;
- every hunk in a shared file.
Run the full suite green in the heavy slot. Then your final message.
