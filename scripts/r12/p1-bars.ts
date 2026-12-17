// Round 12, p1 (the critic's minor 6, notes/r12-p1.md "The critic's read"): the figures r8bars' marked bars hold today,
// on the bars' own seeds and rules, so each `it.fails` can have an `it` beside it that holds today's figure as a floor.
//   node --import tsx --import ./scripts/r12/f3-viteenv.mjs scripts/r12/p1-bars.ts
import { barFirstMinute, firstRun, loadMods } from '../playtest/r8career';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const M: Any = await loadMods('.');
const ids: string[] = M.mountains.MOUNTAINS.map((m: Any) => m.id);

console.log('the opener and a run that does nothing (round 8 rules, Pinecrest): the first pass after the muted start');
for (const seed of [1234, 1271]) console.log(`  ${seed}: ${barFirstMinute(firstRun(M, 'hands-off', seed)).pass}`);

console.log('the floor (seed 1234, round 8 rules): place of each pilot on each first run');
let off = 0;
for (const pilot of ['hands-off', 'line'])
  for (let m = 0; m < ids.length; m++) {
    const f = firstRun(M, pilot, 1234, m);
    const you = { time: f.time, distance: f.distance };
    const ahead = f.field.filter((q: Any) => q.kind !== 'you' && M.standing.aheadOf({ time: q.time, distance: q.distance }, you)).length;
    if (ahead + 1 > 3) off++;
    console.log(`  ${pilot.padEnd(9)} ${ids[m].padEnd(12)} place ${ahead + 1}`);
  }
console.log(`  off the podium: ${off} of ${2 * ids.length}`);

console.log('the steady time (seed 1234, round 8 rules): the line pilot against FIRST_RUN_PACE');
for (let m = 0; m < ids.length; m++) {
  const f = firstRun(M, 'line', 1234, m);
  const pace = M.field.FIRST_RUN_PACE[ids[m]];
  console.log(`  ${ids[m].padEnd(12)} ${f.time?.toFixed(1)} s against ${pace}: ${(((f.time ?? 0) / pace - 1) * 100).toFixed(1)}%`);
}
