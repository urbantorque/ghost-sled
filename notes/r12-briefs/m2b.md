You are the `m2b` lane of round 12 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). You are `m2`'s second pass: **measure frames on the build with `f4`, `j1` and `q3` merged,
close what `m2` left short, and find whether the arch's fault lives elsewhere.** You measure and report. You change no
game code: a fault is a finding with its figure, for the main lane. Scripts and their fixes are yours.

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r12-m2b` on branch `r12-m2b`,
cut from `round-12` after `q3`'s merge. Read `notes/r12-lanes.md` in your worktree first: its rules hold. Your ports are
4926, and 4927 for a second server. Your output goes under `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/m2b/`.
Then read:

- `notes/r12-m2.md` whole: how each batch is taken, "What is still short", "For the main lane". Its scripts
  (`scripts/r12/m2-*`) and `g1`'s yardstick (`scripts/playtest/g6/`) are yours to reuse.
- `notes/r12-f4.md` whole: the cause (a buffer sent and drawn from in one frame), `f4-trace.js` and its `noUpload`
  switch, `f4-batches.sh` (`turns-4090e4bd` resumes the turns pages; `close-4090e4bd` the close look at 1550 m).
- `notes/r12-j1.md`: "The rule as built", "When the Daily comes", "Frame cost".
- DECISIONS 454, 468, and 473 to the latest.

## What is settled

`m2`'s rules hold whole; read them in its brief (`notes/r12-briefs/m2.md`, "What is settled"):
- the yardstick (base `7fd57092`; the head is `round-12` merged, named by commit on every figure);
- mains, held awake, the load that is not ours, the heavy slot free, no pane tabs, warm each origin, headless configs,
  4 or 5 interleaved passes;
- a batch on battery or beside a load is void and is never averaged in.

**The owner's screensaver** (OLED Care) plays a video on the GPU when the laptop is idle. It is the owner's: never stop
it. Record in every table whether it was playing (`m2`'s guard reads it). A GPU figure "on a quiet machine" means taken
while it was not.

## The work, in this order

1. **The buffers sent each frame, measured before any is mended.** `f4` found that sending a buffer and drawing from it
   in one frame cost the arches 0.6 to 2.4 ms of GPU time at Low on this laptop. About two dozen `src/render` files
   mark buffers for sending, some every frame:
   - List every one, and say when it sends: every frame, on change, or once.
   - For each that sends during a run, time it at Low on the release build with `f4-trace.js`'s `noUpload` switch, or
     the like, where it acts (a break, a lamplit line, a ward, the rider's echo, chaos's avalanche, and any other):
     shown with the send against shown without it, ABBA, at 1x.
   - Rank them by cost. Name any over 0.3 ms with its file and line, and the smallest mend you see. Mend none.
2. **The results and the finish, the session's GPU** (`m2`: the results +0.77 ± 0.69 ms at Low, leaning over; the finish
   +0.12 ± 1.44):
   - Three more session rounds on Pinecrest and Frostfang, base against the merged head.
   - The finish as a fixed stretch timed after the line, not by blocks.
   - If the results still lean over 0.3, find what in the scene behind them draws more.
3. **`f4`'s figure through the turns:** b3c's 10 pages `f4` could not run, on the merged head, and the close look at
   1550 m (`close-4090e4bd`, re-aimed at the head).
4. **The sharp bar's GPU p95, pinned at 0.85, on a quiet machine:** b5 again, about 45 minutes, with the screensaver not
   playing. If it plays all day, say so and take it beside it, labelled.
5. **`j1` on the merged head:** one jobs page each at 1x and 6x with 6 s stays (the Daily's run), and one session block
   where a kept job runs beside run 2. Do not repeat `j1`'s figures; check they hold.
6. **The Old Run's second session block** (b8's void third batch), if the slot allows.

Each item is one or more batches in the slot, minutes not hours each. `m1` reads beside you: share the slot.

## The machine

One Playwright browser at a time through `scripts/playtest/browser-slot.sh`, checking the printed word, not the exit
code. One heavy job at a time, never beside an open browser. Another project's browsers may be running (Codex's jobs
were today): check before every take, never open a second browser beside one, and leave its processes alone. If the
machine is not quiet enough to time, do the work that needs no browser and try again later; never time beside a load
and call it a figure.

## Deliver

- Commits on `r12-m2b`: scripts and notes only.
- `notes/r12-m2b.md`, with these sections:
  - each item's batches with the machine's state;
  - the buffers' table: file, when it sends, cost, mend;
  - G6 by row on the merged head, both ways where a bar has two readings (DECISIONS 454);
  - what is still short;
  - for the main lane.
- Your final message: the buffers ranked, G6's rows, the sharp bar, `j1`'s check, and what you could not measure.
