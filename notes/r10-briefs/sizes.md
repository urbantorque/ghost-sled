You are the `sizes` lane of round 10 of Ghost Sled: milestone 3's D4. **Every screen reads and works at CrazyGames'
sizes, by keys, mouse and touch.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-sizes` on branch
`r10-sizes`, port 4990, cut from `round-10` with every wave A lane merged (DECISIONS 415 to 421). Read
`notes/r10-lanes.md` first (its build-lane rules hold), then DECISIONS 409 to 421. Then `notes/r10-play.md` 4 and 5
(every screen measured at the sizes in milestone 0) and the wave A notes for the screens they rebuilt
(`notes/r10-hud.md`, `r10-first.md`, `r10-deck.md`, `r10-cg.md`). Then the brief
`prompts/round-10-ready-for-crazygames.md` sections 2 ("Clear"), 4 (D4) and 6, and ART.md 1 and 10. The
`.playwright/cg-{907,800,1080,1920}-headless.config.json` configs give the sizes at DPR 1.

## The bar

- **Every screen, at DPR 1, at 907x510, 800x450, 1080x607 and 1920x1080, and at ours (1280x720 and the 390x844 phone):**
  the title, the results and Details, the rooms and books, the garage, pause, settings, photo mode, the reel, the ad
  offer and its notices.
  - Nothing is cut off, overlaps, or leaves its box.
  - No type under 12 px.
  - No touch target under 44 px where touch is on (800x450 and 1080x607 with touch, the phone).
- **Nothing relies on Escape.** The cg lane's key table says Backspace closes every surface. Check it at each size.
- **Known faults to start from:**
  - The play bars flag the title, the Daily room, and the garage and settings tabs under 44 px.
  - On the phone, the results' bottom row sits about 13 px from the screen's edge, near the iPhone home indicator
    (use the safe-area insets).
  - The results row reflows when the ad offer's label changes, and the 2x2 button grid does not line up.
  - Lesson labels overlap on touch, per the hud lane's new-player critic. Check it with the first lane's thumb rings.
  - The hud lane's last fixes were never re-measured: the fold, the hush, "behind you". Shoot them at every size.

## Prove it

- `scripts/playtest/r10-play.sh` and `r10-play-bars.mjs` at every size, plus a capture of every screen at every size,
  at fresh, mid-5 and mid-50 saves. Look at every frame yourself.
- Round 9's screen bars hold (`tests/r9screens.test.ts`, `scripts/playtest/r9-screenbars.ts`).
- A fresh critic (opus, extra effort) reads the screens at 800x450 touch and 907x510 as a new CrazyGames player. Fix the
  worst first.
- The web-design-guidelines skill over every file you change.

**Not yours:** the words (the deck2 lane's; if a line does not fit, tell it, don't rewrite it), what a screen shows
or when (the merged lanes' rules), anything under `src/sim` or `src/bot`.

## Deliver

Commits on `r10-sizes`, and `notes/r10-sizes.md`. It holds:
- each screen at each size, before and after, as a table of faults;
- the critic's reading;
- every hunk in a shared file.

Then your final message.
