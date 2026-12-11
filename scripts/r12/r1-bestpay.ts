// Round 12, the r1 lane (brief item 8, DECISIONS 454, the critics' rules in DECISIONS 460, the recheck's n0 to n6 and
// n28): what a new best time pays, priced on careers of the lab's pilots, runs 1 to 50, on the real sim through the game
// layer (scripts/playtest/r8career.ts, the bars harness) and on the game's own live rules, over a grid of schedules.
//
// Two steps, so the slow one runs once:
//   npx tsx scripts/r12/r1-bestpay.ts --ride [--cells d1-open,...] [--seeds <16 seeds>] [--part i/P]
//       [--pilots novice,mid,expert,clumsy,stunt,improver] [--runs 50] [--root <checkout>] [--dir <out dir>]
//       rides each pilot's career on each seed of each cell (take the heavy slot) and keeps, run by run, what the bars
//       read: one file a cell and seed, careers-<cell>-s<seed>.json under --dir (default the main checkout's
//       shots/r12/r1/econ-window, git-ignored), each with its rules, its pools' rules, its bot, its sim and its commit.
//       --part i/P rides every P-th unit from the i-th, for P processes side by side. A unit whose file already holds
//       this commit's ride is skipped, so a sitting cut short goes on where it stopped.
//   npx tsx scripts/r12/r1-bestpay.ts --price [--dir <dir>] [--out <file>]
//       reads every careers-*.json there, refuses a folder whose files were ridden on other rules, pools, bot, sim or
//       commit (the recheck's n2, n3), and prices the window's rule at each rate over the grid, into price.txt.
//
// The grid (the recheck's n0): the Daily 0, 1 or 2 times a day, the Cup as often a week (0: a player who never rides
// the events, every run on a key that pays), by the mirror never, from the game's own mirrorOpen (almanac.ts: its
// page, or its home riders beaten) on every other visit, or on every other visit once a finish is held. Cells are
// d<N>-<never|open|alt>.
//
// How the careers ride (r8career.ts options): the game's live rules (rules 'live': windowrules.ts liveRules), with the
// app's rival probe; the Daily's and the Cup's pools on the rules the app's worker asks for them (ghosts.ts poolAsk:
// the window), cached by rules and the bots' code (r8career.ts poolRules; the recheck's n1, n34), said in the ride log;
// the medals as the game reads them, settle.ts medalsFor (the recheck's n5); five fixed pilots and one who gets better
// (improver: novice for runs 1 to 15, mid to 32, expert after). Two sandbaggers are built on paper from each career
// (sandbag(), shave()).
//
// What the run's own gifts line is here (app.ts giftsEarned: runPay + passBonus + bestPaid): runPay; each first pass
// at its base, 5, doubled to 10 in Haunted Hollow (race.ts PASS_GIFTS, classifyPass); the grudge's premium at its
// settle (director.ts grudgeTotal, less its pass's base); and the director's extras, estimated (chained passes from the
// passes' ticks, 2 each, race.ts CHAIN_GIFTS, CHAIN_TICKS; 5 a showdown won; capped at EXTRA_GIFTS_CAP, 30). The
// extras are an estimate: the slung passes and the duels' own tracker are not ridden here. Leaving extras out can only
// raise the economy's rise (they add to every run, never to the best's pay), so the bar reads the rise with no extras.
// Everything the results credit (the "whole" line): that, plus missions, stars, The Twelve, the rest the save took.
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BEST_PAY_PER_S, bestPayFor } from '../../src/game/progress';

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const MAIN = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled';
const DIR = opt('dir', `${MAIN}/shots/r12/r1/econ-window`);
/** The recheck's n3: sixteen seeds, unless asked otherwise. */
const SEEDS16 = '0x5e1ed,7,11,13,17,19,23,29,31,37,41,43,47,53,59,61';
const CELLS = ['d0-never', 'd0-open', 'd0-alt', 'd1-never', 'd1-open', 'd1-alt', 'd2-never', 'd2-open', 'd2-alt'];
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

/** What a careers file was ridden on: priced only beside files ridden on the same. */
interface Meta {
  rules: string;
  pools: { window: boolean; bot: string };
  sim: number;
  commit: string;
  medals: string;
  cell: string;
  daily: number;
  cup: number;
  mirror: string;
  seed: number;
  runs: number;
  pilots: string[];
}

interface CareersFile {
  meta: Meta;
  careers: Record<string, EconRun[]>;
}

const cellOf = (c: string): { daily: number; mirror: 'never' | 'open' | 'alt' } => {
  const m = /^d([012])-(never|open|alt)$/.exec(c);
  if (!m) throw new Error(`a cell is d<0|1|2>-<never|open|alt>, not ${c}`);
  return { daily: +m[1], mirror: m[2] as 'never' | 'open' | 'alt' };
};

if (argv.includes('--ride')) {
  const { career, loadMods, poolRules } = await import('../playtest/r8career');
  const ROOT = resolve(opt('root', '.'));
  const RUNS = +opt('runs', '50');
  const PILOTS = opt('pilots', 'novice,mid,expert,clumsy,stunt,improver').split(',');
  const SEEDS = opt('seeds', SEEDS16).split(',').map(Number);
  const cells = opt('cells', CELLS.join(',')).split(',');
  const [part, parts] = opt('part', '0/1').split('/').map(Number);
  const M = await loadMods(ROOT);
  const head = execSync('git rev-parse --short=8 HEAD', { cwd: ROOT }).toString().trim();
  const dirty = execSync('git status --porcelain -- src scripts', { cwd: ROOT }).toString().trim() !== '';
  const commit = `${head}${dirty ? '+dirty' : ''}`;
  const pools = poolRules(M);
  const rules = M.rules ? 'window (windowrules.ts liveRules)' : "round 11's (app.ts runExtra)";
  console.log(`rules: ${rules}; pools: ${pools.window ? 'window' : "round 11's"}, bot ${pools.bot}; sim v${M.sim.SIM_VERSION}; commit ${commit}`);
  mkdirSync(DIR, { recursive: true });
  const units = cells.flatMap((c) => SEEDS.map((s) => ({ cell: c, seed: s }))).filter((_, i) => i % parts === part);
  for (const { cell, seed } of units) {
    const file = resolve(DIR, `careers-${cell}-s${seed}.json`);
    if (existsSync(file) && (JSON.parse(readFileSync(file, 'utf8')) as CareersFile).meta?.commit === commit && !dirty) {
      console.log(`${cell} seed ${seed}: kept (${commit})`);
      continue;
    }
    const { daily, mirror } = cellOf(cell);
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
        daily: daily > 0,
        cup: daily > 0,
        dailyRides: Math.max(1, daily),
        cupRides: Math.max(1, daily),
        mirror: mirror === 'never' ? false : mirror === 'open' ? 'open' : true,
        perDay: pilot === 'mid' ? 6 : 5,
        cacheDir: `${MAIN}/shots/r8/spine/cache`,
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
      console.log(`${cell} seed ${seed} ${pilot}: ${runs.length} runs in ${((performance.now() - t) / 1000).toFixed(1)} s`);
    }
    const meta: Meta = { rules, pools, sim: M.sim.SIM_VERSION, commit, medals: M.settle.medalsFor ? 'settle.ts medalsFor' : 'pool.map(poolTime)', cell, daily, cup: daily, mirror, seed, runs: RUNS, pilots: PILOTS };
    writeFileSync(file, JSON.stringify({ meta, careers: out } satisfies CareersFile));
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

type Rule = { name: string; pay: (p: Omit<Priced, 'bonus'>) => number };

const dated = (r: EconRun): boolean => r.kind === 'daily' || r.kind === 'cup';

/** The window's rule at a rate: a best pays `rate` a second for the time it takes off inside [gold, bronze], in whole
 *  gifts, as credit(time) less credit(held best), so a key pays at most its window's worth whatever was ridden before.
 *  A Daily or a Cup never pays. */
const credit = (r: EconRun, t: number | null | undefined, rate: number): number => {
  if (!r.medals || t === null || t === undefined || !(t > 0)) return 0;
  const [bronze, , gold] = r.medals;
  return Math.floor(rate * Math.min(Math.max(0, bronze - gold), Math.max(0, bronze - t)) + 1e-9);
};
const windowRule = (rate: number): Rule => ({
  name: `${rate}/s from bronze to gold, Daily and Cup never`,
  pay: (p) => (!p.best || dated(p.r) ? 0 : Math.max(0, credit(p.r, p.time, rate) - credit(p.r, p.before, rate))),
});

/** The game's own rule as built (progress.ts bestPayFor, the guard persistRun calls): it prices as its rate's row. */
const BUILT: Rule = {
  name: `built: progress.ts bestPayFor (${BEST_PAY_PER_S}/s from bronze to gold, Daily and Cup never)`,
  pay: (p) => bestPayFor({ newTime: p.best, paid: 0, trial: false, night: false, key: p.r.key, before: p.before, time: p.time, medals: (p.r.medals as [number, number, number] | null) ?? null }),
};

const RATES = [2, 1.75, 1.5, 1.25, 1];

/** The recheck's n6, a real sandbagger: each key's first finish ridden slow on purpose, just over the bronze time (it
 *  pays nothing), then the pilot's real times. The pay telescopes, so it draws its key's credit at its quickest time
 *  after the first, never more than the honest pilot's. */
function sandbag(runs: EconRun[]): (number | null)[] {
  const first = new Set<string>();
  return runs.map((r) => {
    if (r.time === null) return null;
    if (first.has(r.key)) return r.time;
    first.add(r.key);
    return Math.max(r.time, r.medals ? r.medals[0] + 6 : r.time + 20);
  });
}

/** A shaver, on paper: each key's first finish just over the bronze time, and each later finish one second under the
 *  held best, never quicker than the pilot really rode that run: as many paid bests as can be had. */
function shave(runs: EconRun[]): (number | null)[] {
  const held = new Map<string, number>();
  return runs.map((r) => {
    if (r.time === null) return null;
    const h = held.get(r.key) ?? (r.medals ? r.medals[0] + 7 : r.time + 20);
    const t = Math.max(r.time, h - 1);
    held.set(r.key, Math.min(h, t));
    return t;
  });
}

const VARIANTS = { honest: undefined, sb: sandbag, shave } as const;
type Variant = keyof typeof VARIANTS;

function price(runs: EconRun[], rule: Rule, times?: (number | null)[]): Priced[] {
  const held = new Map<string, number>();
  return runs.map((r, i) => {
    const time = times ? times[i] : r.time;
    const before = held.get(r.key);
    const best = time !== null && (before === undefined || time < before);
    if (best) held.set(r.key, time as number);
    const p = { r, time, before, best };
    return { ...p, bonus: rule.pay(p) };
  });
}

/** The run's own gifts line (runPay, passes, extras, premium, the best's pay); `ex` false leaves the extras out. */
const own = (p: Priced, ex = true): number => p.r.base + p.r.passGifts + (ex ? p.r.extras : 0) + p.r.premium + p.bonus;
/** Everything the results credit. */
const whole = (p: Priced, ex = true): number => own(p, ex) + p.r.rest;

interface Bars {
  /** All gifts against the base, with no extras (the bar's side), and on the keys that pay only (mountains, mirrors). */
  rise: number;
  risePaying: number;
  pay: number;
  bests: number;
  /** Bests whose line beats every run here that was not a best, as written (whole) and as read (own). */
  written: number;
  read: number;
  /** Bests on a key with at least one run that was not a best, and how many beat them all, both ways. */
  contested: number;
  writtenC: number;
  readC: number;
  /** Bests after a run here that was not one, and how many beat that run, both ways. */
  afterOf: number;
  writtenLast: number;
  readLast: number;
  keyMax: number;
  eventShare: number;
}

function bars(ps: Priced[]): Bars {
  const sum = (qs: Priced[], f: (p: Priced) => number): number => qs.reduce((s, p) => s + f(p), 0);
  const pay = sum(ps, (p) => p.bonus);
  const paying = ps.filter((p) => !dated(p.r));
  const perKey: Record<string, number> = {};
  for (const p of ps) if (p.bonus > 0) perKey[p.r.key] = (perKey[p.r.key] ?? 0) + p.bonus;
  const b: Bars = { rise: (100 * pay) / sum(ps, (p) => whole({ ...p, bonus: 0 }, false)), risePaying: paying.length ? (100 * pay) / sum(paying, (p) => whole({ ...p, bonus: 0 }, false)) : 0, pay, bests: 0, written: 0, read: 0, contested: 0, writtenC: 0, readC: 0, afterOf: 0, writtenLast: 0, readLast: 0, keyMax: Math.max(0, ...Object.values(perKey)), eventShare: (100 * (ps.length - paying.length)) / ps.length };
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

/** The recheck's n28: a share's 95% Wilson interval, which stays inside 0 to 100% (pooled over the seeds' careers, so
 *  it reads each best as its own draw: careers are clusters, and the interval is a little narrow for that). */
function wilson(x: number, n: number): string {
  if (n === 0) return 'n/a';
  const z = 1.96;
  const p = x / n;
  const d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d;
  const h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return `${Math.round(100 * p)}% [${Math.round(100 * (c - h))}, ${Math.round(100 * (c + h))}] of ${n}`;
}

if (argv.includes('--price')) {
  if (!existsSync(DIR)) throw new Error(`no folder ${DIR}`);
  const files = readdirSync(DIR).filter((f) => /^careers-.*\.json$/.test(f));
  if (!files.length) throw new Error(`no careers-*.json in ${DIR}`);
  const read = files.map((f) => ({ f, c: JSON.parse(readFileSync(resolve(DIR, f), 'utf8')) as CareersFile }));
  // (The recheck's n2, n3: one folder, one set of rules. A file without its rules, or ridden on others, stops the
  // pricing: round 11's careers and the window's never mix in one figure again.)
  const sig = (m: Meta | undefined): string => (m ? `${m.rules} | pools ${m.pools.window ? 'window' : "round 11's"}, bot ${m.pools.bot} | sim v${m.sim} | medals ${m.medals} | commit ${m.commit}` : 'no rules recorded');
  const sigs = [...new Set(read.map((x) => sig(x.c.meta)))];
  if (sigs.length !== 1 || !read[0].c.meta) throw new Error(`mixed rules in ${DIR}, not priced:\n${sigs.map((s) => `  ${s}: ${read.filter((x) => sig(x.c.meta) === s).map((x) => x.f).join(', ')}`).join('\n')}`);
  const cells = CELLS.filter((c) => read.some((x) => x.c.meta.cell === c));
  const byCell = (c: string): Record<string, EconRun[]>[] => read.filter((x) => x.c.meta.cell === c).map((x) => x.c.careers);
  const pilots = read[0].c.meta.pilots;
  const lines: string[] = [];
  const say = (s = ''): void => {
    lines.push(s);
    console.log(s);
  };
  const fmt = (x: number, d = 1): string => x.toFixed(d);
  say(`rules: ${sigs[0]}`);
  say(`cells: ${cells.map((c) => `${c} (${byCell(c).length} seeds)`).join(', ')}. Pilots: ${pilots.join(', ')}; each also sandbagged (sb: a slow first finish, then real times) and shaved (shave: a second under the held best each time).`);
  say(`the bar: the worst pilot's rise in all gifts against the base, no extras, upper 95% bound over the seeds, at most +10%.`);
  say('');

  // The grid: each cell's worst pilot (honest, sb or shave) at each rate.
  const at = (c: string, rule: Rule, pilot: string, v: Variant): Bars[] => byCell(c).map((k) => bars(price(k[pilot], rule, VARIANTS[v]?.(k[pilot]))));
  type Cell = { hi: number; max: number; who: string; payHi: number; payWho: string; events: number };
  const grid = new Map<string, Cell>();
  for (const rate of RATES) {
    for (const c of cells) {
      const cell: Cell = { hi: -1, max: 0, who: '', payHi: -1, payWho: '', events: 0 };
      for (const pilot of pilots)
        for (const v of Object.keys(VARIANTS) as Variant[]) {
          const rs = at(c, windowRule(rate), pilot, v);
          const r = ci(rs.map((x) => x.rise));
          const rp = ci(rs.map((x) => x.risePaying));
          if (r.hi > cell.hi) Object.assign(cell, { hi: r.hi, who: `${pilot}${v === 'honest' ? '' : ` ${v}`}` });
          cell.max = Math.max(cell.max, r.max);
          if (rp.hi > cell.payHi) Object.assign(cell, { payHi: rp.hi, payWho: `${pilot}${v === 'honest' ? '' : ` ${v}`}` });
          if (v === 'honest') cell.events = Math.max(cell.events, ci(rs.map((x) => x.eventShare)).mean);
        }
      grid.set(`${rate}|${c}`, cell);
    }
  }
  say('The grid: each cell\'s worst pilot, upper 95% bound of the rise (worst career), and on the keys that pay alone.');
  for (const rate of RATES) {
    say(`  ${rate}/s${rate === BEST_PAY_PER_S ? ' (built)' : ''}`);
    for (const c of cells) {
      const g = grid.get(`${rate}|${c}`)!;
      say(`    ${c.padEnd(9)} +${fmt(g.hi)}% (${g.who}; worst career +${fmt(g.max)})  on paying keys +${fmt(g.payHi)}% (${g.payWho})  events up to ${fmt(g.events, 0)}% of runs${g.hi > 10 ? '  OVER' : ''}`);
    }
    const worst = cells.map((c) => ({ c, g: grid.get(`${rate}|${c}`)! })).sort((a, b) => b.g.hi - a.g.hi)[0];
    say(`    => worst cell ${worst.c}: +${fmt(worst.g.hi)}% (${worst.g.who}): ${worst.g.hi <= 10 ? 'within 10%' : 'OVER 10%'}`);
  }
  const ships = RATES.find((rate) => cells.every((c) => grid.get(`${rate}|${c}`)!.hi <= 10)) ?? null;
  say(`  => the highest rate whose worst cell holds the bar: ${ships === null ? 'none of these' : `${ships}/s`}; built: ${BEST_PAY_PER_S}/s.`);
  say('');

  // The built rule must price as its rate's row.
  for (const c of cells) {
    const diff = byCell(c).some((k) => pilots.some((p) => price(k[p], BUILT).some((q, i) => q.bonus !== price(k[p], windowRule(BEST_PAY_PER_S))[i].bonus)));
    if (diff) say(`!! ${c}: progress.ts bestPayFor does not price as the ${BEST_PAY_PER_S}/s row`);
  }

  // Each cell in full at the rate that ships (and at the built rate when that is another).
  for (const rate of [...new Set([ships ?? RATES[RATES.length - 1], BEST_PAY_PER_S])]) {
    say(`Each cell at ${rate}/s: the rise [95% interval] worst career; on paying keys; the pay a career (mean, most); the bests' bars (c), pooled, with 95% Wilson intervals.`);
    for (const c of cells) {
      say(`  ${c}`);
      for (const pilot of pilots)
        for (const v of Object.keys(VARIANTS) as Variant[]) {
          const rs = at(c, windowRule(rate), pilot, v);
          const r = ci(rs.map((x) => x.rise));
          const rp = ci(rs.map((x) => x.risePaying));
          const pay = ci(rs.map((x) => x.pay));
          const tot = (k: keyof Bars): number => rs.reduce((s, x) => s + (x[k] as number), 0);
          const keyMax = Math.max(...rs.map((x) => x.keyMax));
          say(`    ${(pilot + (v === 'honest' ? '' : ` ${v}`)).padEnd(14)} +${fmt(r.mean)}% [${fmt(r.lo)}, ${fmt(r.hi)}] max ${fmt(r.max)}; paying keys +${fmt(rp.mean)}% [${fmt(rp.lo)}, ${fmt(rp.hi)}]; pay ${fmt(pay.mean, 0)} (most ${fmt(pay.max, 0)}, one key ${keyMax})`);
          if (v === 'honest') say(`${''.padEnd(20)}bests ${tot('bests')}: beat every non-best here written ${wilson(tot('written'), tot('bests'))}, read ${wilson(tot('read'), tot('bests'))}; with one to beat written ${wilson(tot('writtenC'), tot('contested'))}, read ${wilson(tot('readC'), tot('contested'))}; the run before written ${wilson(tot('writtenLast'), tot('afterOf'))}, read ${wilson(tot('readLast'), tot('afterOf'))}`);
        }
    }
    say('');
  }

  // The recheck's n6: what a real sandbagger draws against the honest pilot, career by career, at the built rate.
  say(`The sandbagger (n6) at ${BEST_PAY_PER_S}/s: a slow first finish on each key, then the pilot's real times, against the same career honest.`);
  for (const c of cells) {
    let same = 0;
    let less = 0;
    let more = 0;
    let shaveMore = 0;
    let lost = 0;
    let all = 0;
    for (const k of byCell(c))
      for (const pilot of pilots) {
        const h = price(k[pilot], BUILT).reduce((s, p) => s + p.bonus, 0);
        const s = price(k[pilot], BUILT, sandbag(k[pilot])).reduce((s2, p) => s2 + p.bonus, 0);
        const sh = price(k[pilot], BUILT, shave(k[pilot])).reduce((s2, p) => s2 + p.bonus, 0);
        if (s === h) same++;
        else if (s < h) less++;
        else more++;
        if (sh > h) shaveMore++;
        lost += h - s;
        all += h;
      }
    say(`  ${c.padEnd(9)} ${same + less + more} careers: the sandbagger drew the same as honest in ${same}, less in ${less}, more in ${more}, and gave up ${lost} of the honest ${all} gifts; the shaver drew more than honest in ${shaveMore}`);
  }
  const out = opt('out', resolve(DIR, 'price.txt'));
  writeFileSync(out, `${lines.join('\n')}\n`);
  console.log(`\nwrote ${out}`);
}
