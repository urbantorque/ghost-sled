// Round 12, f3, the follow-up (the critics' recheck2 d1, d10): the lamplit cards on Gablefall's street line (1,590 m)
// and roof line (1,706 m) for the rides tests/r12f3lines.test.ts rides, inside the window and by round 11's rule: where
// the rider stood at each line's card point (four seconds out, 140 m at the least), the card's tick and its lead in
// seconds to the line's first lamp. Light: a few seconds of sim.
//   npx tsx scripts/r12/f3-cardlab.ts > shots/r12/f3/order/cards.txt
import { Bot } from '../../src/bot/bot';
import type { Beat } from '../../src/game/beats';
import { Director, LINE_ROOF_H, onLineGround, type DirectorFrame, type DirectorRun } from '../../src/game/director';
import { ChaosEvent, Mood } from '../../src/sim/chaos';
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim } from '../../src/sim/sim';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const POOL = (1 << 24) - 1;
const g = MOUNTAINS.find((m) => m.id === 'gablefall')!;
const roll = (k: number) => ({ mood: Mood.None, event: ChaosEvent.None, seed: (0x1234 + k * 2654435761) >>> 0 });
const RUN: DirectorRun = { mood: Mood.None, event: ChaosEvent.None, triggerZ: Infinity, hasReveal: false, revealLeaveS: 0, bestDistAtStart: 0, bestScoreAtStart: 0, bestComboAtStart: 0, grudgeAtStart: null, friend: null, lifetimePassed: 0, unlockLadder: [], missionsCrossed: () => [] };
const RIDES: [number, number][] = [[1, 0.45], [2, 0.6], [3, 0.8], [5, 0.9], [7, 0.7], [8, 0.55], [9, 0.85], [11, 0.65]];
const where = (r: -1 | 0 | 1): string => (r === 0 ? 'street' : r > 0 ? 'roofs right' : 'roofs left');

for (const win of [true, false]) {
  console.log(win ? '== inside the window (the ground rule)' : "== without the window (round 11's rule)");
  for (const [k, skill] of RIDES) {
    const sim = new Sim({ seed: g.seed, chaos: roll(k), sled: 0, charmPool: POOL, mech: { lines: true }, ...(win ? { window: true } : {}) } as Any) as Any;
    const bot = new Bot(sim, { skill, seed: (g.seed ^ Math.round(skill * 1000) ^ (k * 7919)) >>> 0, sled: 0, name: 'Lab', charmPool: POOL } as Any) as Any;
    const d = new Director(() => false);
    d.beginRun(RUN);
    let roofSide: -1 | 0 | 1 = 0;
    const at = new Map<number, string>();
    const out: string[] = [];
    while (sim.s.z < 1720 && sim.tick < 60 * 200 && !sim.s.crashed && !sim.finished) {
      sim.step(bot.input());
      bot.observe();
      const s = sim.s;
      if (s.grounded && s.tumble === 0 && !s.crashed) roofSide = s.y - sim.course.baseY(s.z) >= LINE_ROOF_H ? (s.x >= sim.course.centerX(s.z) ? 1 : -1) : 0;
      for (const ln of sim.mx.lines as Any[]) {
        const ahead = ln.lamps[0].z - s.z;
        if (ahead >= 0 && ahead <= Math.max(140, s.speed * 4) && !at.has(ln.index)) at.set(ln.index, `${where(roofSide)}${onLineGround(ln, roofSide) ? ' (its ground)' : ''} at ${s.z.toFixed(0)} m`);
      }
      const f: DirectorFrame = { phase: 'run', dt: 1 / 60, sim, events: (sim.events as Any[]).map((e) => ({ tick: sim.tick, e })), race: [], tracks: [], poses: new Map(), standings: { next: null, rank: 1, of: 1 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false } as Any;
      for (const b of d.step(f).beats as Beat[]) {
        if (b.type !== 'lamplit' || b.phase !== 'near') continue;
        const ln = sim.mx.lines.find((l: Any) => l.index === b.line);
        out.push(`${ln.ground} line ${ln.lamps[0].z.toFixed(0)} m carded at ${s.z.toFixed(0)} m, ${((ln.lamps[0].z - s.z) / Math.max(1, s.speed)).toFixed(1)} s out (rider on the ${where(roofSide)})`);
      }
    }
    const pts = [...at].map(([i, w]) => `${sim.mx.lines.find((l: Any) => l.index === i).ground}: ${w}`).join('; ');
    console.log(`ride ${k} skill ${skill}. At the card points: ${pts}.`);
    console.log(`  cards: ${out.join('; ') || 'none'}`);
  }
}
