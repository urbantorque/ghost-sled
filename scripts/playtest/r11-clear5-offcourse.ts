// Round 11, clear5: the sled off the course after a save. Read only, for the notes.
//
// A capture's run 2 (clear4's reading 3, and clear5's reading 0 on touch) had a save at a tree near the edge, then the
// sled 5 m past the edge of the course, slowing to 3 to 8 m/s on the bank, 20 to 40 m down the course in 10 s, seven
// riders past. This rides Pinecrest with the game's own pilot (src/bot/bot.ts) at a new player's skill, its lantern kept
// lit so every hit is a save, and after each save logs what the sled did: how far past the edge it went, how long it
// was off (more than 0.5 m past the edge and under 15 m/s, as app.ts offRunFor reads it), its slowest speed and how far
// down the course it got in the 10 s after. Then the same saves again with the hands let go (steer centred) from the
// save on, to see what the sim alone does.
//   npx tsx scripts/playtest/r11-clear5-offcourse.ts [runs=30] [skill=0.15] [window]
// (Round 12, f2: `window` rides round 12's window, the record's bit 30 with round 11's rules: its save heads down the
// course, with a 2 s grace.)
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim } from '../../src/sim/sim';
import { Bot } from '../../src/bot/bot';
import { packInput } from '../../src/sim/input';
import { ChaosEvent, Mood } from '../../src/sim/chaos';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const runs = Number(process.argv[2] ?? 30);
const skill = Number(process.argv[3] ?? 0.15);
const WINDOW = process.argv[4] === 'window' ? { mech: { lines: true }, window: true } : {};
const def = MOUNTAINS.find((m) => m.id === 'pinecrest')!;
const POOL = (1 << 24) - 1;

interface After {
  run: number;
  tick: number;
  z: number;
  ox: number;
  hw: number;
  cause: string;
  maxE: number;
  offS: number;
  minV: number;
  dz10: number;
}

function ride(k: number, letGo: boolean, at: number | null): After[] {
  const sim = new Sim({ seed: def.seed, chaos: { mood: Mood.None, event: ChaosEvent.None, seed: (0x1234 + k * 2654435761) >>> 0 }, sled: 0, charmPool: POOL, ...WINDOW }) as Any;
  const bot = new Bot(sim, { skill, seed: 4101 + k * 17, sled: sim.sled, name: 'probe' } as Any);
  const out: After[] = [];
  let watch: After | null = null;
  let watchUntil = -1;
  let off = 0;
  let free = -1;
  while (!sim.s.crashed && !sim.finished && sim.tick < 240 * 60) {
    // The lantern kept lit: every hit is a save (the probe's only write, before the step).
    if (sim.s.lantern < 100) sim.s.lantern = 300;
    let b = bot.input();
    if (letGo && free >= 0 && sim.tick < free) b = packInput(4, false, false, false);
    sim.step(b & 0xff);
    bot.observe();
    const s = sim.s;
    const c = sim.course;
    const e = c.edgeExcess(s.x, s.z);
    for (const ev of sim.events) {
      if (ev.type !== 'ward' || watch) continue;
      if (at !== null && sim.tick !== at) continue;
      watch = { run: k, tick: sim.tick, z: Math.round(s.z), ox: Math.round((s.x - c.centerX(s.z)) * 10) / 10, hw: Math.round(c.halfWidth(s.z) * 10) / 10, cause: ev.cause, maxE: e, offS: 0, minV: s.speed, dz10: s.z };
      watchUntil = sim.tick + 600;
      if (letGo) free = sim.tick + 600;
      off = 0;
    }
    if (watch) {
      watch.maxE = Math.max(watch.maxE, e);
      watch.minV = Math.min(watch.minV, s.speed);
      off = e > 0.5 && s.speed < 15 ? off + 1 / 60 : off;
      watch.offS = Math.max(watch.offS, off);
      if (sim.tick >= watchUntil) {
        watch.dz10 = Math.round(s.z - watch.dz10);
        watch.maxE = Math.round(watch.maxE * 10) / 10;
        watch.minV = Math.round(watch.minV * 10) / 10;
        watch.offS = Math.round(watch.offS * 10) / 10;
        out.push(watch);
        watch = null;
      }
    }
  }
  return out;
}

const all: After[] = [];
for (let k = 0; k < runs; k++) all.push(...ride(k, false, null));
const stuck = all.filter((a) => a.offS >= 2);
console.log(`Pinecrest, ${runs} runs, pilot skill ${skill}, lantern kept lit: ${all.length} saves (one watched at a time, 10 s each).`);
console.log(`Off the course 2 s or more in the 10 s after: ${stuck.length} of ${all.length}.`);
for (const a of stuck) console.log(`  run ${a.run} tick ${a.tick} z ${a.z} ${a.cause}: at the save ${a.ox} m from the middle (half width ${a.hw}); then ${a.maxE} m past the edge, off ${a.offS} s, slowest ${a.minV} m/s, ${a.dz10} m down the course in 10 s`);
const ok = all.filter((a) => a.offS < 2);
const mean = (xs: number[]): number => (xs.length ? Math.round((xs.reduce((p, q) => p + q, 0) / xs.length) * 10) / 10 : 0);
console.log(`The other saves: ${mean(ok.map((a) => a.dz10))} m down the course in 10 s on average; the stuck ones ${mean(stuck.map((a) => a.dz10))} m.`);
// The same stuck saves with the hands let go from the save on.
console.log('The same saves, steer centred from the save on (what the sim does alone):');
for (const a of stuck.slice(0, 8)) {
  const r = ride(a.run, true, a.tick)[0];
  if (r) console.log(`  run ${r.run} tick ${r.tick}: ${r.maxE} m past the edge, off ${r.offS} s, slowest ${r.minV} m/s, ${r.dz10} m in 10 s`);
}
