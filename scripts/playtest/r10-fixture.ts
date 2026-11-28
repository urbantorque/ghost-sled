// Round 10, the perf lane: save fixtures moved to today (devsave.ts fixtureSaveJson, as the dev server does), written as
// plain save JSON for a release build, where no fixture switch exists: r10-smooth.js writes one into localStorage.
//   npx tsx scripts/playtest/r10-fixture.ts mid-50 [novice-100 ...]
import { readFileSync, writeFileSync } from 'node:fs';
import { fixtureSaveJson } from '../../src/game/devsave';
import { dailyKey } from '../../src/sim/mountains';
for (const name of process.argv.slice(2)) {
  const fx = JSON.parse(readFileSync(`scripts/playtest/fixtures/${name}.json`, 'utf8'));
  const json = fixtureSaveJson(fx, dailyKey(new Date()));
  writeFileSync(`C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/perf/fixtures/${name}.json`, json ?? 'null');
  const s = JSON.parse(json ?? 'null');
  console.log(name, s && s.runs, s && s.mountain, s && s.ghostsPassed, (json ?? '').length);
}
