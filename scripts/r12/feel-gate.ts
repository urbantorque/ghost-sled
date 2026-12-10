// Round 12, milestone 0, the F0 lane: the first charm gate's place (notes/r12-f0.md item 8; the brief's section 8 item
// 3). Today the first gate is at START_GATE_Z (110 m, charms.ts) and the rest a stage line + 100 m. From run 2 the
// field rides its real recordings (pacer.ts: nobody reads you after the first run), so the question is where on each
// mountain the field has spread enough that a gate is not ridden in a bunch.
//
// For each mountain: the field laid from the bundled pool round a run-2 anchor (feellib.ts fieldAround, as field.ts
// lays one from the anchor: the novice pilot's time alone, and the middling pilot's), and the pilot itself riding in
// that field over --seeds seeds. At each distance down the course: the field's length in seconds (first to last past
// it) and in metres (when the pilot passes it, the leader's distance less the last rider's), the gaps in seconds
// between neighbours past it (the smallest and the median), and how many riders pass within 0.5 s and 1 s of the
// pilot. And the bot across nine skills alone, the same way. A gate wants the riders near the pilot one or none.
//   npx tsx scripts/r12/feel-gate.ts [--mountains ...] [--seeds 4] [--zs 40,60,...] [--out <dir>]
// (Round 12, f2: --zs the places sampled and --out the folder written, so Pinecrest's 450 against 500 m is read at 16
// seeds without writing over F0's own output.)
import { mkdirSync, writeFileSync } from 'node:fs';
import { MOUNTAINS } from '../../src/sim/mountains';
import { START_GATE_Z } from '../../src/sim/charms';
import { Bot } from '../../src/bot/bot';
import { Sim } from '../../src/sim/sim';
import { type GTrack, OUT, POOL, type PilotName, fieldAround, med, mean, poolTracks, ride, rollOf, seedOf } from './feellib';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const IDS = opt('mountains', MOUNTAINS.map((m) => m.id).join(',')).split(',');
const SEEDS = +opt('seeds', '4');
const ZS = opt('zs', '40,60,80,110,150,200,250,300,400,500,650,800').split(',').map(Number);
const DIR = opt('out', OUT);
mkdirSync(DIR, { recursive: true });

/** The first tick a track is at or past z (-1 never). */
const crossOf = (tr: GTrack, z: number): number => {
  for (let t = 0; t < tr.n; t++) if (tr.z[t] >= z) return t;
  return -1;
};

const out: Any[] = [];
const lines: string[] = [];
const say = (s: string) => {
  lines.push(s);
  console.log(s);
};
say(`The first gate's place: the field round a run-2 anchor, by distance down the course (today's gate ${START_GATE_Z} m).`);
say('  z m: field length s / m when the pilot passes | gaps min / median s | riders within 0.5 s / 1 s of the pilot');
for (const id of IDS) {
  const def = MOUNTAINS.find((m) => m.id === id);
  if (!def) throw new Error(`no mountain ${id}`);
  const tracks = poolTracks(id);
  const stages = (new Sim({ seed: def.seed, chaos: rollOf(0), sled: 0 } as Any) as Any).course.stages.map((s: Any) => Math.round(s.z0));
  for (const pilot of ['novice', 'mid'] as PilotName[]) {
    const anchor = med([0, 1].map((i) => ride(pilot, def, seedOf(i)).seconds));
    const field = fieldAround(tracks, anchor);
    const cells = ZS.map(() => ({ lenS: [] as number[], lenM: [] as number[], minGap: [] as number[], medGap: [] as number[], n05: [] as number[], n1: [] as number[] }));
    for (let i = 0; i < SEEDS; i++) {
      const me: number[] = [];
      const myZ: number[] = [];
      ride(pilot, def, seedOf(i), {
        field,
        after: (sim) => {
          myZ.push(sim.s.z);
        },
      });
      for (let k = 0; k < myZ.length; k++) me.push(myZ[k]);
      ZS.forEach((z, j) => {
        const mine = me.findIndex((v) => v >= z);
        const theirs = field.map((tr) => crossOf(tr, z)).filter((t) => t >= 0);
        const all = [...theirs, ...(mine >= 0 ? [mine] : [])].sort((a, b) => a - b);
        const gaps = all.slice(1).map((t, k) => (t - all[k]) / 60);
        const c = cells[j];
        c.lenS.push((all[all.length - 1] - all[0]) / 60);
        if (mine >= 0) {
          const at = field.map((tr) => tr.z[Math.min(mine, tr.n - 1)]);
          c.lenM.push(Math.max(...at, z) - Math.min(...at, z));
          c.n05.push(theirs.filter((t) => Math.abs(t - mine) <= 30).length);
          c.n1.push(theirs.filter((t) => Math.abs(t - mine) <= 60).length);
        }
        c.minGap.push(Math.min(...gaps));
        c.medGap.push(med(gaps));
      });
    }
    const row = { id, pilot, anchor, stages, z: ZS, cells: cells.map((c) => ({ lenS: mean(c.lenS), lenM: mean(c.lenM), minGap: mean(c.minGap), medGap: mean(c.medGap), n05: mean(c.n05), n1: mean(c.n1) })) };
    out.push(row);
    say(`${id} (${pilot}, anchor ${anchor.toFixed(0)} s, stage lines ${stages.join(', ')} m)`);
    for (let j = 0; j < ZS.length; j++) {
      const c = row.cells[j];
      say(`  ${String(ZS[j]).padStart(4)} m: ${c.lenS.toFixed(1).padStart(5)} s ${c.lenM.toFixed(0).padStart(4)} m | ${c.minGap.toFixed(2)} / ${c.medGap.toFixed(2)} s | ${c.n05.toFixed(1)} / ${c.n1.toFixed(1)}`);
    }
  }
  // The bot across nine skills alone: its spread past each distance.
  const crosses = [0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95].map((skill, k) => {
    const sim = new Sim({ seed: def.seed, chaos: rollOf(9000 + k), sled: 0, charmPool: POOL, mech: { lines: true } } as Any) as Any;
    const bot = new Bot(sim, { skill, seed: (def.seed ^ Math.round(skill * 1000) ^ (k * 7919)) >>> 0, sled: 0, name: 'Lab', style: k % 2 ? 'stunt' : 'racer', charmPool: POOL } as Any) as Any;
    const at = ZS.map(() => -1);
    while (sim.tick < 60 * 60 && !sim.s.crashed && !sim.finished && at[at.length - 1] < 0) {
      sim.step(bot.input());
      bot.observe();
      ZS.forEach((z, j) => {
        if (at[j] < 0 && sim.s.z >= z) at[j] = sim.tick;
      });
    }
    return at;
  });
  const bots = ZS.map((_, j) => {
    const t = crosses.map((c) => c[j]).filter((x) => x >= 0).sort((a, b) => a - b);
    const gaps = t.slice(1).map((x, k) => (x - t[k]) / 60);
    return { lenS: (t[t.length - 1] - t[0]) / 60, minGap: Math.min(...gaps), medGap: med(gaps) };
  });
  out.push({ id, pilot: 'bots', z: ZS, cells: bots });
  say(`  bots 0.15 to 0.95 alone: ${ZS.map((z, j) => `${z} m ${bots[j].lenS.toFixed(1)} s (min gap ${bots[j].minGap.toFixed(2)})`).join(', ')}`);
}
writeFileSync(`${DIR}/gate.json`, JSON.stringify(out));
writeFileSync(`${DIR}/gate.txt`, lines.join('\n') + '\n');
