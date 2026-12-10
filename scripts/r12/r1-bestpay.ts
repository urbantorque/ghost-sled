// Round 12, the r1 lane (brief item 8, DECISIONS 454, the critics' rules in DECISIONS 460): what a new best time pays,
// priced on careers of the lab's pilots, runs 1 to 50, on the real sim through the game layer (scripts/playtest/
// r8career.ts, the bars harness) and on the game's own live rules.
//
// Two steps, so the slow one runs once:
//   npx tsx scripts/r12/r1-bestpay.ts --ride [--seeds 0x5e1ed,7,11] [--pilots novice,mid,expert,clumsy,stunt,improver]
//       [--runs 50] [--root <checkout>] [--dir <out dir>]
//       rides each pilot's career on each seed (take the heavy slot) and keeps, run by run, what the bars read. One
//       file a seed, careers-live-s<seed>.json, under --dir (default the main checkout's shots/r12/r1/econ, git-ignored).
//   npx tsx scripts/r12/r1-bestpay.ts --price [--dir <dir>]
//       reads every careers-live-s*.json there and prices each rule against the bars.
//
// How the careers ride (r8career.ts options, each off for the other bars):
//   - the game's live rules (rules 'live': windowrules.ts liveRules where the checkout has it, so a run after f2's
//     merge rides the window; else round 11's, as app.ts runExtra gives them), with the app's rival probe;
//   - the Daily twice a day and the Cup twice a week (a retry on the same key), and a named mountain's mirror key on
//     every other visit once it has a finish held (the mirror is the same course: app.ts flips the view and the steer);
//   - five fixed pilots and one who gets better (improver: novice for runs 1 to 15, mid to 32, expert after).
// A sandbagger is built on paper from each career (see sandbag()).
//
// What the run's own gifts line is here (app.ts giftsEarned: runPay + passBonus + bestPaid): runPay; each first pass
// at its base, doubled in Haunted Hollow (race.ts classifyPass); the grudge's premium at its settle (director.ts
// grudgeTotal, less its pass's base); and the director's extras, estimated (chained passes from the passes' ticks, 2
// each, race.ts CHAIN_GIFTS, CHAIN_TICKS; 5 a showdown won; capped at EXTRA_GIFTS_CAP, 30). The extras are an estimate:
// the slung passes and the duels' own tracker are not ridden here. Leaving extras out can only raise the economy's
// rise (they add to every run, never to the best's pay), so the rise is also given with no extras as its upper side.
// Everything the results credit (the "whole" line): that, plus missions, stars, The Twelve, the rest the save took.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { bestPayFor } from '../../src/game/progress';

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const DIR = opt('dir', 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/r1/econ');
const HAUNTED = 5;
const PASS = 5;
const CHAIN_TICKS = 180;
const CHAIN_GIFTS = 2;
const SHOWDOWN_GIFTS = 5;
const EXTRA_CAP = 30;

/** One run as the rules read it. */
interface EconRun {
  n: number;
  key: string;
  kind: 'pool' | 'mirror' | 'daily' | 'cup';
  haunted: boolean;
  time: number | null;
  /** runPay: 5 a stage line, 15 the finish. */
  base: number;
  /** First passes, each at its base (doubled in Haunted Hollow). */
  passGifts: number;
  /** The director's extras, estimated (above), and the grudge's premium. */
  extras: number;
  premium: number;
  /** Every other gift the save took this run (lifetime gifts after less before, less the passes' base it counted). */
  rest: number;
  /** The course's medal times (bronze, silver, gold) and its pool's quickest. */
  medals: [number, number, number] | null;
  fastest: number | null;
}

if (argv.includes('--ride')) {
  const { career, loadMods } = await import('../playtest/r8career');
  const ROOT = resolve(opt('root', '.'));
  const RUNS = +opt('runs', '50');
  const PILOTS = opt('pilots', 'novice,mid,expert,clumsy,stunt,improver').split(',');
  const SEEDS = opt('seeds', '0x5e1ed,7,11').split(',').map(Number);
  const M = await loadMods(ROOT);
  console.log(`rules: ${M.rules ? 'windowrules.ts liveRules (the window)' : "round 11's (app.ts runExtra)"}`);
  mkdirSync(DIR, { recursive: true });
  for (const seed of SEEDS) {
    const out: Record<string, EconRun[]> = {};
    for (const pilot of PILOTS) {
      const t = performance.now();
      let life = 0;
      const runs: EconRun[] = [];
      career(M, {
        pilot: pilot === 'improver' ? 'novice' : pilot,
        ...(pilot === 'improver' ? { pilotAt: (n: number) => (n < 15 ? 'novice' : n < 32 ? 'mid' : 'expert') } : {}),
        runs: RUNS,
        seed,
        rules: 'live',
        daily: true,
        cup: true,
        dailyRides: 2,
        cupRides: 2,
        mirror: true,
        perDay: pilot === 'mid' ? 6 : 5,
        cacheDir: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/spine/cache',
        onRun: (r) => {
          const f = r.facts;
          const kind = f.key.startsWith('daily:') ? 'daily' : f.key.startsWith('cup:') ? 'cup' : f.key.startsWith('mirror:') ? 'mirror' : 'pool';
          const haunted = f.chaos?.mood === HAUNTED;
          const dbl = haunted ? 2 : 1;
          // Chained first passes (race.ts classifyPass 6): shown passes within CHAIN_TICKS of the last shown one.
          const seen = new Set<string>();
          let chainN = 0;
          let lastShown = -1e9;
          let chain = 0;
          for (const p of f.passes) {
            if (seen.has(p.name)) continue;
            seen.add(p.name);
            if (p.muted) continue;
            chainN = p.tick - lastShown <= CHAIN_TICKS ? chainN + 1 : 1;
            if (chainN >= 2) chain += CHAIN_GIFTS;
            lastShown = p.tick;
          }
          const extras = Math.min(EXTRA_CAP, chain + SHOWDOWN_GIFTS * (f.events.showdownWon ?? 0));
          const took = r.after.lifetimeGifts - life;
          life = r.after.lifetimeGifts;
          const basePass = PASS * f.sum.ghostsPassed;
          runs.push({
            n: r.n,
            key: f.key,
            kind,
            haunted,
            time: f.finished ? f.time : null,
            base: f.sum.gifts,
            passGifts: basePass * dbl,
            extras,
            premium: f.grudgePremium ?? 0,
            rest: took - f.sum.gifts - basePass,
            medals: f.medals ? [f.medals[0], f.medals[1], f.medals[2]] : null,
            fastest: Number.isFinite(f.poolFastest) ? (f.poolFastest as number) : null,
          });
        },
      });
      out[pilot] = runs;
      console.log(`seed ${seed} ${pilot}: ${runs.length} runs in ${((performance.now() - t) / 1000).toFixed(1)} s`);
    }
    const file = resolve(DIR, `careers-live-s${seed}.json`);
    writeFileSync(file, JSON.stringify(out));
    console.log(`wrote ${file}`);
  }
  process.exit(0);
}

// ---------------------------------------------------------------- pricing the rules

/** A run as priced: its time may be a sandbagger's, and its held best is worked out again from the times. */
interface Priced {
  r: EconRun;
  time: number | null;
  before: number | undefined;
  /** A new best time as settle.ts settleBest has it: a finish, and no time held or a quicker one (a first finish is one). */
  best: boolean;
  bonus: number;
}

type Rule = { name: string; pay: (p: Omit<Priced, 'bonus'>, paidOnKey: number) => number };

const dated = (r: EconRun): boolean => r.kind === 'daily' || r.kind === 'cup';

/** The rule shipped at a2bdb617: 50 and 2 a second gained, at most 80, for any gain; a first finish pays nothing. */
const OLD: Rule = {
  name: 'a2bdb617: 50 + 2/s, at most 80, any gain, every key',
  pay: (p) => (p.best && p.before !== undefined && p.time !== null ? Math.min(80, 50 + Math.round(2 * (p.before - p.time))) : 0),
};

/** The window rules: a best pays `rate` a second for the time it takes off inside [low, bronze] (low: the gold time or
 *  the pool's quickest), in whole gifts, as credit(time) less credit(held best), so a key pays at most its window's
 *  worth whatever was ridden before. A Daily or a Cup pays a best once (`once`) or never. */
const credit = (r: EconRun, t: number | null | undefined, rate: number, low: 'gold' | 'fastest'): number => {
  if (!r.medals || t === null || t === undefined || !(t > 0)) return 0;
  const top = r.medals[0];
  const floor = low === 'gold' ? r.medals[2] : (r.fastest ?? r.medals[2]);
  return Math.floor(rate * Math.min(top - floor, Math.max(0, top - t)) + 1e-9);
};
const windowRule = (rate: number, low: 'gold' | 'fastest', dates: 'once' | 'never'): Rule => ({
  name: `${rate}/s from bronze to ${low === 'gold' ? 'gold' : 'the pool\'s quickest'}, Daily and Cup ${dates}`,
  pay: (p, paidOnKey) => {
    if (!p.best) return 0;
    if (dated(p.r) && (dates === 'never' || paidOnKey > 0)) return 0;
    const was = credit(p.r, p.before, rate, low);
    if (dated(p.r) && was > 0) return 0;
    return Math.max(0, credit(p.r, p.time, rate, low) - was);
  },
});

/** The game's own rule as built (progress.ts bestPayFor, the guard persistRun calls): it should price as its row. */
const BUILT: Rule = {
  name: 'built: progress.ts bestPayFor (2/s from bronze to gold, Daily and Cup never)',
  pay: (p) => bestPayFor({ newTime: p.best, paid: 0, trial: false, night: false, key: p.r.key, before: p.before, time: p.time, medals: (p.r.medals as [number, number, number] | null) ?? null }),
};

const RULES: Rule[] = [{ name: 'none (round 12 base)', pay: () => 0 }, OLD];
for (const rate of [1, 1.5, 2, 3]) for (const low of ['gold', 'fastest'] as const) for (const d of ['once', 'never'] as const) RULES.push(windowRule(rate, low, d));
RULES.push(BUILT);

/** A sandbagger, on paper: on each key the first finish is ridden just over the bronze time (bronze + 6 s, or the
 *  real time if slower), and each later finish one second under the held best, never quicker than the pilot really
 *  rode that run. Every other gift is the honest run's (a slower run passes a little less: this overstates the base
 *  a touch, noted where it is reported). */
function sandbag(runs: EconRun[]): (number | null)[] {
  const held = new Map<string, number>();
  return runs.map((r) => {
    if (r.time === null) return null;
    const h = held.get(r.key) ?? (r.medals ? r.medals[0] + 7 : r.time + 20);
    const t = Math.max(r.time, h - 1);
    held.set(r.key, Math.min(h, t));
    return t;
  });
}

function price(runs: EconRun[], rule: Rule, times?: (number | null)[]): Priced[] {
  const held = new Map<string, number>();
  const paid = new Map<string, number>();
  return runs.map((r, i) => {
    const time = times ? times[i] : r.time;
    const before = held.get(r.key);
    const best = time !== null && (before === undefined || time < before);
    if (best) held.set(r.key, time as number);
    const p = { r, time, before, best };
    const bonus = rule.pay(p, paid.get(r.key) ?? 0);
    if (bonus > 0) paid.set(r.key, (paid.get(r.key) ?? 0) + 1);
    return { ...p, bonus };
  });
}

/** The run's own gifts line (runPay, passes, extras, premium, the best's pay); `ex` false leaves the extras out. */
const own = (p: Priced, ex = true): number => p.r.base + p.r.passGifts + (ex ? p.r.extras : 0) + p.r.premium + p.bonus;
/** Everything the results credit. */
const whole = (p: Priced, ex = true): number => own(p, ex) + p.r.rest;

interface Bars {
  rise: number;
  riseNoExtras: number;
  bests: number;
  /** Bests whose line beats every run here that was not a best, as written (whole) and as read (own). */
  written: number;
  read: number;
  /** Bests after a run here that was not one, and how many beat that run, both ways. */
  afterOf: number;
  /** Bests on a key with at least one run that was not a best (the rest pass with nothing to beat), and their shares. */
  contested: number;
  writtenC: number;
  readC: number;
  writtenLast: number;
  readLast: number;
  perKey: Record<string, number>;
}

function bars(ps: Priced[]): Bars {
  const sum = (f: (p: Priced) => number): number => ps.reduce((s, p) => s + f(p), 0);
  const bonus = sum((p) => p.bonus);
  const b: Bars = { rise: (100 * bonus) / sum((p) => whole({ ...p, bonus: 0 })), riseNoExtras: (100 * bonus) / sum((p) => whole({ ...p, bonus: 0 }, false)), bests: 0, written: 0, read: 0, afterOf: 0, contested: 0, writtenC: 0, readC: 0, writtenLast: 0, readLast: 0, perKey: {} };
  for (const p of ps) if (p.bonus > 0) b.perKey[p.r.key] = (b.perKey[p.r.key] ?? 0) + p.bonus;
  ps.forEach((p, i) => {
    if (!p.best) return;
    b.bests++;
    const rest = ps.filter((q) => q.r.key === p.r.key && !q.best);
    if (rest.every((q) => whole(p) > whole(q))) b.written++;
    if (rest.every((q) => own(p) > own(q))) b.read++;
    if (rest.length) {
      b.contested++;
      if (rest.every((q) => whole(p) > whole(q))) b.writtenC++;
      if (rest.every((q) => own(p) > own(q))) b.readC++;
    }
    const prev = ps.slice(0, i).filter((q) => q.r.key === p.r.key).pop();
    if (prev && !prev.best) {
      b.afterOf++;
      if (whole(p) > whole(prev)) b.writtenLast++;
      if (own(p) > own(prev)) b.readLast++;
    }
  });
  return b;
}

/** Student's t at 97.5% for n - 1 degrees of freedom. */
const T975 = [0, 12.71, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086];
function ci(xs: number[]): { mean: number; lo: number; hi: number; max: number; min: number } {
  const n = xs.length;
  const mean = xs.reduce((a, b) => a + b, 0) / n;
  const sd = n > 1 ? Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : 0;
  const h = n > 1 ? (T975[Math.min(n - 1, T975.length - 1)] * sd) / Math.sqrt(n) : 0;
  return { mean, lo: mean - h, hi: mean + h, max: Math.max(...xs), min: Math.min(...xs) };
}

if (argv.includes('--price')) {
  const files = readdirSync(DIR).filter((f) => /^careers-live-s.*\.json$/.test(f));
  if (!files.length || !existsSync(DIR)) throw new Error(`no careers-live-s*.json in ${DIR}`);
  const seeds: Record<string, Record<string, EconRun[]>> = {};
  for (const f of files) seeds[f] = JSON.parse(readFileSync(resolve(DIR, f), 'utf8'));
  const pilots = Object.keys(Object.values(seeds)[0]);
  const fmt = (x: number, d = 1): string => x.toFixed(d);
  const pct = (a: number, b: number): string => (b ? `${fmt((100 * a) / b, 0)}%` : 'n/a');
  console.log(`${files.length} seeds: ${files.map((f) => f.replace(/^careers-live-s|\.json$/g, '')).join(', ')}. Pilots: ${pilots.join(', ')}, and each one sandbagged (sb).`);
  console.log('rise: all gifts a run against the base (no best pay), mean over seeds [95% interval] max; (no extras: upper side).');
  console.log('bests (a first finish counts): share beating every non-best here, as written (whole) and as read (own line), pooled.\n');
  const report: string[] = [];
  for (const rule of RULES) {
    console.log(rule.name);
    let worstHi = 0;
    let worstMax = 0;
    for (const pilot of pilots) {
      for (const sb of [false, true]) {
        const rs: Bars[] = Object.values(seeds).map((c) => bars(price(c[pilot], rule, sb ? sandbag(c[pilot]) : undefined)));
        const rise = ci(rs.map((x) => x.rise));
        const riseNo = ci(rs.map((x) => x.riseNoExtras));
        const tot = (k: keyof Bars): number => rs.reduce((s, x) => s + (x[k] as number), 0);
        const keyMax = Math.max(0, ...rs.flatMap((x) => Object.values(x.perKey)));
        // (The bars' shares seed by seed, with their interval: every non-best here, and the run before when not a best.)
        const share = (a: keyof Bars, b: keyof Bars): string => {
          const xs = rs.filter((x) => (x[b] as number) > 0).map((x) => (100 * (x[a] as number)) / (x[b] as number));
          if (xs.length < 2) return 'n/a';
          const c = ci(xs);
          return `${fmt(c.mean, 0)}% [${fmt(c.lo, 0)}, ${fmt(c.hi, 0)}]`;
        };
        worstHi = Math.max(worstHi, riseNo.hi);
        worstMax = Math.max(worstMax, riseNo.max);
        console.log(`  ${(pilot + (sb ? ' sb' : '')).padEnd(12)} rise +${fmt(rise.mean)}% [${fmt(rise.lo)}, ${fmt(rise.hi)}] max ${fmt(rise.max)} (no extras +${fmt(riseNo.mean)} [${fmt(riseNo.lo)}, ${fmt(riseNo.hi)}] max ${fmt(riseNo.max)})  bests ${tot('bests')}: every non-best written ${pct(tot('written'), tot('bests'))} read ${pct(tot('read'), tot('bests'))}; the run before written ${pct(tot('writtenLast'), tot('afterOf'))} read ${pct(tot('readLast'), tot('afterOf'))} of ${tot('afterOf')}; most one key paid ${keyMax}`);
        console.log(`               by seed: every non-best written ${share('written', 'bests')} read ${share('read', 'bests')}; with one to beat (${tot('contested')}) written ${share('writtenC', 'contested')} read ${share('readC', 'contested')}; the run before written ${share('writtenLast', 'afterOf')} read ${share('readLast', 'afterOf')}`);
      }
    }
    const line = `  => worst pilot's rise (no extras): upper 95% bound +${fmt(worstHi)}%, worst career +${fmt(worstMax)}%: ${worstHi <= 10 && worstMax <= 10 ? 'within 10%' : 'OVER 10%'}`;
    console.log(line + '\n');
    report.push(`${rule.name}: ${line.trim()}`);
  }
  console.log(report.join('\n'));
}
