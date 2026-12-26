import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generatePool } from '../src/bot/pool';
import { DAY_HILLS, mountainById } from '../src/sim/mountains';
import { hashString } from '../src/sim/prng';
import { isTracksRecord, recordFromString, replayRecord } from '../src/sim/replay';
import { SIM_VERSION } from '../src/sim/sim';
import { SLED_SHOP } from '../src/game/tracks';

// Today's Race's riders (DECISIONS 520): src/data/today/<hill>-<sled>.json, twelve riders for every hill a day can fall on and
// every sled it can lend, all on that sled and in clear weather. The game used to ride them in a worker on the player's own
// device, minutes of work on a phone, so the race opened late and a friend's link waited for it. Now the day's file is a
// dozen kilobytes. Run with:
//   npx tsx scripts/today-pools.ts [--only hill,hill]
// after anything that changes how the sim rides, beside generate-ghosts.ts. Same source, same files.

const at = process.argv.indexOf('--only');
const only = at >= 0 ? (process.argv[at + 1] ?? '').split(',') : null;
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'today');
mkdirSync(out, { recursive: true });

const CROWD = 10;
const FAST = 2;
for (const hill of DAY_HILLS) {
  if (only && !only.includes(hill)) continue;
  const m = mountainById(hill)!;
  const line: string[] = [];
  for (const { index: sled, key } of SLED_SHOP) {
    const ghosts = generatePool(m.seed, CROWD, hashString(`today/${hill}/${sled}`), { budgetRuns: 30, riders: 0, fast: FAST, fastTries: 6, sled, window: true, core: 3 });
    for (const g of ghosts) {
      const sim = replayRecord(recordFromString(g.record));
      if (!sim.finished || sim.s.finishTick !== g.finishTick || g.sled !== sled || !isTracksRecord(g.record)) throw new Error(`${hill} ${key} ${g.name}: not the ride it was kept as`);
    }
    const times = ghosts.map((g) => g.finishTick / 60).sort((a, b) => a - b);
    writeFileSync(join(out, `${hill}-${sled}.json`), JSON.stringify({ version: 1, simVersion: SIM_VERSION, hill, sled, seed: m.seed, ghosts }));
    line.push(`${key} ${ghosts.length}: ${times[0].toFixed(1)} to ${times[times.length - 1].toFixed(1)}, half ${times[Math.floor(times.length / 2)].toFixed(1)}`);
  }
  console.log(`${hill}\n  ${line.join('\n  ')}`);
}
