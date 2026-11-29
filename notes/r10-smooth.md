# Round 10: the smooth lane (milestone 1, P1 and P4, and P3's auto tier)

Written as I go; other lanes may read it at any time. The bars before and after are at the end.

## Builds and method

- Dev server on 4910 from this worktree for cause-finding (`?debug&platform=mock`). Release builds for the bars, run
  beside the round's base (`round-10` at e1197c7), interleaved.
- The machine was shared with five other lanes and other projects' browsers and node jobs: CPU load 50 to 70% while
  I measured. Compile times below are indicative; which part of a shader costs and by how much against its siblings
  is settled.
- Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/smooth/`.

## Tools (new, under `scripts/playtest/smooth/`)

- `lab-extract.js` (run-code, dev server): the terrain's snow program plain, with TRACK and with STREET as three builds
  them against the title's scene, each one's GLSL (and ANGLE's HLSL, with `.playwright/smooth-lab.config.json`, which
  adds `--enable-privileged-webgl-extensions`) read back; `lab-split.mjs` writes them out.
- `lab-time.js` (run-code): the compile lab. On a blank page of the origin, a WebGL2 context of its own compiles and
  links a program from those files (or an edit of them), polled through KHR_parallel_shader_compile so a long one is
  given up rather than holding the page. Each job gets a nonce define, so no program cache answers it.
- `probe-objects.js` (run-code, dev server): which geometries a run leaves behind (named by where they were made) and
  which programs the run makes after the title.

## 1. The terrain shader

### What costs

- **The snow program is slow to compile in every variant, not only TRACK and STREET.** The plain, TRACK and STREET
  fragment shaders are the same 145 KB of GLSL apart from one define (`diff` of the sources three hands WebGL: one
  line). In the lab the plain one took 15.9 s to link on this GPU (ANGLE over D3D11, the machine loaded); in the game
  TRACK took 12.4 s and STREET 6.4 s the first time, 20 to 24 ms the second (the session's program cache).
- **That is the "fresh browser load stall".** The memory note says a new headless Chrome's first one or two loads wait
  9 to 13 s on any build. On the dev server a fresh browser's first load drew its first frame 26.5 s after navigation,
  the second 8.4 s (`scratchpad boot.js`): the first frame waits on the plain snow program, and the session's GPU cache
  answers it after that. Every probe since round 8 warmed the origin first, so the snow program was always in the
  cache, and TRACK and STREET (never drawn in a warm-up on Pinecrest) were the only ones seen paying. **A real player's
  first visit (a cold GPU cache: a new browser, a new Chrome or driver) pays it too, on the title's first frame.**
- **It is the D3D compiler's optimiser, spread over the whole shader.** `hlsl-assemble.mjs` makes ANGLE's translated
  pixel shader whole (its three link-time placeholders filled), and `fxc.ps1` times `d3dcompiler_47.dll` (the one ANGLE
  loads) on it with ANGLE's flags (ps_5_0, optimisation level 2), pinned to one P-core and timed in CPU time. STREET's
  pixel shader: 12.7 to 14.5 s of CPU at level 2 (205 KB of bytecode); 2.4 s with the optimiser skipped
  (`D3DCOMPILE_SKIP_OPTIMIZATION`, 346 KB); 12.2 s preferring flow control; 30.5 s avoiding it.
- **No one part owns it.** Cut short at points down its main (`hlsl-cuts.mjs`), the prefixes cost 0.05 s (the
  set-up), 1.4 s (the near snow's detail), 2.8 s (to the ice), 8.7 s (through the ice and its mirror), 11 s (the glints)
  and 13 to 16 s (the rock, the lamps, the lantern, the bands and the fog). Stubbing whole functions
  (`hlsl-stub.mjs`): the ice mirror's march 12.1 s, the ice cracks 10.8 s, against 12.7 to 14.5 s. Making the loops'
  bounds something the compiler cannot see through (so it never tries to unroll them) changed nothing outside the
  noise. The cost grows faster than the shader: any part taken out saves about twice its share.

## 2. Compile before the run (written as built; the figures follow)

- **`world.warm()`** (world.ts) replaces the synchronous `prewarm()`. It compiles every program the scene can draw
  with three's `compileAsync` (KHR_parallel_shader_compile: the page never waits on the driver), into the target the
  scene pass draws into, pass after pass until a pass makes nothing new and the terrain in range is built. While it
  runs the world draws nothing (`warming`): the canvas keeps its last picture, so no frame waits on a compile.
- **Where it runs:** at the boot (the canvas fades in over its first picture), on every course change
  (`setCourse`), and on every tier change (`setQuality`).
- **The course's own snow** (TRACK, STREET) is made when the course is set and held by a mesh that is never drawn
  (`terrain.prepare`), so the warm compiles it before a chunk of it is built. The three new worlds' modules are
  waited for (`world.loading`).
- **The veil holds** until the warm is done (`title.ts travel` waits on `hd.whenWorldReady`, at least its old
  `HOLD_MS`). Ride and Run Again wait for a warm too.
