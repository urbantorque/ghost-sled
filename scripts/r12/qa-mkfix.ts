// Round 12, the qa lane: fixtures moved to today, as a release build reads its save from localStorage (it has no
// fixture switch). Round 11's qa made them the same way (shots/r11/qa/mkfix.ts).
//   npx tsx scripts/r12/qa-mkfix.ts <out dir> mid-50 novice-5 ...
import { readFileSync, writeFileSync } from 'node:fs';
import { fixtureSaveJson, type Fixture } from '../../src/game/devsave';
import { dailyKey } from '../../src/sim/mountains';

const [out, ...names] = process.argv.slice(2);
for (const n of names) {
  const fx = JSON.parse(readFileSync(new URL(`../playtest/fixtures/${n}.json`, import.meta.url), 'utf8')) as Fixture;
  const j = fixtureSaveJson(fx, dailyKey(new Date()));
  if (j) writeFileSync(`${out}/${n}.json`, j);
  console.log(n, j ? j.length : null, dailyKey(new Date()));
}
