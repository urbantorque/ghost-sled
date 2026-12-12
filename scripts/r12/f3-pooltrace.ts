// Round 12, f3 (notes/r12-f3.md, "Market Day's bot", the critics' n12): where a scratch window pool's riders score. The
// pool's runs as generate-ghosts.ts rides them (COUNT 30, BUDGET 110, its seed), every run reported (not only the 53
// kept), each replayed for its score down a stretch and its biggest single gain. Run on a tree by its root (argv), so
// the same script reads an export of 283f274f and this branch.
//
//   npx tsx scripts/r12/f3-pooltrace.ts --root <tree> --mountain gablefall --from 1080 --to 1450 [--window]
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const ROOT = resolve(opt('root', '.'));
const ID = opt('mountain', 'gablefall');
const FROM = +opt('from', '1080');
const TO = +opt('to', '1450');
const WINDOW = argv.includes('--window');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
/** A tree's module by its path from the root (tsx needs a file URL). */
const load = (p: string): Promise<Any> => import(pathToFileURL(resolve(ROOT, p)).href);
const main = async (): Promise<void> => {
  const { generatePool } = (await load('src/bot/pool.ts')) as Any;
  const { MOUNTAINS } = (await load('src/sim/mountains.ts')) as Any;
  const { hashString } = (await load('src/sim/prng.ts')) as Any;
  const { replayRecord } = (await load('src/sim/replay.ts')) as Any;
  const m = MOUNTAINS.find((q: Any) => q.id === ID);
  let runs: Any[] = [];
  generatePool(m.seed, 30, hashString('bundled/' + m.id), { budgetRuns: 110, mountain: MOUNTAINS.indexOf(m), report: (r: Any) => (runs = r), window: WINDOW });
  const rows: Any[] = [];
  for (const r of runs) {
    let inside = 0;
    let big = 0;
    let bigAt = 0;
    let last = 0;
    replayRecord(r.record, (sim: Any) => {
      const d = sim.score - last;
      last = sim.score;
      if (sim.s.z >= FROM && sim.s.z <= TO) inside += d;
      if (d > big) {
        big = d;
        bigAt = sim.s.z;
      }
    });
    rows.push({ skill: r.skill, score: r.record.score, secs: r.record.ticks / 60, kept: !!r.selected, inside, big, bigAt, crash: r.sim.s.crashCause ?? 'survived' });
  }
  const bands = [
    ['beginner', 0, 0.34],
    ['mid', 0.34, 0.67],
    ['expert', 0.67, 1.01],
  ] as const;
  for (const [name, lo, hi] of bands) {
    const rs = rows.filter((q) => q.skill >= lo && q.skill < hi);
    const mean = (f: (q: Any) => number): number => rs.reduce((a, q) => a + f(q), 0) / (rs.length || 1);
    console.log(`${name}: ${rs.length} runs, mean score ${Math.round(mean((q) => q.score))}, of it ${FROM} to ${TO} m ${Math.round(mean((q) => q.inside))}`);
  }
  const top = [...rows].sort((a, b) => b.score - a.score).slice(0, 15);
  console.log('the 15 best scores: skill, score, of it in the stretch, the biggest single gain and where, kept, the end');
  for (const q of top) console.log(`  ${q.skill.toFixed(2)} ${q.score} ${Math.round(q.inside)} ${Math.round(q.big)}@${Math.round(q.bigAt)} ${q.kept ? 'kept' : '-'} ${q.crash} ${q.secs.toFixed(1)} s`);
  console.log(`all ${rows.length} scores: ${rows.map((q) => q.score).join(' ')}`);
};
void main();
