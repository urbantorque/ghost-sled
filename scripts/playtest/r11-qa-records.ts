// Round 11, the qa lane (item 3): records replayed by a tree's own sim. Given a tree (round 10's `main` or round 11's)
// and a JSON list of { label, record }, each record is read (its header: the format byte and bits 28 and 29) and
// replayed to its end; the tick, the finish, the score and the sim's hash are printed as JSON. The same list through
// both trees says whether a record rides the same on each.
//   npx tsx scripts/playtest/r11-qa-records.ts <tree root> <records.json>
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const [tree, file] = process.argv.slice(2);
const R = await import(pathToFileURL(`${tree}/src/sim/replay.ts`).href);
const list = JSON.parse(readFileSync(file, 'utf8')) as { label: string; record: string }[];
const out = [];
for (const { label, record } of list) {
  try {
    const rec = R.recordFromString(record);
    const head = R.headerFromString(record);
    const sim = R.replayRecord(rec);
    const s = sim.s;
    out.push({ label, header: head, mech: rec.mech ?? null, ticks: rec.ticks, score: rec.score, tick: sim.tick, finished: !!s.finished, z: Math.round(s.z * 1000) / 1000, simScore: typeof sim.score === 'function' ? sim.score() : sim.score, hash: sim.hash() });
  } catch (e) {
    out.push({ label, error: String(e).slice(0, 200) });
  }
}
console.log(JSON.stringify(out));
