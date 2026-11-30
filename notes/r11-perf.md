# Round 11: the perf0 lane (milestone 0, P0: where the frames go, everywhere)

Written as I go. Other lanes and the main lane may read it at any time. The summary for the stop is at the end.

## Builds, method and the machine

- **The build.** `dist/r11-perf0`: `npx vite build --outDir dist/r11-perf0 --emptyOutDir --sourcemap hidden` at
  `round-11` 9936d40 (this branch changes nothing under `src/`). Hidden maps add `.map` files and no
  `sourceMappingURL` line, so the JavaScript is the release's (round 10's perf lane checked this byte for byte). Served
  by `vite preview` on 4920. Every figure here is from this build unless it says otherwise.
- **The probe.** `scripts/playtest/r11-matrix.js` (run by `r11-matrix.sh`, a jobs file per browser): one scenario of
  the matrix in a page of its own, the sibling of round 10's `r10-smooth.js` with the same ledger (every frame's
  interval; for a frame over 33 ms the shader compile, link and the waits on them, and the uploads inside it; the Long
  Animation Frames over 50 ms with their scripts). New in it, each frame: **the GPU's time for the whole frame** (a
  `EXT_disjoint_timer_query_webgl2` query around `App.frame`; the game makes none of its own), the frame callback's own
  time, the workers alive, the sled's metre and the scaler's scale. Workers are logged (made, ended, messages).
- **Switches are the probe's, not the game's.** The probe can hold the bot pools' and the Trial's worker jobs
  (`holdWorkers`), hold the resolution scaler at 1 (`holdScaler`: its `frame()` made a no-op from the page), and time any
  App method by its path (`timers`). Modes are reached with round 10's `?debug` switches (`m`, `mood`, `event`,
  `legend`, `mirror`, `night&legs`, `tier`) and the App's own methods from the page (`ride`, `selectMountain`,
  `openPhoto`, `watchReel`, `openGarage`). No game file changed for any of it.
- **Saves.** The dev fixtures do not load in a release build, so a probe writes the save into localStorage first:
  `mid-50`, `mid-100` and `novice-100` moved to today (`devsave.ts fixtureSaveJson`, as round 10's `r10-fixture.ts`),
  in `shots/r11/perf0/fixtures/`. A scenario with no save starts from a cleared origin (a new player).
- **The machine** (Core Ultra 5 226V, 4 P-cores and 4 LP E-cores, Arc 130V, 16 GB). On battery for the whole lane
  (BatteryStatus 1, 95 to 100%): I cannot plug it in. Shared with three other lanes, another agent's work in two other
  projects, and at times another project's Playwright end-to-end suite (`headless_shell` at 40 to 63% of the whole CPU,
  23:00 to 23:12). `shots/r11/perf0/loadlog.ps1` logs the load every few seconds (total CPU, the CPU's clock share,
  the GPU's 3D engines by process, the battery, the busiest processes) to `load.log`, and `r11-gap.mjs` puts each
  probe's average beside its figures. **Frame rates here are indicative.** Causes, counts and sizes are settled.
- Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf0/`.

## 6c. The snow spray at 144 and 165 Hz (from the code, `shots/r11/perf0/spray/`)

`world.ts` adds `sprayAmt * dt * 60 * 1.6` to an accumulator each frame and, once it reaches 1, emits one spray of
`min(2, acc)` and empties it; `particles.ts spray()` makes grains, puffs, plume and mist in proportion to that amount,
and each grain's speed and size grow with it. `spray.cjs` runs the same arithmetic at each rate (particles a second
before the tier's budget):

| riding | sprayAmt | 60 Hz | 144 Hz | 165 Hz | 144 against 60 |
|---|---|---|---|---|---|
| a light carve, 20 m/s | 0.4 | 305 a second, amount 1.28 a spray | 305, amount 1.07 | 305, amount 1.16 | the same |
| a drift, 26 m/s | 1.0 | 996, amount 1.6 | 996, amount 1.33 | 996, amount 1.16 | the same |
| a hard carve at speed, 36 m/s | 1.31 | 1,496 (capped at 2) | 1,568 | 1,568 | 1.05x |
| a drift at speed, 40 m/s | 1.4 | 1,608 (capped) | 1,801 | 1,801 | 1.12x |
| Honey Plume, a drift at 36 m/s | 2.0 | 1,496 (capped) | 2,394 | 2,394 | **1.60x** |

- **Two faults, not one.** Where a 60 Hz frame's share passes 2 (a hard carve or drift above about 30 m/s, and the
  Honey Plume trail nearly always), the cap throws the rest away at 60 Hz and not at 144, so a fast screen throws 5 to
  12% more spray, and 60% more with the Honey Plume. And at every speed each spray's amount is smaller at higher rates
  (1.6 at 60 Hz, 1.33 at 144, 1.16 at 165 in a drift), so each grain is slower and smaller: the plume looks thinner
  and lower on a fast screen even where the count matches.
- **The fix (P4):** emit by the second with a fixed amount a spray (accumulate grains, not amount; cap the rate a
  second, not the frame), so the count and each grain are the same at any rate. A test can hold it: the same
  particles a second and the same mean amount at 60, 144 and 165 Hz.
