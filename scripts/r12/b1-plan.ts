// Round 12, the b1 lane (notes/r12-b1.md): where each reward first fires on a bundled pool rider replayed as the player
// (?demo=N), for strips and the first trigger's frame. For each mountain asked, every plain rider (no mood, no event) is
// replayed in the sim alone and its events read; then, greedily, the fewest rides that hold every reward asked: a cell
// lit, a lamplit line lit, a set piece won (each family), a perfect landing of a second or more away from the set
// pieces, a fall (its start and its get-up) and a ward. A strip is five frames: 6 ticks before, then 6, 18, 36 and 60
// after. Node only, one process.
//   npx tsx scripts/r12/b1-plan.ts ember sakura pinecrest > plan.json
import { readFileSync } from 'node:fs';
import type { PoolGhostData } from '../../src/game/ghostdata';
import { withSlowRiders } from '../../src/game/slowriders';
import { winFamily } from '../../src/game/winbeat';
import { MOUNTAINS } from '../../src/sim/mountains';
import { decodeLog } from '../../src/sim/input';
import { applyLogEvent, recordFromString, simConfigOf } from '../../src/sim/replay';
import { Sim } from '../../src/sim/sim';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const OFFS = [-6, 6, 18, 36, 60];
const AWAY = 600;
const WANT = ['lit', 'lineLit', 'won-counted', 'won-held', 'won-race', 'won-air', 'land', 'tumble', 'getup', 'ward'];

interface Ride { m: number; id: string; demo: number; name: string; at: Record<string, { tick: number; what: string }> }
const rides: Ride[] = [];
for (const id of process.argv.slice(2)) {
  const m = MOUNTAINS.findIndex((x) => x.id === id);
  const base = JSON.parse(readFileSync(`src/data/ghosts/${id}.json`, 'utf8')).ghosts as PoolGhostData[];
  const pool = withSlowRiders(base, id);
  for (const g of base.slice(0, 14)) {
    if ((g as Any).mood !== 0 || (g as Any).event !== 0) continue;
    const at = pool.findIndex((p) => p.name === g.name);
    if (at < 0) continue;
    const rec = recordFromString(g.record);
    const sim = new Sim(simConfigOf(rec)) as Any;
    const log = decodeLog(rec.inputs);
    const got: Ride['at'] = {};
    const decided: number[] = [];
    const lands: { tick: number; air: number }[] = [];
    const first = (k: string, tick: number, what: string) => {
      if (!got[k]) got[k] = { tick, what };
    };
    for (let t = 0; t < log.inputs.length; t++) {
      const ev = log.events.get(t);
      if (ev) for (const e of ev) applyLogEvent(sim, e);
      sim.step(log.inputs[t]);
      for (const e of sim.events as Any[]) {
        if (e.type === 'moment' && (e.phase === 'won' || e.phase === 'lost' || e.phase === 'start')) decided.push(sim.tick);
        if (e.type === 'lantern' && e.phase === 'lit' && sim.tick > 300) first('lit', sim.tick, `cells ${e.cells}`);
        if (e.type === 'mech' && e.what === 'lineLit') first('lineLit', sim.tick, `n ${e.n}`);
        if (e.type === 'moment' && e.phase === 'won') {
          const p = sim.plays[e.index];
          first(`won-${winFamily(p.verb)}`, sim.tick, `${p.key} ${p.verb}`);
        }
        if (e.type === 'land' && e.quality === 'perfect' && e.airtime >= 1 && sim.mo.active < 0) lands.push({ tick: sim.tick, air: e.airtime });
        if (e.type === 'tumble' && e.phase === 'start') first('tumble', sim.tick, String(e.cause));
        if (e.type === 'tumble' && e.phase === 'end') first('getup', sim.tick, String(e.cause));
        if (e.type === 'ward') first('ward', sim.tick, String(e.cause));
      }
    }
    const far = lands.filter((l) => decided.every((d) => Math.abs(d - l.tick) > AWAY) && l.tick > 600).sort((a, b) => b.air - a.air);
    if (far.length) got.land = { tick: far[0].tick, what: `air ${far[0].air.toFixed(2)}` };
    rides.push({ m, id, demo: pool.length - 1 - at, name: g.name, at: got });
  }
}
// The fewest rides that hold every reward (greedy).
const left = new Set(WANT);
const pick: Ride[] = [];
while (left.size) {
  let best: Ride | null = null;
  let n = 0;
  for (const r of rides) {
    const k = Object.keys(r.at).filter((x) => left.has(x)).length;
    if (k > n) {
      n = k;
      best = r;
    }
  }
  if (!best) break;
  pick.push(best);
  for (const k of Object.keys(best.at)) left.delete(k);
}
if (left.size) console.error(`not found: ${[...left].join(', ')}`);
const taken = new Set<string>();
const plan = pick.map((r) => {
  const shots: Any[] = [];
  const kinds: Any = {};
  for (const [k, v] of Object.entries(r.at)) {
    if (taken.has(k)) continue;
    taken.add(k);
    kinds[k] = v;
    OFFS.forEach((o, i) => shots.push({ name: `${k}-${i + 1}`, tick: v.tick + o }));
  }
  return { m: r.m, id: r.id, demo: r.demo, name: r.name, kinds, shots: shots.sort((a, b) => a.tick - b.tick) };
});
console.log(JSON.stringify(plan, null, 1));
