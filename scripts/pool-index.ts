// Round 10, the load lane: writes src/game/poolindex.json, the small index of the bundled ghost pools that the first
// script carries (src/game/pools.ts). It is every pool rider without the record: the title's ladders, The Twelve's
// times, the medals and the graveyards read these, and the records come in a chunk per mountain when a run or the
// title's reel needs them. Run it after the pools change (scripts/generate-ghosts.ts); tests/pools.test.ts fails
// until it is run.
//   npx tsx scripts/pool-index.ts [--out <dir>]
// (Round 12, f2: --out <dir> reads the pools a scratch generate-ghosts wrote there and writes its index beside them,
// <dir>/poolindex.json, never src/game/poolindex.json.)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { INDEX_FIELDS, indexRow } from '../src/game/poolrows';
import type { PoolGhostData } from '../src/game/ghostdata';

const outAt = process.argv.indexOf('--out');
const scratch = outAt >= 0 ? process.argv[outAt + 1] : '';
// (--out names a folder, or nothing is written: never src/game/poolindex.json in its place.)
if (outAt >= 0 && (!scratch || scratch.startsWith('--'))) {
  console.error('--out wants a folder after it: nothing written');
  process.exit(2);
}
const dir = scratch || join(process.cwd(), 'src/data/ghosts');
const out = scratch ? join(scratch, 'poolindex.json') : join(process.cwd(), 'src/game/poolindex.json');
const ids = readdirSync(dir)
  .filter((f) => f.endsWith('.json') && f !== 'poolindex.json')
  .map((f) => f.replace(/\.json$/, ''))
  .sort();
const lines = ids.map((id) => {
  const pool = (JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8')) as { ghosts?: PoolGhostData[] }).ghosts ?? [];
  return `    ${JSON.stringify(id)}: ${JSON.stringify(pool.map(indexRow))}`;
});
writeFileSync(out, `{\n  "fields": ${JSON.stringify(INDEX_FIELDS)},\n  "pools": {\n${lines.join(',\n')}\n  }\n}\n`);
console.log(`wrote ${ids.length} pools' index to ${out} (${(readFileSync(out).length / 1024).toFixed(1)} KiB)`);
