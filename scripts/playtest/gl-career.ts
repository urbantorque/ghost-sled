// Greenlight review: how long a beginner rides before each mountain opens. One pilot a process, so several can ride
// side by side:   node scripts/playtest/gl-run.mjs scripts/playtest/gl-career.ts --pilot novice --runs 12
// The runs ride the game's live rules, the first as the game rides it: to the first stage's line. --whole rides the
// first down the whole mountain, as it was before that.
import { MOUNTAINS } from '../../src/sim/mountains';
import { career, loadMods } from './r8career';

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : d);
const M = await loadMods(opt('root', '.'));
const pilot = opt('pilot', 'novice');
const had = new Set<string>(MOUNTAINS.filter((m) => m.unlockGhosts === 0).map((m) => m.id));
for (const seed of opt('seed', '0').split(',')) {
  let clock = 0;
  const open = new Set(had);
  for (const r of career(M, { pilot, runs: +opt('runs', '12'), seed: +seed, daily: false, cup: false, perDay: 12, rules: 'live', short: !argv.includes('--whole'), shortOpen: argv.includes('--open') ? +opt('open', '0') : undefined })) {
    clock += r.facts.seconds;
    const you = { time: r.facts.time, distance: r.facts.distance };
    const field = r.facts.field.filter((q) => q.kind !== 'you');
    const place = 1 + field.filter((q) => M.standing.aheadOf({ time: q.time, distance: q.distance }, you)).length;
    // (The riders either side of you at the line, in seconds: how close the finish was.)
    const gaps = r.facts.time === null ? [] : field.filter((q) => q.time !== null).map((q) => (q.time as number) - (r.facts.time as number));
    const near = gaps.length ? Math.min(...gaps.map(Math.abs)).toFixed(1) : '-';
    const now = (r.after.open as string[]).filter((id) => !open.has(id) && open.add(id));
    // (The guard's gap at the line: plus, they won by it.)
    const g = field.find((q) => q.guard);
    const guard = !g ? '' : r.facts.time === null || g.time === null ? '  guard wreck' : `  guard ${(r.facts.time - g.time).toFixed(1)}`;
    const end = r.facts.time === null ? `wreck ${r.facts.distance.toFixed(0)} m` : `${r.facts.time.toFixed(0)} s`;
    console.log(`${pilot} ${seed} run ${String(r.n).padStart(2)}  ${r.facts.key.slice(0, 10).padEnd(10)}  ${end.padStart(12)}  ${place}/${field.length + 1}  nearest ${near} s  within 1.5 s ${Math.round((100 * r.facts.close) / Math.max(1, r.facts.raced))}%  in view ${Math.round((100 * r.facts.inView) / Math.max(1, r.facts.raced))}%  led ${Math.round((100 * r.facts.led) / Math.max(1, r.facts.raced))}%  hunted ${r.facts.led ? Math.round((100 * r.facts.hunted) / r.facts.led) : 0}%  company ${Math.round((100 * r.facts.company) / Math.max(1, r.facts.raced))}%  alone ${(r.facts.alone / 60).toFixed(0)} s  wall ${Math.round((100 * r.facts.wall) / Math.max(1, r.facts.raced))}%  passed ${r.facts.sum.ghostsPassed}  falls ${r.facts.tumbles}${guard}  clock ${(clock / 60).toFixed(1)} min${now.length ? '  OPENS ' + now.join(', ') : ''}`);
  }
}
