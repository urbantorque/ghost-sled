// Round 12, p1 (F3, notes/r12-p1.md "The first run"): one first run's first 30 s, read on two sets of pools: the field
// as laid (slowest first; the opener is the last, the quickest record), and each second the rider's metres and each
// rider's gap to it (r8career's trace), so where the first pass comes, or does not, can be read.
//   node --import tsx --import ./scripts/r12/f3-viteenv.mjs scripts/r12/p1-opener.ts --before <dir> [--after <dir>]
//        [--pilot clumsy-prompted] [--seed 1234] [--mountain pinecrest] [--live]
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { firstRun, loadMods } from '../playtest/r8career';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const SETS = { before: opt('before', ''), after: opt('after', 'src/data/ghosts') };
const PILOT = opt('pilot', 'clumsy-prompted');
const SEED = Number(opt('seed', '1234'));
const ID = opt('mountain', 'pinecrest');
const LIVE = argv.includes('--live');
const M: Any = await loadMods('.');
const ids: string[] = M.mountains.MOUNTAINS.map((m: Any) => m.id);
const mi = ids.indexOf(ID);
for (const [name, dir] of Object.entries(SETS)) {
  if (!dir) continue;
  for (const id of ids) M.pools[id] = M.slow.withSlowRiders((JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8')) as { ghosts: Any[] }).ghosts ?? [], id);
  const f = firstRun(M, PILOT, SEED, mi, LIVE);
  console.log(`\n${name}: ${PILOT} ${SEED} on ${ID}${LIVE ? ' (live rules)' : ''}; first pass ${f.firstPass === null ? '-' : (f.firstPass / 60).toFixed(1)} s, first perfect ${f.firstPerfect === null ? '-' : (f.firstPerfect / 60).toFixed(1)}, first dash ${f.firstDash === null ? '-' : (f.firstDash / 60).toFixed(1)}`);
  console.log(`  finished ${f.finished}, ${f.time === null ? '-' : f.time.toFixed(1)} s; stages ${f.stageSeconds.map((x: number) => x.toFixed(1)).join(' / ')} s; tumbles ${f.tumbles}, wards ${f.wards}; events ${JSON.stringify(f.events)}`);
  console.log(`  the field (as ridden): ${f.field.map((q: Any) => `${q.name} ${q.kind} ${q.time === null ? '-' : q.time.toFixed(1)}${q.passed ? ' passed' : ''}`).join(', ')}`);
  console.log(`  passes: ${f.passes.slice(0, 6).map((p: Any) => `${(p.tick / 60).toFixed(1)} s ${p.name}${p.muted ? ' (muted)' : ''}`).join(', ')}`);
  console.log('  s    z   gaps to each rider, m (slowest first; the opener last)');
  for (const row of f.trace) if (row[0] % 2 === 0) console.log(`  ${String(row[0]).padStart(2)} ${String(row[1]).padStart(4)}   ${row.slice(2).map((g: number) => String(g).padStart(4)).join(' ')}`);
}
