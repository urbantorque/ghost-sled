You are the `clear5` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job: **the new-player critic at 8 of 10, now that the HUD's words are no longer its
worst.** clear4 taught the lantern's loop in order, and its critics moved that from their worst to their best. Their
worst items are now:
- set pieces that ask for what the screen does not show;
- a sled that leaves the course with no word;
- a race card that contradicts the race;
- the crash lens.

That is your list.

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-clear5` on branch
`r11-clear5`, cut from `round-11` with clear4 merged (the main lane names the commit when it starts you).

Read first:
- `notes/r11-lanes.md`, all of it. Its machine rules are hard limits:
  - one browser on the machine, through the slot, shared with the smooth4 lane, so batch;
  - no heavy job while any browser is open;
  - CRLF, so edit with the Edit tool or node, never `sed -i`;
  - the commit trailer;
  - output under `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/clear5/`;
  - your port is 4913.
- DECISIONS 439 to 441.
- `notes/r11-clear4.md`, all of it. Sections 3, 5, 6 and 7 are your list. Its capture, board, lens probe, critic,
  sheet and blind-pair method (`scripts/playtest/r11-clear4-*`, `shots/r11/clear4/`) are yours to reuse.
- `notes/r11-clear3.md` sections 3 and 6, `notes/r11-sheet.md`, and ART.md 10.

## What you own

- clear4's files: the deck's words, `results.ts`, `beatsui.ts`, `hud.ts` (not `show()`'s first lines),
  `notices.ts` and its CSS, `hints.ts`, `teach.ts`, `charmcopy.ts`, `fx.ts`'s callout line, and `archtags.ts`.
- Now also:
  - the set pieces' cards and asks: their words, when they go up, and what the lens frames while they ask
    (`director.ts`'s set-piece lines, `camera.ts`'s shots and crash lens);
  - the riders' tags.
- Shared, your own lines only, each hunk listed: `director.ts`, `race.ts`, `beats.ts`, `app.ts`, `ui.ts`,
  `contract.ts`, `world.ts`.

The smooth4 lane owns:
- `app.ts`'s `startRun`, its start chain, `keepShots`, the title's idle queue and `ui.showHud`'s call site;
- `photoshoot.ts`;
- `world.ts`'s `frame` at a run's first picture, `beginRun`, warm and prime;
- `later.ts`, the boot, and `landmarks.ts`'s build path.

Stay off those lines.

**The sim is closed:** no ride, record, ghost, charm, mission or set-piece rule changes; no course geometry. Words,
order, timing, what is shown and how the lens frames it may change.

## The items, worst first

1. **The set pieces' asks seen.**
   - "Fly the high rings" with the rings over the rider's head and nothing on how to reach them, failed in 4 s.
   - "Spirit train: ride behind it" with no train in any frame, then "Train ridden: 5.9 s".
   - The race's pillars out of sight until the race is lost.
   - The wide, washed-out shots at the lantern's gold ring.

   Each ask must say what to do in terms the player can act on, and come up when what it names is on screen. Where the
   piece cannot be seen from the chase, the lens may show it, judged in motion. Find each one's cause first: the
   ask's timing, its words, the lens, or the piece's placement (the last is the sim's or the world's; say so).
2. **The sled off the course.** In clear4's third reading (`shots/r11/clear4/first5-keys3/` 064 to 071, and the
   capture under `r3/`):
   - "Guardian Wisp saved you", then the lens turned to face the rider;
   - the sled flew out over the forest off the course;
   - seven "X passed you" lines followed, 1st to 9th, with nothing said.

   Find what happened (a save in the air at an edge, the crash lens on a save, a respawn) from the capture's sim
   state, and reproduce it with a probe. If the sim allows it, say so for round 12. Then say it on screen: a line, or a
   way back shown, once the sled leaves the course, read from the sim's state without changing it. If the lens turned
   on a save, a save keeps the chase.
3. **The race card against the race.**
   - A card that names a rider you are passing ("Beat Juno in 300 m" as you pass her).
   - Reading 3's race won with no card and no "Beat ... in" line ("First to the pillars +1,100" at 11.7 s of run 2).

   Look into the second as a fault (`LIGHT_CARD_MIN_M`, the first gate's hold on a run's start). For the first: the
   card says something true when its rider is beside or behind you ("Stay ahead of Juno"), or the card waits. Do not
   change when a race exists or what it pays (the sim's).
4. **DECISIONS 441's calls on clear4's decisions:**
   - the lantern's card "Lantern lit / Each cell saves you";
   - the boost's done line: the ticked instruction as before, then "Costs one save" after it;
   - the pass missions "Beat a ghost" and "Beat {n} ghosts in one run";
   - a charm's take line holding its full life, a race word it cuts retired;
   - the arches' tags winning over a stage card and a pass line inside 60 m of the gate;
   - `charm.offers` and `charm.offer` retired with the books.
5. **Smaller, as the readings allow:**
   - a ghost's tag on your own rider's hat;
   - run 1's fly-in passing beside the rider at 0.6 to 0.9 s, with the rider off the screen's edge (start it behind
     the rider);
   - the lantern's gold rim dark under Comet's Tail (find whether that is right);
   - the touch sheet's question 10, the lamplit line's rule unsaid.

## The proof

The readings must read your fixes, not a new ride.
- Hold run 2's content fixed across your readings: the same course, seed and pilot, chosen so run 2 meets The First
  Drop, a Spirit Train, a race and a crash with a save. Say how in your notes.
- Reading 0 is the merged tree on that content, as the baseline. It does not count.
- Then fix worst first, and read again.

The bars:
- **The new-player critic:** two fresh critics a reading (opus, extra effort), each given only the captures, ART.md 10
  and clear3's question. The bar is a mean of 8 of 10 or more.
- **The sheet** (`notes/r11-sheet.md`) on touch: two fresh readers, each marked by two fresh markers. The bar is 9 or
  more (it stands at 8.25; keys at 10 must hold).
- **Blind pairs** for each HUD, card, set piece or lens frame you change, against round-11's at the same moment: the
  old frame picked in at most 1 of 3. Lens changes are judged in motion as well: a short frame sequence per side.

Stop when the bars are met or after three readings past the baseline, whichever is first. If a bar stays short, say
what stands in the way and whose system it is.

## Deliver

- Commits on `r11-clear5`, green at each: tsc, the decknames and plain tests, and the tests you touched. Run the full
  suite in the heavy slot, with no browser open, before your last commit.
- `notes/r11-clear5.md` with:
  - each fault, its cause and its fix;
  - each hunk in a shared file;
  - the critics' scores with their frames;
  - ART.md 10 text for the main lane;
  - what is still short.
- Stop your server and close your browser at the end.
- Your final message:
  - the critic's mean against 8;
  - the touch sheet;
  - the blind pairs;
  - what the main lane must decide, each with your recommendation.
