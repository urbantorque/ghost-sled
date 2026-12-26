// The six sleds against each other: npx tsx scripts/tracks/sleds.ts <ids>
// Sixty riders a mountain (ten good ones on each sled, the same ten): the middle time on each, and who holds the top twelve.
import { MOUNTAINS } from '../../src/sim/mountains';
import { ChaosEvent, Mood } from '../../src/sim/chaos';
import { runBot } from '../../src/bot/bot';

const NAMES = ['Flyer', 'Whirl', 'Lodge', 'Comet', 'Wisp', 'Tray'];
const N = Number(process.env.N ?? 10);
for (const id of process.argv[2].split(',')) {
  const m = MOUNTAINS.find((q) => q.id === id)!;
  const all: { sled: number; t: number }[] = [];
  const falls = [0, 0, 0, 0, 0, 0];
  let dnf = 0;
  for (let sled = 0; sled < 6; sled++)
    for (let k = 0; k < N; k++) {
      const { sim } = runBot(m.seed, { mood: Mood.None, event: ChaosEvent.None, seed: 500 + k }, { name: 'Lab', seed: 3100 + k * 31, skill: 0.55 + (0.4 * k) / (N - 1), sled }, 60 * 300, undefined, { window: true, core: 3 });
      if (!sim.finished) dnf++;
      else all.push({ sled, t: sim.s.finishTick / 60 });
      falls[sled] += sim.s.falls / N;
    }
  const mid = NAMES.map((_, s) => {
    const a = all.filter((r) => r.sled === s).map((r) => r.t).sort((x, y) => x - y);
    return a[a.length >> 1] ?? NaN;
  });
  const top = [...all].sort((a, b) => a.t - b.t).slice(0, 12);
  console.log(`${id.padEnd(12)} ${NAMES.map((n, s) => `${n} ${mid[s].toFixed(1)} f${falls[s].toFixed(1)} top${top.filter((r) => r.sled === s).length}`).join(' | ')}${dnf ? `  DNF ${dnf}` : ''}`);
}
