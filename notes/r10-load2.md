# Round 10: the load2 lane (the first script to 2.5 MB, from where the load lane stopped)

Written as I go. Other lanes may read it at any time. The summary and the final figures are at the end.

## The job

My brief is `notes/r10-briefs/load2.md`. The bars (DECISIONS 413 and 415):

- the JavaScript fetched before the title (the entry and its modulepreloads in index.html) is 2.5 MB minified or less;
- a click on Ride starts the run within 0.25 s at 1x and 1 s at 4x;
- the first frame is no slower than `round-10` at my cut (d43db23).

Mine: the run's UI and the results behind `ui.ts`, then `palette.ts` per mountain if still needed; what wave A added to
the first script, and what of it the title does not need; the click the moment Ride appears; Ride within 2 s of load at
4x, my part and the compile's apart.

## Builds and method

- **The base.** `round-10` at d43db23, built from this worktree before any change, with the module graph and hidden
  maps (the JS is the release's byte for byte; maps add `.map` files only):
  `MODGRAPH_OUT=... npx vite build -c scripts/playtest/r10-bundle.config.mjs --outDir dist/r10-load2-base --emptyOutDir --sourcemap hidden`.
- **This branch** the same way into `dist/r10-load2`. Both served by one `vite preview --outDir dist --port 4920`.
- **The tools.** The load lane's `r10-bundle.mjs` (chunks by module, the dominator tree), `r10-load.js` (the bars, two
  builds interleaved, each round a first visit) and `r10-load-smoke.js`. New:
  - `scripts/playtest/r10-seams.mjs`: what a set of `import()` seams would take out of the first script, before
    building them (cuts named static edges in the module graph and sums what main.ts still reaches; the ghost
    worker's copies of the sim left out, which `r10-bundle.mjs`'s seam table counts twice).
  - `scripts/playtest/r10-click.js`: where a click on Ride goes, in the page (each part timed by wrapping the app's own
    calls once Ride is in), two builds interleaved, each round a first visit.
  - `scripts/playtest/r10-load2.sh`: one job in the browser slot (smoke, click, bars).
- Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/load2/` (`bundle/base.txt` and `bundle/menus.txt`
  are the chunk tables in full).

## What wave A added to the first script

The load lane's last build (`shots/r10/load/bundle/load.json`, 2,585.9 KiB) against `round-10` at my cut (2,634.0 KiB):
48.1 KiB more. By module (KiB minified, the first script only):

| what | KiB | the title needs it? | moved here |
|---|---:|---|---|
| the deck files | +53.0 | garage 17.4, rooms 8.3, books 6.9, title 6.8, details 3.4, hud 2.2, results 1.8, missions 1.5, twelve 1.3, hint 1.0; settings, platform, night, pause and the core 2.5 | hint, settings and pause, with their screens (1.9). The rest are read by game modules the title uses (garage.ts, tracks.ts, paints.ts, sledsounds.ts, trial.ts, contracts.ts, goals.ts, ladder.ts, render/ghosts.ts): words, the deck2 lane's |
| the new HUD (hud.ts, fx.ts, notices.ts, hint.ts) | -24.9 | no | yes, with the run's UI (its words moved to the deck, so it is smaller than before) |
| results.ts, sequence.ts, beatsui.ts | +2.6 | no | yes, with the run's UI |
| the ad desk (ads.ts) and adui.ts | +3.3 | the desk is made with the app; adui only while an ad plays | no: 1.6 KiB, and app.ts calls it to block the UI the moment an ad is asked for |
| the platform (facade, mock, crazygames) | +1.7 | yes | no: crazygames.ts imports the mock as its fallback, so neither half can leave |
| reached.ts | +1.6 | yes (the title names a system when it is reached) | no |
| render (the smooth lane's world.ts, terrain.ts, post.ts, camera.ts; ghosts.ts) | +7.8 | yes | no |
| src/game and the rest of src/ui (quality.ts +1.8, app.ts +1.3, title.ts +1.2; garage.ts and tracks.ts -3.9, their words gone to the deck) | +2.9 | yes | no |
| total | +48.0 | | |

## The chunk table, before and after

(Filled in at the end.)

## The seams, each with its saving and its cost

### 1. The run's UI and the results: 96.3 KiB

- **What.** `src/ui/runui.ts` (new) builds the HUD, the callout line (fx.ts), the lessons (hint.ts), the notices, the
  beat router, the chaos reveal, the touch rings and the results, a chunk of their own with sequence.ts, momentcopy.ts
  and pagebeat.ts. `UI` keeps its whole API, so no caller changed: each run call goes to the run's UI once it is built,
  and does nothing before (the title never shows them).
- **When.** `ui.loadRun()` in the idle queue once the title is up (after the director and the run's worlds). A Ride
  waits for it as it waits for the director (`app.ts ride`).
- **What the title asked of it before it was built** waits for it: the mirror's on or off (the tier), the touch rings,
  the rider's place on screen, the lesson state, the hint, and any toast (a toast on the title before it is built asks
  for it, and shows a moment later).
- **Where it goes.** Each layer goes where it stood in the overlay (two comment anchors in `.gs-ui`): the run's layers
  before the title's, the results after it, the sheets on top. The element order in `.gs-ui` is the base's.
- **The sheets stay in the first stylesheet.** `hint.css`, `meta.css`, `screens.css` and `story.css` are imported by
  `ui.ts` where their modules were, so the built `index-*.css` is the base's byte for byte (same hash, `Bf_CD4Rk`) and
  no rule waits for a chunk.
- **Two small pieces stay in the first script,** moved out of the screens so the game reads them without the screens:
  the results' and the reveal's timelines (`src/ui/timing.ts`, which app.ts's sound cues read; results.ts and reveal.ts
  export them as before) and the occluder rects' writers (`src/ui/rects.ts`, which the title and ui.ts use; hud.ts
  exports them as before).
- **Cost.** A 99 KiB chunk (31 KiB gzip) fetched and built in an idle moment after the first frame. A Ride clicked
  before it is in waits for it (see the click, below).

### 2. The sheets: 37.5 KiB

- **What.** `src/ui/menus.ts` (the pause card, Settings, the books' sheet, the garage's layer and the old sled sheet)
  with settings.ts and garageart.ts, a chunk of its own. The sled portraits' source and cache moved to
  `src/ui/portraits.ts`, so app.ts hands over its renderer and draws them ahead without the sheets; menus.ts exports the
  three calls as before.
- **When.** `ui.loadMenus()` in the idle queue once the title is up, before the run's UI. A Ride waits for it (the pause
  card). The first sheet opened before it is in (Settings, the garage, the Almanac, the album) opens once it is, a
  moment later.
- **Cost.** A 39 KiB chunk (13 KiB gzip).

### What did not move, and why

The first script is 2,500.2 KiB after the two seams; the bar is 2,441.4 KiB (2.5 MB). 58.8 KiB more are needed. I
measured each candidate left (`r10-seams.mjs` on the branch's graph; a module's parts by their source lines through
the build's hidden map) and did none of them, for the reasons below. Each needs the main lane's word.

- **`palette.ts` per mountain (68.0 KiB in all).** By source range, minified: the journeys (`JOURNEY`) 13.7, the other
  hours (`ALT_HOURS`) 14.0, the places (`PLACES`) 8.4, so 36.1 KiB of per-mountain tables; the per-biome code the base
  palette is built from (`biomeBase`, `clearSkies`, `round7`, `visualLift`, `valuePass`) about 25 more; the chaos moods
  5.7. What stands in the way is the boot, not the readers:
  - The World is built in the App's constructor, synchronously, from `getPalette(biome, Mood.None)`, before the first
    frame. With the other hour picked (a save from run 16 that opened it), that call runs the hour's `start`, and every
    `start` reads its mountain's `JOURNEY` stops. So the boot mountain's tables must be in before `new World`.
  - The far shadows (farshadow.ts) bake each stretch's sun from `journeyPalette` along the course, so a World built
    with the tables missing would bake the wrong light and keep it.
  - So a split needs the App to fetch its mountain's tables (one small chunk, about 5 KiB) before it builds the World:
    one more round trip before the first frame, or main.ts reading the save's mountain the way the App does. That is a
    change to app.ts's boot order, which my brief keeps to imports, seams and call sites, and which the main lane is
    wiring at smooth2's merge (419). A switch can wait for the tables under its veil, and a Ride for them as it waits
    for the director, so nothing else is in the way.
- **The run's own render pieces (55.0 KiB):** the chaos events' visuals (`render/chaos.ts`, 13.7), the landing aid
  (`landing.ts`, 13.1), and the spirit effects (`spirit.ts` with `breaks.ts`, `wardfx.ts`, `skygates.ts`, 28.2). None
  draws on the title. They could come in `world.loadRunWorlds` as the load lane's set pieces do, but each is built in
  the World's constructor and has 10 to 40 call sites in world.ts, which is the smooth2 lane's file (and its warm)
  until it merges. Fireworks (9.2) cannot leave: the climax's world imports them.
- **The deck's words read by game modules (about 30 KiB):** `deck/garage.ts` 17.4 (read by game/garage.ts, tracks.ts,
  paints.ts, audio/sledsounds.ts as their tables are built), `deck/rooms.ts` 8.3 (trial.ts, contracts.ts),
  `deck/details.ts` 3.4 (ladder.ts). The deck2 lane is moving the closed data's words into the deck by key now.
- **Smaller ones, not worth their risk alone:** the chaos moods' palettes (5.7, needed at a run's start); adui.ts
  (1.6); the platform's halves (crazygames.ts imports the mock as its fallback); the pool index's repeated figures
  (about 5 of its 27.9 KiB: in 404 of its 405 rows `ticks` is `finishTick` + 480 and the last stage time is
  `finishTick`).
- **The sim (55.8 KiB of the `standing` chunk) and its record codec:** as the load lane found, `save.ts` and the pools
  need `src/sim/replay.ts` at boot, and it imports `Sim`. The sim is closed.

## The bars, before and after

(Filled in as they are measured.)

## Hunks in shared files

- `src/game/app.ts` (imports and call sites only):
  - imports: `RESULTS_TIMING` and `REVEAL_TIMING` from `ui/timing` (were from `ui/results` and `ui/reveal`); the three
    portrait calls from `ui/portraits` (were from `ui/menus`);
  - `start()`: `later(() => this.ui.loadMenus())` and `later(() => this.ui.loadRun())`, after the load lane's director
    and run worlds;
  - `ride()`: the wait also covers `!this.ui.runReady`, and its `Promise.all` asks for `this.ui.loadRun()`.
- `src/ui/ui.ts` (the seam itself):
  - imports: the run's screens and Menus as types; `placed` from dom.ts; `pushRect` from rects.ts; `hint.css`,
    `meta.css`, `screens.css` and `story.css` where their modules were;
  - fields: `run`, `runAsk`, `ctx`, `runAt`, `resultsAt`, `menusAt`, `menus` (now nullable), `menusAsk`, and what is
    asked of the run's UI before it is built (`mirrorOn`, `touchV`, `touchOn`, `riderX`, `riderY`, `lesson`,
    `toasts`); `hud`, `fx`, `notices`, `router`, `revealer`, `hints`, `results` and `touch` are getters over `run`
    (probes still read `__gs.ui.hud` and `__gs.ui.results`);
  - the constructor: the run's screens and Menus are no longer built there; three comment anchors take their places;
    the HUD's, fx's, notices' and hints' hooks moved to `mountRun`;
  - new: `runReady`, `loadRun`, `mountRun`, `loadMenus`, `mountMenus`, `withMenus`;
  - every call into a run screen or the sheets null-safe (`?.`), and the sheets a player opens (`showSettings`,
    `showSleds`, `showGarage`, `showAlmanac`, `showAlbum`) open once the sheets are in.
- Other lanes' files (merged, settled, each hunk a seam): `src/ui/hud.ts` (pushBox and pushRect from rects.ts,
  exported as before), `src/ui/title.ts` (pushRect from rects.ts), `src/ui/results.ts` (RESULTS_TIMING from timing.ts,
  exported as before), `src/ui/reveal.ts` (its timeline's figures from timing.ts, REVEAL_TIMING exported as before),
  `src/ui/menus.ts` (the portraits from portraits.ts, the three calls exported as before), `src/ui/dom.ts` (`placed`,
  new, after `replay`), `src/ui/harness.ts` (the dev harness builds the run's UI before its first scenario).
- New: `src/ui/runui.ts`, `src/ui/timing.ts`, `src/ui/rects.ts`, `src/ui/portraits.ts`, `scripts/playtest/r10-seams.mjs`,
  `scripts/playtest/r10-click.js`, `scripts/playtest/r10-load2.sh`.
- Not touched: `vite.config.ts`, `save.ts`, `spineview.ts`, `contract.ts`, `src/sim`, `src/bot`, `src/data/ghosts`.
