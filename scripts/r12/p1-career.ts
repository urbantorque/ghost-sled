// Round 12, p1 (notes/r12-p1.md "Pinecrest's first minute"): r8bars' own career (the mid pilot, 50 runs, the Daily
// from its second day and the Cup from its second week), read run by run against "always one run away": for each of
// its first 30 runs, the goals reachable next run, and what the results' one button names.
//   node --import tsx --import ./scripts/r12/f3-viteenv.mjs scripts/r12/p1-career.ts [--runs 30]
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { barOneRunAway, career, loadMods } from '../playtest/r8career';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const N = Number(argv[argv.indexOf('--runs') + 1] || 30);
const M: Any = await loadMods('.');
// (Each settle's own goals, as the spine ranks them, for the runs whose button names none of the harness's near goals.)
const settles: Any[] = [];
if (M.rank?.settleSpine) {
  const orig = M.rank.settleSpine;
  M.rank = { ...M.rank, settleSpine: (d: Any, run: Any, ...rest: Any[]) => {
    const r = orig(d, run, ...rest);
    settles.push({ key: run.key, goals: r.goals, primary: r.primary });
    return r;
  } };
}
const runs: Any[] = career(M, { pilot: 'mid', runs: 50, perDay: 4, daily: true, cup: true, cacheDir: join(tmpdir(), 'ghostsled-r8bars') });
const first = runs.slice(0, N);
const b = barOneRunAway(first);
console.log(`one run away: ${b.primaryNames} of ${b.runs} name a near goal in the one button; ${b.withNear} have one; none on ${b.none.join(', ') || '-'}`);
for (const r of first) {
  const near = r.goals.filter((g: Any) => g.reachable);
  const sp = r.results.spinePrimary;
  const ok = sp ? near.some((g: Any) => sp.kind === g.kind && g.names.some((nm: string) => sp.names.includes(nm))) : near.some((g: Any) => g.names.some((nm: string) => (r.results.primary ?? '').includes(nm)));
  const st = settles[r.n - 1];
  if (!ok && st) console.log(`     the spine's goals (${st.key}): ${st.goals.map((g: Any) => `${g.kind} "${g.names.join('/')}" ${g.reachable ? 'reach' : 'far'} gap ${Number(g.gap).toFixed(2)}${g.here === false ? ' elsewhere' : ''}`).join('; ')}`);
  console.log(`  ${String(r.n).padStart(2)} ${r.facts.key.padEnd(18)} place ${r.facts.field.filter((q: Any) => q.passed).length} passed; ${ok ? 'names' : 'MISSES'}: primary "${r.results.primary ?? ''}" ${sp ? `(spine ${sp.kind}: ${sp.names.join('/')})` : ''}; near ${near.map((g: Any) => `${g.kind}:${g.names.join('/')}`).join(', ') || '-'}`);
}
