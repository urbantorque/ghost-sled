import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import type { Beat } from '../src/game/beats';
import { Director, LINE_ROOF_H, onLineGround, type DirectorFrame, type DirectorRun } from '../src/game/director';
import type { GhostPose, GhostTrack } from '../src/game/ghosts';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import { MOUNTAINS } from '../src/sim/mountains';
import { Sim } from '../src/sim/sim';
import { BeatRouter } from '../src/ui/beatsui';
import type { Fx } from '../src/ui/fx';
import type { Hud } from '../src/ui/hud';
import type { Notices } from '../src/ui/notices';

// Round 12, f3, the follow-up (the critics' p7 and recheck2 d1; notes/r12-f3.md, "The street line and the roof line's
// card"): inside the window Gablefall's street holds a lamp line from 1,590 to 1,642 m, and round 11's roof line hangs
// on the roofs from 1,706 m. A street or roof line's card goes up only for a rider on its ground, read on the ground by
// the sled's height over the course's base (2 m, as the bot's lampAim reads it) and, for the roofs, by side. A rider on
// the roofs has the roof line's card four seconds out and none for the street line below; a rider on the street has
// the street line's, and the roof line's only once up there. A line's result is said as round 11 says it (beatsui.ts,
// as round-12 has it): with a lamp taken, or for the last line carded. So a street rider hears the street line's, and a
// rider who climbed to the roofs before it keeps the roof line's card, not told of the line they left. Round 11's runs
// card as they did, tick for tick.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const POOL = (1 << 24) - 1;
const gablefall = MOUNTAINS.find((m) => m.id === 'gablefall')!;
const roll = (k: number) => ({ mood: Mood.None, event: ChaosEvent.None, seed: (0x1234 + k * 2654435761) >>> 0 });
const RUN: DirectorRun = { mood: Mood.None, event: ChaosEvent.None, triggerZ: Infinity, hasReveal: false, revealLeaveS: 0, bestDistAtStart: 0, bestScoreAtStart: 0, bestComboAtStart: 0, grudgeAtStart: null, friend: null, lifetimePassed: 0, unlockLadder: [], missionsCrossed: () => [] };
/** Bots on Gablefall (chaos roll, skill): on the roofs at the street line's card (1, 5, 2 on the far side), on the street
 *  (7, 8, 9, 11), and one climbing between the street line's card and the roof line's (3). */
const RIDES: [number, number][] = [[1, 0.45], [2, 0.6], [3, 0.8], [5, 0.9], [7, 0.7], [8, 0.55], [9, 0.85], [11, 0.65]];

interface Card { line: number; ground: string; tick: number; lead: number }
/** A line's card point on a ride: the tick it first came four seconds out (140 m at the least), whether the rider was on
 *  its ground then, and whether they were at any tick from there to its first lamp. */
interface Point { line: number; ground: string; tick: number; own: boolean; ever: boolean }

/** A bot's ride down Gablefall to `toZ` with a director beside it: the lamplit cards the director puts up (the line, its
 *  ground, the tick, and the seconds to its first lamp at the rider's speed then), each line's card point, and the cards
 *  round 11's rule would put up on the same ride (the line in hand before its first lamp, four seconds out, never
 *  inside 25 m). */
function ride(win: boolean, k: number, skill: number, toZ: number): { cards: Card[]; points: Point[]; round11: Card[]; beats: Beat[] } {
  const sim = new Sim({ seed: gablefall.seed, chaos: roll(k), sled: 0, charmPool: POOL, mech: { lines: true }, ...(win ? { window: true } : {}) }) as Any;
  const bot = new Bot(sim, { skill, seed: (gablefall.seed ^ Math.round(skill * 1000) ^ (k * 7919)) >>> 0, sled: 0, name: 'Lab', charmPool: POOL } as Any) as Any;
  const d = new Director(() => false);
  d.beginRun(RUN);
  const tracks: GhostTrack[] = [];
  const poses = new Map<number, GhostPose | null>();
  const cards: Card[] = [];
  const round11: Card[] = [];
  const beats: Beat[] = [];
  const points = new Map<number, Point>();
  let called = -1;
  let roofSide: -1 | 0 | 1 = 0;
  const leadOf = (ln: Any): number => (ln.lamps[0].z - sim.s.z) / Math.max(1, sim.s.speed);
  while (sim.s.z < toZ && sim.tick < 60 * 200 && !sim.s.crashed && !sim.finished) {
    sim.step(bot.input());
    bot.observe();
    const s = sim.s;
    if (s.grounded && s.tumble === 0 && !s.crashed) roofSide = s.y - sim.course.baseY(s.z) >= LINE_ROOF_H ? (s.x >= sim.course.centerX(s.z) ? 1 : -1) : 0;
    for (const ln of sim.mx.lines as Any[]) {
      const ahead = ln.lamps[0].z - s.z;
      if (ahead < 0 || ahead > Math.max(140, s.speed * 4)) continue;
      const own = onLineGround(ln, roofSide);
      const p = points.get(ln.index);
      if (!p) points.set(ln.index, { line: ln.index, ground: ln.ground, tick: sim.tick, own, ever: own });
      else if (own) p.ever = true;
    }
    const f: DirectorFrame = { phase: 'run', dt: 1 / 60, sim: sim as Sim, events: (sim.events as Any[]).map((e) => ({ tick: sim.tick, e })), race: [], tracks, poses, standings: { next: null, rank: 1, of: 1 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false };
    for (const b of d.step(f).beats as Beat[]) {
      if (b.type === 'lamplit') beats.push(b);
      if (b.type !== 'lamplit' || b.phase !== 'near') continue;
      const ln = sim.mx.lines.find((l: Any) => l.index === b.line);
      cards.push({ line: b.line, ground: ln.ground, tick: sim.tick, lead: leadOf(ln) });
    }
    // Round 11's rule, as director.ts lineStep had it.
    const m = sim.mx;
    if (m.lineAt < m.lines.length && m.lampAt === 0) {
      const ln = m.lines[m.lineAt];
      const ahead = ln.lamps[0].z - s.z;
      if (ln.index > called && !s.finished && ahead <= Math.max(140, s.speed * 4)) {
        called = ln.index;
        if (ahead >= 25) round11.push({ line: ln.index, ground: ln.ground, tick: sim.tick, lead: leadOf(ln) });
      }
    }
  }
  expect(sim.s.z, `ride ${k} ${skill}`).toBeGreaterThanOrEqual(toZ);
  return { cards, points: [...points.values()], round11, beats };
}

/** The window's rides, once for every test that reads them. */
let windowRides: (ReturnType<typeof ride> & { k: number; skill: number })[] | null = null;
const rides = () => (windowRides ??= RIDES.map(([k, skill]) => ({ k, skill, ...ride(true, k, skill, 1720) })));
/** Which ground's line a ride's rider was on when it came four seconds out: S for the street line, R for the roof's. */
const kindOf = (points: Point[]): string =>
  `${points.find((p) => p.ground === 'street')!.ever ? 'S' : '-'}${points.find((p) => p.ground === 'roof')!.ever ? 'R' : '-'}`;

describe("Gablefall's street and roof lines are carded for the riders on their ground (the window)", () => {
  it('no line is carded twice, and no line is carded for a rider never on its ground', () => {
    for (const { k, cards, points } of rides()) {
      const lines = cards.map((c) => c.line);
      expect(new Set(lines).size, `ride ${k}: ${JSON.stringify(cards)}`).toBe(lines.length);
      for (const c of cards) expect(points.find((p) => p.line === c.line)?.ever, `ride ${k} line ${c.line}`).toBe(true);
    }
  }, 120_000);

  it("a rider on a line's ground when it comes four seconds out has its card then, 3.5 s out or more", () => {
    const seen = { street: 0, roof: 0 };
    for (const { k, cards, points } of rides()) {
      for (const p of points.filter((q) => q.own && (q.ground === 'street' || q.ground === 'roof'))) {
        const c = cards.find((q) => q.line === p.line);
        expect(c, `ride ${k} line ${p.line} (${p.ground}): ${JSON.stringify(cards)}`).toBeDefined();
        expect(c!.tick, `ride ${k} line ${p.line}`).toBe(p.tick);
        expect(c!.lead, `ride ${k} line ${p.line}`).toBeGreaterThanOrEqual(3.5);
        seen[p.ground as 'street' | 'roof']++;
      }
    }
    // (Both lines met by their own riders: the street line by the four on the street, the roof line by those up there.)
    expect(seen.street).toBeGreaterThanOrEqual(4);
    expect(seen.roof).toBeGreaterThanOrEqual(2);
  }, 120_000);

  it('a rider on the roofs passes the street line with no card; one on the street has the roof line only on climbing', () => {
    for (const { k, cards, points } of rides()) {
      const street = points.find((p) => p.ground === 'street')!;
      const roof = points.find((p) => p.ground === 'roof')!;
      expect(street && roof, `ride ${k}`).toBeTruthy();
      expect(cards.some((c) => c.line === street.line), `ride ${k}`).toBe(street.ever);
      expect(cards.some((c) => c.line === roof.line), `ride ${k}`).toBe(roof.ever);
    }
    // (The rides hold each kind: on the roofs throughout, on the street throughout, and the one that climbs.)
    const kinds = rides().map(({ points }) => kindOf(points));
    expect(kinds).toContain('-R');
    expect(kinds).toContain('S-');
    expect(kinds).toContain('SR');
  }, 120_000);
});

describe("round 11's cards, outside the window", () => {
  it('tick for tick', () => {
    for (const [k, skill] of RIDES.slice(0, 4)) {
      const { cards, round11 } = ride(false, k, skill, 1720);
      expect(cards.map((c) => [c.line, c.tick]), `ride ${k}`).toEqual(round11.map((c) => [c.line, c.tick]));
      expect(cards.some((c) => c.ground === 'roof'), `ride ${k}`).toBe(true);
    }
  }, 120_000);
});

describe("a line's result, as round 11 says it: a street rider hears the street line's; a climber's roof card stands", () => {
  function rig() {
    const calls: [string, ...unknown[]][] = [];
    const rec =
      (tag: string) =>
      (...a: unknown[]) => {
        calls.push([tag, ...a]);
      };
    const hud = { say: rec('hud.say'), runNo: 6, distanceNow: 1500 } as unknown as Hud;
    const fx = {} as unknown as Fx;
    const notices = { marquee: rec('notices.marquee'), momentLive: rec('notices.momentLive'), momentDone: rec('notices.momentDone'), hasFirst: () => false } as unknown as Notices;
    return { calls, router: new BeatRouter(hud, fx, notices) };
  }
  const beat = (tick: number, phase: string, line: number, n: number, why: string | null, ground: string): Beat => ({ type: 'lamplit', tick, phase, line, n, of: 5, why, ground, side: 1 }) as unknown as Beat;
  /** Each beat through the router, one at a time, with the results (momentDone) it said. */
  const said = (beats: Beat[]) => {
    const r = rig();
    return beats.map((b) => {
      const from = r.calls.length;
      r.router.handle([b]);
      return { b: b as Extract<Beat, { type: 'lamplit' }>, done: r.calls.slice(from).filter((c) => c[0] === 'notices.momentDone') };
    });
  };

  it("the bots' rides: every rider on the street hears the street line's result; the climber's roof card is not replaced by the street line's", () => {
    let street = 0;
    let climbers = 0;
    for (const { k, points, beats } of rides()) {
      const kind = kindOf(points);
      const line = points.find((p) => p.ground === 'street')!.line;
      const roof = points.find((p) => p.ground === 'roof')!.line;
      const out = said(beats);
      const end = out.find((o) => o.b.line === line && (o.b.phase === 'lit' || o.b.phase === 'out'));
      expect(end, `ride ${k}: the street line ends by 1,720 m`).toBeDefined();
      if (kind === 'S-') {
        expect(end!.done.length, `ride ${k} (${kind}) ${JSON.stringify(end!.b)}`).toBe(1);
        street++;
      }
      const roofCard = out.findIndex((o) => o.b.line === roof && o.b.phase === 'near');
      if (kind === 'SR' && end!.b.n === 0 && roofCard >= 0 && roofCard < out.indexOf(end!)) {
        expect(end!.done, `ride ${k} (${kind})`).toEqual([]);
        climbers++;
      }
    }
    expect(street).toBeGreaterThanOrEqual(4);
    expect(climbers).toBeGreaterThanOrEqual(1);
  }, 120_000);

  it("a street rider's \"Missed a lamp\" and \"Boosted: line dark\"", () => {
    for (const [why, words] of [['miss', 'Missed a lamp'], ['boost', 'Boosted: line dark']] as const) {
      const out = said([beat(1, 'near', 4, 0, null, 'street'), beat(230, 'out', 4, 0, why, 'street')]);
      expect(out[1].done).toEqual([['notices.momentDone', 'Lamplit line', words, false]]);
    }
  });

  it("a climber carded the roof line after the street line's: the street line passed with no lamp says nothing, and the roof line's own result is said", () => {
    const out = said([beat(1, 'near', 4, 0, null, 'street'), beat(200, 'near', 5, 0, null, 'roof'), beat(230, 'out', 4, 0, 'miss', 'street'), beat(600, 'out', 5, 0, 'miss', 'roof')]);
    expect(out[2].done).toEqual([]);
    expect(out[3].done).toEqual([['notices.momentDone', 'Lamplit line', 'Missed a lamp', false]]);
  });

  it('a line never carded and passed with no lamp says nothing; one with a lamp taken says why it went dark', () => {
    const r = rig();
    r.router.handle([beat(1, 'near', 5, 0, null, 'roof'), beat(30, 'out', 4, 0, 'miss', 'street')]);
    expect(r.calls.filter((c) => c[0] === 'notices.momentDone')).toEqual([]);
    r.router.handle([beat(60, 'out', 4, 2, 'bump', 'street')]);
    expect(r.calls.filter((c) => c[0] === 'notices.momentDone')).toEqual([['notices.momentDone', 'Lamplit line', 'Bumped: line dark', false]]);
  });
});
