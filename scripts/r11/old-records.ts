// Round 11, mech1: pins round 10's records as the new code must replay them. Before the sim was opened (b42ecab) this
// printed, for two bundled records a mountain that carry a stolen wisp, their index in the pool and the hash their
// replay ends on; tests/r11open.test.ts holds those figures.
//   npx tsx scripts/r11/old-records.ts
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LogEvent, decodeLog } from '../../src/sim/input';
import { MOUNTAINS } from '../../src/sim/mountains';
import { recordFromString, replayRecord } from '../../src/sim/replay';

const out: Record<string, [number, number][]> = {};
for (const m of MOUNTAINS) {
  const pool = JSON.parse(readFileSync(join(process.cwd(), 'src', 'data', 'ghosts', `${m.id}.json`), 'utf8')) as { ghosts: { record: string }[] };
  const picks: [number, number][] = [];
  for (let i = 0; i < pool.ghosts.length && picks.length < 2; i++) {
    const rec = recordFromString(pool.ghosts[i].record);
    const steals = [...decodeLog(rec.inputs).events.values()].flat().filter((e) => e === LogEvent.Steal).length;
    if (!steals) continue;
    picks.push([i, replayRecord(rec).hash()]);
  }
  out[m.id] = picks;
}
console.log(JSON.stringify(out));
