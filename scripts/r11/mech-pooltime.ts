// Round 11, the mech0 lane: what generating a mountain's ghost pool again costs (time and size), with the generator as it
// stands (the flag off), and whether it gives back the bundled pool byte for byte. Writes nothing under src/: the pool
// goes to shots/r11/mech0/pools/. A heavy job: the heavy slot.
//   npx tsx scripts/r11/mech-pooltime.ts [--mountains pinecrest,gablefall]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { generatePool } from '../../src/bot/pool';
import { MOUNTAINS } from '../../src/sim/mountains';
import { hashString } from '../../src/sim/prng';
import { recordFromString, replayRecord } from '../../src/sim/replay';
import { SIM_VERSION } from '../../src/sim/sim';
import { OUT, ROOT } from './mechlib';

const argv = process.argv.slice(2);
const i = argv.indexOf('--mountains');
const IDS = (i >= 0 ? argv[i + 1] : 'pinecrest,gablefall').split(',');
mkdirSync(`${OUT}/pools`, { recursive: true });
for (const id of IDS) {
  const m = MOUNTAINS.find((q) => q.id === id)!;
  const t0 = performance.now();
  // (As scripts/generate-ghosts.ts makes it: 30 of the crowd from 110 runs, the signature riders and the fast end.)
  const ghosts = generatePool(m.seed, 30, hashString('bundled/' + m.id), { budgetRuns: 110, mountain: MOUNTAINS.indexOf(m) }).map((g) => ({ ...g, stageTicks: [...replayRecord(recordFromString(g.record)).stageTicks] }));
  const secs = (performance.now() - t0) / 1000;
  const json = JSON.stringify({ version: 1, simVersion: SIM_VERSION, mountain: m.id, seed: m.seed, ghosts });
  writeFileSync(`${OUT}/pools/${id}.json`, json);
  const bundled = readFileSync(join(ROOT, 'src/data/ghosts', `${id}.json`), 'utf8');
  console.log(`${id}: ${ghosts.length} ghosts in ${secs.toFixed(1)} s, ${(json.length / 1024).toFixed(1)} KB; the bundled pool ${json === bundled ? 'byte for byte the same' : 'DIFFERS'}`);
}
