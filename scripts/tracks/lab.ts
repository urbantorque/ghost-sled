// The second review's own tests, on the old rules and the new: how long each kind of rider takes, and what letting go of
// everything for five seconds costs a fairly good one. npx tsx scripts/tracks/lab.ts [ids|all] [times|free|both] [rules 2|3|both]
import { MOUNTAINS } from '../../src/sim/mountains';
import { ChaosEvent, Mood, type ChaosRoll } from '../../src/sim/chaos';
import { runBot } from '../../src/bot/bot';
import { packInput, decodeLog } from '../../src/sim/input';
import { applyLogEvent, simConfigOf } from '../../src/sim/replay';
import { Sim, type SimConfig } from '../../src/sim/sim';
import { NARROW, WIDE } from '../../src/sim/ghosttracks';

const ids = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : MOUNTAINS.map((m) => m.id);
const what = process.argv[3] ?? 'both';
const rulesAsked = process.argv[4] ?? '3';
const roll = (seed: number): ChaosRoll => ({ mood: Mood.None, event: ChaosEvent.None, seed });
const pad = (v: string | number, n: number): string => String(v).padStart(n);
const secs = (s: Sim): number => (s.finished ? s.s.finishTick / 60 : NaN);
const cfg = (seed: number, k: number, r: 2 | 3): SimConfig => ({ seed, chaos: roll(100 + k), sled: 0, mech: { lines: true }, window: true, core: true, big: true, ...(r === 3 ? { tracks: {} } : {}) });

function script(seed: number, r: 2 | 3, input: (s: Sim) => number): Sim {
  const sim = new Sim(cfg(seed, 1, r));
  while (!sim.finished && !sim.s.crashed && sim.tick < 60 * 400) sim.step(input(sim));
  return sim;
}
const median = (a: number[]): number => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

/** A rider at one skill, seven rides: the middle time, the falls a ride, and the share of the run in each track. */
function band(seed: number, r: 2 | 3, skill: number, n = 5): { t: number; falls: number; w: number; na: number; dnf: number; wall: number } {
  const ts: number[] = [];
  let falls = 0, w = 0, na = 0, all = 0, dnf = 0, wall = 0;
  for (let k = 0; k < n; k++) {
    const { sim, record } = runBot(seed, roll(100 + k), { name: 'Lab', seed: 900 + k * 17 + Math.round(skill * 100), skill, sled: 0 }, 60 * 400, undefined, { window: true, core: r });
    if (!sim.finished) dnf++;
    ts.push(sim.finished ? secs(sim) : 999);
    falls += sim.s.falls + sim.stats.wards;
    // Its own ride again, to read the tracks off.
    const again = new Sim(simConfigOf(record));
    const log = decodeLog(record.inputs);
    for (let t = 0; t < log.inputs.length && !again.finished; t++) {
      for (const e of log.events.get(t) ?? []) applyLogEvent(again, e);
      again.step(log.inputs[t]);
      all++;
      if (again.onTrack === WIDE) w++;
      if (again.onTrack === NARROW) na++;
      if (again.onBig) wall++;
    }
  }
  return { t: median(ts), falls: falls / n, w: w / all, na: na / all, dnf, wall: wall / all };
}

/** Let go for five seconds at a time: how many windows cost under a quarter second with nothing hit. */
function free(seed: number, r: 2 | 3): { free: number; of: number; cost: number[] } {
  const { record } = runBot(seed, roll(7), { name: 'Lab', seed: 4242, skill: 0.75, sled: 0 }, 60 * 400, undefined, { window: true, core: r });
  const log = decodeLog(record.inputs);
  const play = (from: number, to: number): { z: number[]; v: number; hits: number } => {
    const sim = new Sim(simConfigOf(record));
    const z: number[] = [];
    let hits = 0;
    const end = Math.min(log.inputs.length, to);
    for (let t = 0; t < end; t++) {
      const off = t >= from;
      if (!off) for (const e of log.events.get(t) ?? []) applyLogEvent(sim, e);
      sim.step(off ? packInput(4, false, false) : log.inputs[t]);
      z.push(sim.s.z);
      if (off) for (const e of sim.events) if (e.type === 'bump' || e.type === 'ward' || (e.type === 'tumble' && e.phase === 'start')) hits++;
    }
    return { z, v: sim.s.speed, hits };
  };
  const base = play(1e9, 1e9);
  const out = { free: 0, of: 0, cost: [] as number[] };
  const last = base.z.findIndex((z) => z >= new Sim(simConfigOf(record)).lineZ);
  for (let t0 = 300; t0 + 300 < last; t0 += 300) {
    const w = play(t0, t0 + 300);
    // When was the unbroken ride where the broken one is now?
    const at = w.z[w.z.length - 1];
    let t = base.z.findIndex((z) => z >= at);
    if (t < 0) t = t0 + 300;
    const cost = (t0 + 299 - t) / 60;
    out.of++;
    out.cost.push(cost);
    if (cost < 0.25 && w.hits === 0) out.free++;
  }
  return out;
}

const all = { 2: [0, 0], 3: [0, 0] } as Record<2 | 3, [number, number]>;
for (const r of (rulesAsked === 'both' ? [2, 3] : [Number(rulesAsked)]) as (2 | 3)[]) {
  console.log(`\nrules ${r}      nothing  hold | skill .15   .3    .45   .6    .75   .92  | hold vs .15 | tracks at .45 and .92 (wide, narrow)  walls | hits a ride`);
  for (const id of ids) {
    const m = MOUNTAINS.find((q) => q.id === id)!;
    if (what !== 'free') {
      const none = secs(script(m.seed, r, () => packInput(4, false, false)));
      const hold = secs(script(m.seed, r, () => packInput(4, true, false)));
      const b = [0.15, 0.3, 0.45, 0.6, 0.75, 0.92].map((s) => band(m.seed, r, s));
      console.log(`${id.padEnd(12)} ${pad(none.toFixed(1), 6)} ${pad(hold.toFixed(1), 6)} | ${b.map((x) => pad(x.t.toFixed(1), 5) + (x.dnf ? '*' : ' ')).join('')}| ${pad(((hold / b[0].t - 1) * 100).toFixed(0) + '%', 5)}      | ${[b[2], b[5]].map((x) => `${(100 * x.w).toFixed(0)}% ${(100 * x.na).toFixed(0)}%`).join(', ')}   ${(100 * b[3].wall).toFixed(0)}% | ${b.map((x) => x.falls.toFixed(1)).join(' ')}`);
    }
    if (what !== 'times') {
      const f = free(m.seed, r);
      all[r][0] += f.free;
      all[r][1] += f.of;
      console.log(`${id.padEnd(12)} free windows ${f.free} of ${f.of}, median cost ${median(f.cost).toFixed(2)} s`);
    }
  }
  if (what !== 'times') console.log(`all: ${all[r][0]} of ${all[r][1]} (${((100 * all[r][0]) / all[r][1]).toFixed(0)}%)`);
}
