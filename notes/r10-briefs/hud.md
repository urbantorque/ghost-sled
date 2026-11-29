You are the `hud` lane of round 10 of Ghost Sled. Your job is milestone 3's D2 and D3 in the run: **the HUD a racer
reads at a glance, and one card system with at most one card at a time.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-hud` on branch
`r10-hud`, port 4950. Read `notes/r10-lanes.md` first (its build-lane rules hold), then DECISIONS 409 to 413, then
`notes/r10-sketch.md` (the HUD and the card system: the design you build), the pages `prototypes/r10/hud/` and
`prototypes/r10/cards/` (serve the worktree, open `/prototypes/r10/index.html`), `notes/r10-play.md` 2 and 3 (every
HUD element and card today, measured at the sizes) and `notes/r10-words.md` 1 to 3 (the word list and voice). Then the
brief `prompts/round-10-ready-for-crazygames.md` sections 2 ("Clear"), 4 (D2, D3, W2's HUD) and 6, and ART.md 1 and 10.
Read `notes/r8-lowperf.md` and DECISIONS 205 and 217: the HUD's DOM work is a large share of a Low frame.

## Yours

- **The always-on HUD** (`src/ui/hud.ts`, its CSS in `style.css` and `phone.css`): place leads, then time, the lantern
  from run 2, and pause. At most four things always on. The score shows under the time for 2 s after a combo pays,
  never always on (DECISIONS 413). The stage line, the distance and the stamps across the middle leave the always-on
  HUD. The finish chip shows in the last 300 m.
- **Transients**: combos show only when worth keeping, in words a player knows ("×3 3,291 points", "Don't fall" on the
  fuse); "at stake", "FLOW" and "SHOWDOWN" go as words, as the word list says. Every transient is gone within 2 s.
- **One card slot, one callout line** (D3): set pieces, rewards, notices and toasts in one size scale, one icon set and
  one motion, a priority order, at most one card at a time in a run; a stale card drops after 3 s; missions and
  rewards wait for the results. The lantern meter is explained by its first use (run 2; the first lane teaches the
  boost, you draw the meter and its card).
- **Layouts**: 1280x720, 907x510, 800x450 landscape with touch (the touch controls drawn), 1080x607 touch, 1920x1080, and
  the 390x844 portrait phone. Type 12 px or more at DPR 1; touch targets 44 px or more.
- **The view ahead**: the camera stops stepping in on carves, and the flow trail stays under the rider's shoulder line,
  so the course ahead is never hidden (`src/render/camera.ts`, `trails.ts`, `spiritflow.ts`). The trail ribbons' ease
  becomes per second (the 144 Hz fix is yours in these files). A blind pair for the look.
- **Canvas words**: riders' name tags and the edge chip (`src/render/labels.ts`, `ghosts.ts`) take their words from
  the deck.
- **Cheaper DOM**: the new HUD writes the DOM as little as it can (a shared beat for running figures, transforms over
  layout, no text changing every frame). Measure the page's style and layout time at Low 6x before and after with
  `scripts/playtest/systime.js`.
- **Your deck file:** `src/ui/deck/hud.ts` (the HUD, callouts, in-run cards and notices). The set pieces' names and
  asks come from the closed data today: keep reading them for now (the deck lane maps the closed data by key in wave
  B), but every word of your own goes in your deck file.

Not yours: the teaching prompts (the first lane draws lessons; leave a lane for them, as the sketch says), the results,
other screens, render beyond the camera, trails and labels, anything under `src/sim` or `src/bot`.

## Prove it

Shoot first rides and a mid-50 ride at every size with `scripts/playtest/r10-play.sh` and run `r10-play-bars.mjs`: at
most four always on, position and time first, every transient gone within 2 s, at most one card at a time. Blind pairs
of today's HUD against yours (fresh critics, opus, extra effort, `blind-pairs.mjs`), and a critic reading your frames as
a new player. Round 9's screen bars and tests hold.

## Deliver

Commits on `r10-hud`; `notes/r10-hud.md` (the rules as built, the bars before and after, the critics, the Low DOM
figures, every hunk in a shared file, the text ART.md 10 needs); your final message.
