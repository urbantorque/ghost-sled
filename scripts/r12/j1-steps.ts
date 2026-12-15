// Round 12, the j1 lane: how a bot job's progress steps (bot/pool.ts PoolOptions.progress, game/trialfield.ts) share
// out its time (notes/r12-j1.md, "How a job's half is known"). The Daily's, the Cup's and the Trial's jobs as the
// worker asks them (ghost.worker.ts: three signature riders, two racers of three tries each, the window), each timed
// step by step on this thread: a step is a run ridden (RIDE_STEPS of the progress) or a ridden record read again (one).
// For each job: its time, the share of it its rides took, and with each weight a ride might be given (1 to 4 replays'
// worth), the share of its time gone when its progress says half, and its progress at half its time. One process,
// about 12 s a repeat at 1x on battery: a light lab run.
//   npx tsx scripts/r12/j1-steps.ts [day YYYY-MM-DD] [repeats]
import { RIDE_STEPS, generatePool } from '../../src/bot/pool';
import { cupMountain, weekKey } from '../../src/game/cup';
import { trialFor } from '../../src/game/trial';
import { CROWD, RACERS, SIGNED, trialField } from '../../src/game/trialfield';
import { dailyKey, dailyMountain } from '../../src/sim/mountains';
import { hashString } from '../../src/sim/prng';

const day = process.argv[2] ? new Date(`${process.argv[2]}T12:00:00Z`) : new Date();
const repeats = Math.max(1, Number(process.argv[3] ?? 1));
const MAX = 60 * 60 * 3.5;

interface Timed {
  name: string;
  /** Each step's end, ms from the job's start, and the progress it told. */
  at: number[];
  done: number[];
  of: number;
  rides: number;
  end: number;
}

function timed(name: string, rides: number, job: (progress: (done: number, of: number) => void) => void): Timed {
  const t0 = performance.now();
  const at: number[] = [];
  const done: number[] = [];
  let of = 0;
  job((d, n) => {
    at.push(performance.now() - t0);
    done.push(d);
    of = n;
  });
  return { name, at, done, of, rides, end: performance.now() - t0 };
}

const daily = dailyMountain(dailyKey(day));
const cup = cupMountain(weekKey(day));
const week = weekKey(day);
const POOL_RIDES = 3 + 16 + 2 * 3;
const pool = (seed: number, tagline: string) => (progress: (d: number, n: number) => void) =>
  generatePool(seed, 10, hashString(tagline), { budgetRuns: 16, maxTicks: MAX, riders: 3, fast: 2, fastTries: 3, window: true, progress });

const out: Timed[] = [];
for (let r = 0; r < repeats; r++) {
  out.push(timed(`daily ${r + 1}`, POOL_RIDES, pool(daily.seed, daily.tagline)));
  out.push(timed(`cup ${r + 1}`, POOL_RIDES, pool(cup.seed, cup.tagline)));
  out.push(timed(`trial ${r + 1}`, SIGNED + CROWD + RACERS, (progress) => trialField(trialFor(week), MAX, true, progress)));
}

const pc = (x: number): string => `${(100 * x).toFixed(0)}%`;
console.log(`RIDE_STEPS as built: ${RIDE_STEPS}; the Daily ${daily.id} (${dailyKey(day)}), the Cup and the Trial of ${week}`);
for (const t of out) {
  const replays = t.at.length - t.rides;
  const told = t.done[t.done.length - 1];
  console.log(`${t.name.padEnd(8)} ${(t.end / 1000).toFixed(2)} s; ${t.rides} rides (${pc(t.at[t.rides - 1] / t.end)} of its time), ${replays} replays; as built it told ${told} of ${t.of} steps`);
  const row: string[] = [];
  for (const w of [1, 2, 3, 4]) {
    // (The weighted progress after each step, against the work the job really held.)
    const total = t.rides * w + replays;
    let p = 0;
    let halfAt = NaN;
    let atHalfTime = 0;
    for (let i = 0; i < t.at.length; i++) {
      p += i < t.rides ? w : 1;
      if (Number.isNaN(halfAt) && p >= total / 2) halfAt = t.at[i] / t.end;
      if (t.at[i] <= t.end / 2) atHalfTime = p / total;
    }
    row.push(`ride ${w}: half told at ${pc(halfAt)} of its time, ${pc(atHalfTime)} told at half its time`);
  }
  console.log(`         ${row.join(' | ')}`);
}
