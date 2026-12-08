// Round 12, milestone 0, the s0 lane (notes/r12-s0.md, the critic's ranking): the plan for strips of a set piece won and
// of a perfect landing, for a critic to rank for weight (prompt section 2: "A critic shown strips ranks a set piece won
// above a perfect landing for weight"). From the bundled pool records it picks, on each mountain asked, one rider (a plain
// sky: no mood, no event) who wins the set piece asked and also lands a perfect landing of a second or more in the air
// well away from any set piece, and writes the ticks each strip is shot at for r11-course0-sp.js (?demo=N, N counted from
// the pool's strongest as app.ts picks it). A strip is five frames: 6 ticks before the event, then 6, 18, 36 and 60 after.
// Node only; a few seconds.
//   npx tsx scripts/r12/s0-strips-plan.ts pinecrest:firstdrop frostfang:cavern oldrun:bendbells > plan.json
import { readFileSync } from 'node:fs';
import type { PoolGhostData } from '../../src/game/ghostdata';
import { withSlowRiders } from '../../src/game/slowriders';
import { MOUNTAINS } from '../../src/sim/mountains';
import { decodeLog } from '../../src/sim/input';
import { applyLogEvent, recordFromString, simConfigOf } from '../../src/sim/replay';
import { Sim } from '../../src/sim/sim';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const OFFS = [-6, 6, 18, 36, 60];
const AWAY = 600;

const plan: Any[] = [];
for (const arg of process.argv.slice(2)) {
  const [id, key] = arg.split(':');
  const m = MOUNTAINS.findIndex((x) => x.id === id);
  const base = JSON.parse(readFileSync(`src/data/ghosts/${id}.json`, 'utf8')).ghosts as PoolGhostData[];
  const pool = withSlowRiders(base, id);
  let pick: Any = null;
  for (const g of base) {
    if ((g as Any).mood !== 0 || (g as Any).event !== 0) continue;
    const at = pool.findIndex((p) => p.name === g.name);
    if (at < 0) continue;
    const rec = recordFromString(g.record);
    const sim = new Sim(simConfigOf(rec)) as Any;
    const log = decodeLog(rec.inputs);
    let won = -1;
    let variant = '';
    const lands: { tick: number; air: number }[] = [];
    const decided: number[] = [];
    for (let t = 0; t < log.inputs.length; t++) {
      const ev = log.events.get(t);
      if (ev) for (const e of ev) applyLogEvent(sim, e);
      sim.step(log.inputs[t]);
      for (const e of sim.events as Any[]) {
        if (e.type === 'moment' && (e.phase === 'won' || e.phase === 'lost' || e.phase === 'start')) decided.push(sim.tick);
        if (e.type === 'moment' && e.phase === 'won' && sim.plays[e.index].key === key) {
          won = sim.tick;
          variant = sim.plays[e.index].variantKey;
        }
        if (e.type === 'land' && e.quality === 'perfect' && e.airtime >= 1 && sim.mo.active < 0) lands.push({ tick: sim.tick, air: e.airtime });
      }
    }
    if (won < 0) continue;
    const far = lands.filter((l) => decided.every((d) => Math.abs(d - l.tick) > AWAY) && l.tick > 600);
    if (!far.length) continue;
    // (The longest of them: the landing at its heaviest.)
    const land = far.sort((a, b) => b.air - a.air)[0];
    pick = { m, id, demo: pool.length - 1 - at, name: g.name, key, variant, won, land: land.tick, air: +land.air.toFixed(2) };
    break;
  }
  if (!pick) {
    console.error(`${arg}: no plain rider wins it and lands a perfect landing away from the set pieces`);
    continue;
  }
  pick.shots = [
    ...OFFS.map((o, k) => ({ name: `won-${key}-${k + 1}`, tick: pick.won + o })),
    ...OFFS.map((o, k) => ({ name: `land-${id}-${k + 1}`, tick: pick.land + o })),
  ];
  plan.push(pick);
}
console.log(JSON.stringify(plan, null, 1));
