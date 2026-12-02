You are the `perf2` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is wave B's smoothness: **every mode, tier and leg on the merged tree (with the
lamplit line, the lantern's motes, the set pieces' new things and the stages' dressing) holds its frame, starts
without a hitch and stays lean; close what smooth1 left short.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-perf2` on branch
`r11-perf2`, cut from `round-11`. Read `notes/r11-lanes.md` first (all of it: the machine's section and wave B's lines
above all; one browser on the machine through the slot, shared by three lanes, so batch; the heavy slot for builds,
suites and long probes; CRLF, so edit with the Edit tool or node, never `sed -i`; the trailer; output under
`C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf2/`; your port 4921). Then DECISIONS 435 (the targets) and
436, `notes/r11-perf.md` (perf0's measures and method), `notes/r11-smooth1.md` (all; "Still short" and section 5 are
your starting list; its probes under `scripts/playtest/` are yours to reuse), and the memory notes the lanes' file
cites (headless GPU captures, Low's loss can be page work, probe hygiene, the fresh browser's load stall).

## What you own

`src/render/quality.ts`, the post stack and the renderer's targets, `world.ts`'s warm, prime and `beginRun`,
`src/game/later.ts`, the boot's compile order in `app.ts` (your own lines), the snow, and hot paths anywhere for
allocation or frame cost (in a file first2 or course2 owns, a small hunk, listed). The sim is closed (436). A visual
change for speed is measured both ways: the time it saves and a blind pair.

## The items

1. **The every-mode matrix on the merged tree:** each mode (the five, the newer three, Daily, Trial, Long Night's
   legs, Run Again, a switch) on each tier, desk and phone, indicative frame times and the worst frames with what
   they were spent on. The new costs measured: a run with a lamplit line in view, a lantern filling with motes, a set
   piece's win with its new things, a stage line's dressing, on Low above all.
2. **A run's allocation under 4 MB a second** (435; 23.5 at perf0, the controllers' sorts gone at smooth1) and the heap
   flat over ten runs (0.27 MB a run at perf0): find what allocates per frame and stop it.
3. **Ride at 4x within 2 s** (436): the run's pieces compiled after the title is up, out of sight, as a switch does.
4. **The scaler's step without a long frame:** a step on High costs 32 to 65 ms (the canvas's resize). Step the post
   stack's own target instead and blit, or whatever measures best.
5. **Medium floored at 0.85** (436).
6. **Ultra's first picture** without a 200 ms frame, and **a cold first visit's run start** without a 117 ms one.
7. **The targets** (435): every run's first frame counts in "no hitches" everywhere; a first run's first 10 s at 58
   fps or more and 59.5 after on High; a GPU budget of 14 ms on the picked tier; a Low pass judged valid by its thread
   time; no frame over 100 ms of the game's own in any mode.

Your frame rates are indicative (three lanes share the machine); cause-finding is yours to settle. The main lane's
quiet sitting gives the figures that count.

## Deliver

Commits on `r11-perf2` (green at each; the full suite in the heavy slot before your last); `notes/r11-perf2.md` with
the matrix, each fix with its before and after, the allocation and heap figures, each hunk in a shared or another
lane's file, the blind pairs for any look changed, and what is still short. Stop your server and close your browser
at the end. Your final message: the matrix's worst cells, the allocation and heap against target, Ride at 4x, the
scaler step, and what the main lane must decide (each with your recommendation).
