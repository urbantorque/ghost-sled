// Round 12, the qa lane (item 3): records replayed by a tree's own sim, round 11's (6cf26432) or round 12's. Round 11's
// scripts/playtest/r11-qa-records.ts, with what round 12 asks of a record:
//   - byte-exact: the record read and written again by the tree's own codec gives the same string;
//   - bit 30: the header's window flag (replay.ts isWindowRecord where the tree has it, and the decoded `window`);
//   - the ride: the tick, the finish and its tick, the score, z and the sim's hash at the record's end.
// `pools` reads the tree's bundled pools (src/data/ghosts/*.json) and keeps each ghost's own ticks, finish and score
// beside its replay. The same list through both trees says whether a record rides the same on each.
//   npx tsx scripts/r12/qa-records.ts <tree root> <records.json | pools | pools=<dir>> <out.json>
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const [tree, file, outFile] = process.argv.slice(2);
const R = await import(pathToFileURL(`${tree}/src/sim/replay.ts`).href);
type Item = { label: string; record: string; want?: { ticks?: number; finishTick?: number | null; score?: number }; live?: { hash?: number; tick?: number } };
let list: Item[];
if (file === 'pools' || file.startsWith('pools=')) {
  list = [];
  // (8c04eb90: `pools=<dir>` reads another folder of pools, as tests/fixtures/pools-r11, round 11's pools kept.)
  const dir = file.startsWith('pools=') ? file.slice(6) : `${tree}/src/data/ghosts`;
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const pool = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as { mountain: string; ghosts: { name: string; record: string; ticks: number; finishTick?: number | null; score: number }[] };
    pool.ghosts.forEach((g, i) => list.push({ label: `pool ${pool.mountain} ${i} ${g.name}`, record: g.record, want: { ticks: g.ticks, finishTick: g.finishTick ?? null, score: g.score } }));
  }
} else {
  // (A live snapshot from qa-oldsave.cjs: the run's record object as run.ts toRecord made it, its typed arrays as
  // { __u8 }, and the live sim's tick and hash. Written to its string form by this tree's codec, as the game would.)
  type Snap = { label: string; rec?: Record<string, unknown>; hash?: number; tick?: number; record?: string; error?: string };
  const revive = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(revive);
    if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>;
      if (Array.isArray(o.__u8)) return Uint8Array.from(o.__u8 as number[]);
      return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, revive(x)]));
    }
    return v;
  };
  list = (JSON.parse(readFileSync(file, 'utf8')) as Snap[]).flatMap((x): Item[] => {
    if (typeof x.record === 'string') return [x as Item];
    if (!x.rec) return [];
    return [{ label: x.label, record: R.recordToString(revive(x.rec)), live: { hash: x.hash, tick: x.tick } } as Item];
  });
}

const out = [];
const t0 = Date.now();
for (const { label, record, want, live } of list) {
  try {
    const rec = R.recordFromString(record);
    const head = R.headerFromString(record);
    const again = R.recordToString(rec);
    const sim = R.replayRecord(rec);
    const s = sim.s;
    out.push({
      label,
      simVersion: head.simVersion,
      window: typeof R.isWindowRecord === 'function' ? R.isWindowRecord(record) : null,
      decodedWindow: rec.window ?? null,
      byteExact: again === record,
      ticks: rec.ticks,
      score: rec.score,
      tick: sim.tick,
      finished: !!s.finished,
      finishTick: s.finishTick ?? null,
      z: Math.round(s.z * 1000) / 1000,
      simScore: typeof sim.score === 'function' ? sim.score() : sim.score,
      hash: sim.hash(),
      ...(want ? { want } : {}),
      ...(live ? { live, liveMatch: live.hash === sim.hash() && live.tick === sim.tick, record } : {}),
    });
  } catch (e) {
    out.push({ label, error: String(e).slice(0, 200) });
  }
}
writeFileSync(outFile, JSON.stringify(out));
console.log(JSON.stringify({ tree, n: out.length, errors: out.filter((x) => 'error' in x).length, seconds: Math.round((Date.now() - t0) / 100) / 10 }));
