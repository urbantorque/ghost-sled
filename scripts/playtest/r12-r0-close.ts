// Round 12, R0: how often a run finishes within half a second of a ghost, in node, with no browser and no sim.
// A player is a typical time on a mountain (T0) and a spread from run to run. Each of runs 2 to 10 has its field picked
// as the game picks it (field.ts pickField on the bundled pool with the slow riders, laid across the player's own
// earlier times), and the run's time is drawn round T0. The margin is the run's time against each rider's predicted
// finish (FieldPick.time), and against the player's own best, which rides as a ghost. Run 1 is left out: its riders read
// the player's pace until the last stage (pacer.ts), so their finishes are not their records' times.
//   npx tsx scripts/playtest/r12-r0-close.ts [--careers 40] [--spread 0.05]
import { readFileSync } from 'node:fs';
import { anchorFor, fieldCount, pickField, poolTime, recentFor } from '../../src/game/field';
import type { PoolGhostData } from '../../src/game/ghostdata';
import { withSlowRiders } from '../../src/game/slowriders';
import { MOUNTAINS } from '../../src/sim/mountains';
import { finishZFor } from '../../src/sim/course';

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const CAREERS = +opt('careers', '40');
const SPREADS = opt('spread', '0.03,0.06,0.1').split(',').map(Number);
const LEVELS = [0.2, 0.5, 0.8];
const RUNS = 10;

let s = 12345;
const rand = (): number => {
  s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
  return s / 4294967296;
};
const gauss = (): number => Math.sqrt(-2 * Math.log(rand() + 1e-12)) * Math.cos(2 * Math.PI * rand());

interface Tally {
  runs: number;
  ghost05: number;
  ghost03: number;
  ghost10: number;
  best05: number;
  rival05: number;
  either05: number;
  /** Close and a place turned on it: the rider within 0.5 s finished on the other side of you from where the run had
   *  them at the last stage (not known here), so this counts only the close finishes against the rider just ahead. */
  ahead05: number;
}
const blank = (): Tally => ({ runs: 0, ghost05: 0, ghost03: 0, ghost10: 0, best05: 0, rival05: 0, either05: 0, ahead05: 0 });

const pct = (n: number, d: number): string => `${((100 * n) / Math.max(1, d)).toFixed(0)}%`.padStart(5);
console.log(`Runs 2 to ${RUNS}, ${CAREERS} careers a mountain, level and spread. Close: a ghost within the margin at the line.`);
console.log('spread level  runs  ghost<=0.3  ghost<=0.5  ghost<=1.0  best<=0.5  rival<=0.5  ghost-or-best<=0.5  ahead<=0.5');
const all: Record<string, Tally> = {};
for (const spread of SPREADS) {
  for (const level of LEVELS) {
    const t = blank();
    for (const m of MOUNTAINS) {
      const raw = (JSON.parse(readFileSync(`src/data/ghosts/${m.id}.json`, 'utf8')) as { ghosts: PoolGhostData[] }).ghosts;
      const pool = withSlowRiders(raw, m.id);
      const fz = finishZFor(m.seed);
      const times = raw.filter((g) => typeof g.finishTick === 'number' && g.finishTick > 0).map((g) => poolTime(g, fz)).sort((a, b) => a - b);
      if (times.length < 5) continue;
      // (The player's typical time: a share of the way from the pool's slowest finisher to its quickest.)
      const t0 = times[Math.floor((1 - level) * (times.length - 1))];
      for (let c = 0; c < CAREERS; c++) {
        const runTimes: Record<string, number[]> = { [m.id]: [] };
        let best = Infinity;
        for (let k = 1; k <= RUNS; k++) {
          const mine = t0 * Math.exp(spread * gauss());
          if (k > 1) {
            const recent = recentFor(runTimes, m.id);
            const picks = pickField({ pool, kind: 'pool', mood: 0, event: 0, count: fieldCount(0, recent), anchor: anchorFor(runTimes, m.id), recent, seed: 7919 * c + 31 * k, bestScore: 0, you: null, grudge: null, friend: null, key: m.id, finishZ: fz });
            const gaps = picks.filter((p) => typeof p.time === 'number' && p.time > 0).map((p) => ({ gap: (p.time as number) - mine, rival: !!p.rival }));
            const near = Math.min(...gaps.map((g) => Math.abs(g.gap)));
            const rival = gaps.find((g) => g.rival);
            const ahead = gaps.filter((g) => g.gap < 0).sort((a, b) => b.gap - a.gap)[0];
            const bestGap = Number.isFinite(best) ? Math.abs(best - mine) : Infinity;
            t.runs++;
            if (near <= 0.3) t.ghost03++;
            if (near <= 0.5) t.ghost05++;
            if (near <= 1.0) t.ghost10++;
            if (bestGap <= 0.5) t.best05++;
            if (rival && Math.abs(rival.gap) <= 0.5) t.rival05++;
            if (near <= 0.5 || bestGap <= 0.5) t.either05++;
            if (ahead && -ahead.gap <= 0.5) t.ahead05++;
          }
          runTimes[m.id].push(Math.round(mine * 10) / 10);
          best = Math.min(best, mine);
        }
      }
    }
    all[`${spread}/${level}`] = t;
    console.log(`${String(spread).padEnd(6)} ${String(level).padEnd(5)} ${String(t.runs).padStart(5)}  ${pct(t.ghost03, t.runs)}       ${pct(t.ghost05, t.runs)}       ${pct(t.ghost10, t.runs)}       ${pct(t.best05, t.runs)}      ${pct(t.rival05, t.runs)}      ${pct(t.either05, t.runs)}              ${pct(t.ahead05, t.runs)}`);
  }
}
