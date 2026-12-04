// Round 11, clear5: chaos seeds for run 2 on Pinecrest that roll the Spirit Train and The First Drop's high rings, with
// where the train's warning starts and each set piece's variant. Nothing in the game imports it.
//   npx tsx scripts/playtest/r11-clear5-seeds.ts [count]
import { rollChaos, eventTriggerZ, ChaosEvent, Mood } from '../../src/sim/chaos';
import { eventsFor, courseFor } from '../../src/sim/course';
import { planMoments, variantOf } from '../../src/sim/moments';
const PINE = 0x51ed270b;
const want = Number(process.argv[2] ?? 12);
const course = courseFor(PINE);
const specs = planMoments(course);
console.log(specs.map((s) => `${s.index} ${s.name} z ${Math.round(s.z0)} to ${Math.round(s.z1)} variants ${s.variants}`).join('\n'));
const out: string[] = [];
for (let s = 1; out.length < want && s < 40_000_000; s += 7919) {
  const r = rollChaos(s >>> 0, 1, Mood.None, eventsFor(PINE));
  if (r.event !== ChaosEvent.GhostTrain || r.mood !== Mood.None) continue;
  const v = specs.map((sp) => variantOf(r, sp.index, sp.variants));
  if (v[0] !== 2) continue;
  out.push(`${s} mood ${r.mood} event ${r.event} trigger ${eventTriggerZ(r).toFixed(0)} m variants ${v.join(',')}`);
}
console.log(out.join('\n'));
