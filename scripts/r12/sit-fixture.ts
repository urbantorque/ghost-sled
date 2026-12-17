// Round 12, the sitting (notes/r12-sit.md): today's save fixtures for both release builds, as r10-fixture.ts made round
// 11's. Made by round 11's own devsave (the worktree at main, read only), so the save is one a round 11 player has and
// both builds read: round 12 takes a round 11 save as it finds it. Moved to today's Daily key at the moment of making.
//   npx tsx scripts/r12/sit-fixture.ts <round-11 checkout> <out-dir> mid-50 [mid-100 ...]
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [r11, out, ...names] = process.argv.slice(2);
const dev = await import(pathToFileURL(`${r11}/src/game/devsave.ts`).href);
const mts = await import(pathToFileURL(`${r11}/src/sim/mountains.ts`).href);
const today = mts.dailyKey(new Date());
for (const name of names) {
  const fx = JSON.parse(readFileSync(`${r11}/scripts/playtest/fixtures/${name}.json`, 'utf8'));
  const json: string | null = dev.fixtureSaveJson(fx, today);
  writeFileSync(`${out}/${name}.json`, json ?? 'null');
  const s = JSON.parse(json ?? 'null');
  console.log(name, today, s && s.runs, s && s.mountain, (json ?? '').length);
}
