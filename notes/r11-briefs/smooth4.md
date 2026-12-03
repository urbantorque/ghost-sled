You are the `smooth4` lane of round 11 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is what smooth3 found and left: **no frame a player can feel on the results, at
Ride's click, at a first press, or at a run's first picture.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r11-smooth4` on branch
`r11-smooth4`, cut from `round-11` with smooth3 merged (the main lane names the commit when it starts you).

Read first:
- `notes/r11-lanes.md`, all of it. Its machine rules are hard limits:
  - one browser on the machine, through the slot, shared with the clear4 lane, so batch;
  - no heavy job while any browser is open;
  - CRLF, so edit with the Edit tool or node, never `sed -i`;
  - the commit trailer;
  - output under `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/smooth4/`;
  - your port is 4923.
- DECISIONS 438 to 440.
- `notes/r11-smooth3.md`, all of it. Sections 2, 4 and 7 and "What the main lane must decide" are your list. Its
  probes (`scripts/playtest/r11-smooth3-*`, and perf2's `r11-perf2-*` and `r11-matrix.js`) are yours to reuse.
- `notes/r11-perf2.md` sections 1b and 6.
- The memory notes the lanes' file cites.

## What you own

- `app.ts`'s `startRun`, its start chain, `keepShots` and the title's idle queue. These are your own lines; list each
  hunk.
- `src/game/photoshoot.ts`'s encoding.
- `world.ts`'s `frame` at a run's first picture, `beginRun`, warm and prime.
- `src/game/later.ts`.
- The boot.
- `src/render/landmarks.ts`'s build path, and a set piece's build seed.

The clear4 lane owns:
- the words, the HUD's contents (`hud.ts`), the results' contents and the teaching;
- the camera's opening shot.

Stay off those lines. Where you move when the HUD is shown (`ui.showHud`'s call site), its contents stay clear4's.
**The sim is closed.** A visual change for speed is measured both ways: the time it saves, and a blind pair.

## The items, worst first

1. **The results' long frames.** On every tier, idle callbacks and frames of 67 to 350 ms come up on the results.
   That is the album's sticker being encoded there (`keepShots`, `photoshoot.ts encodeThumb`). Encode off the main
   thread (`OffscreenCanvas.convertToBlob` in a worker, or a transfer of the frame's pixels). Or, where that cannot
   be, encode after the results' timeline, a slice at a time. The album's stickers must stay as they are.
2. **The click's frame** is 45 to 62 ms: High, Ultra and Medium at three vsyncs, Low at four. Most of what is left is
   the HUD's `show` (about 10 ms), `setGhostField` (9 to 12 ms) and `beginRun`'s `updateChunks` (8 to 11 ms).
   - Show the HUD on the first picture's frame: move `ui.showHud` from the click to the run's first `frameRun`. It
     then comes up already written, so it no longer fades in over 2 to 7 frames still holding the last run's place
     and clock (smooth3's decision 9).
   - Move `setGhostField` into the bodies' chain frame.
   - The bar: the click's frame at two vsyncs or under on every tier, and the HUD's first shown frame holding the new
     run.
3. **A press in the title's first seconds** opens the audio device in its gesture: 136 to 380 ms in one browser call.
   The title's idle queue reaches `audio.prepare` sixth, past 4 s.
   - Measure where the device opening would land at the head of the queue, or behind the boot screen before the title
     shows. A 310 ms task on the title's first idle moment is a held frame too, if anything on the title is moving.
   - Take the placement that no player can feel, and keep the first press's sound.
4. **Sakura's pagoda** is not the same piece when made twice: it reads the shared random stream without reseeding.
   Reseed its build so it is the same to the bit, and add it to `tests/setpiecesteps.test.ts`.
5. **The run's first picture,** if items 1 to 4 leave time. It runs 50 to 83 ms warm and 100 to 133 ms cold, on every
   tier and both builds. The cost is three.js's first draw of the run's own geometry (300-odd buffers sent) and the
   lake's mirror, not compiles (a precompile was tried and held the picture longer).
   - Split the first picture's `world.frame` in two: its updates (the camera placed, the field and the set pieces
     shown) on a frame that draws nothing, then the scene drawn out of sight into the scene pass's target on the next.
     The first picture shown is then an ordinary frame.
   - Stop and write it up if it needs more than a day's work or changes the look.

## The proof

Run on the release build (`vite build` in the heavy slot, then `vite preview`), with smooth3's and perf2's probes.

- For each item, its frames before and after, cold and warm. Cover High, Ultra, Medium and Low, and the phone config.
- **The bar:** no frame over 50 ms on the results, at Ride's click, at a press, or at a run's start, on any tier at 1x.
  The matrix's cells must hold.
- Frame rates from a lane are indicative only (the quiet sitting's count). The causes and the frames' contents are
  yours to settle.
- The console must be clean on a cold start in every capture. A first visit's console must have nothing touching the
  page before the press.

## Deliver

- Commits on `r11-smooth4`, green at each: tsc and the tests you touched. Run the full suite in the heavy slot, with no
  browser open, before your last commit.
- `notes/r11-smooth4.md`, with:
  - each item's before and after;
  - each hunk in a shared file, or in a file another lane owns;
  - the blind pairs, if any;
  - what is still short.
- Stop your server and close your browser at the end.
- Your final message: each item against its bar, and what the main lane must decide (each with your recommendation).
