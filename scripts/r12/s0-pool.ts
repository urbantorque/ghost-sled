// Round 12, milestone 0, the s0 lane (notes/r12-s0.md): the pools' riders on every set piece. Replays every bundled pool
// record (src/data/ghosts, each mountain's own riders; the slow riders are these records played slower, so they are
// not counted twice) and watches it as s0-odds.ts watches a ride (s0-lib.ts): each set piece met, its variant, won or
// lost, how close, and on Gablefall the street. Node only; nothing in the game imports it. About a minute and a half
// of replays: the heavy slot.
//   npx tsx scripts/r12/s0-pool.ts [--out <file.json>] [--mountains gablefall] [--tune <name>]
// With --tune the records are replayed on changed set pieces (s0-tunes.ts): the inputs are the record's, the sim is not,
// so what it says is how the same hands would have fared, not what the record holds.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { PoolGhostData } from '../../src/game/ghostdata';
import { MOUNTAINS } from '../../src/sim/mountains';
import { decodeLog } from '../../src/sim/input';
import { applyLogEvent, recordFromString, simConfigOf } from '../../src/sim/replay';
import { Sim } from '../../src/sim/sim';
import { type PieceRec, type QuietRec, type StreetRec, Watcher } from './s0-lib';
import { TUNES, applyTune } from './s0-tunes';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const ONLY = opt('mountains', '');
const TUNE = opt('tune', '');
// (Round 12, f2: --pools reads a scratch generate-ghosts' folder, pools made after the window's bot fix.)
const POOLS = opt('pools', 'src/data/ghosts');
const OUT = opt('out', `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/s0/pool${TUNE ? `-${TUNE.replace(/,/g, '+')}` : ''}.json`);

interface PoolRide {
  id: string;
  name: string;
  finished: boolean;
  secs: number;
  /** The record's own finish (as the pool file holds it), to check the replay against. */
  recordFinish: number | null;
  pieces: PieceRec[];
  street: StreetRec | null;
  quiet: QuietRec;
  /** The longest stretch of hands still (no steer, no action, no spirit) on the ground before the line (seconds), where it
   *  began (m), and the tumbles that began in the air: the game's bot (src/bot/bot.ts) leaves its air mode only on a
   *  landing, so a tumble in the air that ends with no landing leaves its hands still for the rest of the run. */
  still: { s: number; z: number; airTumbles: number };
}

const t0 = performance.now();
const rides: PoolRide[] = [];
for (const m of MOUNTAINS) {
  if (ONLY && !ONLY.split(',').includes(m.id)) continue;
  const base = JSON.parse(readFileSync(`${POOLS}/${m.id}.json`, 'utf8')).ghosts as PoolGhostData[];
  const tm = performance.now();
  let same = 0;
  for (const g of base) {
    const rec = recordFromString(g.record);
    const sim = new Sim(simConfigOf(rec)) as Any;
    if (TUNE) applyTune(sim, TUNE.split(',').map((t) => TUNES[t]));
    const w = new Watcher(sim, m.id === 'gablefall');
    const log = decodeLog(rec.inputs);
    const still = { s: 0, z: 0, airTumbles: 0 };
    let run = 0;
    let runZ = 0;
    for (let t = 0; t < log.inputs.length; t++) {
      const ev = log.events.get(t);
      if (ev) for (const e of ev) applyLogEvent(sim, e);
      const air = !sim.s.grounded;
      sim.step(log.inputs[t]);
      w.after();
      for (const e of sim.events as Any[]) if (e.type === 'tumble' && e.phase === 'start' && air) still.airTumbles++;
      if ((log.inputs[t] & 0x5f) === 4 && sim.s.grounded && !sim.finished) {
        if (run === 0) runZ = sim.s.z;
        run++;
        if (run / 60 > still.s) {
          still.s = run / 60;
          still.z = Math.round(runZ);
        }
      } else run = 0;
    }
    w.finish();
    w.closeStreet();
    const fin = typeof g.finishTick === 'number' && g.finishTick > 0 ? g.finishTick : null;
    if (fin !== null && sim.finished && sim.s.finishTick === fin) same++;
    rides.push({ id: m.id, name: g.name, finished: sim.finished, secs: (sim.finished ? sim.s.finishTick : sim.tick) / 60, recordFinish: fin, pieces: w.pieces, street: w.street, quiet: w.quiet, still });
  }
  const mine = rides.filter((r) => r.id === m.id);
  const line = mine[0].pieces.map((_, i) => {
    const met = mine.filter((r) => r.pieces[i].met);
    return `${mine[0].pieces[i].key} ${met.filter((r) => r.pieces[i].outcome === 'won').length}/${met.length}`;
  });
  console.log(`${m.id.padEnd(12)} ${base.length} records (${same} finish on their own tick) in ${((performance.now() - tm) / 1000).toFixed(1)} s: ${line.join(' | ')}`);
}
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ tune: TUNE, rides }));
console.log(`wrote ${OUT} (${rides.length} records, ${((performance.now() - t0) / 1000).toFixed(1)} s)`);
