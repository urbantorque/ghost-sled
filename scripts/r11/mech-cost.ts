// Round 11, the mech0 lane: what each candidate costs the sim a tick, and what laying it costs once a course. A mid
// pilot's ride is recorded with each variant (its bytes, and a gift where the lab's watch would give one), then each
// recording is replayed into a fresh Sim of its variant and only the step loop is timed: seven passes, the variants
// interleaved in a turning order, the median. Indicative only on a shared laptop (other lanes' work and the battery move
// absolute figures): the difference between variants within a pass is the measure. Writes shots/r11/mech0/cost.json.
//   npx tsx scripts/r11/mech-cost.ts [--mountains pinecrest,gullhaven] [--passes 7]
import { writeFileSync } from 'node:fs';
import { Course } from '../../src/sim/course';
import { mothRows, riskLines } from '../../src/sim/mech';
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim } from '../../src/sim/sim';
import { OUT, POOL, med, rollOf, seedOf, variantOf } from './mechlib';
import { classic } from '../playtest/labpilots';
import { gateX, machineZ, pathX } from '../../src/sim/moments';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const IDS = opt('mountains', 'pinecrest,gullhaven').split(',');
const PASSES = +opt('passes', '7');
const VARIANTS = ['off', 'moths', 'risk', 'gifts', 'combo1'];

const cfgOf = (seed: number, v: string): Any => {
  const variant = variantOf(v);
  const c: Any = { seed, chaos: rollOf(seedOf(0)), sled: 0, charmPool: POOL };
  if (variant.mech) c.mech = variant.mech;
  return c;
};

const out: Any = { passes: PASSES, mountains: {} };
for (const id of IDS) {
  const def = MOUNTAINS.find((m) => m.id === id)!;
  // The recordings.
  const recs: Record<string, { bytes: Uint8Array; gifts: Set<number> }> = {};
  for (const v of VARIANTS) {
    const sim = new Sim(cfgOf(def.seed, v)) as Any;
    const pilot = classic('mid', sim, seedOf(0), { gateX, pathX, machineZ });
    const bytes: number[] = [];
    const gifts = new Set<number>();
    while (!sim.s.crashed && !(sim.finished && sim.tick > sim.s.finishTick + 60) && sim.tick < 400 * 60) {
      if (v === 'gifts' && sim.tick % 1200 === 600) {
        gifts.add(sim.tick);
        sim.gift();
      }
      const o = pilot();
      const b = (o.steer | 0) | (o.action ? 16 : 0) | (sim.tick % 900 === 450 ? 64 : 0);
      bytes.push(b);
      sim.step(b);
    }
    recs[v] = { bytes: Uint8Array.from(bytes), gifts };
  }
  // Laying it, once a course (a fresh Course each time: the game would lay it once a course a session).
  const lay: Record<string, number[]> = { moths: [], risk: [] };
  for (let p = 0; p < 3; p++) {
    let t = performance.now();
    mothRows(new Course(def.seed));
    lay.moths.push(performance.now() - t);
    t = performance.now();
    riskLines(new Course(def.seed));
    lay.risk.push(performance.now() - t);
  }
  // The passes.
  const us: Record<string, number[]> = Object.fromEntries(VARIANTS.map((v) => [v, []]));
  for (let p = 0; p < PASSES; p++) {
    for (let k = 0; k < VARIANTS.length; k++) {
      const v = VARIANTS[(k + p) % VARIANTS.length];
      const r = recs[v];
      const sim = new Sim(cfgOf(def.seed, v)) as Any;
      const t0 = performance.now();
      for (let i = 0; i < r.bytes.length; i++) {
        if (r.gifts.has(i)) sim.gift();
        sim.step(r.bytes[i]);
      }
      us[v].push(((performance.now() - t0) * 1000) / r.bytes.length);
    }
  }
  const row: Any = { ticks: Object.fromEntries(VARIANTS.map((v) => [v, recs[v].bytes.length])), usTick: {}, overOff: {}, layMs: { moths: med(lay.moths), risk: med(lay.risk) } };
  for (const v of VARIANTS) {
    row.usTick[v] = med(us[v]);
    row.overOff[v] = med(us[v].map((x, p) => x - us.off[p]));
  }
  out.mountains[id] = row;
  console.log(`${id}: us a tick ${VARIANTS.map((v) => `${v} ${row.usTick[v].toFixed(2)}`).join(', ')}; over off (paired by pass) ${VARIANTS.slice(1).map((v) => `${v} ${row.overOff[v] >= 0 ? '+' : ''}${row.overOff[v].toFixed(2)}`).join(', ')}; laying moths ${row.layMs.moths.toFixed(0)} ms, lines ${row.layMs.risk.toFixed(0)} ms`);
}
writeFileSync(`${OUT}/cost.json`, JSON.stringify(out, null, 1));
