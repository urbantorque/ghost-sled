You are the `qa` lane of round 12 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is milestone 6's QA on the round's candidate: **the game passes CrazyGames' QA as
they run it, round 12 reads as one family, every save and record from round 11 still plays, and the guidelines sweep
covers every screen file the round changed.** You test and report. A fault you find is a finding with its still for
the main lane; fix nothing in game code. Scripts and their fixes are yours.

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r12-qa` on branch `r12-qa`,
cut from `round-12` (the candidate; name its commit on every figure). Read `notes/r12-lanes.md` in your worktree first:
its rules hold. Your ports are 4946, 4947 and 4948. Your output goes under
`C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/qa/`. Then read:

- `notes/r11-qa.md` whole. It is your method: the builds, the tools (`scripts/playtest/r11-qa*`), the matrix, the
  console and the SDK, the old saves and records, the family test, the guidelines sweep, the sound before a gesture,
  the stickers' worker.
- `prompts/round-12-say-less-feel-more.md`, section 4's milestone 6 and section 8's item 11;
- DECISIONS 470 to the latest.

## The work

1. **The matrix, as round 11's** (`r11-qa.js` and its digest, brought to round 12's screens):
   - Chrome and Edge at 907x510 and 1920x1080 by keys and mouse, and at 800x450 and 1080x607 by touch;
   - a phone held sideways at 844x390, DPR 2, with an iPhone's insets.
   - Each is a full session, every screen shot and audited, Backspace on every surface. Bring the session to round
     12's new pieces:
     - run 1 with no duels;
     - from run 2, the first charm gate's row (Lanternfall's at 575 m);
     - the race words;
     - the held combo chip;
     - the results' rung and verdict;
     - "Today's Daily" on run 2 where it comes;
     - `?fps`'s report card.
2. **The console and the SDK's calls** on the mock platform, as round 11 read them: no line in any session, and the
   calls in order.
3. **Round 11's saves and records on round 12:**
   - a round 11 save opens, keeps its bests marked as DECISIONS 454 (item 2) and 467 have it, and rides;
   - every record without bit 30 replays byte-exact;
   - a new run's record carries the bit and replays to its own hash.
4. **The sound before a gesture and the stickers' worker,** as round 11's sections 11 and 12, on the release build.
5. **The family test (D6):** one fresh critic, every screen and the HUD at 907x510 and 800x450 as one family, scored
   out of 10 against round 11's 8, with its worst three named.
6. **The guidelines sweep** (web-design-guidelines, fetched fresh) over every screen file round 12 changed: list them
   from `git diff --stat 6cf26432 round-12 -- src/ui`.
7. **Safari:** check whether Playwright's WebKit is installed. If it is not, do not download it: the owner's word is
   asked at milestone 6. Say so in your notes.

`m1b` (readers, the count) and `m2b` (frames) may still be in the slot: share it, and don't repeat their readings.

## The machine

One Playwright browser at a time through `scripts/playtest/browser-slot.sh`, checking the printed word, not the exit
code. One heavy job at a time, never beside an open browser. Another project's browsers may be running (Codex's jobs
were today): check before every take, never open a second browser beside one, and leave its processes alone. The
laptop blue-screens under load: give 10 s between hand-offs.

## Deliver

- Commits on `r12-qa`: scripts and notes only.
- `notes/r12-qa.md`, with these sections, each with its stills and figures:
  - the matrix;
  - the console and the SDK;
  - saves and records;
  - sound and stickers;
  - the family test;
  - the sweep;
  - Safari;
  - what is still short;
  - for the main lane (faults ranked).
- Your final message: pass or fail by section, the faults ranked, and what needs a person.
