// Greenlight review: how long a beginner rides before each mountain opens. One pilot a process, so several can ride
// side by side:   node scripts/playtest/gl-run.mjs scripts/playtest/gl-career.ts --pilot novice --runs 12
import { MOUNTAINS } from '../../src/sim/mountains';
import { career, loadMods } from './r8career';

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : d);
const M = await loadMods(opt('root', '.'));
const pilot = opt('pilot', 'novice');
const runs = career(M, { pilot, runs: +opt('runs', '12'), seed: +opt('seed', '0'), daily: false, cup: false, perDay: 12 } as never);
let clock = 0;
const had = new Set<string>(MOUNTAINS.filter((m) => m.unlockGhosts === 0).map((m) => m.id));
for (const r of runs) {
  clock += r.facts.time ?? 0;
  const you = { time: r.facts.time, distance: r.facts.distance };
  const place = 1 + r.facts.field.filter((q) => q.kind !== 'you' && M.standing.aheadOf({ time: q.time, distance: q.distance }, you)).length;
  const now = (r.after.open as string[]).filter((id) => !had.has(id) && had.add(id));
  console.log(`${pilot} run ${String(r.n).padStart(2)}  ${r.facts.key.slice(0, 10).padEnd(10)}  ${String((r.facts.time ?? 0).toFixed(0)).padStart(4)} s  ${place}/${r.facts.field.length + 1}  passed ${r.after.ghostsPassed}  clock ${(clock / 60).toFixed(1)} min${now.length ? '  OPENS ' + now.join(', ') : ''}`);
}
