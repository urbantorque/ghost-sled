You are the `load3` lane of round 10 of Ghost Sled: the load lanes' last step. **The script fetched before the title
is 2.5 MB or less, and nothing a player sees or feels gets worse.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-load3` on branch
`r10-load3`, port 4925, cut from `round-10` with every lane but deck3 merged (DECISIONS 415 to 427). Read
`notes/r10-lanes.md` first (its build-lane rules hold), then DECISIONS 413, 415 and 424 to 427, then `notes/r10-load.md`
and `notes/r10-load2.md` whole: their tools (`scripts/playtest/r10-load2.sh`, `r10-seams.mjs`, `r10-click.js`), their
chunk tables and their section on what is left.

## The bar (DECISIONS 413)

- The JavaScript fetched before the title, the entry and its modulepreloads, is 2.5 MB minified or less (2,441.4 KiB).
  It is 2,553.4 KiB at your cut; measure again first.
- A click on Ride starts the run within 0.25 s at 1x and 1 s at 4x; Ride works within 2 s of load at 4x on a warm
  program cache. Report your part apart from the compile's, as load2 did.
- The first frame is no slower than `round-10` at your cut. Load2 saw 1,028 to 1,058 ms at 4x against the base's 864
  and 890 in a quiet sitting: settle that first. If it holds, try keeping the three new shared chunks (dom, sleds,
  motion) inside the main chunk.
- No new long frame: the run's first 10 s have no more frames over 100 ms than the base, and a switch's veil stands no
  longer.

## Yours (load2's section on what is left)

- **The run-only render pieces, about 55 KiB:** the chaos visuals, the landing aid and the spirit effects, through
  `world.loadRunWorlds` as the load lane's set pieces come. Each must be in, and compiled under the world's warm, before
  the run that draws it starts: a piece that first compiles mid-run is a hitch.
- **`palette.ts` per mountain, about 60 KiB with its per-biome code:** the App fetches the chosen mountain's tables, a
  small chunk, before it builds the World (the World is built in the App's constructor and reads them; the other hour's
  `start` reads its `JOURNEY` stops). A switch fetches the next mountain's tables under its veil.
- The deck's words that game modules read at load are the deck lanes' (deck3 is running): leave them.

**Not yours:**
- the words (deck3);
- layout;
- what a screen shows or when;
- the shaders and the warm's logic, beyond waiting on your pieces;
- anything under `src/sim`, `src/bot` or `src/data/ghosts`.
Keep your hunks in `app.ts`, `ui.ts`, `world.ts` and `vite.config.ts` to imports, seams, call sites and the boot's
order, and list every one.

## Prove it

- The chunk table before and after, each seam's saving and cost.
- The bars interleaved against `round-10` at your cut, a fresh browser each, warmed first, with the machine's load
  beside each figure.
- A smoke of the release build: a first visit, then a mid-50 save switched to each of the eight mountains and ridden,
  with no console line.
- Stills at an equal page time on all eight, yours against the base. Pixels should be the same, since no value moves;
  any difference goes to a fresh critic (opus, extra effort) as blind pairs.

## The slot

The browser slot is shared with the deck3 lane and the main lane. One browser at a time, with `browser-slot.sh take`
and `give`. Never two browsers of your own. Stop a capture's children when you stop it. Hold the slot only while a
browser is open. If you poll for it, use half a second, and never take it out of turn from a lane that has said it is
waiting.

## Deliver

Commits on `r10-load3`, and `notes/r10-load3.md` with the above and every hunk in a shared file. Run the full suite
green in the heavy slot. Then your final message.
