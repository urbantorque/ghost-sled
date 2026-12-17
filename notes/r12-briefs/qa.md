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

## Since this brief (the main lane, 17 December; DECISIONS 479 to 484)

Your first sitting ended in the blue screens of 15 December (480). Your commits `12a05766` and `9621ebf8` are kept;
your branch has `round-12` merged in, so the candidate is the head your worktree now stands on. Name that commit on
every figure. Figures taken before it are void unless you take them again.

- **The candidate now holds:**
  - `p1`'s pools (481): 406 records on the eight mountains, each with bit 30. Round 11's pools are kept in
    `tests/fixtures/pools-r11`: item 3's "every record without bit 30 replays byte-exact" reads those and the saves'.
  - Pinecrest's run 1: Nessa Lumen opens and answers from 20 s to 40 s (481). Lanternfall's ghosts steer for 575 m.
  - `q4`'s fixes (`notes/r12-q4.md`, 484). These are:
    - Details, or a room over the title, opened by a pointer gives focus to the screen's default when it closes (the
      results' story, or Run Again by keys; the title's Race), so Space races. Opened by a key or the pad, focus goes
      back to its button. Every other sheet gives focus back to its opener.
    - A combo paid while its chip is out of sight says its pay by name when the top frees.
    - One bank, one figure on screen.
    - A gate's row from 3.3 s out, up to about 4.5 s with a dash ready or a flight.
    - On the narrowest phone, the stair of tags in the arches' order.
    - Set pieces said once, and a piece never asked never marked missed.
    - "The crash slowed you" on the first step down whose passes came within 6 s after a save. A screen reader hears
      who or how many with it.
    - Two buffers sent in part.

    Bring the session to them. If you count the race words against the place, use `scripts/r12/m1b-race.mjs` as it
    now stands: `q4` taught it the crash line.
- **One more still:** the title reel's Gablefall shot. Its three riders (Kaito Mori, Juno Vale, femi.glide) are new and
  ride the roofs 97 to 98% of the stretch in the sim (`notes/r12-p1.md` item 7). Say whether the still shows them
  there.
- **The machine (480) replaces the section above where they differ.** You are the only lane running. Before every
  take and every heavy job: free memory 1.5 GB or more (`(Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory`),
  wait while it is under; no other project's Playwright or headless_shell browser (the owner's own Chrome, opened from
  the Start menu, is not one: leave it alone); on mains for any timed take. 10 s between a give and the next take. If
  the machine is unfit for 30 minutes running, do the work that needs no browser, and hand back if none is left.
  After each sitting, read the System log for events 41, 1001 and 6008 and say what you found.
- Never run `playwright-cli close-all`; close your own session. Stop only what you started.
