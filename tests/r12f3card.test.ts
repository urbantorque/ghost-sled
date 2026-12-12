import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import type { Beat } from '../src/game/beats';
import { Director, type DirectorFrame, type DirectorRun } from '../src/game/director';
import type { GhostPose, GhostTrack } from '../src/game/ghosts';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import { MOUNTAINS } from '../src/sim/mountains';
import { Sim } from '../src/sim/sim';

// Round 12, f3, the follow-up (the critics' p7; notes/r12-f3.md, "The street line and the roof line's card"): inside the
// window Gablefall's street holds a lamp line from 1,590 to 1,642 m, and round 11's roof line hangs from 1,706 m. The
// director cards the next line in order, so the roof line's card waited for the street line to be done and went up
// about 1.5 s out. Inside the window the line after the one being ridden may have its card once that one's is up: the
// roof line's goes up four seconds out again. Round 11's runs card as they did.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const POOL = (1 << 24) - 1;
const gablefall = MOUNTAINS.find((m) => m.id === 'gablefall')!;
const roll = (k: number) => ({ mood: Mood.None, event: ChaosEvent.None, seed: (0x1234 + k * 2654435761) >>> 0 });
const RUN: DirectorRun = { mood: Mood.None, event: ChaosEvent.None, triggerZ: Infinity, hasReveal: false, revealLeaveS: 0, bestDistAtStart: 0, bestScoreAtStart: 0, bestComboAtStart: 0, grudgeAtStart: null, friend: null, lifetimePassed: 0, unlockLadder: [], missionsCrossed: () => [] };

interface Card { line: number; ground: string; tick: number; lead: number }

/** A bot's ride down Gablefall to `toZ` with a director beside it: the lamplit cards the director puts up (the line, its
 *  ground, the tick, and the seconds to its first lamp at the rider's speed then), and the cards round 11's rule would
 *  put up on the same ride (the line before its first lamp, about four seconds out, never inside 25 m). */
function ride(win: boolean, k: number, skill: number, toZ: number): { cards: Card[]; round11: Card[] } {
  const sim = new Sim({ seed: gablefall.seed, chaos: roll(k), sled: 0, charmPool: POOL, mech: { lines: true }, ...(win ? { window: true } : {}) }) as Any;
  const bot = new Bot(sim, { skill, seed: (gablefall.seed ^ Math.round(skill * 1000) ^ (k * 7919)) >>> 0, sled: 0, name: 'Lab', charmPool: POOL } as Any) as Any;
  const d = new Director(() => false);
  d.beginRun(RUN);
  const tracks: GhostTrack[] = [];
  const poses = new Map<number, GhostPose | null>();
  const cards: Card[] = [];
  const round11: Card[] = [];
  let called = -1;
  const leadOf = (ln: Any): number => (ln.lamps[0].z - sim.s.z) / Math.max(1, sim.s.speed);
  while (sim.s.z < toZ && sim.tick < 60 * 200 && !sim.s.crashed && !sim.finished) {
    sim.step(bot.input());
    bot.observe();
    const f: DirectorFrame = { phase: 'run', dt: 1 / 60, sim: sim as Sim, events: (sim.events as Any[]).map((e) => ({ tick: sim.tick, e })), race: [], tracks, poses, standings: { next: null, rank: 1, of: 1 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false };
    for (const b of d.step(f).beats as Beat[]) {
      if (b.type !== 'lamplit' || b.phase !== 'near') continue;
      const ln = sim.mx.lines.find((l: Any) => l.index === b.line);
      cards.push({ line: b.line, ground: ln.ground, tick: sim.tick, lead: leadOf(ln) });
    }
    // Round 11's rule, as director.ts lineStep had it.
    const m = sim.mx;
    if (m.lineAt < m.lines.length && m.lampAt === 0) {
      const ln = m.lines[m.lineAt];
      const ahead = ln.lamps[0].z - sim.s.z;
      if (ln.index > called && !sim.s.finished && ahead <= Math.max(140, sim.s.speed * 4)) {
        called = ln.index;
        if (ahead >= 25) round11.push({ line: ln.index, ground: ln.ground, tick: sim.tick, lead: leadOf(ln) });
      }
    }
  }
  expect(sim.s.z, `ride ${k} ${skill}`).toBeGreaterThanOrEqual(toZ);
  return { cards, round11 };
}

describe("Gablefall's roof line has its card four seconds out behind the street line (the window)", () => {
  const RIDES: [number, number][] = [[2, 0.6], [5, 0.9], [1, 0.45], [3, 0.8]];

  it('inside the window the street line and the roof line after it each have their card 3.5 s out or more, the roof line while the street line is still ahead', () => {
    for (const [k, skill] of RIDES) {
      const { cards, round11 } = ride(true, k, skill, 1720);
      const street = cards.find((c) => c.ground === 'street');
      const roof = cards.find((c) => c.ground === 'roof');
      expect(street, `ride ${k}: ${JSON.stringify(cards)}`).toBeDefined();
      expect(roof, `ride ${k}: ${JSON.stringify(cards)}`).toBeDefined();
      expect(street!.lead, `ride ${k}`).toBeGreaterThanOrEqual(3.5);
      expect(roof!.lead, `ride ${k}`).toBeGreaterThanOrEqual(3.5);
      expect(roof!.tick).toBeGreaterThan(street!.tick);
      // (Round 11's rule on the same ride: the roof card waited for the street line to be done, and went up later.)
      const was = round11.find((c) => c.ground === 'roof');
      if (was) expect(roof!.tick, `ride ${k}`).toBeLessThan(was.tick);
    }
  }, 60_000);

  it("without the window the cards are round 11's, tick for tick", () => {
    for (const [k, skill] of RIDES) {
      const { cards, round11 } = ride(false, k, skill, 1720);
      expect(cards.map((c) => [c.line, c.tick]), `ride ${k}`).toEqual(round11.map((c) => [c.line, c.tick]));
      expect(cards.some((c) => c.ground === 'roof'), `ride ${k}`).toBe(true);
    }
  }, 60_000);
});
