# Round 10: the smooth2 lane (a first visit rides within 10 s on a cold program cache)

Written as I go; other lanes may read it at any time. The bar is DECISIONS 417 (`notes/r10-briefs/smooth2.md`).

## Builds and method

- The base: `round-10` at 98c3b52 (the load and smooth lanes merged), built as `dist/r10-smooth2-base`, served by
  `vite preview` on 4911. This lane's release on 4910.
- **A cold program cache:** a fresh headless Chrome for every visit (`cold.sh`): playwright's in-memory profile, so
  no program cache from an earlier visit, and `--disable-gpu-shader-disk-cache` (`.playwright/cold-headless.config.json`),
  so none on disk either. What stays warm is the GPU driver's own cache of the second stage (the Intel driver's from
  D3D bytecode to the GPU's code): Windows keeps it, and clearing it would touch every program on the machine. The D3D
  compiler's stage, the one that costs, is never cached outside the browser.
- **A warm visit:** the same browser loads the page once and the second load is timed.
- The laptop was shared with four wave A lanes and other projects' jobs, and on battery at the start (BatteryStatus 1).
  Compile times offline are CPU time on one pinned P-core (`fxc.ps1`); in the browser they are wall time and only
  indicative.
- Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/smooth2/`.

## Tools (new, under `scripts/playtest/smooth/`)

- `cold-probe.js` and `cold.sh`: first visits on builds side by side, interleaved, each in a fresh browser. From
  navigation: the first frame, the world's compile done, the canvas in, Ride in the page, the click, the run's first
  frame; every frame over 100 ms to the run's 10th second; or, with a save, each switch's veil.
- `lab.sh`: the compile lab (`lab-time.js`) in its own browser. `lab-time.js` gained `together` (copies linked at once:
  is the GPU process one queue?).
- `warn-probe.js`: every `deleteProgram` with whether its program had finished linking, lined up with the console's
  "Program object expected" warnings, through tier changes and runs; `defer` tries the fix in the page.
- `hlsl-funcs.mjs`: a translated shader's functions by size and calls, and by size once inlined.
- `progs.sh`: every program a build's title makes, as ANGLE translated it, for builds side by side, each pixel shader
  then timed by the D3D compiler outside the browser.

## 1. The leads, tried

### 1a. `#pragma optimize(off)` does not reach the D3D compiler

- **From ANGLE's source:** the translator reads the pragma into `TPragma.optimize`, and nothing reads it after that.
  ANGLE's D3D11 back end (`Renderer11::compileToExecutable`) always asks for optimisation level 2. Its only other flag
  from the shader is IEEE strictness. `skipOptimization` is set for D3D9's discard rewriting only, and D3D11 never
  reads it. Its fallbacks ("skip validation", then "skip optimization") are tried only when a compile fails.
- So no GLSL text can turn the optimiser off on D3D11. The browser lab's timing of the plain snow with and without the
  pragma is below.

### 1b. What the D3D compiler spends its time on (offline, STREET's snow, CPU s on one P-core)

- Branch and loop hints change nothing. `[branch]` on all 144 ifs: 8.5 s against 9.0 s; `[loop]` on its 8 loops:
  8.9 s (the bytecode the same size: the loops were never unrolled); both 10.1 s.
- **Instructions do.** Inlined, the shader's main is 2.5 times its text (`hlsl-funcs.mjs`: 239 K characters from 95
  K). Value noise alone is 30% of that: 43 calls, each four `hash13`s, each inlined. With the four corners' hashes
  done side by side on a vec4 (the same steps on each lane), the bytecode fell from 205 to 165 KB and the compile to
  7.6 s, from 9.0 and 10.4 s in two runs as it was. With the snow's fine work also compiled out (uSnowFx a constant 0,
  as Low's is): 4.7 s, and 5.9 s without the noise change.
- **So the noises are written that way now** (exact up to a rounding: the same steps on each lane, the dot product as
  multiply-adds): the snow's value noise and its gradient twin (`hash13x4`), the paired hashes of the ice's plates,
  the grain, the bubbles and the glints (`hash13z2`), the mist's noise (every lit material's fog), the sky's gradient
  noises (`hash2x4`, eight hashes each), the midground's and the avalanche powder's value noise.

### 1c. The cold load compiled the two longest shaders twice

`progs.sh` read every program the base's title makes (101, on Medium, a fresh browser) and `progs-dupes.mjs` grouped
those whose text differs only in three's defines. Three of the groups are compiles nothing needed:

- **The snow, twice (the stand-in).** My own stand-in from the smooth lane (`terrain.prepare`, a mesh that holds the
  course's snow material so the warm compiles it before a chunk exists) had an empty geometry. Without a normal
  attribute three leaves out `HAS_NORMAL`, so its program was not the chunks'. The snow, the longest compile of all,
  was compiled once for the stand-in, which never draws, and again for the first chunk. A switch to the Old Run or
  Gablefall paid the same twice for TRACK and STREET. **Fix:** the stand-in's geometry has a position and a normal.
- **The sky and the panorama, twice (the lake's bake).** The bake draws the sky's root by itself, with no light
  casting a shadow, so three wrote the sky's programs for it without `USE_SHADOWMAP` and `SHADOWMAP_TYPE_PCF`. The
  scene pass has both. The sky reads neither, but the text differs, so the dome (2.6 s offline), the panorama (1.5 s)
  and two small ones were compiled a second time. **Fix:** a twin of the sun under the sky's root, on a layer only the
  bake's lens sees (`lakemirror.ts`), casting a shadow that is never drawn (the bake turns the shadow map's updates
  off, as the reconstruction's passes do). The bake's programs are then the scene's own text, and the warm asks for
  them once the scene's are done, so the browser's program cache answers them.
- **Six toon programs from shapes not made yet.** Objects whose geometry is filled later (no positions at the warm)
  were compiled without `HAS_NORMAL` too, then again once filled; none of the six had a user. **Fix:** the warm sets
  such an object's material aside for the compile call (three's compile walks every mesh, hidden or not), and
  `holdUnready` holds it (it draws nothing) until it has a shape. A shape filled in place now counts as new there.

## 2. "glGetProgramiv: Program object expected"

- **The cause, measured** (`warn-probe.js` on the base's release: three tier changes on the title, then three runs).
  Every `deleteProgram` was noted with whether its program's parallel link had finished. 3 of the 90 deletes came
  while the link was still running, and they alone made the 24 warnings (eight each, at 31 s, 59 s and 59 s: a tier
  change and two runs' props rebuilds). The page never asked about a deleted program; the browser finished the link
  on a program that was gone.
- **The fix, tried in the page first:** the same probe holding those three deletes until their links were done: no
  warning (`shots/r10/smooth2/warn/base-defer.json`).
- **Built:** `src/render/gldeletes.ts` wraps the renderer's context's `deleteProgram` so a program still linking is
  deleted once its link is done; `world.frame` deletes those each frame. A context without the extension is left alone.
