# Round 10, the sizes lane (milestone 3's D4): every screen at CrazyGames' sizes

Status: started. The before captures are running. This file grows as the work lands.

The job (`notes/r10-briefs/sizes.md`): every screen reads and works at DPR 1 at 907x510, 800x450, 1080x607 and
1920x1080, and at ours (1280x720 and the 390x844 phone), by keys, mouse and touch. Nothing cut off, overlapping or out
of its box; no type under 12 px; no touch target under 44 px where touch is on; nothing relies on Escape.

## How it is measured

- `scripts/playtest/r10-sizes.js` (new, this lane's): every screen on a save fixture, each audited as the play lane's
  `r10-play.js` audits one (its words, type under 12 px, words cut or clipped, words overlapping, the controls and their
  boxes, the primary in view), with three checks added: words that leave their box (a pill, a button, a card), two
  controls that cross, and how near each control stands to the screen's edges. Backspace is pressed on every surface.
  Its report has the play lane's shape, so `r10-play-bars.mjs` reads it too.
- `scripts/playtest/r10-sizes.sh`: one hold of the browser slot for many sizes, one browser at a time.
- `scripts/playtest/r10-sizes-table.mjs`: the faults as a table a size, a row a screen.
- Frames and raw JSON in the main checkout's `shots/r10/sizes/` (`before/`, `after/`).
