import { describe, expect, it } from 'vitest';
import { FinaleTracker, TRAIN_GONE_M } from '../src/game/finales';
import { BACK_REST_S, HintCoach, OFF_RUN_S, type HintCounts, type HintFrame } from '../src/game/hints';
import type { SimEvent } from '../src/sim/sim';
import { ChaosEvent } from '../src/sim/chaos';
import { HINT, th } from '../src/ui/deck/hint';
import { tr } from '../src/ui/deck/hud';
import { tm } from '../src/ui/deck/missions';
import { NAMES, piecePlay } from '../src/ui/deck/names';
import { lessonWords } from '../src/ui/hint';
import type { Sim } from '../src/sim/sim';

// Round 11, clear5: the set pieces' asks seen, the sled off the course, the race card against the race, and DECISIONS
// 441's calls on clear4's words.

const words = (s: string): number => s.trim().split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;

describe("DECISIONS 441's words", () => {
  it('the lantern card says each cell is a save; the pass missions count ghosts beaten', () => {
    expect(tr('card.lantern.line')).toBe('Each cell saves you');
    expect(tm('mission.pass', { n: 1 })).toBe('Beat a ghost');
    expect(tm('mission.pass', { n: 3 })).toBe('Beat 3 ghosts in one run');
  });

  it('retires the offers line with the books', () => {
    expect(Object.keys(NAMES)).not.toContain('charm.offers');
    expect(Object.keys(NAMES)).not.toContain('charm.offer');
  });
});

describe('the asks say how', () => {
  it("the high rings say to jump, in four words, and never 'high' (the masts' rings are the high ones)", () => {
    const ask = piecePlay({ verb: 'rings', style: '', variantKey: 'high', machine: '' });
    expect(ask).toBe('Jump through the rings');
    expect(words(ask)).toBeLessThanOrEqual(4);
  });

  it('a race started level says "Stay ahead", and its line under the pill the same', () => {
    expect(tr('card.race.stay', { name: 'Juno' })).toBe('Stay ahead of Juno');
    expect(tr('hud.pill.raceStay', { m: '240 m' })).toBe('Stay ahead for 240 m');
  });
});

const DT = 1 / 60;
const frame = (o: Partial<HintFrame> = {}): HintFrame => ({
  dt: DT,
  timer: 30,
  steered: false,
  grounded: true,
  drifting: false,
  action: false,
  drafting: false,
  airTicks: 0,
  ttl: Infinity,
  runs: 1,
  z: 900,
  kickerAhead: false,
  lipIn: Infinity,
  straight: true,
  bend: false,
  heldLip: false,
  draftTarget: false,
  chased: false,
  ...o,
});

describe('a sled off the course is told the way back', () => {
  it('the steer keys with "Steer back on course", in a tip\'s four words a way', () => {
    for (const w of ['keys', 'mouse', 'touch', 'pad'] as const) expect(words(th(`hint.back.${w}`)), w).toBeLessThanOrEqual(4);
    expect(lessonWords('back', 'keyboard')).toBe('Steer back on course');
    expect(lessonWords('back', 'touch')).toBe('Drag back on course');
    expect(Object.keys(HINT)).toContain('hint.back.keys');
  });

  it(`from ${OFF_RUN_S} s off until it is back on, and again after a rest`, () => {
    const c = new HintCoach();
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1, charm: 1, draft: 1, lights: 1, combo: 1 };
    const shown: Array<{ t: number; show: string | null }> = [];
    let off = 0;
    const offAt = (t: number): boolean => (t >= 1 && t < 5) || t >= 6;
    for (let i = 0; i < 60 * 14; i++) {
      const t = i * DT;
      off = offAt(t) ? off + DT : 0;
      const st = c.step(frame({ timer: 30 + t, offRun: off }), h);
      if (st.show !== undefined) shown.push({ t: Math.round(t * 10) / 10, show: st.show });
    }
    const backs = shown.filter((s) => s.show === 'back').map((s) => s.t);
    // Up after OFF_RUN_S off it, gone once back on (and its hold), up again once rested.
    expect(backs[0]).toBeGreaterThanOrEqual(1 + OFF_RUN_S - 0.05);
    expect(backs[0]).toBeLessThan(1 + OFF_RUN_S + 0.5);
    expect(shown.some((s) => s.show !== 'back' && s.t > backs[0] && s.t < 6.5)).toBe(true);
    expect(backs.length).toBeGreaterThanOrEqual(2);
    expect(backs[1]).toBeGreaterThanOrEqual(5 + BACK_REST_S - 0.5);
  });
});

describe("the Spirit Train's finale", () => {
  const sim = (z: number, spiritsAt: number[], phase = 2, draft = 0) =>
    ({ tick: 100, s: { z, crashed: false }, stats: { draftTicks: draft }, dyn: { trainPhase: phase, spirits: spiritsAt.map((sz) => ({ x: 0, y: 0, z: sz, offset: 0 })) } }) as unknown as Sim;
  const ev = (phase: string): SimEvent => ({ type: 'chaos', phase, event: ChaosEvent.GhostTrain }) as unknown as SimEvent;

  it(`comes once the train is ${TRAIN_GONE_M} m ahead, out of reach, and not again at the sim's end`, () => {
    const f = new FinaleTracker();
    f.begin(ChaosEvent.GhostTrain, 950);
    expect(f.step(sim(950, [928, 921]), [ev('start')], DT)).toHaveLength(0);
    // Passing: in reach.
    expect(f.step(sim(1000, [1010, 1003], 2, 300), [], DT)).toHaveLength(0);
    // All of it 30 m ahead: ridden 5 s.
    const out = f.step(sim(1100, [1160, 1131], 2, 300), [], DT);
    expect(out.map((b) => b.outcome)).toEqual(['rode']);
    expect(out[0].text.replace(/\s/g, ' ')).toBe('Train ridden: 5.0 s');
    expect(f.step(sim(1300, [1440, 1421], 3, 300), [ev('end')], DT)).toHaveLength(0);
  });

  it('a train let go by is a quiet finale, once', () => {
    const f = new FinaleTracker();
    f.begin(ChaosEvent.GhostTrain, 950);
    f.step(sim(950, [928]), [ev('start')], DT);
    expect(f.step(sim(1100, [1140]), [], DT).map((b) => b.outcome)).toEqual(['passed']);
    expect(f.step(sim(1300, [1440], 3), [ev('end')], DT)).toHaveLength(0);
  });
});
