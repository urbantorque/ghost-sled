import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PoolGhost, PoolRun, fallsOf, generatePool } from '../src/bot/pool';
import { MOUNTAINS } from '../src/sim/mountains';
import { hashString } from '../src/sim/prng';
import { isBigRecord, isCoreRecord, isTracksRecord, isWindowRecord, recordFromString, recordToString, replayRecord } from '../src/sim/replay';
import { SIM_VERSION, TICK_RATE } from '../src/sim/sim';

// Builds the bundled ghost pools: src/data/ghosts/<mountain>.json for every mountain.
// Run with: npx tsx scripts/generate-ghosts.ts
//
// Each ghost carries where it fell (PoolGhost.falls, what the graveyards stand on). A bot run is seeded by
// its mountain, so regenerating gives back the same records; if a run's record ever changes, the sim did.
//
// With --splits it only adds each ghost's stageTicks to the pools already on disk, from a replay of its
// own record (about a second a pool, and nothing else in the file changes). The stage medals read them
// (src/game/ladder.ts), so a pool that comes in without them needs this and no more.
//
// Round 12 (f2, notes/r12-f2.md "F1's road"): --out <dir> writes the pools there and nowhere else (a scratch run, for
// timing and measuring: never copied into src/), and --window makes them on round 12's rules, the window's bots riding
// bit 30 beside round 11's rules and lines, as a Daily's and a Cup's are made in the game. Without it, round 10's rules,
// as every bundled pool before F3.
//
// Round 12, p1 (F3, DECISIONS 454 item 2, notes/r12-p1.md): the bundled pools are made on the window, all eight:
//   npx tsx scripts/generate-ghosts.ts --five --window      then      npx tsx scripts/pool-index.ts
// Every kept rider's record is replayed (for its splits) and must end on the hash its own ride ended on, and on the
// window carry bit 30, or the pool is not written. The file keeps `hashes`, FNV-1a over those hashes in the pool's
// order, which tests/ghostpool.test.ts reckons again from the replays. Round 11's pools are kept, byte for byte, in
// tests/fixtures/pools-r11/, for the tests that replay records without bit 30.

/** The crowd; the twelve signature riders (src/bot/roster.ts) join it, and the fast end's eight (pool.ts
 *  FAST_RIDERS): 50 a mountain. */
const COUNT = 30;
const BUDGET = 110;

/** Round 9: the five's pools are the round's proof that nothing moved, so they are never written here; only the new
 *  mountains' are generated, one at a time (`--only <id>`, in the heavy slot with nothing else open). A sim break with
 *  the owner's word (a new SIM_VERSION) passes `--five` to write them again. */
const FIVE = ['pinecrest', 'frostfang', 'ember', 'sakura', 'lanternfall'];
const onlyAt = process.argv.indexOf('--only');
const ONLY = onlyAt >= 0 ? (process.argv[onlyAt + 1] ?? '').split(',') : null;
const LIST = MOUNTAINS.filter((m) => (!ONLY || ONLY.includes(m.id)) && (process.argv.includes('--five') || !FIVE.includes(m.id)));
if (!LIST.length) {
  console.log(`nothing to write: ${ONLY ? `--only ${ONLY.join(',')} names` : 'MOUNTAINS registers'} no mountain but the five, whose pools are never written without --five`);
  process.exit(0);
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outAt = process.argv.indexOf('--out');
// (--out names a folder, or the run stops before it rides: never a fall back to src/data/ghosts, nor a folder named for
// the next flag.)
const outArg = outAt >= 0 ? process.argv[outAt + 1] : undefined;
if (outAt >= 0 && (!outArg || outArg.startsWith('--'))) {
  console.error('--out wants a folder after it: nothing written');
  process.exit(2);
}
const outDir = outArg ?? join(root, 'src', 'data', 'ghosts');
// (22 December 2026, DECISIONS 504: --core makes them on the core ride, beside the window: how every bundled pool is made now,
//   npx tsx scripts/generate-ghosts.ts --five --core      then      npx tsx scripts/pool-index.ts
// Round 12's pools are kept in tests/fixtures/pools-r12/, for the tests that replay records without bit 31.)
// (DECISIONS 507: --big, the big walls beside it, sim/pipes.ts: how every bundled pool is made now.)
// (DECISIONS 516: --tracks, the Ghost Tracks beside them, sim/ghosttracks.ts: how every bundled pool is made now. The big
// walls' pools are kept in tests/fixtures/pools-big/.)
const TRACKS = process.argv.includes('--tracks');
const BIG = TRACKS || process.argv.includes('--big');
const CORE = BIG || process.argv.includes('--core');
const WINDOW = CORE || process.argv.includes('--window');
mkdirSync(outDir, { recursive: true });

const BANDS = [
  { name: 'beginner', lo: 0, hi: 0.34 },
  { name: 'mid', lo: 0.34, hi: 0.67 },
  { name: 'expert', lo: 0.67, hi: 1.01 },
];

function pad(v: string | number, n: number): string {
  return String(v).padStart(n);
}

/** Average airtime per real landing (bumps excluded), from a replay of the run. */
function airtime(r: PoolRun): { sum: number; n: number } {
  let sum = 0;
  let n = 0;
  replayRecord(r.record, (sim) => {
    for (const e of sim.events) {
      if (e.type === 'land' && !e.late && e.quality !== 'hop') {
        sum += e.airtime;
        n++;
      }
    }
  });
  return { sum, n };
}

function causes(runs: PoolRun[]): string {
  const c = new Map<string, number>();
  for (const r of runs) {
    const k = r.sim.s.crashCause ?? 'survived';
    c.set(k, (c.get(k) ?? 0) + 1);
  }
  return [...c.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k} ${v}`)
    .join(', ');
}

/** The tick each ghost crossed each stage line, from a replay: what the race will show of it. With `hashes`, the same
 *  replay's hash at its last tick is pushed there too, in the pool's order. */
function withSplits<G extends Pick<PoolGhost, 'record'>>(ghosts: readonly G[], hashes?: number[]): Array<G & { stageTicks: number[] }> {
  return ghosts.map((g) => {
    const sim = replayRecord(recordFromString(g.record));
    hashes?.push(sim.hash() >>> 0);
    return { ...g, stageTicks: [...sim.stageTicks] };
  });
}

/** Round 12 (p1, F3): FNV-1a (32 bits) over a pool's hashes in its order, each as four bytes low first, as hex: what the
 *  pool file keeps as `hashes`, so tests/ghostpool.test.ts (which reckons it the same way) can check every record
 *  replays to the hash its own ride ended on. */
function hashDigest(hashes: readonly number[]): string {
  let h = 0x811c9dc5;
  for (const v of hashes)
    for (let k = 0; k < 4; k++) {
      h ^= (v >>> (8 * k)) & 0xff;
      h = Math.imul(h, 0x01000193) >>> 0;
    }
  return h.toString(16).padStart(8, '0');
}

if (process.argv.includes('--falls')) {
  // Where each ghost fell, read again off a replay of its record (the records do not change).
  for (const m of LIST) {
    const path = join(outDir, `${m.id}.json`);
    const pool = JSON.parse(readFileSync(path, 'utf8')) as { ghosts: PoolGhost[] };
    writeFileSync(path, JSON.stringify({ ...pool, ghosts: pool.ghosts.map((g) => ({ ...g, falls: fallsOf(recordFromString(g.record)) })) }));
    console.log(`${m.name}: falls read again for ${pool.ghosts.length} ghosts`);
  }
  process.exit(0);
}

if (process.argv.includes('--splits')) {
  for (const m of LIST) {
    const path = join(outDir, `${m.id}.json`);
    const pool = JSON.parse(readFileSync(path, 'utf8')) as { ghosts: PoolGhost[] };
    writeFileSync(path, JSON.stringify({ ...pool, ghosts: withSplits(pool.ghosts) }));
    console.log(`${m.name}: stage splits added to ${pool.ghosts.length} ghosts`);
  }
  process.exit(0);
}

// (Round 12, p1, after the critic's minor 5: every mountain is made and checked before any file is written, so a refusal
// leaves the folder as it was, never half a set. Each pool's report is kept as lines, its runs let go.)
let total = 0;
const made: { id: string; json: string; lines: string[] }[] = [];
for (const m of LIST) {
  const t0 = performance.now();
  let runs: PoolRun[] = [];
  const hashes: number[] = [];
  const ghosts = withSplits(generatePool(m.seed, COUNT, hashString('bundled/' + m.id), { budgetRuns: BUDGET, mountain: MOUNTAINS.indexOf(m), report: (r) => (runs = r), window: WINDOW, core: TRACKS ? 3 : BIG ? 2 : CORE }), hashes);
  // Round 12 (p1, F3): every kept rider's record replays to the hash its own ride ended on (the live sim's, in the
  // report), and on the window every one carries bit 30; a pool that does not is not written, nor is any other.
  const live = new Map<string, number>();
  for (const r of runs) if (r.selected) live.set(recordToString(r.record), r.sim.hash() >>> 0);
  const off = ghosts.filter((g, i) => live.get(g.record) !== hashes[i]).map((g) => g.name);
  const unmarked = WINDOW ? ghosts.filter((g) => !isWindowRecord(g.record)).map((g) => g.name) : [];
  if (CORE) for (const g of ghosts) if (!isCoreRecord(g.record) || (BIG && !isBigRecord(g.record)) || (TRACKS && !isTracksRecord(g.record))) unmarked.push(g.name);
  if (off.length || unmarked.length) {
    console.error(`${m.name}: not written, and no other pool either. ${off.length} replay to another hash (${off.join(', ')}); ${unmarked.length} without bit 30 (${unmarked.join(', ')})`);
    process.exit(3);
  }
  const json = JSON.stringify({ version: 1, simVersion: SIM_VERSION, mountain: m.id, seed: m.seed, hashes: hashDigest(hashes), ghosts });
  const lines: string[] = [];
  const say = (line: string): number => lines.push(line);
  const secs = ((performance.now() - t0) / 1000).toFixed(1);
  const scores = ghosts.map((g) => g.score);
  const picked = runs.filter((r) => r.selected);
  say(`\n${m.name} (${m.id}): ${ghosts.length} ghosts from ${runs.length} runs in ${secs} s, ${(json.length / 1024).toFixed(1)} KB`);
  say(`  every record replays to its own ride's hash (digest ${hashDigest(hashes)}); ${WINDOW ? `all ${ghosts.length} carry bit 30` : "round 10's rules, none carries bit 30"}`);
  say(`  scores ${scores[0]} .. ${scores[scores.length - 1]}, median ${scores[Math.floor(scores.length / 2)]}`);
  say(`  scores: ${scores.join(' ')}`);
  say(`  pool crash causes: ${causes(picked)}`);
  say(`  moods/events: ${ghosts.filter((g) => g.mood !== 0).length} with a mood, ${ghosts.filter((g) => g.event !== 0).length} with an event; sleds ${ghosts.map((g) => g.sled).join('')}`);
  say(`  ${'band'.padEnd(9)} ${pad('runs', 4)} ${pad('avg score', 10)} ${pad('avg sec', 8)} ${pad('air s', 6)} ${pad('perfect/min', 11)} ${pad('flips/min', 9)}  crashes`);
  for (const b of BANDS) {
    const rs = runs.filter((r) => r.skill >= b.lo && r.skill < b.hi);
    if (!rs.length) continue;
    const sec = rs.reduce((a, r) => a + r.record.ticks / TICK_RATE, 0);
    const score = rs.reduce((a, r) => a + r.record.score, 0) / rs.length;
    let airSum = 0;
    let airN = 0;
    for (const r of rs) {
      const a = airtime(r);
      airSum += a.sum;
      airN += a.n;
    }
    const air = airN ? airSum / airN : 0;
    const perfects = rs.reduce((a, r) => a + r.sim.stats.perfects, 0);
    const flips = rs.reduce((a, r) => a + r.sim.stats.flips, 0);
    say(
      `  ${b.name.padEnd(9)} ${pad(rs.length, 4)} ${pad(Math.round(score), 10)} ${pad((sec / rs.length).toFixed(0), 8)} ${pad(air.toFixed(2), 6)} ${pad(((perfects * 60) / sec).toFixed(1), 11)} ${pad(((flips * 60) / sec).toFixed(1), 9)}  ${causes(rs)}`,
    );
  }
  made.push({ id: m.id, json, lines });
  console.log(`${m.id}: made and checked`);
}
for (const p of made) {
  writeFileSync(join(outDir, `${p.id}.json`), p.json);
  total += p.json.length;
  for (const line of p.lines) console.log(line);
}
console.log(`\nwrote ${LIST.length} pools, ${(total / 1024).toFixed(1)} KB total, to ${outDir}`);
