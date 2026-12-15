You are the `m1b` lane of round 12 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). You are `m1`'s second read: **read again, on the build with `q3`'s fixes merged, every
"Say less" bar `m1` found short, with fresh readers and critics, round 11 against round 12.** You measure and report. You
do not change the game: a fault you find is a finding with its still, for the main lane.

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r12-m1b` on branch `r12-m1b`,
cut from `round-12` after `q3`'s merge. Read `notes/r12-lanes.md` in your worktree first: its rules hold. Your ports are
4916, and 4917 for a second server. Your output goes under `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/m1b/`.
Then read:

- `notes/r12-m1.md` whole: the questions and how a right answer is marked, each measured section, "What is still
  short" and "For the main lane". Its scripts (`scripts/r12/m1-*`) and its two headless configs are yours to reuse.
- `notes/r12-q3.md` whole: each fix, its count before and after, and what it left short.
- DECISIONS 454 (the working readings), 465, 474 and every entry after it.

## What is settled

- **Before is round 11 as it ships** (`6cf26432`, `m1`'s build). **After is `round-12` with `q3` merged.** Both are
  release builds, built in the heavy slot. Name the commit on every figure.
- **Every bar is given both ways where a reading loosens it** (DECISIONS 454): as written and as read.
- **Readers and critics are fresh:** each is a subagent that has not seen the code, the notes or `m1`'s answers. Write
  every question and its right answer in your notes, with the time, before the first is asked.
- **The count:** use `q3`'s own count where it was taken on `q3`'s last code commit, both ways. Name it, and take only
  what it lacks.

## The work, in this order

1. **Q6, the count** (at most two things beyond the HUD's four; at most one new thing in 1.5 s; the place at most
   once in 2 s), runs 1 to 3 and run 11, by keys (907x510) and by touch (800x450), round 12. Use `q3`'s where it
   holds, and take what it lacks.
2. **Q6a, the gate readers** (9 of 10): ten fresh readers on `m1`'s questions and stills method, including Slipstream
   Lantern's new words.
3. **Q6c, the new-player critic** (at least 8): two fresh critics on the first five runs' board, as `m1` took it.
4. **Q6d, the blind HUD pairs** (round 12 picked in at least 2 of 3): two fresh critics. Take the same moments as
   `m1`'s pairs where they still exist, and new frames from the merged build at those moments.
5. **Q6b, the sheet by keys** (9 of 10; `m1` had 9 and 8): two fresh readers.
6. **Nothing lost** (`m1`'s three unchecked places and the named jump):
   - How to Ride (the pause menu in a run);
   - a Trial's card;
   - Details' "Survived";
   - q2's named jump on screen.
   Each is a still, looked at.

Not yours: R6 (met, or the main lane's), S4 (DECISIONS 437 stands), frames (`m2b` times beside you: share the slot).

## The machine

One Playwright browser at a time through `scripts/playtest/browser-slot.sh`, checking the printed word, not the exit
code. One heavy job at a time, never beside an open browser. Another project's browsers may be running (Codex's jobs
were today): check before every take, never open a second browser beside one, and leave its processes alone. Counts and
stills need no mains, but nothing is timed off mains.

## Deliver

- Commits on `r12-m1b`: scripts and notes only.
- `notes/r12-m1b.md`, with these sections:
  - each bar, measured, both ways, beside `m1`'s figure and round 11's;
  - the readers' questions and answers;
  - the stills, each looked at;
  - what is still short;
  - for the main lane, with the faults ranked and each with its still.
- Your final message: each bar met or short, both ways, beside `m1`'s figure; the faults; what you could not read.
