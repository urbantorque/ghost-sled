// Round 12, f3 (the follow-up's draw order): where Lanternfall's charm gates stand against the Cloud Sea's sheet.
// Prints the sea (its lip, its top, where the sheet fades out), then every gate of a run: its z, the arches' feet and
// crowns against the sheet's top, and over which stretch of the ride the sheet is drawn while the gate is in reach.
//   npx tsx scripts/r12/f3-order-lab.ts
import { Sim } from '../../src/sim/sim';
import { MOUNTAINS } from '../../src/sim/mountains';
import { laneX } from '../../src/sim/charms';
import { DRAW_AHEAD } from '../../src/render/charmgates';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const def = MOUNTAINS.find((m) => m.id === 'lanternfall')!;
for (const [label, cfg] of [
  ['round 11 (no window)', { seed: def.seed, chaos: 0, sled: 0 }],
  ['window, run 1', { seed: def.seed, chaos: 0, sled: 0, window: true, firstRun: true }],
  ['window, run 2', { seed: def.seed, chaos: 0, sled: 0, window: true, firstRun: false }],
] as const) {
  const sim = new Sim(cfg as Any) as Any;
  const c = sim.course;
  const cl = c.cloud;
  const top = c.ground(c.centerX(cl.z0 + 62), cl.z0 + 62) + 3;
  console.log(`== ${label}: the dive's lip ${cl.z0.toFixed(0)} m, the break ${cl.z1.toFixed(0)} m, the sheet's top ${top.toFixed(1)}; it fades out from ${cl.z0.toFixed(0)} to ${(cl.z0 + 50).toFixed(0)} m`);
  // Where the line's ground sits against the sheet's top.
  const brow: string[] = [];
  for (let z = 0; z <= cl.z0 + 200; z += 25) brow.push(`${z}:${(c.ground(c.centerX(z), z) - top).toFixed(0)}`);
  console.log('   ground over the top along the line', brow.join(' '));
  for (const g of sim.charmGates as Any[]) {
    const ys = [0, 1, 2].map((l) => c.ground(laneX(g.x, l), g.z));
    const foot = Math.min(...ys) - 1 - top;
    const crown = Math.max(...ys) + 6.03 - top;
    const from = Math.max(0, g.z - DRAW_AHEAD);
    const to = Math.min(g.z + 25, cl.z0 + 50);
    const seen = to > from ? `${from.toFixed(0)} to ${to.toFixed(0)} m` : 'never';
    console.log(`   gate ${g.index} at ${g.z.toFixed(0)} m: feet ${foot.toFixed(1)} m and crowns ${crown.toFixed(1)} m against the sheet's top; in reach with the sheet drawn: ${seen}`);
  }
}
