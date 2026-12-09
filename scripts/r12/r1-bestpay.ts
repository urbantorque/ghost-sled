// Round 12, the r1 lane (brief item 8, DECISIONS 454): does a best pay more? The economy worked out on careers of the
// lab's pilots, runs 1 to 50, on the real sim through the game layer (scripts/playtest/r8career.ts, the bars harness).
//
// Two steps, so the slow one runs once:
//   npx tsx scripts/r12/r1-bestpay.ts --ride [--runs 50] [--pilots novice,mid,expert,clumsy,stunt] [--root <checkout>]
//       rides each pilot's career (take the heavy slot) and keeps, run by run, the run's own gifts line (the stage
//       lines and the finish, runPay, and the passes), every other gift the save took (lifetime gifts), the best
//       time held before the run and the run's time. Written to --out (default under the main checkout's
//       shots/r12/r1/econ, git-ignored).
//   npx tsx scripts/r12/r1-bestpay.ts [--in <careers.json>]
//       reads that back and prices each candidate rule for a best's bonus against the brief's four tests.
//
// What is approximate, from the harness (r8career.ts header): the pilots never get better, nobody revives or doubles,
// a pass pays its base once, the director's extras (slung, chains, graveyards: at most EXTRA_GIFTS_CAP, 30, a run)
// and the grudge's premium are left out. Haunted Hollow's double pass pay is put back here from the run's mood.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const OUT = opt('out', 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/r1/econ/careers.json');
const HAUNTED = 5;
const PASS = 5;

/** One run as the bonus rules read it. */
interface EconRun {
  n: number;
  key: string;
  kind: 'pool' | 'daily' | 'cup';
  haunted: boolean;
  finished: boolean;
  time: number | null;
  /** The best time held here as the run started (null: none). */
  bestBefore: number | null;
  /** runPay: 5 a stage line, 15 the finish. */
  base: number;
  passes: number;
  /** Every gift the save took this run (lifetime gifts after less before): the line, missions, stars, duels, the rest. */
  life: number;
}

if (argv.includes('--ride')) {
  const { career, loadMods } = await import('../playtest/r8career');
  const ROOT = resolve(opt('root', '.'));
  const RUNS = +opt('runs', '50');
  const PILOTS = opt('pilots', 'novice,mid,expert,clumsy,stunt').split(',');
  const M = await loadMods(ROOT);
  const out: Record<string, EconRun[]> = {};
  for (const pilot of PILOTS) {
    const t = performance.now();
    const best: Record<string, number> = {};
    let life = 0;
    const runs: EconRun[] = [];
    career(M, {
      pilot,
      runs: RUNS,
      ...(opt('seed', '') ? { seed: Number(opt('seed', '')) } : {}),
      daily: true,
      cup: true,
      perDay: pilot === 'mid' ? 4 : 3,
      cacheDir: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/spine/cache',
      onRun: (r) => {
        const f = r.facts;
        const kind = f.key.startsWith('daily:') ? 'daily' : f.key.startsWith('cup:') ? 'cup' : 'pool';
        const bestBefore = best[f.key] ?? null;
        if (f.time !== null && (bestBefore === null || f.time < bestBefore)) best[f.key] = f.time;
        runs.push({ n: r.n + 1, key: f.key, kind, haunted: f.chaos?.mood === HAUNTED, finished: f.finished, time: f.time, bestBefore, base: f.sum.gifts, passes: f.sum.ghostsPassed, life: r.after.lifetimeGifts - life });
        life = r.after.lifetimeGifts;
      },
    });
    out[pilot] = runs;
    console.log(`${pilot}: ${runs.length} runs in ${((performance.now() - t) / 1000).toFixed(1)} s`);
  }
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(out));
  console.log(`wrote ${OUT}`);
  process.exit(0);
}

// ---------------------------------------------------------------- pricing the rules

const careers: Record<string, EconRun[]> = JSON.parse(readFileSync(opt('in', OUT), 'utf8'));

/** The run's own gifts line today: runPay and the passes (doubled in Haunted Hollow). */
const line = (r: EconRun): number => r.base + r.passes * PASS * (r.haunted ? 2 : 1);
/** A best: a finish quicker than the best held here (a first finish is a first, not a best beaten). */
const isBest = (r: EconRun): boolean => r.time !== null && r.bestBefore !== null && r.time < r.bestBefore - 0.05;
const gained = (r: EconRun): number => (r.bestBefore !== null && r.time !== null ? r.bestBefore - r.time : 0);

interface Rule {
  name: string;
  /** The bonus for a best, given the run and the pay of the pilot's runs before it (their lines and bonuses). */
  bonus(r: EconRun, before: ReadonlyArray<{ r: EconRun; paid: number }>): number;
}

/** A best's bonus: a figure and so much a second gained, at most a cap; with `top`, at least enough that the line beats
 *  the last run's here (its bonus counted) by 5. */
const rule = (a: number, perS: number, cap: number, top = false): Rule => ({
  name: `${a} + ${perS} a second, at most ${cap}${top ? ', topped up over the last run here' : ''}`,
  bonus: (r, before) => {
    if (!isBest(r)) return 0;
    let x = Math.min(cap, a + Math.round(perS * gained(r)));
    if (top) {
      const prev = before.filter((q) => q.r.key === r.key).pop();
      if (prev) x = Math.max(x, prev.paid + 5 - line(r));
    }
    return x;
  },
});

const SWEEP = argv.includes('--sweep');
const RULES: Rule[] = [{ name: 'none (round 12 base)', bonus: () => 0 }, rule(50, 5, 100), rule(20, 2, 40), rule(15, 0, 15), rule(0, 0, 0, true), rule(15, 0, 15, true), rule(25, 1, 40, true), rule(40, 2, 60, true), rule(50, 2, 80), rule(50, 2, 80, true), rule(45, 2, 80, true), rule(50, 0, 50), rule(50, 1, 60), rule(50, 1, 80), rule(55, 0, 55)];
if (SWEEP) for (const a of [20, 25, 30, 35, 40, 45, 50]) for (const p of [0, 1, 2, 5]) for (const c of [40, 50, 60, 80, 100]) if (c >= a) for (const t of [false, true]) RULES.push(rule(a, p, c, t));

const fmt = (x: number, d = 1): string => x.toFixed(d);
console.log('Runs 1 to 50 per pilot. "line": the run\'s own gifts line (stage lines, finish, passes; Haunted doubles passes).');
console.log('Bars: [as written] every best line beats every non-best line here; [as read] every best line beats the line');
console.log('of the last run here before it; [economy] all gifts a run, against the base, within 10%.\n');
const rows: string[] = [];
for (const rl of RULES) {
  const per: string[] = [];
  let allWritten = true;
  let allRead = true;
  let allMean = true;
  let worstEcon = 0;
  for (const [pilot, runs] of Object.entries(careers)) {
    const pay: Array<{ r: EconRun; paid: number; bonus: number }> = [];
    for (const r of runs) {
      const bonus = rl.bonus(r, pay);
      pay.push({ r, paid: line(r) + bonus, bonus });
    }
    const bests = pay.filter((p) => isBest(p.r));
    const rest = pay.filter((p) => !isBest(p.r));
    // As written: every best's line beats every non-best line on its mountain, before it or after.
    let written = 0;
    // As read (1): every best's line beats the last run's here, when that run was not a best. (2): a best's line beats a non-best's on the mean.
    let read = 0;
    let readOf = 0;
    for (const p of bests) {
      if (rest.filter((q) => q.r.key === p.r.key).every((q) => p.paid > q.paid)) written++;
      const i = pay.indexOf(p);
      const prev = pay.slice(0, i).filter((q) => q.r.key === p.r.key).pop();
      // (A best after a best is a best beaten: the test is against a run that was not one.)
      if (prev && !isBest(prev.r)) {
        readOf++;
        if (p.paid > prev.paid) read++;
      }
    }
    const mean = (xs: typeof pay): number => (xs.length ? xs.reduce((s2, q) => s2 + q.paid, 0) / xs.length : 0);
    const meanOk = mean(bests) > mean(rest);
    const base = runs.reduce((s2, r) => s2 + r.life, 0);
    const extra = pay.reduce((s2, q) => s2 + q.bonus, 0);
    const econ = base > 0 ? (100 * extra) / base : 0;
    worstEcon = Math.max(worstEcon, econ);
    if (written < bests.length) allWritten = false;
    if (read < readOf) allRead = false;
    if (!meanOk) allMean = false;
    per.push(`${pilot.padEnd(7)} bests ${String(bests.length).padStart(2)}  written ${written}/${bests.length}  last run ${read}/${readOf}  mean ${fmt(mean(bests))} vs ${fmt(mean(rest))}  gifts a run ${fmt(base / runs.length)} -> ${fmt((base + extra) / runs.length)} (+${fmt(econ)}%)`);
  }
  const ok = allWritten && worstEcon <= 10;
  const verdict = `as written ${allWritten ? 'pass' : 'FAIL'}; as read: last run ${allRead ? 'pass' : 'FAIL'}, mean ${allMean ? 'pass' : 'FAIL'}; economy +${fmt(worstEcon)}% at most (${worstEcon <= 10 ? 'pass' : 'FAIL'})`;
  if (!SWEEP || ok || RULES.indexOf(rl) < 8) {
    console.log(`${rl.name}`);
    for (const p of per) console.log(`  ${p}`);
    console.log(`  => ${verdict}
`);
    rows.push(`| ${rl.name} | ${verdict} |`);
  }
}

