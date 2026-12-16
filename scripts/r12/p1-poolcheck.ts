// Round 12, p1 (F3, notes/r12-p1.md "Old records" and "The pools"): replays every record in a folder of pool files and
// says, by mountain: how many carry bit 30; whether each encodes again to the string it came in; whether each replays to
// the ticks, score, distance, finish and falls its file holds; and the FNV-1a digest of the replays' hashes in the
// file's order (generate-ghosts.ts hashDigest's reckoning), against the file's own `hashes` where it keeps one.
//   npx tsx scripts/r12/p1-poolcheck.ts --pools <dir> [--label <name>]
// About 400 replays, half a minute: the heavy slot.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fallsOf } from '../../src/bot/pool';
import { MOUNTAINS } from '../../src/sim/mountains';
import { isWindowRecord, recordFromString, recordToString, replayRecord } from '../../src/sim/replay';

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const DIR = opt('pools', 'src/data/ghosts');
const LABEL = opt('label', DIR);

function digest(hashes: readonly number[]): string {
  let h = 0x811c9dc5;
  for (const v of hashes)
    for (let k = 0; k < 4; k++) {
      h ^= (v >>> (8 * k)) & 0xff;
      h = Math.imul(h, 0x01000193) >>> 0;
    }
  return h.toString(16).padStart(8, '0');
}

const t0 = performance.now();
let bad = 0;
let all = 0;
console.log(`${LABEL} (${DIR})`);
for (const m of MOUNTAINS) {
  const file = JSON.parse(readFileSync(join(DIR, `${m.id}.json`), 'utf8')) as { hashes?: string; simVersion: number; ghosts: { name: string; record: string; ticks: number; score: number; distance: number; finishTick: number; falls: number[] }[] };
  const hashes: number[] = [];
  let win = 0;
  let same = 0;
  let enc = 0;
  for (const g of file.ghosts) {
    const rec = recordFromString(g.record);
    if (isWindowRecord(g.record)) win++;
    if (recordToString(rec) === g.record) enc++;
    const sim = replayRecord(rec);
    hashes.push(sim.hash() >>> 0);
    const falls = JSON.stringify(fallsOf(rec)) === JSON.stringify(g.falls);
    if (sim.tick === g.ticks && sim.score === g.score && sim.s.finishTick === g.finishTick && Math.round(sim.distance * 10) / 10 === g.distance && falls) same++;
  }
  const n = file.ghosts.length;
  all += n;
  const d = digest(hashes);
  const kept = file.hashes ? (file.hashes === d ? `= its file's ${file.hashes}` : `NOT its file's ${file.hashes}`) : 'no digest in its file';
  if (same !== n || enc !== n || (file.hashes && file.hashes !== d)) bad++;
  console.log(`  ${m.id.padEnd(12)} ${n} records, sim v${file.simVersion}, ${win} with bit 30; ${enc} encode to their bytes; ${same} replay to their ticks, score, distance, finish and falls; replay digest ${d} (${kept})`);
}
console.log(`${all} records in ${((performance.now() - t0) / 1000).toFixed(1)} s: ${bad ? `${bad} mountains with a fault` : 'every one as its file says'}`);
process.exit(bad ? 1 : 0);
