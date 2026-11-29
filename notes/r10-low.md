# Round 10: the low lane (milestone 1, P3: Low on a cheap device, per system)

Written as I go; other lanes may read it at any time. The bar per mountain, before and after, is near the end.

## The bar (DECISIONS 413)

At Low with the CPU throttled 6x, on all eight mountains: a 30 fps median, and a 95th percentile frame of 50 ms or
less (45 the stretch). Measured with `scripts/playtest/r10-smooth.js` (its `low6x` probe: a very first run, the
safe-line pilot without pops, 45 s, the first 5 s skipped) in a fresh browser per pass, warmed first, this lane's
build interleaved with the round's base.

## Builds and method

- **The base:** `round-10` at d43db23 (every wave A lane merged), built with `npx vite build --outDir
  dist/r10-low-base --emptyOutDir --sourcemap hidden` (hidden maps add `.map` files and nothing else), served by
  `vite preview` on 4981. **This lane:** `dist/r10-low`, the same way, on 4980.
- **The machine** is shared with four other lanes (smooth2, sizes, deck2, load2) and the one browser slot. Every
  figure is indicative and says which build it is from. Battery state is noted with each sitting.
- Raw output: `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/low/`.

## Tools (new, under `scripts/playtest/low/`)

- `lowprof.js` (run-code): systime.js's per-system timing on a very first run with the safe-line pilot, plus the
  frame intervals (median, p95, frames by vsyncs), each long frame's callback with the systems that took its time,
  every draw three makes timed and put down to what it draws (`draws: true`), the scene graph's matrix walk, and the
  callbacks outside the frame (timers, intervals, idle callbacks) by kind.
- `warm.js` (run-code): loads each origin with the probe's own tier and mountain and holds until the world's warm is
  done, so the probe never pays a cold program cache.
- `run.sh`: a jobs file of `name|tool|config` lines, each probe in a fresh browser taken through the slot and given
  back after it.
- `stills.sh`: Low stills of builds side by side at an equal page time (`stills-at.js`, the smooth2 lane's stills.js
  with `at`, copied so this lane's frames do not wait on its merge), one browser for every still.
- `digest.mjs`: the tables below from a sitting's folder, stack positions read back to source files through the
  build's hidden maps.

## The slot

- The other lanes' runners take the slot back the moment they give it (a half-second poll), so `browser-slot.sh
  take`'s 20 s poll did not get it for over 40 minutes. `run.sh` asks every half second through the same protocol (an
  atomic `mkdir` and its owner line) and holds it for four probes at a time (`HOLD`), each still its own fresh browser,
  then gives it back for at least 20 s.
- At 00:31 two playwright browsers were open on the machine at once: a `r10-load` session (the mobile config) with no
  slot held, beside `r10-sizes`, which held it. Not this lane's; for the main lane.
