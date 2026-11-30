// Round 10, the low lane: the builds a Low run makes inside its frames, timed at 1x in node on real course data (no
// GPU: geometry and instance arrays only, which is the CPU's share). Each figure is the least of several runs, as
// far-bench.ts takes them (a shared machine deschedules the thread; the least run is the work itself).
//   npx tsx scripts/playtest/low/build-bench.ts 0,6,7
import { courseFor, CHUNK_LEN } from '../../../src/sim/course';
import { MOUNTAINS } from '../../../src/sim/mountains';
import { Mood } from '../../../src/sim/chaos';
import { getPalette, loadLights } from '../../../src/render/palette';
import { Midground } from '../../../src/render/midground';
import { Props } from '../../../src/render/props';
// (Round 10, the load3 lane: each mountain's light is a chunk of its own; loaded first.)
await loadLights();
(globalThis as any).requestIdleCallback = undefined;
const least = (n: number, f: () => void): number => {
  let b = Infinity;
  for (let i = 0; i < n; i++) {
    const t = performance.now();
    f();
    b = Math.min(b, performance.now() - t);
  }
  return b;
};
for (const mi of (process.argv[2] ?? '0,6,7').split(',').map(Number)) {
  const m = MOUNTAINS[mi];
  const course = courseFor(m.seed);
  const pal = getPalette(course.biome, Mood.None);
  // (Low's settings, world.ts qualityFor: forest density 0.45, no shadows, no arches, terrain reach 60.)
  const mid = new Midground(course, pal, 'low', 60) as any;
  const props = new Props(course, pal, 0.45, false, false, false) as any;
  const rows: number[] = [];
  for (const z of [800, 1600, 2400]) {
    const r = Math.floor(z / 16);
    rows.push(least(5, () => mid.buildRow(r + 40)));
  }
  // props.update over a chunk range that moved by one chunk (the steady case in a run): every batch's instances laid
  // out again, the new chunk's static instances built once.
  const ci = 20;
  props.update(ci - 1, ci + 6, new Set(), new Set(), ci);
  const moved = least(5, () => {
    props.cache.delete(ci + 7);
    props.update(ci, ci + 7, new Set(), new Set(), ci + 1);
    props.update(ci - 1, ci + 6, new Set(), new Set(), ci);
  }) / 2;
  const fresh = least(5, () => props.buildStatic(ci + 3));
  console.log(`${m.id}: midground row ${rows.map((x) => x.toFixed(2)).join(', ')} ms; props on a chunk step ${moved.toFixed(2)} ms (a chunk's static instances ${fresh.toFixed(2)} ms); chunk ${CHUNK_LEN} m`);
}
