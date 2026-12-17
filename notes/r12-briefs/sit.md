You are the `sit` lane of round 12 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is milestone 6's sitting: **round 11 (`main`) against round 12's candidate on
release builds, every "Frames to spare" bar of the brief's section 2, and the rows of round 11's performance table, so
README's round 12 section can set the two side by side.** You measure and report. A fault you find is a finding for
the main lane; fix nothing in game code. Scripts and their fixes are yours.

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r12-sit` on branch `r12-sit`,
cut from `round-12` (the candidate; name its commit on every figure). Round 11's source is the worktree
`...\.claude\worktrees\r12-qa-r11` (detached at `main`, `6cf26432`, with node_modules): read it, build from it, and
change nothing in it. Read `notes/r12-lanes.md` in your worktree first: its rules hold. Your ports are 4960 and 4961.
Your output goes under `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/sit/`. Then read:

- `prompts/round-12-say-less-feel-more.md` section 2 ("Frames to spare") and section 3's "Perf sittings";
- README's "Round 11 performance" (the table you bring forward) and DECISIONS 446 and 447 (how round 11 took it);
- `scripts/playtest/r11-sit.sh`, `r11-sit-alt.sh`, `r10-smooth.sh` and the probes they call: your method;
- DECISIONS 468, 473, 480 and 483, and `notes/r12-m2b.md` "For the main lane": what is already measured.

## The work

1. **The bars, both builds, release builds served by `vite preview`, interleaved** (each part on one build and then
   the other, which goes first swapping part by part; a fresh browser per probe):
   - **Room at 1280x720:** on the picked tier, the GPU's median frame 13.5 ms or less, on all eight mountains.
   - **No hitch in a session:** five runs from a first visit, with the results, Run Again and one switch of mountain:
     no frame over 50 ms once the first title is up.
   - **Garbage:** 8 MB a second or less warmed, toward 4.
   - **Low at 6x:** a 30 fps median and a p95 of 45 ms or less on all eight, on the Low a player reaches. Two passes,
     as round 11's "in every pass".
   - **Ride at 4x:** within 2.5 s of the load, toward 2. Two passes.
2. **Round 11's table, row by row** (README "Round 11 performance"): script before the title, first frame at 1x and
   4x, Ride works at 1x and 4x, three minutes from a first run, the switch, the modes, the tiers' frames a second,
   forty runs' heap, and 60, 144 and 165 Hz on round 12 only. Bring `r11-sit.sh` to round 12 as your own script
   (`scripts/r12/sit-*.sh`), with today's fixtures; the parts you cannot carry, say why.
3. **Not again:** the sharp bar at 1920x1080 and G6's budget are `m2b`'s (483). Cite them; take them again only if
   time is left at the end.

Order by need: item 1's bars first, then the table. Stop after about four hours of batches and hand back what is in.

## The machine (DECISIONS 480)

You are the only lane running. One Playwright browser at a time through `scripts/playtest/browser-slot.sh`, checking
the printed word, not the exit code; 10 s between a give and the next take. The builds go in the heavy slot with the
browser slot held and no browser open. Before every take and every heavy job:
- free memory 1.5 GB or more (`(Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory`); wait while it is under;
- no other project's Playwright or headless_shell browser; wait while one is open, and leave its processes alone. The
  owner's own Chrome, opened from the Start menu, is not one: leave it alone;
- on mains for every timed part, held awake.

Log with every part the battery, the CPU's load, free memory, and whether the owner's OLED Care screensaver's process
is running. It is the owner's: never stop it. A part taken beside it is labelled so, and no figure is called "a quiet
machine" when it ran. If the machine is unfit for 30 minutes running, do the work that needs no browser, and hand
back if none is left. After each batch read the System log for events 41, 1001 and 6008; after any, stop and hand
back.

Never run `playwright-cli close-all`; close your own session. Stop only what you started.

## Deliver

- Commits on `r12-sit`: scripts and notes only.
- `notes/r12-sit.md`: each bar met or short, both builds, each with its figures and the machine beside it; the table
  ready for README (round 11 | round 12, medians); what this does not show; your shared-file hunks.
- Your final message: each bar met or short, the table, and what you could not take.
