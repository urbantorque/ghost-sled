// Round 10, the load3 lane (notes/r10-load3.md): every palette the game can ask for, written out, so a tree before the
// split of palette.ts per mountain and one after can be compared value for value. Run from a checkout's root:
//   npx tsx scripts/playtest/r10-palette-dump.ts out.json
// Each of the eight mountains at both hours: getPalette in every mood, and in Clear Skies the journey (journeyPalette with
// its course's places, journeyStamp and journeyDusk) every 25 m down its course, over and under a roof; the title's
// swatches; and the lerp of two palettes. A tree with loadLights (the split) loads every light first.
import { writeFileSync } from 'node:fs';
import { Color, Vector3 } from 'three';
import { Mood } from '../../src/sim/chaos';
import { courseFor, finishZFor } from '../../src/sim/course';
import { MOUNTAINS } from '../../src/sim/mountains';
import * as pal from '../../src/render/palette';

const out = process.argv[2] ?? 'palettes.json';
const load = (pal as unknown as { loadLights?: () => Promise<boolean> }).loadLights;
if (load) await load();

const round = (x: number): number => Math.round(x * 1e6) / 1e6;
function plain(v: unknown): unknown {
  if (v instanceof Color) return ['c', round(v.r), round(v.g), round(v.b)];
  if (v instanceof Vector3) return ['v', round(v.x), round(v.y), round(v.z)];
  if (typeof v === 'number') return round(v);
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, plain((v as Record<string, unknown>)[k])]));
  return v;
}

const dump: Record<string, unknown> = {};
const moods = Object.values(Mood).filter((m) => typeof m === 'number') as Mood[];
for (const hour of ['day', 'alt'] as const) {
  pal.setHour(hour);
  for (const m of MOUNTAINS) {
    const course = courseFor(m.seed);
    const b = course.biome;
    const key = `${hour} ${m.id}`;
    for (const mood of moods) dump[`${key} mood ${mood}`] = plain(pal.getPalette(b, mood));
    const len = finishZFor(m.seed);
    for (let z = 0; z <= len + 200; z += 25)
      for (const over of [0, 1]) {
        const p = pal.journeyPalette(b, z, {} as pal.Palette, course, over);
        dump[`${key} journey ${z} ${over}`] = plain(p);
        dump[`${key} stamp ${z} ${over}`] = pal.journeyStamp(b, z, course, over);
      }
    for (let z = 0; z <= len + 200; z += 50) dump[`${key} dusk ${z}`] = round(pal.journeyDusk(b, z));
    dump[`${key} hourOf`] = pal.hourOf(b);
    dump[`${key} journeyOf`] = pal.journeyOf(b).map((s) => [s.from, s.at, s.dusk]);
  }
}
pal.setHour('day');
for (const m of MOUNTAINS) dump[`swatch ${m.id}`] = pal.hourSwatches(courseFor(m.seed).biome);
dump['alt hours'] = Object.keys(pal.ALT_HOURS).sort();
dump['lerp'] = plain(pal.lerpPalette(pal.getPalette('alpine', Mood.None), pal.getPalette('volcanic', Mood.None), 0.37, {} as pal.Palette));
writeFileSync(out, JSON.stringify(dump));
console.log(`${Object.keys(dump).length} entries to ${out}`);
