# Round 12: the qa lane (milestone 6's QA on the round's candidate)

Written as I went. My brief is `notes/r12-briefs/qa.md`. The sections are the brief's, in its order. What the main lane
must decide and what needs a person are at the end.

## The candidate and the method

- **The candidate** is `round-12` at 9f215c37: q3, f4, j1 and every earlier lane merged. My branch `r12-qa` is cut there.
  `round-12` has since moved to 88f53285, which changes only `notes/r12-f5.md`, so the code is the same. Every figure
  here is on 9f215c37 unless it says otherwise.
- **Round 11** is `main` at 6cf26432, checked out detached in a worktree of my own (`.claude/worktrees/r12-qa-r11`, its
  `node_modules` a junction to the main checkout's).
- **The suite:** the main lane's run at 719440cb (`shots/r12/main/suite-main-q3d.log`: 186 files, 3,155 tests passed)
  is on the same code. 719440cb to 9f215c37 adds only DECISIONS.md and this brief.
- **The brief's item 3** cites DECISIONS 451 for the old bests' mark. The main lane corrected it (15 December, about
  20:25): the mark is DECISIONS 454 item 2 and 467 (`save.ts` `oldRules` reads `replay.ts` `isWindowRecord`; a best set
  before the update says so until beaten). The saves are checked against that.
- **Builds, release only,** in the heavy slot with no browser open (`scripts/r12/qa-heavy.sh`): the candidate to
  `dist/r12-qa` in my worktree, served by `vite preview` on 4946; round 11 to `dist/r12-qa-r11` in its worktree, on 4947.
  A plain static server on 4948 (`scripts/playtest/r11-qa-static.cjs`) serves the candidate under `/ghost-sled/`, framed
  by a host page from another origin, for the stickers.
- **Everything is on the release builds,** with no `?debug` unless a section says so, the mock platform standing for
  the SDK (`?platform=mock&mockAds=1&mockAdDelay=1500`).
- **The browsers** are the installed Chrome and Edge through Playwright's `chrome` and `msedge` channels, Playwright's
  own temporary profile, headless, one at a time, each inside the browser slot only while open. The configs are round
  11's `qa-*` ones, without the autoplay switch. A fresh browser loads its origin once and waits 12 s first.
- **The tools** (`scripts/r12/qa-*`, new here):
  - `qa-session.js`, run per browser and size by `qa-session.sh` under the lane's playwright-cli session `r12-qa`:
    round 11's session (`scripts/playtest/r11-qa.js`) brought to round 12's screens. See section 1.
  - `qa-digest.mjs`: the matrix, Backspace, the console, the SDK's calls, the HUD's words by run, as markdown.
  - `qa-oldsave.cjs` and `qa-records.ts` (section 3); `qa-run.sh` runs a node probe inside a hold of the slot.
  - `qa-mkfix.ts`: the fixtures moved to today (`shots/r12/qa/fixtures/`).
  - Round 11's probes, unchanged, for section 4: `r11-qa-audio.cjs`, `r11-qa-audioctl.cjs`, `r11-qa-stickers.cjs`.
- **Raw output:** `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/qa/`.

## 5. The family test: the question, written before it was asked

Written 15 December, 20:30, before the critic was asked. The critic is a fresh subagent (opus, extra effort) that has
not seen the code or the notes. It is given only `shots/r12/qa/family/`: ART.md sections 1 and 10 (`art-1-and-10.md`,
from 9f215c37), the frames, and this question (`question.md`). It is not told what changed, which round it is, or what
I hope.

> This folder holds frames of one browser game, a downhill sled racer, as a player meets it, and the game's art
> direction for its type, colour and interface (`art-1-and-10.md`: its section 1, the look, and section 10, the UI).
>
> `frames/` has screenshots at two sizes: `907x510-keys` (played with a keyboard and mouse) and `800x450-touch` (played
> by touch on a phone-sized screen). In each size they are numbered in the order a player meets them: `a` a first visit
> and its first three runs, `b` the same player's sixth run (with Settings, How to Ride and the pause card), `c` a
> player about fifty runs in (a run, pause, photo, the results and their Details, the replay, the rooms, the garage, an
> ad offer). The frames were taken by a script, so a few catch a screen mid-change.
>
> Read every screen and the HUD as one family: type, colour roles, pills, panels, icons, and motion where a still
> shows it. Look hardest at the pieces a player meets first and the newer-looking ones: the place and the words beside
> it when riders pass, the combo's chip, the row of tags over the arches, the run's goal card, the lantern and its
> cells, and the results' first lines and their one big button.
>
> Answer:
>
> 1. A score out of 10 for how well the whole reads as one family, and two or three sentences on why.
> 2. What holds the family together (a short list).
> 3. Everything that does not belong, worst first. For each: the frame names where you see it, what is off, and what in
>    the rest of the family it should match. Say when you are unsure.
> 4. Anything that differs between the two sizes that should not.
>
> Judge only from the frames and the art direction. Do not open any other file.

The bar: round 11's 8 of 10 (round 11's qa, section 5). Marked by the score, with the worst three named.
