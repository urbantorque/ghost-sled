// Round 12, p1 (F3, notes/r12-p1.md "The balance, before and after"): what the bundled pools set, read from two folders
// of pool files, before and after, as the game reads them. Reads only; no ride and no replay, so it is light.
//   node --import tsx --import ./scripts/r12/f3-viteenv.mjs scripts/r12/p1-balance.ts --before <dir> --after <dir>
//        [--lab-before <feel-lab off.json> --lab-after <feel-lab off.json>] [--out <file.json>]
// For each mountain, each side: the pool's riders and finishers; its medal times (settle.ts medalsFor over the pool with
// its slow riders, on the course's own length: the grading's, the best's pay's and the Climb's one reckoning) and the
// best's pay's bound on its key (progress.ts bestPayBound); each stage's medal times (ladder.ts boardOf); the slow riders
// made (slowriders.ts); the pool's own spread (p90 over p10 of its finishers' times, without and with the slow riders);
// and its graveyards (graveyards.ts bundledGraveyards). Then The Twelve: each rider's home time and the ladder's order
// (twelve.ts ladderOrder), and every signature rider's time on every mountain (the album's rival stickers).
// With the lab files (feel-lab.ts, the pilots alone, the same seeds on both sides): the clumsy pilot's finishes, and the
// medal each finish of the clumsy, novice, mid and expert pilots earns against each side's medals, and its rung.
// Then a held Climb on the new board (no sim version moves, so a save's Climb is kept): a best held before, at its rung
// on the old board, settled once on the new board by a run that betters nothing (ladder.ts settleClimb, as app.ts calls
// it). Where the new board ranks that best higher, the settle pays the rungs between and names the riders as beaten.
// Read for every held best from the fastest finisher to 300 s in 0.5 s steps, and for the lab pilots' own finishes.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROSTER } from '../../src/bot/roster';
import { finishZOfKey } from '../../src/game/field';
import type { PoolGhostData } from '../../src/game/ghostdata';
import { bundledGraveyards } from '../../src/game/graveyards';
import { boardOf, settleClimb, spotOn } from '../../src/game/ladder';
import { defaultSave } from '../../src/game/save';
import { SIM_VERSION } from '../../src/sim/sim';
import { bestPayBound } from '../../src/game/progress';
import { medalFor, medalsFor } from '../../src/game/settle';
import { withSlowRiders } from '../../src/game/slowriders';
import { duelRecord, ladderOrder, poolStanding } from '../../src/game/twelve';
import { MOUNTAINS } from '../../src/sim/mountains';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const SIDES = { before: opt('before', ''), after: opt('after', 'src/data/ghosts') };
const LABS: Record<string, string> = { before: opt('lab-before', ''), after: opt('lab-after', '') };
const OUT = opt('out', '');
if (!SIDES.before) {
  console.error('--before <dir> wants a folder of pool files');
  process.exit(2);
}

const q = (a: readonly number[], p: number): number => {
  const s = [...a].sort((x, y) => x - y);
  if (!s.length) return NaN;
  const i = (s.length - 1) * p;
  const lo = Math.floor(i);
  return s[lo] + (s[Math.min(s.length - 1, lo + 1)] - s[lo]) * (i - lo);
};
const fin = (g: PoolGhostData): number | null => (typeof g.finishTick === 'number' && g.finishTick > 0 ? g.finishTick / 60 : null);
const t1 = (v: number | null | undefined): string => (v === null || v === undefined || !Number.isFinite(v) ? '-' : v.toFixed(1));
const ids = MOUNTAINS.map((m) => m.id);

interface Side {
  pools: Record<string, PoolGhostData[]>;
  mountains: Record<string, Any>;
  twelve: Any;
  lab: Any;
  withSlow: Record<string, PoolGhostData[]>;
}

function read(dir: string): Record<string, PoolGhostData[]> {
  return Object.fromEntries(ids.map((id) => [id, (JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8')) as { ghosts: PoolGhostData[] }).ghosts]));
}

function side(name: 'before' | 'after'): Side {
  const pools = read(SIDES[name]);
  const mountains: Record<string, Any> = {};
  const withSlow: Record<string, PoolGhostData[]> = {};
  for (const id of ids) {
    const raw = pools[id];
    const pool = (withSlow[id] = withSlowRiders(raw, id, false));
    const z = finishZOfKey(id);
    const board = boardOf(pool, z);
    const medals = medalsFor(pool, z);
    const times = raw.map(fin).filter((t): t is number => t !== null);
    const all = pool.map(fin).filter((t): t is number => t !== null);
    mountains[id] = {
      riders: raw.length,
      finished: times.length,
      slow: pool.length - raw.length,
      fastest: Math.min(...times),
      median: q(times, 0.5),
      slowest: Math.max(...times),
      p10: q(times, 0.1),
      p90: q(times, 0.9),
      spread: q(times, 0.9) / q(times, 0.1),
      spreadSlow: q(all, 0.9) / q(all, 0.1),
      medals,
      bound: bestPayBound(medals),
      stages: board.stages,
      rungs: board.riders.length + 1,
    };
  }
  const graves = bundledGraveyards(ids.map((id) => ({ key: id, pool: withSlow[id], finishZ: finishZOfKey(id) })));
  for (const id of ids) mountains[id].graves = (graves.get(id) ?? []).map((g) => `${g.name} ${Math.round(g.z)} m (${g.fell})`);
  // The Twelve: home times read off these pools, the ladder's order from them (the game reads the same off its index).
  const timeOn = (r: (typeof ROSTER)[number], id: string): number | null => {
    const g = duelRecord(pools[id], r);
    return g ? poolStanding(g).time : null;
  };
  const home = (r: (typeof ROSTER)[number]): number | null => timeOn(r, MOUNTAINS[r.home].id);
  const order = ladderOrder(ROSTER, home);
  const twelve = {
    order: order.map((r) => ({ key: r.key, name: r.name, home: MOUNTAINS[r.home].id, time: home(r) })),
    on: Object.fromEntries(ROSTER.map((r) => [r.key, Object.fromEntries(ids.map((id) => [id, timeOn(r, id)]))])),
  };
  // The lab's pilots, alone (no pool in their ride), graded against this side's medals and placed on its ladder.
  let lab: Any = null;
  if (LABS[name]) {
    const d = JSON.parse(readFileSync(LABS[name], 'utf8'));
    lab = {};
    for (const p of ['clumsy', 'novice', 'mid', 'expert']) {
      lab[p] = {};
      for (const id of ids) {
        const rides = d.rides.filter((r: Any) => r.id === id && r.pilot === p);
        const m = mountains[id].medals;
        const medals = [0, 0, 0, 0];
        const rungs: number[] = [];
        for (const r of rides) {
          if (!r.finished) continue;
          medals[m ? medalFor(r.seconds, m) : 0]++;
          const spot = spotOn(boardOf(withSlow[id], finishZOfKey(id)), { time: r.seconds, distance: r.distance });
          if (spot.rank !== null) rungs.push(spot.rank);
        }
        lab[p][id] = { rides: rides.length, finished: rides.filter((r: Any) => r.finished).length, medals, rungMedian: q(rungs, 0.5), of: mountains[id].rungs };
      }
    }
  }
  return { pools, mountains, twelve, lab, withSlow } as Side;
}

const B = side('before');
const A = side('after');

const dm = (a: number, b: number): string => {
  const d = b - a;
  return `${d >= 0 ? '+' : ''}${d.toFixed(1)}`;
};
console.log(`before: ${SIDES.before}\nafter:  ${SIDES.after}\n`);
console.log('Medal times (bronze / silver / gold, s) and the best pay\'s bound (gifts), each key and its mirror:');
for (const id of ids) {
  const b = B.mountains[id];
  const a = A.mountains[id];
  const mb = b.medals ?? [NaN, NaN, NaN];
  const ma = a.medals ?? [NaN, NaN, NaN];
  console.log(`  ${id.padEnd(12)} ${mb.map(t1).join(' / ')} -> ${ma.map(t1).join(' / ')}  (${[0, 1, 2].map((k) => dm(mb[k], ma[k])).join(' / ')})  bound ${b.bound} -> ${a.bound}`);
}
console.log('\nStage medal times (bronze / silver / gold, s), stages 1, 2, 3:');
for (const id of ids) {
  const f = (s: Any): string => (s ? s.map(t1).join('/') : '-');
  console.log(`  ${id.padEnd(12)} ${B.mountains[id].stages.map(f).join('  ')}  ->  ${A.mountains[id].stages.map(f).join('  ')}`);
}
console.log('\nThe pool (riders, finished; fastest / median / slowest s; p90/p10 alone and with its slow riders; slow riders; rungs):');
for (const id of ids) {
  const r = (x: Any): string => `${x.riders}, ${x.finished} fin; ${t1(x.fastest)} / ${t1(x.median)} / ${t1(x.slowest)}; ${x.spread.toFixed(3)}, ${x.spreadSlow.toFixed(3)}; ${x.slow} slow; ${x.rungs}`;
  console.log(`  ${id.padEnd(12)} ${r(B.mountains[id])}  ->  ${r(A.mountains[id])}`);
}
console.log('\nGraveyards:');
for (const id of ids) console.log(`  ${id.padEnd(12)} ${B.mountains[id].graves.join(', ') || 'none'}  ->  ${A.mountains[id].graves.join(', ') || 'none'}`);
console.log("\nThe Twelve's order (home time, s), gentlest first:");
for (let i = 0; i < Math.max(B.twelve.order.length, A.twelve.order.length); i++) {
  const b = B.twelve.order[i];
  const a = A.twelve.order[i];
  console.log(`  ${String(i + 1).padStart(2)}. ${`${b.name} (${b.home}, ${t1(b.time)})`.padEnd(34)} ${`${a.name} (${a.home}, ${t1(a.time)})`}${b.key !== a.key ? '   moved' : ''}`);
}
const moved: string[] = [];
for (const r of ROSTER)
  for (const id of ids) {
    const b = B.twelve.on[r.key][id];
    const a = A.twelve.on[r.key][id];
    if (b !== a) moved.push(`${r.name} on ${id} ${t1(b)} -> ${t1(a)}`);
  }
console.log(`  every signature rider's time on every mountain: ${moved.length} of ${ROSTER.length * ids.length} moved`);
if (B.lab && A.lab) {
  console.log('\nThe lab pilots alone, graded against each side\'s medals (finished of rides; none / bronze / silver / gold; median rung of):');
  for (const p of ['clumsy', 'novice', 'mid', 'expert'])
    for (const id of ids) {
      const b = B.lab[p][id];
      const a = A.lab[p][id];
      console.log(`  ${p.padEnd(7)} ${id.padEnd(12)} ${b.finished}/${b.rides}; ${b.medals.join(' / ')}; ${t1(b.rungMedian)} of ${b.of}  ->  ${a.finished}/${a.rides}; ${a.medals.join(' / ')}; ${t1(a.rungMedian)} of ${a.of}`);
    }
}

/** A best held at time t (s), its rung read on the old board; one settle on the new board by a run that betters nothing. */
function held(id: string, t: number): { gain: number; loss: number; credit: number; beaten: number; top: boolean } {
  const z = finishZOfKey(id);
  const old = boardOf(B.withSlow[id], z);
  const now = boardOf(A.withSlow[id], z);
  const best = { time: t, distance: z };
  const was = spotOn(old, best);
  const atStart = { v: SIM_VERSION, ...(was.rank !== null ? { rung: was.rank } : {}), ...(was.top ? { top: true } : {}), stages: [0, 0, 0] };
  const d = defaultSave('Rider');
  d.climb = { [id]: { ...atStart, stages: [0, 0, 0] } };
  const slow = { time: 299, distance: z };
  const o = settleClimb(d, id, now, SIM_VERSION, atStart, { standing: slow, best, bestBefore: best, ticks: [], rides: 9 });
  return { gain: Math.max(0, (was.rank ?? 0) - (o.spot.rank ?? 0)), loss: Math.max(0, (o.spot.rank ?? 0) - (was.rank ?? 0)), credit: o.credit, beaten: o.beaten.length, top: o.topNow };
}
console.log('\nA held Climb on the new board: a best held before, settled once by a run that betters nothing (bests from the fastest finisher to 300 s, 0.5 s apart):');
console.log('  share of held bests paid again; most rungs paid; most gifts; median gifts of those paid; tops given; held above the best\'s new rank (share; most rungs)');
const migration: Record<string, Any> = {};
for (const id of ids) {
  const from = Math.floor(Math.min(B.mountains[id].fastest, A.mountains[id].fastest) * 2) / 2;
  const rows: ReturnType<typeof held>[] = [];
  for (let t = from; t <= 300; t += 0.5) rows.push(held(id, t));
  const paid = rows.filter((r) => r.credit > 0);
  migration[id] = { bests: rows.length, paid: paid.length, maxGain: Math.max(0, ...rows.map((r) => r.gain)), maxCredit: Math.max(0, ...rows.map((r) => r.credit)), medianPaid: paid.length ? q(paid.map((r) => r.credit), 0.5) : 0, tops: rows.filter((r) => r.top).length, above: rows.filter((r) => r.loss > 0).length, maxLoss: Math.max(0, ...rows.map((r) => r.loss)) };
  const m = migration[id];
  console.log(`  ${id.padEnd(12)} ${m.paid}/${m.bests}; ${m.maxGain}; ${m.maxCredit}; ${m.medianPaid}; ${m.tops}; ${m.above}/${m.bests}, ${m.maxLoss}`);
}
if (A.lab) {
  console.log('  the lab pilots\' own finishes held as bests (share paid again; median and most gifts of those paid):');
  for (const p of ['novice', 'mid', 'expert']) {
    const d = JSON.parse(readFileSync(LABS.after, 'utf8'));
    const rows = d.rides.filter((r: Any) => r.pilot === p && r.finished).map((r: Any) => held(r.id, r.seconds));
    const paid = rows.filter((r: Any) => r.credit > 0);
    migration[`lab-${p}`] = { bests: rows.length, paid: paid.length, medianPaid: paid.length ? q(paid.map((r: Any) => r.credit), 0.5) : 0, maxCredit: Math.max(0, ...rows.map((r: Any) => r.credit)) };
    const m = migration[`lab-${p}`];
    console.log(`    ${p.padEnd(7)} ${m.paid}/${m.bests}; ${m.medianPaid}; ${m.maxCredit}`);
  }
}
console.log("\nNames in both pools (each pool rider's name in the old and the new; the signature riders and the home riders always):");
const names: Record<string, Any> = {};
for (const id of ids) {
  const old = new Map(B.pools[id].map((g) => [g.name, g.record]));
  const both = A.pools[id].filter((g) => old.has(g.name));
  names[id] = { old: B.pools[id].length, now: A.pools[id].length, both: both.length, sameRecord: both.filter((g) => old.get(g.name) === g.record).length };
  console.log(`  ${id.padEnd(12)} ${both.length} of ${A.pools[id].length} names were in the old pool; ${names[id].sameRecord} with the same record`);
}
if (OUT) {
  const strip = (s: Side): Any => ({ mountains: s.mountains, twelve: s.twelve, lab: s.lab });
  writeFileSync(OUT, JSON.stringify({ sides: SIDES, labs: LABS, before: strip(B), after: strip(A), migration, names }, null, 1));
  console.log(`\nwrote ${OUT}`);
}
