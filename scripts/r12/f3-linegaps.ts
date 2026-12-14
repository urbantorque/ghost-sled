// Round 12, f3 (the follow-up's p7): each named mountain's lamp lines on a window run, and the gap from each line's last
// lamp to the next line's first, against the card's lead (director.ts lineStep: max(140 m, 4 s)). Where the gap is
// under the lead, the window's look one line on stands the next card earlier than round 11's rule would.
//   npx tsx scripts/r12/f3-linegaps.ts
import { courseFor } from '../../src/sim/course';
import { lampLines } from '../../src/sim/mech';
import { firstGateZ } from '../../src/sim/charms';
import { MOUNTAINS } from '../../src/sim/mountains';
for (const def of MOUNTAINS.filter((m) => m.id !== 'daily')) {
  for (const [label, w] of [['r11', false], ['win', true]] as const) {
    const c = courseFor(def.seed);
    const ls = lampLines(c, w ? firstGateZ(def.id, false) : 110, w);
    const parts: string[] = [];
    for (let i = 0; i < ls.length; i++) {
      const a = ls[i];
      const z0 = a.lamps[0].z, z1 = a.lamps[a.lamps.length - 1].z;
      const gap = i + 1 < ls.length ? ls[i + 1].lamps[0].z - (z1 + 3) : NaN;
      parts.push(`${a.ground} ${z0.toFixed(0)}-${z1.toFixed(0)}${Number.isNaN(gap) ? '' : ` [gap ${gap.toFixed(0)}]`}`);
    }
    console.log(def.id.padEnd(12), label, parts.join(' | '));
  }
}
