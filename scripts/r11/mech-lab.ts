// Round 11, the lab for the lamplit line and the ghosts' gift against round 10, in node on the real sim (mechlib.ts). For
// each mountain: the bundled pool replayed as the field; each pilot's anchor from two rides alone; then every pilot raced
// against eight riders laid round its anchor, with each variant (round 10's rules, the gift alone as runs 1 to 5 ride,
// the final rules as run 6 on rides, and the placebo); the mid pilot again with the final rules and its hands off the
// line (the clean rider without it); and the bot across its skills alone with each variant. One JSON a mountain under
// shots/r11/mech1/lab/. A lab sweep: the heavy slot.
//   npx tsx scripts/r11/mech-lab.ts --mountains pinecrest,frostfang [--seeds 8] [--clumsy 24] [--variants off,gifts,final,placebo]
import { mkdirSync, writeFileSync } from 'node:fs';
import { MOUNTAINS } from '../../src/sim/mountains';
import { OUT, type RideOut, botRide, fieldAround, med, poolTracks, ride, seedOf, variantOf } from './mechlib';

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const IDS = opt('mountains', MOUNTAINS.map((m) => m.id).join(',')).split(',');
const SEEDS = +opt('seeds', '8');
const CLUMSY = +opt('clumsy', '24');
const VARIANTS = opt('variants', 'off,gifts,final,placebo').split(',');
const BOT_VARIANTS = opt('bot-variants', 'off,final').split(',');
const BOT_SKILLS = [0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95];
const PILOTS = ['mid', 'novice', 'expert', 'clumsy'];
const DIR = `${OUT}/lab`;
/** --tag: a second sweep's file beside the first (mech-tables.ts reads them together). */
const TAG = opt('tag', '');
mkdirSync(DIR, { recursive: true });

for (const id of IDS) {
  const def = MOUNTAINS.find((m) => m.id === id);
  if (!def) throw new Error(`no mountain ${id}`);
  const t0 = performance.now();
  const tracks = poolTracks(id);
  const anchors: Record<string, number> = {};
  for (const p of PILOTS) anchors[p] = med([0, 1].map((i) => ride(p, def, seedOf(100 + i), variantOf('off'), null).seconds));
  const rides: RideOut[] = [];
  for (const v of VARIANTS) {
    const variant = variantOf(v);
    for (const p of PILOTS) {
      const field = fieldAround(tracks, anchors[p]);
      const n = p === 'clumsy' ? CLUMSY : SEEDS;
      for (let i = 0; i < n; i++) rides.push(ride(p, def, seedOf(i), variant, field));
    }
  }
  // The clean rider without it: the mid pilot with the final rules on, its hands off the line.
  const ignored: RideOut[] = [];
  for (const v of VARIANTS.filter((q) => q.startsWith('final'))) {
    const field = fieldAround(tracks, anchors.mid);
    for (let i = 0; i < SEEDS; i++) ignored.push({ ...ride('mid', def, seedOf(i), variantOf(v), field, { ignore: true }), variant: `${v}-ignored` });
  }
  const bots: { variant: string; skill: number; finished: boolean; seconds: number; falls: number; mech: unknown }[] = [];
  for (const v of BOT_VARIANTS) {
    const variant = variantOf(v);
    BOT_SKILLS.forEach((skill, k) => {
      const b = botRide(def, skill, k % 2 ? 'stunt' : 'racer', k, variant);
      bots.push({ variant: v, skill, finished: b.finished, seconds: b.seconds, falls: b.falls, mech: b.mech });
    });
  }
  const secs = (performance.now() - t0) / 1000;
  writeFileSync(`${DIR}/${id}${TAG ? `.${TAG}` : ''}.json`, JSON.stringify({ id, seeds: SEEDS, clumsy: CLUMSY, anchors, field: Object.fromEntries(PILOTS.map((p) => [p, fieldAround(tracks, anchors[p]).map((g) => ({ name: g.name, time: g.finishTick / 60 }))])), rides, ignored, bots, secs }));
  console.log(`${id}: ${rides.length + ignored.length} rides, ${bots.length} bot runs in ${secs.toFixed(0)} s; anchors ${Object.entries(anchors).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')}`);
}
