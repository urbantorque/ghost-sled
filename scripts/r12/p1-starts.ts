// Round 12, p1 (F3, notes/r12-p1.md "The first run"): how far a pool's records have come at 3, 6 and 10 s, before and
// after, for the riders a first run's openers are drawn from (field.ts firstRoles: 1.05 to 1.3 times the mountain's
// FIRST_RUN_PACE) and for the whole pool. A first run's opener never rides faster than its own record (pacer.ts), and a
// pass inside the start's muted 6 s (race.ts START_TICKS) is not shown, so a record slower off the line is passed
// before the field is heard. About 800 replays, each stopped at 10 s: light.
//   npx tsx scripts/r12/p1-starts.ts --before <dir> --after <dir>
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FIRST_RUN_PACE, finishZOfKey, poolTime } from '../../src/game/field';
import type { PoolGhostData } from '../../src/game/ghostdata';
import { MOUNTAINS } from '../../src/sim/mountains';
import { recordFromString, replayRecord } from '../../src/sim/replay';

const argv = process.argv.slice(2);
const opt = (k: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : '';
};
const AT = [3, 6, 10];
const med = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : NaN;
};
class Done extends Error {}
function zAt(record: string): number[] {
  const out: number[] = [];
  try {
    replayRecord(recordFromString(record), (sim) => {
      if (sim.tick === AT[out.length] * 60) {
        out.push(sim.s.z);
        if (out.length === AT.length) throw new Done();
      }
    });
  } catch (e) {
    if (!(e instanceof Done)) throw e;
  }
  return out;
}
console.log('metres from the line at 3 / 6 / 10 s (median), the opener band (1.05 to 1.3 x FIRST_RUN_PACE) and the whole pool');
for (const m of MOUNTAINS) {
  const z = finishZOfKey(m.id);
  const a = FIRST_RUN_PACE[m.id];
  const row: string[] = [];
  for (const dir of [opt('before'), opt('after')]) {
    const pool = (JSON.parse(readFileSync(join(dir, `${m.id}.json`), 'utf8')) as { ghosts: PoolGhostData[] }).ghosts;
    const all = pool.map((g) => ({ t: poolTime(g, z), at: zAt(g.record) }));
    const band = all.filter((r) => r.t >= 1.05 * a && r.t <= 1.3 * a);
    const f = (rs: typeof all): string => AT.map((_, k) => med(rs.map((r) => r.at[k])).toFixed(0)).join(' / ');
    row.push(`band ${String(band.length).padStart(2)}: ${f(band).padEnd(14)} all ${f(all).padEnd(14)}`);
  }
  console.log(`  ${m.id.padEnd(12)} ${row[0]}  ->  ${row[1]}`);
}
