You are the `load2` lane of round 10 of Ghost Sled: the load lane's last step, from where it stopped. **The script
fetched before the title is 2.5 MB or less.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-load2` on branch
`r10-load2`, port 4920, cut from `round-10` with every wave A lane merged (DECISIONS 415 to 421). Read
`notes/r10-lanes.md` again (its build-lane rules hold), DECISIONS 415 to 421, and your own `notes/r10-load.md`.

## The bar (DECISIONS 413 and 415)

- The JavaScript fetched before the title, the entry and its modulepreloads, is 2.5 MB minified or less. It was 2.65 at
  your merge, and the hud, first, deck and cg lanes have merged since, so measure again first.
- A click on Ride starts the run within 0.25 s at 1x and 1 s at 4x.
- The first frame is no slower than `round-10` at your cut.

## Yours

- **The seam you named:** the run's UI and the results behind `ui.ts` (about 120 KiB). The hud and first lanes have
  merged, so those files are settled. Then `palette.ts` per mountain (about 58 KiB) if it is still needed.
- **What the wave A lanes added to the first script:** the deck files, the ad desk and adui, `reached.ts`, the new HUD.
  Say what each costs, and move what the title does not need.
- **The click the moment Ride appears** (328 ms at your merge, mostly the audio device opening): see whether anything
  more can leave the click.
- **Ride working within 2 s of load at 4x** (2.49 s at your merge): the smooth lane's warm now also holds Ride until the
  world is compiled. The smooth2 lane owns that compile. Report the two apart: your part, and the compile's.

**Not yours:**
- the warm and the shaders (smooth2);
- layout (the sizes lane);
- words (the deck2 lane);
- `app.ts`'s `start()` order around the loading bar: the main lane wires it at smooth2's merge (419).
- Keep your `app.ts`, `ui.ts` and `vite.config.ts` hunks to imports, seams and call sites, and list every one.

## Deliver

Commits on `r10-load2`, and `notes/r10-load2.md` with:
- the chunk table before and after;
- each seam's saving and cost;
- the bars, interleaved against `round-10` at your cut;
- every hunk in a shared file.

Then your final message.
