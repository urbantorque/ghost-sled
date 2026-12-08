// Round 12, milestone 0, the F0 lane: where on a mountain each switch first shows (notes/r12-feel-route.md). One ride
// of the middling pilot and one of the bot at 0.45, today's rules, alone: the first minute's takeoffs (and of what
// kind), drift releases (on the flat or at a lip), the first ticks at the cap, the first long straight on the snow
// (2 s or more), hits and falls, with the distance down the course and the time. Light: a few seconds.
//   npx tsx scripts/r12/feel-landmarks.ts [--mountain pinecrest] [--seconds 60]
import { writeFileSync } from 'node:fs';
import { MOUNTAINS } from '../../src/sim/mountains';
import { MAX_SPEED } from '../../src/sim/sim';
import { OUT, type PilotName, ride } from './feellib';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const id = opt('mountain', 'pinecrest');
const secs = +opt('seconds', '60');
const def = MOUNTAINS.find((m) => m.id === id)!;
const lines: string[] = [];
for (const pilot of ['mid', 'bot45'] as PilotName[]) {
  lines.push(`${id}, ${pilot}, seed 1234, the first ${secs} s (time s, distance m, speed m/s):`);
  let ground = 0;
  let capSeen = false;
  let straightSeen = 0;
  ride(pilot, def, 1234, {
    maxSeconds: secs,
    after: (sim: Any) => {
      const s = sim.s;
      const at = `${(sim.tick / 60).toFixed(1).padStart(5)} s ${Math.round(sim.distance).toString().padStart(5)} m ${s.speed.toFixed(0).padStart(3)} m/s`;
      if (s.grounded && s.tumble === 0) ground++;
      else {
        if (ground >= 120 && straightSeen < 3) {
          lines.push(`  ${at}  a stretch on the snow of ${(ground / 60).toFixed(1)} s ends`);
          straightSeen++;
        }
        ground = 0;
      }
      if (!capSeen && s.speed >= MAX_SPEED - 0.5) {
        capSeen = true;
        lines.push(`  ${at}  first at the cap`);
      }
      for (const e of sim.events as Any[]) {
        if (e.type === 'takeoff') lines.push(`  ${at}  takeoff: ${e.kind}`);
        else if (e.type === 'drift' && (e.phase === 'release' || e.phase === 'start')) lines.push(`  ${at}  drift ${e.phase}${e.phase === 'release' ? ` tier ${e.tier}` : ''}`);
        else if (e.type === 'land') lines.push(`  ${at}  land: ${e.quality}${e.late ? ' (late)' : ''}`);
        else if (e.type === 'dash' && e.phase === 'start') lines.push(`  ${at}  dash`);
        else if (e.type === 'ward' || e.type === 'bump' || e.type === 'scrape') lines.push(`  ${at}  ${e.type}`);
        else if (e.type === 'tumble' && e.phase === 'start') lines.push(`  ${at}  fall (${e.cause})`);
        else if (e.type === 'moment' && (e.phase === 'start' || e.phase === 'won' || e.phase === 'lost')) lines.push(`  ${at}  set piece ${e.index} ${e.phase}`);
        else if (e.type === 'charm') lines.push(`  ${at}  charm gate ${e.gate}`);
        else if (e.type === 'stage') lines.push(`  ${at}  stage ${e.index}`);
      }
    },
  });
}
writeFileSync(`${OUT}/landmarks-${id}.txt`, lines.join('\n') + '\n');
console.log(lines.join('\n'));
