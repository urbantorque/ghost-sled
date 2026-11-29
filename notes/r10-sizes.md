# Round 10, the sizes lane (milestone 3's D4): every screen at CrazyGames' sizes

Status: in progress. The before captures are running; the first fixes are written and not yet seen. This file grows as
the work lands.

The job (`notes/r10-briefs/sizes.md`): every screen reads and works at DPR 1 at 907x510, 800x450, 1080x607 and
1920x1080, and at ours (1280x720 and the 390x844 phone), by keys, mouse and touch. Nothing cut off, overlapping or out
of its box; no type under 12 px; no touch target under 44 px where touch is on; nothing relies on Escape.

## 1. How it is measured

- `scripts/playtest/r10-sizes.js` (new): every screen on a save fixture, each audited as the play lane's `r10-play.js`
  audits one (its words, type under 12 px, words cut or clipped, words overlapping, the controls and their boxes, the
  primary in view), with checks added:
  - words that leave their box (a pill, a button, a card);
  - two controls that cross, a control laid over words not its own, anything laid over the title's logo;
  - how near each control stands to the screen's edges.
  Backspace is pressed on every surface and what was on top before and after is kept. Its report has the play lane's
  shape, so `r10-play-bars.mjs` reads it too. Parts: `screens` (the title, both rooms and every view pushed in them, the
  books and an album page, a mountain's board, the garage and each shelf, settings, a run's HUD, the pause card,
  settings over it, photo mode, the results with the ad offer, Details, the reel, the offer pressed and answered, a
  second results with the ad blocker's line), `notices` (an offer whose ad breaks, its toast, the wait while a midgame
  is asked for) and `moments` (a ride shot when the fold, the hush and "behind you" show). An optional `safe` gives the
  page an iPhone's safe-area insets through Chrome's own override.
- `scripts/playtest/r10-sizes.sh`: one hold of the browser slot for many sizes, one browser at a time.
- `scripts/playtest/r10-sizes-table.mjs`: the faults as a table a size, a row a screen.
- `scripts/playtest/r10-play.js` (the play lane's, unchanged) for the first ride and its results at each size, read by
  `r10-play-bars.mjs`.
- Frames and raw JSON in the main checkout's `shots/r10/sizes/` (`before/`, `after/`).
- **The before** is the round's base for this lane, `round-10` at d43db23, served from a copy of that commit on this
  lane's port (`git archive d43db23` into the lane's scratch folder, `node_modules` a junction to the main checkout's),
  so the lane could edit while the before captures queued for the browser slot.
