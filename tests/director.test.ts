import { describe, expect, it } from 'vitest';
import { POP_DEFER, type Beat, type BeatOf } from '../src/game/beats';
import { gapSecs } from '../src/game/race';
import { goalCard } from '../src/ui/beatsui';
import { MISSIONS, missionCard } from '../src/game/missions';
import { Director, GRAVE_FELL_M, GRAVE_SURE_M, SHOWDOWN_STALE_M, type DirectorFrame, type DirectorRun } from '../src/game/director';
import type { GhostPose, GhostTrack, RaceEvent } from '../src/game/ghosts';
import { emptyPose } from '../src/game/ghosts';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import type { StyleKind } from '../src/sim/scoring';
import type { Sim, SimEvent } from '../src/sim/sim';
import { CHARM } from '../src/sim/charms';
import { TRICK } from '../src/sim/tricks';

// Synthetic batches through the director: the order rules (a 'perfect' style before its land, a bank
// before its bump, a lost combo before its crash), the once-per-run milestones, finales and pops.

interface FakeSim {
  tick: number;
  score: number;
  distance: number;
  s: {
    x: number; y: number; z: number; heading: number; speed: number; grounded: boolean; drifting: boolean; driftCharge: number; driftTier: number;
    driftDir: number; drafting: boolean; flow: number; crashed: boolean; finished: boolean; finishTick: number;
  };
  /** A whole run's line and last stage, as the sim's getters give them (sim.ts endStage). */
  lineZ: number;
  endStage: number;
  course: { stages: Array<{ index: number; name: string; z0: number; z1: number }>; chunk: () => { obstacles: never[] } };
  combo: { active: boolean; pending: number; multiplier: number; window: number; timer: number };
  dyn: {
    triggerZ: number;
    avalanche: { phase: number };
    yeti: { phase: number; hopped: boolean };
    storm: Array<{ z: number; collected: boolean }>;
    stormPhase: number;
    trainPhase: number;
  };
  stats: { yetiHop: boolean; draftTicks: number };
}

function fakeSim(): FakeSim {
  return {
    tick: 1000,
    score: 0,
    distance: 100,
    s: { x: 0, y: 0, z: 100, heading: 0, speed: 20, grounded: true, drifting: false, driftCharge: 0, driftTier: 0, driftDir: 0, drafting: false, flow: 0, crashed: false, finished: false, finishTick: -1 },
    lineZ: 4500,
    endStage: 2,
    course: { stages: [{ index: 0, name: 'Stage 1', z0: 0, z1: 1450 }, { index: 1, name: 'Stage 2', z0: 1450, z1: 2950 }, { index: 2, name: 'Stage 3', z0: 2950, z1: 4500 }], chunk: () => ({ obstacles: [] }) },
    combo: { active: false, pending: 0, multiplier: 1, window: 156, timer: 0 },
    dyn: { triggerZ: Infinity, avalanche: { phase: 0 }, yeti: { phase: 0, hopped: false }, storm: [], stormPhase: 0, trainPhase: 0 },
    stats: { yetiHop: false, draftTicks: 0 },
  };
}

function runOf(over: Partial<DirectorRun> = {}): DirectorRun {
  return {
    mood: Mood.None,
    event: ChaosEvent.None,
    triggerZ: Infinity,
    hasReveal: false,
    revealLeaveS: 0,
    bestDistAtStart: 0,
    bestScoreAtStart: 0,
    bestComboAtStart: 0,
    grudgeAtStart: null,
    friend: null,
    lifetimePassed: 0,
    unlockLadder: [],
    missionsCrossed: () => [],
    ...over,
  };
}

function track(id: number, kind: GhostTrack['entry']['kind'] = 'pool', name = `G${id}`): GhostTrack {
  return { entry: { id, name, kind, score: 0, record: '' }, ready: true, frames: null, power: -1, pace: 1, swing: 0, swingEnd: 0, map: null, warp: null, rate: 1, own: null, read: null, slips: [], samples: 1, ticks: 0, crashTick: -1, finishTick: -1, stageTicks: [], distance: 0, tricks: null, status: 0, passed: false, passedTimes: 0, crashSeen: false };
}

function pose(z: number, x = 0, done = false): GhostPose {
  const p = emptyPose();
  p.z = z;
  p.x = x;
  p.done = done;
  return p;
}

class Rig {
  readonly d = new Director(() => false);
  readonly sim = fakeSim();
  tracks: GhostTrack[] = [];
  poses = new Map<number, GhostPose | null>();
  passed = 0;
  rank = 1;
  of = 1;
  constructor(run: Partial<DirectorRun> = {}) {
    this.d.beginRun(runOf(run));
  }
  /** One frame: advance `ticks`, drain `events` (all at the frame's last tick unless given). */
  frame(events: Array<SimEvent | { tick: number; e: SimEvent }> = [], o: { ticks?: number; dt?: number; race?: RaceEvent[]; phase?: DirectorFrame['phase']; reduced?: boolean; timeToLand?: number; airTicks?: number; rivals?: DirectorFrame['rivals'] } = {}): Beat[] {
    this.sim.tick += o.ticks ?? 1;
    const f: DirectorFrame = {
      rivals: o.rivals,
      phase: o.phase ?? 'run',
      dt: o.dt ?? 1 / 60,
      sim: this.sim as unknown as Sim,
      events: events.map((e) => ('e' in e ? e : { tick: this.sim.tick, e })),
      race: o.race ?? [],
      tracks: this.tracks,
      poses: this.poses,
      standings: { next: null, rank: this.rank, of: this.of },
      passedThisRun: this.passed,
      settledPassed: 0,
      timeToLand: o.timeToLand ?? Infinity,
      airTicks: o.airTicks ?? 0,
      reduced: o.reduced ?? false,
    };
    return [...this.d.step(f).beats];
  }
  /** Idle frames for `secs` seconds. */
  idle(secs: number): Beat[] {
    const out: Beat[] = [];
    for (let i = 0; i < Math.round(secs * 60); i++) out.push(...this.frame());
    return out;
  }
}

const of = <T extends Beat['type']>(beats: Beat[], t: T) => beats.filter((b): b is BeatOf<T> => b.type === t);
const style = (kind: Extract<SimEvent, { type: 'style' }>['kind'], points = 100, chain = 2, extra: Partial<Extract<SimEvent, { type: 'style' }>> = {}): SimEvent => ({ type: 'style', kind, points, chain, mult: 1, ...extra });
const land = (quality: 'perfect' | 'clean' | 'sketchy' | 'hop', late = false): SimEvent => ({ type: 'land', quality, airtime: 1, halfTurns: 0, flips: 0, impact: 5, late });

describe('stomps', () => {
  it('[style perfect, boost, land perfect] is one stomp beat with the streak', () => {
    const r = new Rig();
    const a = r.frame([style('perfect', 300), { type: 'boost', amount: 3, source: 'perfect' }, land('perfect')]);
    const s1 = of(a, 'stomp');
    expect(s1).toHaveLength(1);
    // 'PERFECT LANDING' over 'STOMP +300': never 'Perfect' twice on one stamp.
    expect(s1[0]).toMatchObject({ streak: 1, late: false, title: 'Perfect landing', lead: [{ label: 'Perfect', points: 300 }] });
    expect(of(a, 'callout')).toHaveLength(0);
    r.idle(1);
    const b = r.frame([style('perfect', 280), { type: 'boost', amount: 3, source: 'perfect' }, land('perfect')]);
    // 'DOUBLE STOMP' over 'PERFECT +280': the title counts the streak, the lead names the landing.
    expect(of(b, 'stomp')[0]).toMatchObject({ streak: 2, title: '2\u00a0perfect landings', lead: [{ label: 'Perfect', points: 280 }] });
    for (let i = 0; i < 2; i++) {
      r.idle(1);
      r.frame([style('perfect', 250), land('perfect')]);
    }
    r.idle(1);
    const five = of(r.frame([style('perfect', 250), land('perfect')]), 'stomp')[0];
    expect(five).toMatchObject({ streak: 5, title: '5\u00a0perfect landings', lead: [{ label: 'Perfect', points: 250 }] });
  });

  it('a late stomp is a single stomp that counts once', () => {
    const r = new Rig();
    r.frame([style('perfect', 300), land('perfect')]);
    r.idle(1);
    const t0 = r.sim.tick + 1;
    const a = r.frame([style('clean', 80), { tick: t0, e: land('clean') }]);
    expect(of(a, 'stomp')).toHaveLength(0);
    const b = r.frame([style('perfect', 220), { type: 'boost', amount: 2, source: 'perfect' }, land('perfect', true)], { ticks: 3 });
    const st = of(b, 'stomp');
    expect(st).toHaveLength(1);
    expect(st[0]).toMatchObject({ streak: 2, late: true });
    r.idle(0.5);
    expect(r.d.bestStreak).toBe(2);
  });

  it('a sketchy landing after 3 says Streak broken instead of Sketchy', () => {
    const r = new Rig();
    for (let i = 0; i < 3; i++) {
      r.frame([style('perfect'), land('perfect')]);
      r.idle(0.5);
    }
    const a = r.frame([land('sketchy')]);
    expect(of(a, 'streakBroken')[0]).toMatchObject({ was: 3, say: { label: 'Streak broken', tone: 'lost' } });
    expect(of(a, 'callout')).toHaveLength(0);
    const b = r.frame([land('sketchy')]);
    expect(of(b, 'callout')[0].say.label).toBe('Rough landing');
  });

  it('the hit-stop grows with the streak and is skipped under reduced motion', () => {
    const r = new Rig();
    r.frame([style('perfect'), land('perfect')]);
    r.d.time.step(0.01);
    expect(r.d.time.feed).toBeCloseTo(0.35);
    const q = new Rig();
    q.frame([style('perfect'), land('perfect')], { reduced: true });
    q.d.time.step(0.01);
    expect(q.d.time.feed).toBe(1);
  });
});

describe('near misses', () => {
  it('grades a Whisker by gap and speed', () => {
    const r = new Rig();
    r.sim.s.speed = 20;
    const a = r.frame([style('nearMiss', 120, 2, { gap: 0.2, side: -1, x: 3, z: 104, obs: 'pine', id: 5 })]);
    expect(of(a, 'nearMiss')[0]).toMatchObject({ grade: 'whisker', side: -1, say: { label: 'Close call', tone: 'big', points: 120 } });
    r.sim.s.speed = 15;
    const b = r.frame([style('nearMiss', 84, 3, { gap: 0.2, side: 1, x: 3, z: 104, obs: 'rock', id: 6 })]);
    expect(of(b, 'nearMiss')[0]).toMatchObject({ grade: 'near', say: { label: 'Close call' } });
    r.sim.s.speed = 25;
    const c = r.frame([style('nearMiss', 60, 4, { gap: 0.6, side: 1, x: 3, z: 104, obs: 'rock', id: 7 })]);
    expect(of(c, 'nearMiss')[0].grade).toBe('near');
    expect(of([...a, ...b, ...c], 'callout')).toHaveLength(0);
  });
});

describe('banks, flow and lost combos', () => {
  /** A long, varied combo: sim flow and earned flow both high. */
  function flowUp(r: Rig): Beat[] {
    const out: Beat[] = [];
    const kinds = ['carve', 'air', 'spin', 'nearMiss', 'perfect', 'gate'] as const;
    r.sim.s.flow = 6;
    for (let i = 0; i < 26; i++) out.push(...r.frame([style(kinds[i % kinds.length], 100, i + 1, kinds[i % kinds.length] === 'nearMiss' ? { gap: 0.9, side: 1, x: 0, z: 0, obs: 'rock', id: i } : {})]));
    out.push(...r.idle(0.6));
    return out;
  }

  it("'In the flow' once, with 3 or more non-draft kinds", () => {
    const r = new Rig();
    const a = flowUp(r);
    const ins = of(a, 'flow').filter((b) => b.phase === 'in');
    expect(ins).toHaveLength(1);
    expect(ins[0].say).toMatchObject({ label: 'In the flow', tone: 'big' });
    expect(r.frame().length).toBe(0);
  });

  it("'In the flow' at an expert's 3.0: 13 varied moves with the sim's flow at 4 (not 11), the glow full at 3.5", () => {
    const run = (moves: number): { beats: Beat[]; fk: number } => {
      const r = new Rig();
      r.sim.s.flow = 4;
      const kinds = ['carve', 'air', 'spin', 'gate'] as const;
      const beats: Beat[] = [];
      for (let i = 0; i < moves; i++) beats.push(...r.frame([style(kinds[i % kinds.length], 100, i + 1)]));
      beats.push(...r.idle(1.5));
      const fk = (r.d as unknown as { out: { feel: { flow: number }; audio: { flow: number } } }).out;
      expect(fk.audio.flow).toBe(fk.feel.flow);
      return { beats, fk: fk.feel.flow };
    };
    const a = run(13);
    expect(of(a.beats, 'flow').filter((b) => b.phase === 'in')).toHaveLength(1);
    expect(a.fk).toBeGreaterThan(0.95);
    const b = run(11);
    expect(of(b.beats, 'flow')).toHaveLength(0);
    expect(run(14).fk).toBeCloseTo(1, 3);
  });

  it("'In the flow' on the 3.0 plateau: a chain of 12 with the sim's flow at 3 crosses 2.9", () => {
    const r = new Rig();
    r.sim.s.flow = 3;
    const kinds = ['carve', 'air', 'spin', 'gate'] as const;
    const beats: Beat[] = [];
    for (let i = 0; i < 12; i++) beats.push(...r.frame([style(kinds[i % kinds.length], 100, i + 1)]));
    beats.push(...r.idle(1.5));
    // The shown flow sits just under 3 (it approaches from below) and the line is 2.9.
    expect((r.d as unknown as { flowShown: number }).flowShown).toBeLessThan(3);
    expect(of(beats, 'flow').filter((b) => b.phase === 'in')).toHaveLength(1);
  });

  it("jumps and landings alone glow but never name 'In the flow': it wants a spin, a flip or a gate", () => {
    const ride = (kinds: readonly StyleKind[]): { ins: number; shown: number } => {
      const r = new Rig();
      r.sim.s.flow = 3;
      const beats: Beat[] = [];
      for (let i = 0; i < 12; i++) beats.push(...r.frame([style(kinds[i % kinds.length], 100, i + 1)]));
      beats.push(...r.idle(1.5));
      return { ins: of(beats, 'flow').filter((b) => b.phase === 'in').length, shown: (r.d as unknown as { flowShown: number }).flowShown };
    };
    // A novice in the bunch's held combo: air, clean and perfect landings, carves, near misses.
    const novice = ride(['air', 'clean', 'perfect', 'carve', 'nearMiss']);
    expect(novice.shown).toBeGreaterThan(2.9);
    expect(novice.ins).toBe(0);
    expect(ride(['air', 'perfect', 'spin']).ins).toBe(1);
    expect(ride(['air', 'perfect', 'flip']).ins).toBe(1);
    expect(ride(['gate', 'air', 'perfect']).ins).toBe(1);
  });

  it('a slingshot is the pack speed: no skill step and no kind', () => {
    const r = new Rig();
    r.sim.s.flow = 6;
    const beats: Beat[] = [];
    // Slingshots, a draft and two moves: never 3 kinds, and the earned cap counts the moves alone.
    const seq = ['slingshot', 'draft', 'slingshot', 'air', 'slingshot', 'clean', 'slingshot', 'slingshot', 'slingshot', 'slingshot', 'slingshot', 'slingshot', 'slingshot', 'slingshot'] as const;
    seq.forEach((k, i) => beats.push(...r.frame([style(k, 50, i + 1)])));
    beats.push(...r.idle(1.5));
    const d = r.d as unknown as { skillChain: number; earnCap: number; kinds: Set<string> };
    expect(d.skillChain).toBe(2);
    expect(d.earnCap).toBeCloseTo(0.5);
    expect([...d.kinds].sort()).toEqual(['air', 'clean']);
    expect(of(beats, 'flow')).toHaveLength(0);
  });

  it("a sketchy landing snuffs flow from 1.2: 'Flow broken' is its line, and the earning starts over", () => {
    const r = new Rig();
    r.sim.s.flow = 3;
    for (let i = 0; i < 8; i++) r.frame([style(i % 2 ? 'carve' : 'air', 100, i + 1)]);
    r.idle(1.5);
    const a = r.frame([style('air', 60, 9), land('sketchy')]);
    // A loss line, as the 'Sketchy' it stands in for (a plain line would stay out of the one slot).
    expect(of(a, 'flow')[0]).toMatchObject({ phase: 'snuff', say: { label: 'Double points lost', tone: 'lost' } });
    // One line for the landing: no 'Sketchy' under it (the air it caught keeps its own callout).
    expect(of(a, 'callout').map((c) => c.source)).toEqual(['air']);
    r.idle(0.3);
    const d = r.d as unknown as { out: { feel: { flow: number } }; earnCap: number; kinds: Set<string>; flowShown: number };
    expect(d.out.feel.flow).toBe(0);
    expect(d.earnCap).toBe(0);
    expect(d.kinds.size).toBe(0);
    // The combo rides on: the next move earns from nothing, not from the 9 before the snuff.
    r.frame([style('spin', 100, 10)]);
    r.idle(1);
    expect(d.earnCap).toBeCloseTo(0.25);
    expect(d.flowShown).toBeLessThan(0.3);
    // A sketchy landing under 1.2 shown is just Sketchy.
    const b = r.frame([land('sketchy')]);
    expect(of(b, 'flow')).toHaveLength(0);
    expect(of(b, 'callout')[0].say.label).toBe('Rough landing');
  });

  it('a sketchy landing that breaks a streak snuffs flow without a second line', () => {
    const r = new Rig();
    r.sim.s.flow = 3;
    for (let i = 0; i < 3; i++) {
      r.frame([style('perfect', 250, i * 2 + 1), land('perfect')]);
      r.frame([style('carve', 100, i * 2 + 2)]);
      r.idle(0.5);
    }
    const a = r.frame([land('sketchy')]);
    expect(of(a, 'streakBroken')).toHaveLength(1);
    const snuff = of(a, 'flow');
    expect(snuff).toHaveLength(1);
    expect(snuff[0].phase).toBe('snuff');
    expect(snuff[0].say).toBeUndefined();
  });

  it("a lost combo (the crash) snuffs the flow without words: no 'Flow broken' line over the crash", () => {
    const r = new Rig();
    flowUp(r);
    const t = r.sim.tick + 1;
    r.sim.s.crashed = true;
    const b = r.frame([
      { tick: t, e: { type: 'comboLost', points: 3000 } },
      { tick: t, e: { type: 'crash', cause: 'tree' } },
    ]);
    const snuff = of(b, 'flow');
    expect(snuff).toHaveLength(1);
    expect(snuff[0].phase).toBe('snuff');
    expect(snuff[0].say).toBeUndefined();
    expect(of(b, 'comboLost')[0].say?.label).toBe('Combo lost');
    r.idle(0.2);
    expect((r.d as unknown as { out: { feel: { flow: number } } }).out.feel.flow).toBe(0);
    // Under 1.2 shown, a crash snuffs nothing.
    const q = new Rig();
    const c = q.frame([{ type: 'comboLost', points: 300 }, { type: 'crash', cause: 'tree' }]);
    expect(of(c, 'flow')).toHaveLength(0);
  });

  it('a bump snuffs flow from 1.2', () => {
    const r = new Rig();
    r.sim.s.flow = 2;
    for (let i = 0; i < 6; i++) r.frame([style(i % 2 ? 'carve' : 'air', 100, i + 1)]);
    r.idle(1.5);
    const t = r.sim.tick + 1;
    const a = r.frame([
      { tick: t, e: { type: 'comboBank', points: 600, mult: 2 } },
      { tick: t, e: { type: 'bump', id: 77 } },
    ]);
    expect(of(a, 'flow')[0]).toMatchObject({ phase: 'snuff', say: { label: 'Double points lost' } });
  });

  it("a slingshot's boost and a slipstream say drafting to the drive; other boosts do not", () => {
    const r = new Rig();
    const s = r.sim.s as typeof r.sim.s & { boostPool: number };
    const drafting = () => (r.d as unknown as { out: { audio: { drafting: boolean } } }).out.audio.drafting;
    s.boostPool = 4;
    r.frame([{ type: 'boost', amount: 4, source: 'slingshot' }]);
    expect(drafting()).toBe(true);
    r.frame([{ type: 'boost', amount: 2, source: 'perfect' }]);
    expect(drafting()).toBe(false);
    r.frame([{ type: 'boost', amount: 4, source: 'slingshot' }]);
    s.boostPool = 0;
    r.frame();
    expect(drafting()).toBe(false);
    s.drafting = true;
    r.frame();
    expect(drafting()).toBe(true);
  });

  it('drafting alone earns no flow', () => {
    const r = new Rig();
    r.sim.s.flow = 6;
    const out: Beat[] = [];
    for (let i = 0; i < 40; i++) out.push(...r.frame([style('draft', 40, i + 1)]));
    out.push(...r.idle(1));
    expect(of(out, 'flow')).toHaveLength(0);
    r.sim.combo = { active: true, pending: 1000, multiplier: 10, window: 156, timer: 100 };
    const o = r.d.step({ phase: 'run', dt: 1 / 60, sim: r.sim as unknown as Sim, events: [], race: [], tracks: [], poses: new Map(), standings: { next: null, rank: 1, of: 1 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false });
    expect(o.audio.earnedFlow).toBe(0);
    expect(o.audio.skillChain).toBe(0);
    expect(o.feel.flow).toBe(0);
  });

  it("comboBank and bump in one batch: a bump bank and a flow snuff; a lost combo's snuff says nothing", () => {
    const r = new Rig();
    flowUp(r);
    const t = r.sim.tick + 1;
    const a = r.frame([
      { tick: t, e: { type: 'comboBank', points: 2400, mult: 4 } },
      { tick: t, e: { type: 'bump', id: 77 } },
    ]);
    expect(of(a, 'bank')[0]).toMatchObject({ bump: true, points: 2400, origin: 600 });
    expect(of(a, 'bump')[0]).toMatchObject({ bank: true });
    expect(of(a, 'flow')[0]).toMatchObject({ phase: 'snuff', say: { label: 'Double points lost' } });
    r.idle(0.2);
    const o = r.d.step({ phase: 'run', dt: 1 / 60, sim: r.sim as unknown as Sim, events: [], race: [], tracks: [], poses: new Map(), standings: { next: null, rank: 1, of: 1 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false });
    expect(o.feel.flow).toBe(0);

    const q = new Rig();
    flowUp(q);
    const t2 = q.sim.tick + 1;
    const b = q.frame([
      { tick: t2, e: { type: 'comboLost', points: 3000 } },
      { tick: t2, e: { type: 'crash', cause: 'tree' } },
    ]);
    expect(of(b, 'flow').map((x) => x.say)).toEqual([undefined]);
    expect(of(b, 'crash')[0]).toMatchObject({ cause: 'tree', stake: 3000 });
  });

  it('a timer bank (no bump) is not a snuff', () => {
    const r = new Rig();
    flowUp(r);
    const a = r.frame([{ type: 'comboBank', points: 2400, mult: 4 }]);
    expect(of(a, 'bank')[0].bump).toBe(false);
    expect(of(a, 'flow')).toHaveLength(0);
  });

  it('comboLost is staged against the start snapshot', () => {
    const r = new Rig({ bestComboAtStart: 2000 });
    const a = r.frame([{ type: 'comboLost', points: 2500 }, { type: 'crash', cause: 'rock' }]);
    expect(of(a, 'comboLost')[0]).toMatchObject({ best: true, crack: true, stake: 2500, say: { label: 'Best combo lost' } });
    const q = new Rig({ bestComboAtStart: 2000 });
    const b = q.frame([{ type: 'comboLost', points: 200 }]);
    expect(of(b, 'comboLost')[0]).toMatchObject({ best: false, crack: false, say: { label: 'Combo lost' } });
  });

  it('Best combo pace fires once, against the snapshot', () => {
    const r = new Rig({ bestComboAtStart: 2000 });
    r.sim.combo = { active: true, pending: 500, multiplier: 3, window: 156, timer: 100 };
    expect(of(r.frame(), 'bestComboPace')).toHaveLength(0);
    r.sim.combo.pending = 700;
    const a = r.frame();
    expect(of(a, 'bestComboPace')[0]).toMatchObject({ stake: 2100, say: { label: 'Best combo pace', tone: 'best' } });
    r.sim.combo.pending = 900;
    expect(of(r.frame(), 'bestComboPace')).toHaveLength(0);
  });

  it('drift releases carry the tier and relabel the drift callout', () => {
    const r = new Rig();
    const t = r.sim.tick + 1;
    const a = r.frame([
      { tick: t, e: { type: 'drift', phase: 'release', tier: 3 } },
      { tick: t, e: { type: 'boost', amount: 4, source: 'drift' } },
      { tick: t, e: style('drift', 700) },
    ]);
    expect(of(a, 'driftRelease')[0].tier).toBe(3);
    expect(of(a, 'callout')[0].say.label).toBe('Max drift');
    const b = r.frame([{ type: 'drift', phase: 'release', tier: 2 }, style('drift', 350)]);
    expect(of(b, 'callout')[0].say.label).toBe('Big drift');
  });

  it("a max drift's release freezes the feed longer than a single stomp; tiers 1 and 2 never, nor reduced motion", () => {
    /** The sim feed's scale `after` seconds past the frame. */
    const feedAfter = (events: SimEvent[], after: number, reduced = false): number => {
      const r = new Rig();
      r.frame(events, { reduced });
      r.d.time.step(after);
      r.d.time.step(1 / 600);
      return r.d.time.feed;
    };
    const release = (tier: number): SimEvent => ({ type: 'drift', phase: 'release', tier });
    // A single stomp (0.13 s) has let go by 0.135 s; the max drift still holds the feed at 0.35.
    expect(feedAfter([style('perfect'), land('perfect')], 0.135)).toBe(1);
    expect(feedAfter([release(3)], 0.135)).toBeCloseTo(0.35);
    // ...and lets go before a double stomp's 0.15 s.
    expect(feedAfter([release(3)], 0.145)).toBe(1);
    expect(feedAfter([release(1)], 0)).toBe(1);
    expect(feedAfter([release(2)], 0)).toBe(1);
    expect(feedAfter([release(3)], 0, true)).toBe(1);
  });
});

describe('milestones', () => {
  it('New ground once', () => {
    const r = new Rig({ bestDistAtStart: 400 });
    r.sim.distance = 399;
    expect(of(r.frame(), 'newGround')).toHaveLength(0);
    r.sim.distance = 401;
    expect(of(r.frame(), 'newGround')[0]).toMatchObject({ z: 400, say: { label: 'Past your best', tone: 'best' } });
    r.sim.distance = 500;
    expect(of(r.idle(1), 'newGround')).toHaveLength(0);
  });

  it('New best once, deferred behind a bank, never after a revive', () => {
    const r = new Rig({ bestScoreAtStart: 5000 });
    r.sim.score = 4000;
    r.frame();
    r.sim.score = 6000;
    const a = r.frame([{ type: 'comboBank', points: 2000, mult: 4 }]);
    expect(of(a, 'newBest')).toHaveLength(0);
    const later = r.idle(1.3);
    expect(of(later, 'newBest')).toHaveLength(1);
    // The score's best, said so: never read as the distance's ('Best in 60 m').
    expect(of(later, 'newBest')[0].say?.label).toBe('New best score');
    // A crash, a revive, and the score keeps climbing: no second New best.
    r.frame([{ type: 'crash', cause: 'tree' }]);
    r.d.revive();
    r.sim.score = 9000;
    expect(of(r.idle(2), 'newBest')).toHaveLength(0);

    const q = new Rig({ bestScoreAtStart: 5000 });
    q.sim.score = 5200;
    expect(of(q.frame(), 'newBest')).toHaveLength(1);
  });

  it("New best after a 'New best combo' bank waits out the bank's whole cash-in (its tier's BANK_MS)", () => {
    const r = new Rig({ bestScoreAtStart: 5000, bestComboAtStart: 3000 });
    r.sim.score = 4000;
    // A skilled combo (3 moves), banked at 3,790 over a 3,000 best: tier 3, 'New best combo', 1.9 s.
    for (let i = 0; i < 3; i++) r.frame([style('air', 100, i + 1)]);
    r.sim.score = 7790;
    const a = r.frame([{ type: 'comboBank', points: 3790, mult: 4 }]);
    expect(of(a, 'bank')[0]).toMatchObject({ tier: 3, header: 'best' });
    expect(of(r.idle(1.85), 'newBest')).toHaveLength(0);
    expect(of(r.idle(0.1), 'newBest')).toHaveLength(1);
    // A cash-in that lands while New best is still due holds it too.
    const q = new Rig({ bestScoreAtStart: 5000, bestDistAtStart: 330 });
    q.sim.distance = 331;
    q.sim.score = 5100;
    q.frame();
    q.idle(1);
    q.frame([{ type: 'comboBank', points: 600, mult: 2 }]);
    expect(of(q.idle(0.9), 'newBest')).toHaveLength(0);
    expect(of(q.idle(0.2), 'newBest')).toHaveLength(1);
  });

  it('New best crossed with New ground waits 1.25 s after it: each gets its own moment', () => {
    const r = new Rig({ bestDistAtStart: 330, bestScoreAtStart: 5000 });
    r.sim.distance = 329;
    r.sim.score = 4900;
    r.frame();
    r.sim.distance = 331;
    r.sim.score = 5100;
    const a = r.frame();
    expect(of(a, 'newGround')).toHaveLength(1);
    expect(of(a, 'newBest')).toHaveLength(0);
    const soon = r.idle(1.15);
    expect(of(soon, 'newBest')).toHaveLength(0);
    const later = r.idle(0.2);
    expect(of(later, 'newBest')).toHaveLength(1);
    // New best crossed just before New ground (0.4 s away at 20 m/s): it waits, and New ground goes first.
    const p = new Rig({ bestDistAtStart: 330, bestScoreAtStart: 5000 });
    p.sim.s.speed = 20;
    p.sim.distance = 322;
    p.sim.score = 5100;
    expect(of(p.frame(), 'newBest')).toHaveLength(0);
    expect(of(p.idle(0.3), 'newBest')).toHaveLength(0);
    p.sim.distance = 331;
    const g2 = p.frame();
    expect(of(g2, 'newGround')).toHaveLength(1);
    const after = p.idle(1.4);
    expect(of(after, 'newBest')).toHaveLength(1);
    expect((of(after, 'newBest')[0].tick - g2[0].tick) / 60).toBeGreaterThanOrEqual(1.2);
    // Far apart, New best is not held.
    const q = new Rig({ bestDistAtStart: 330, bestScoreAtStart: 5000 });
    q.sim.distance = 331;
    q.frame();
    q.idle(2);
    q.sim.score = 5100;
    expect(of(q.frame(), 'newBest')).toHaveLength(1);
  });

  it("a friend's distance, kilometres", () => {
    const r = new Rig({ friend: { name: 'Mila', distance: 900 } });
    r.sim.distance = 950;
    const a = r.frame();
    // (The callout is meta's copy, progress.friendBeatenText, with its typographic apostrophe.)
    expect(of(a, 'friendBeaten')[0]).toMatchObject({ name: 'Mila', say: { label: 'Beat Mila’s 900 m' } });
    r.sim.distance = 1001;
    expect(of(r.frame(), 'km')[0]).toMatchObject({ km: 1, say: { label: '1 km' } });
    expect(of(r.frame(), 'km')).toHaveLength(0);
  });

  it('the best line and the countdown to it', () => {
    const r = new Rig({ bestDistAtStart: 1240 });
    r.sim.distance = 1000;
    const o = r.d.step({ phase: 'run', dt: 1 / 60, sim: r.sim as unknown as Sim, events: [], race: [], tracks: [], poses: new Map(), standings: { next: null, rank: 1, of: 1 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false });
    expect(o.feel.bestLine).toMatchObject({ z: 1240, distance: 1240 });
    expect(o.hud.bestIn).toBe(240);
  });
});

describe('the race', () => {
  function raceRig(): { r: Rig; g: GhostTrack } {
    const r = new Rig();
    const g = track(1001);
    r.tracks = [g];
    r.poses.set(1001, pose(110));
    return { r, g };
  }

  it('shownPasses excludes muted passes (a start-line jostle pays but stays quiet)', () => {
    const r = new Rig();
    const g = track(1001);
    r.tracks = [g];
    r.sim.tick = 100;
    r.poses.set(1001, pose(100.5));
    const a = r.frame([], { race: [{ type: 'pass', track: g, first: true }] });
    expect(of(a, 'pass')[0]).toMatchObject({ word: 'jostle', muted: true, gifts: 5 });
    expect(r.d.shownPasses.size).toBe(0);
    const log = r.d.log.find((e) => e.type === 'pass');
    expect(log?.named).toBe(false);
  });

  it('a shown pass, then a chain, with the ladder climbing', () => {
    const { r, g } = raceRig();
    const h = track(1002);
    r.tracks.push(h);
    r.poses.set(1002, pose(112));
    const a = r.frame([], { race: [{ type: 'pass', track: g, first: true }] });
    expect(of(a, 'pass')[0]).toMatchObject({ word: 'passed', ladder: 1, muted: false, gifts: 5 });
    expect(r.d.shownPasses.has(1001)).toBe(true);
    r.idle(1);
    const b = r.frame([], { race: [{ type: 'pass', track: h, first: true }] });
    expect(of(b, 'pass')[0]).toMatchObject({ word: 'double', ladder: 2, chain: 2, gifts: 7 });
  });

  it('a slingshot in the same batch makes it Slung past', () => {
    const { r, g } = raceRig();
    const a = r.frame([{ type: 'boost', amount: 3, source: 'slingshot' }], { race: [{ type: 'pass', track: g, first: true }] });
    expect(of(a, 'pass')[0]).toMatchObject({ word: 'slung', gifts: 7 });
  });

  it('wipeout news for a ghost ahead, never for one far away', () => {
    const { r, g } = raceRig();
    r.poses.set(1001, pose(250, 4, true));
    const a = r.frame([], { race: [{ type: 'crashed', track: g }] });
    expect(of(a, 'raceNews')[0]).toMatchObject({ news: 'wipeout', text: 'G1001 wiped out' });
    expect(of(a, 'raceNews')[0].gain).toBeCloseTo(0.5);
    r.poses.set(1001, pose(400, 4, true));
    expect(of(r.frame([], { race: [{ type: 'crashed', track: g }] }), 'raceNews')).toHaveLength(0);
  });

  it('a duel opens, mutes its passes, names the rival and pays once when won', () => {
    const { r, g } = raceRig();
    r.sim.tick = 2000;
    r.poses.set(1001, pose(r.sim.s.z + 0.8));
    const opened: Beat[] = [];
    for (let i = 0; i < 61; i++) opened.push(...r.frame());
    expect(of(opened, 'duel').map((b) => b.phase)).toEqual(['open']);
    const out = r.d.step({ phase: 'run', dt: 1 / 60, sim: r.sim as unknown as Sim, events: [], race: [], tracks: r.tracks, poses: r.poses, standings: { next: null, rank: 1, of: 2 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false });
    expect(out.rival?.id).toBe(1001);
    expect(out.hud.duel).toBe(true);
    expect(out.feel.duelId).toBe(1001);
    r.poses.set(1001, pose(r.sim.s.z - 1));
    const p = r.frame([], { race: [{ type: 'pass', track: g, first: true }] });
    expect(of(p, 'pass')[0].muted).toBe(true);
    r.poses.set(1001, pose(r.sim.s.z - 4.5));
    const w = r.frame();
    expect(of(w, 'duel')[0]).toMatchObject({ phase: 'won', gifts: 5 });
  });

  it("a ghost that crashes out of its duel: the duel's result, then no 'Beat' and no wipeout for it", () => {
    const { r, g } = raceRig();
    r.sim.tick = 2000;
    r.poses.set(1001, pose(r.sim.s.z + 0.8));
    for (let i = 0; i < 61; i++) r.frame();
    expect(r.d.step({ phase: 'run', dt: 1 / 60, sim: r.sim as unknown as Sim, events: [], race: [], tracks: r.tracks, poses: r.poses, standings: { next: null, rank: 1, of: 2 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false }).hud.duel).toBe(true);
    r.poses.set(1001, pose(r.sim.s.z + 1, 0, true));
    g.crashSeen = true;
    const w = r.frame();
    expect(of(w, 'duel')[0]).toMatchObject({ phase: 'won' });
    const later = [...r.frame([], { ticks: 10, race: [{ type: 'crashed', track: g }] }), ...r.frame([], { ticks: 10, race: [{ type: 'pass', track: g, first: false }] })];
    expect(of(later, 'raceNews')).toHaveLength(0);
    expect(of(later, 'pass')[0].muted).toBe(true);
  });

  it('the pill holds the ghost it names through a bunched pack', () => {
    const r = new Rig();
    const a = track(1);
    const b = track(2);
    r.tracks = [a, b];
    const step = (next: GhostTrack, gap: number) =>
      r.d.step({ phase: 'run', dt: 1 / 60, sim: r.sim as unknown as Sim, events: [], race: [], tracks: r.tracks, poses: r.poses, standings: { next: { track: next, gap }, rank: 3, of: 3 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false }).rival?.id;
    r.poses.set(1, pose(r.sim.s.z + 5));
    r.poses.set(2, pose(r.sim.s.z + 5.3));
    expect(step(a, 5)).toBe(1);
    // The two swap by a hand's width: the pill keeps naming the first.
    r.poses.set(2, pose(r.sim.s.z + 4.9));
    expect(step(b, 4.9)).toBe(1);
    // A clear metre, but the name has stood only a moment: it holds its 0.6 s dwell, then gives way.
    r.poses.set(2, pose(r.sim.s.z + 3.6));
    expect(step(b, 3.6)).toBe(1);
    r.idle(0.6);
    expect(step(b, 3.6)).toBe(2);
  });

  // (DECISIONS 530: "4th of 9, 36 m ahead of Bram".)
  it('the corner names the guard while they are in the race with you, and the next to catch once they are well behind', () => {
    const r = new Rig();
    const a = track(1);
    const b = track(2);
    a.entry.duel = { pace: 1, lost: 0 };
    r.tracks = [a, b];
    const at = (bram: number, other: number): number | undefined => {
      r.poses.set(1, pose(r.sim.s.z + bram));
      r.poses.set(2, pose(r.sim.s.z + other));
      const step = () => r.d.step({ phase: 'run', dt: 1 / 60, sim: r.sim as unknown as Sim, events: [], race: [], tracks: r.tracks, poses: r.poses, standings: { next: null, rank: 2, of: 3 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false }).next?.id;
      for (let i = 0; i < 90; i++) {
        r.sim.tick++;
        step();
      }
      return step();
    };
    // Ahead of you, or just behind: the guard, whoever else is nearer.
    expect(at(80, 10)).toBe(1);
    expect(at(-10, 10)).toBe(1);
    // Well behind, with somebody to catch: them; and the guard again as they close.
    expect(at(-36, 10)).toBe(2);
    expect(at(-15, 10)).toBe(2);
    expect(at(-8, 10)).toBe(1);
    // Well behind and nobody ahead: whoever is nearest on your heels, the guard or not.
    expect(at(-36, -50)).toBe(1);
    expect(at(-140, -14)).toBe(2);
  });

  it('the pill never names a wreck or a ghost more than 150 m back; with none to name, no pill', () => {
    const r = new Rig();
    const a = track(1);
    const b = track(2);
    r.tracks = [a, b];
    const rival = () => r.d.step({ phase: 'run', dt: 1 / 60, sim: r.sim as unknown as Sim, events: [], race: [], tracks: r.tracks, poses: r.poses, standings: { next: { track: a, gap: -1974 }, rank: 1, of: 3 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false }).rival;
    // A wreck 1,974 m back and a rider 160 m back: nothing to race.
    r.poses.set(1, pose(r.sim.s.z - 1974, 0, true));
    r.poses.set(2, pose(r.sim.s.z - 160));
    expect(rival()).toBeNull();
    // A wreck just ahead is skipped too; the rider within 150 m behind is named.
    r.poses.set(1, pose(r.sim.s.z + 30, 0, true));
    r.poses.set(2, pose(r.sim.s.z - 120));
    expect(rival()).toEqual({ id: 2, gap: -120, raw: -120 });
  });

  it("a duel's result keeps the rival on its ghost for 1.5 s, and no duel opens under it", () => {
    const r = new Rig();
    const a = track(1001);
    const b = track(1002);
    r.tracks = [a, b];
    r.sim.tick = 2000;
    r.poses.set(1001, pose(r.sim.s.z + 0.5));
    r.poses.set(1002, pose(r.sim.s.z + 1.0));
    r.idle(1.5);
    const rival = () => (r.d as unknown as { out: { rival: { id: number } | null } }).out.rival?.id;
    const held = () => (r.d as unknown as { out: { hud: { hold: boolean } } }).out.hud.hold;
    expect(held()).toBe(false);
    r.poses.set(1001, pose(r.sim.s.z - 5));
    const won = r.frame();
    expect(of(won, 'duel').map((d) => d.phase)).toEqual(['won']);
    // The other ghost is right there (and nearer), but the result flash holds the ring and pill, and
    // the HUD hears of the hold on the director's own clock.
    expect(rival()).toBe(1001);
    expect(held()).toBe(true);
    const hold = r.idle(1.4);
    expect(of(hold, 'duel')).toHaveLength(0);
    expect(rival()).toBe(1001);
    expect(held()).toBe(true);
    const after = r.idle(0.3);
    expect(of(after, 'duel').map((d) => `${d.phase}:${d.ghost.id}`)).toEqual(['open:1002']);
    expect(rival()).toBe(1002);
    expect(held()).toBe(false);
  });

  it("a duel's result under a landing stamp holds from the stamp's end, when its flash can first show", () => {
    const r = new Rig();
    const a = track(1001);
    const b = track(1002);
    r.tracks = [a, b];
    r.sim.tick = 2000;
    r.poses.set(1001, pose(r.sim.s.z + 0.5));
    r.poses.set(1002, pose(r.sim.s.z + 30));
    r.idle(1.5);
    const out = () => (r.d as unknown as { out: { rival: { id: number } | null; hud: { hold: boolean } } }).out;
    // A perfect landing's stamp goes up; half a second later the duel is won under it.
    expect(of(r.frame([style('perfect', 250, 2), land('perfect')]), 'stomp')).toHaveLength(1);
    r.idle(0.5);
    r.poses.set(1001, pose(r.sim.s.z - 5));
    expect(of(r.frame(), 'duel').map((d) => d.phase)).toEqual(['won']);
    // The stamp holds the 'Duel won' flash for another second: the hold runs 1.5 s from there.
    r.idle(2.4);
    expect(out().hud.hold).toBe(true);
    expect(out().rival?.id).toBe(1001);
    r.idle(0.2);
    expect(out().hud.hold).toBe(false);
    // A stamp 0.3 s into a result's flash steps it back to play after the stamp: the hold starts over.
    const q = new Rig();
    q.tracks = [track(1001), track(1002)];
    q.sim.tick = 2000;
    q.poses.set(1001, pose(q.sim.s.z + 0.5));
    q.poses.set(1002, pose(q.sim.s.z + 30));
    q.idle(1.5);
    q.poses.set(1001, pose(q.sim.s.z - 5));
    expect(of(q.frame(), 'duel').map((d) => d.phase)).toEqual(['won']);
    q.idle(0.3);
    q.frame([style('perfect', 250, 2), land('perfect')]);
    const qo = () => (q.d as unknown as { out: { hud: { hold: boolean } } }).out.hud;
    q.idle(2.9);
    expect(qo().hold).toBe(true);
    q.idle(0.2);
    expect(qo().hold).toBe(false);
    // An older flash has had its moment: a stamp then leaves the hold as it was.
    const s = new Rig();
    s.tracks = [track(1001), track(1002)];
    s.sim.tick = 2000;
    s.poses.set(1001, pose(s.sim.s.z + 0.5));
    s.poses.set(1002, pose(s.sim.s.z + 30));
    s.idle(1.5);
    s.poses.set(1001, pose(s.sim.s.z - 5));
    s.frame();
    s.idle(0.8);
    s.frame([style('perfect', 250, 2), land('perfect')]);
    const so = () => (s.d as unknown as { out: { hud: { hold: boolean } } }).out.hud;
    s.idle(0.6);
    expect(so().hold).toBe(true);
    s.idle(0.2);
    expect(so().hold).toBe(false);
  });

  it('a duel about to open keeps the pill on its ghost: no third name for the quarter second before it', () => {
    const r = new Rig();
    const a = track(1, 'pool', 'SparkleCedar');
    const y = track(2, 'you', 'Rider');
    r.tracks = [a, y];
    r.sim.tick = 2000;
    const z = r.sim.s.z;
    const rival = () => (r.d as unknown as { out: { rival: { id: number } | null } }).out.rival?.id;
    // SparkleCedar a metre ahead (the nearest), your best 3 m ahead.
    r.poses.set(1, pose(z + 1));
    r.poses.set(2, pose(z + 3));
    const seen: number[] = [];
    const beats: Beat[] = [];
    for (let i = 0; i < 42; i++) {
      beats.push(...r.frame());
      seen.push(rival()!);
    }
    // You edge past it: your best is now the nearest ahead, but its duel is a quarter second off.
    r.poses.set(1, pose(z - 1));
    for (let i = 0; i < 30; i++) {
      beats.push(...r.frame());
      seen.push(rival()!);
    }
    expect(of(beats, 'duel').map((d) => `${d.phase}:${d.ghost.id}`)).toEqual(['open:1']);
    expect(seen.every((id) => id === 1)).toBe(true);
    // With no duel coming, the nearest ahead takes the pill as before.
    const q = new Rig();
    q.tracks = [track(1), track(2)];
    q.poses.set(1, pose(q.sim.s.z + 1));
    q.poses.set(2, pose(q.sim.s.z + 3));
    q.sim.tick = 100;
    q.idle(0.7);
    q.poses.set(1, pose(q.sim.s.z - 1));
    q.frame();
    expect((q.d as unknown as { out: { rival: { id: number } | null } }).out.rival?.id).toBe(2);
  });

  it("a duel with your best won, clear behind you: 'Passed Your best' after the result's flash; a duel is resolved after 8 s", () => {
    const r = new Rig();
    const you = track(1001, 'you', 'Rider');
    r.tracks = [you];
    r.sim.tick = 2000;
    r.poses.set(1001, pose(r.sim.s.z + 0.8));
    expect(of(r.idle(1.1), 'duel').map((d) => d.phase)).toEqual(['open']);
    // Two metres behind your line for the whole 8 s (inside the 4 m resolve line): it resolves by who leads.
    you.status = 1;
    r.poses.set(1001, pose(r.sim.s.z - 2));
    const out = r.idle(10);
    const duel = of(out, 'duel');
    expect(duel.map((d) => d.phase)).toEqual(['heldOff']);
    const pass = of(out, 'pass');
    expect(pass).toHaveLength(1);
    expect(pass[0]).toMatchObject({ word: 'yourBest', text: 'Passed', muted: false, ghost: { kind: 'you' } });
    // 'Held off Your best' has the pill for its 1.5 s hold first (pushed with it, the pass took the
    // pill in the same frame and the result never showed).
    expect(pass[0].tick - duel[0].tick).toBeGreaterThanOrEqual(89);
    expect(pass[0].tick - duel[0].tick).toBeLessThanOrEqual(92);
    expect(r.d.shownPasses.has(1001)).toBe(true);
  });

  it("a duel with your best capped neck and neck claims no pass: the real crossing is the one 'Passed Your best'", () => {
    const r = new Rig();
    const you = track(1001, 'you', 'Rider');
    r.tracks = [you];
    r.sim.tick = 2000;
    r.poses.set(1001, pose(r.sim.s.z + 0.8));
    r.idle(1.1);
    // A hand behind your line for the whole 8 s, never 0.8 m clear (the race saw no crossing yet).
    r.poses.set(1001, pose(r.sim.s.z - 0.6));
    const capped = r.idle(8);
    expect(of(capped, 'duel').map((d) => d.phase)).toEqual(['heldOff']);
    expect(of(capped, 'pass')).toHaveLength(0);
    // The real overtake 3 s later: the race's first pass is the moment, with the base.
    r.idle(3);
    r.poses.set(1001, pose(r.sim.s.z - 1.6));
    const real = of(r.frame([], { race: [{ type: 'pass', track: you, first: true }] }), 'pass');
    expect(real).toHaveLength(1);
    expect(real[0]).toMatchObject({ word: 'yourBest', text: 'Passed', muted: false, gifts: 5 });
  });

  it("your best passed in view before its duel: the duel's result is the moment, never a second 'Passed Your best'", () => {
    const r = new Rig();
    const you = track(1001, 'you', 'Rider');
    r.tracks = [you];
    r.sim.tick = 2000;
    you.status = 1;
    r.poses.set(1001, pose(r.sim.s.z - 1.6));
    const first = of(r.frame([], { race: [{ type: 'pass', track: you, first: true }] }), 'pass');
    expect(first[0]).toMatchObject({ word: 'yourBest', text: 'Passed', muted: false, gifts: 5 });
    // It sticks with you: a duel, held off with it two metres back at the cap.
    r.poses.set(1001, pose(r.sim.s.z - 1));
    const out = r.idle(12);
    expect(of(out, 'duel').map((d) => d.phase)).toEqual(['open', 'heldOff']);
    expect(of(out, 'pass')).toHaveLength(0);
    r.poses.set(1001, pose(r.sim.s.z - 2.5));
    expect(of(r.idle(3), 'pass')).toHaveLength(0);
  });

  it("neck and neck with the crossing behind you: 'Passed Your best' waits for it to fall clear and the result's hold", () => {
    const r = new Rig();
    const you = track(1001, 'you', 'Rider');
    r.tracks = [you];
    r.sim.tick = 2000;
    r.poses.set(1001, pose(r.sim.s.z + 0.8));
    // Frames up to the duel's result (the rig's first frame opens it).
    const toResult = (q: Rig): Beat[] => {
      const out: Beat[] = [];
      for (let i = 0; i < 600; i++) {
        const b = q.frame();
        out.push(...b);
        if (of(b, 'duel').some((d) => d.phase !== 'open')) break;
      }
      return out;
    };
    expect(of(r.frame(), 'duel').map((d) => d.phase)).toEqual(['open']);
    // A metre behind (the race's crossing came inside the duel, muted): level by C12 at the cap.
    you.status = 1;
    r.poses.set(1001, pose(r.sim.s.z - 1));
    const capped = toResult(r);
    expect(of(capped, 'duel').map((d) => d.phase)).toEqual(['heldOff']);
    expect(of(capped, 'pass')).toHaveLength(0);
    // Clear 0.5 s later, but the result's flash holds for 1.5 s: the pass waits for it.
    r.idle(0.5);
    r.poses.set(1001, pose(r.sim.s.z - 2.2));
    expect(of(r.idle(0.9), 'pass')).toHaveLength(0);
    const after = of(r.idle(0.2), 'pass');
    expect(after).toHaveLength(1);
    expect(after[0]).toMatchObject({ word: 'yourBest', text: 'Passed', muted: false, ghost: { kind: 'you' } });
    expect(of(r.idle(2), 'pass')).toHaveLength(0);
    // Still level YOU_CLEAR_S after the result's hold: let go, nothing claimed.
    const q = new Rig();
    const y2 = track(1001, 'you', 'Rider');
    q.tracks = [y2];
    q.sim.tick = 2000;
    q.poses.set(1001, pose(q.sim.s.z + 0.8));
    q.frame();
    y2.status = 1;
    q.poses.set(1001, pose(q.sim.s.z - 1));
    toResult(q);
    expect(of(q.idle(7.7), 'pass')).toHaveLength(0);
    q.poses.set(1001, pose(q.sim.s.z - 2.2));
    expect(of(q.idle(1), 'pass')).toHaveLength(0);
  });

  it('gaps are measured against the rendered rider (riderZ), on the poses\' own render tick', () => {
    const r = new Rig();
    const a = track(1);
    r.tracks = [a];
    const step = (poseZ: number, riderZ?: number) => {
      r.poses.set(1, pose(poseZ));
      return r.d.step({ phase: 'run', dt: 1 / 60, sim: r.sim as unknown as Sim, events: [], race: [], tracks: r.tracks, poses: r.poses, riderZ, standings: { next: null, rank: 1, of: 2 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false }).rival;
    };
    // The rider renders 0.4 m short of its integer-tick z (alpha 0.6 at 25 m/s): the pose is taken
    // at the same render tick, so the gap is the rendered one, not 0.4 m short.
    const z = r.sim.s.z;
    expect(step(z + 13.1, z - 0.4)?.raw).toBeCloseTo(13.5);
    // Without riderZ it falls back to the sim's own z.
    expect(step(z + 13.1)?.raw).toBeCloseTo(13.1);
    // A steady 13.5 m chase across ticks: pose and rider move together, so the gap never jumps.
    const gaps: number[] = [];
    for (let i = 0; i < 30; i++) {
      const alpha = (i % 3) / 3;
      const rider = z + (i + alpha) * 0.4;
      gaps.push(step(rider + 13.5, rider)!.raw);
    }
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(1e-9);
  });

  it('the pill and the edge chip read one held gap (C12): whole metres, a metre to move, 250 ms to dwell', () => {
    const r = new Rig();
    const a = track(1);
    const b = track(2);
    r.tracks = [a, b];
    const z = r.sim.s.z;
    const rival = () => (r.d as unknown as { out: { rival: { id: number; gap: number; raw: number } | null } }).out.rival;
    // Behind you, 9.6 m: the readout says 10; the race maths jitter across 9.5 and it holds.
    r.poses.set(1, pose(z - 9.6));
    r.poses.set(2, pose(z - 60));
    r.frame();
    expect(rival()).toMatchObject({ id: 1, gap: -10 });
    for (const g of [9.4, 9.55, 9.3, 9.45, 9.2]) {
      r.poses.set(1, pose(z - g));
      r.frame();
      expect(rival()!.gap).toBe(-10);
      expect(rival()!.raw).toBeCloseTo(-g);
    }
    r.idle(0.3);
    expect(rival()!.gap).toBe(-10);
    // A metre from it: it moves, then dwells 250 ms however fast the gap runs.
    r.poses.set(1, pose(z - 8.9));
    r.frame();
    expect(rival()!.gap).toBe(-9);
    r.poses.set(1, pose(z - 7.6));
    r.idle(0.2);
    expect(rival()!.gap).toBe(-9);
    r.idle(0.06);
    expect(rival()!.gap).toBe(-8);
    // Neck and neck (under 1.5 m, out again at 1.9 m) reads 1 m: the pill's level, the chip's '1 m'.
    r.poses.set(1, pose(z - 1.2));
    r.frame();
    expect(rival()!.gap).toBe(-1);
    r.poses.set(1, pose(z + 1.7));
    r.frame();
    expect(rival()!.gap).toBe(1);
    r.poses.set(1, pose(z + 2.1));
    r.frame();
    expect(rival()!.gap).toBe(2);
  });

  // DECISIONS 522: the gap beside the place.
  it('the gap is to the next rider ahead, the next behind when you lead, and always to one you race for a gate', () => {
    const r = new Rig();
    const [a, b, c] = [track(1), track(2), track(3)];
    r.tracks = [a, b, c];
    const z = r.sim.s.z;
    const next = () => (r.d as unknown as { out: { next: { id: number; gap: number; s?: number } | null } }).out.next;
    r.poses.set(1, pose(z + 163));
    r.poses.set(2, pose(z + 47));
    r.poses.set(3, pose(z - 3));
    r.frame();
    // (The next place up, not the nearest rider; far off, in steps read at a glance.)
    expect(next()).toEqual({ id: 2, gap: 45 });
    // Leading, it is the rider behind, however far back.
    r.poses.set(1, pose(z - 400));
    r.poses.set(2, pose(z - 320));
    r.poses.set(3, pose(z - 214));
    r.idle(3);
    expect(next()).toEqual({ id: 3, gap: -210 });
    // The rider of a gate race holds it, wherever the rest are, until they are over the line.
    a.entry.duel = { pace: 1, lost: 0 };
    r.poses.set(1, pose(z + 88));
    r.poses.set(2, pose(z + 4));
    r.idle(1);
    expect(next()).toEqual({ id: 1, gap: 90 });
    r.poses.set(1, { ...pose(z + 88), finished: true });
    r.idle(3);
    expect(next()).toEqual({ id: 2, gap: 4 });
    // In the last 300 m, seconds.
    r.sim.lineZ = r.sim.distance + 200;
    r.idle(1);
    expect(next()!.s).toBeCloseTo(4 / Math.max(8, r.sim.s.speed), 1);
  });

  it('the start-line call holds the rival a quarter second under the HUD call flash', () => {
    const r = new Rig();
    const pace = track(1, 'pool', 'Pacey');
    pace.entry.role = 'pace';
    const near = track(2, 'pool', 'Nearby');
    r.tracks = [pace, near];
    r.sim.tick = 10;
    r.poses.set(1, pose(r.sim.s.z + 40));
    r.poses.set(2, pose(r.sim.s.z + 3));
    const rival = () => (r.d as unknown as { out: { rival: { id: number } | null } }).out.rival?.id;
    const beats = r.idle(0.62);
    expect(of(beats, 'raceCall')).toHaveLength(1);
    expect(rival()).toBe(1);
    // POP_DEFER.call (the HUD's CALL_MS) is 2.6 s; the hold ends at 2.35 s.
    r.idle(2.3);
    expect(rival()).toBe(1);
    r.idle(0.1);
    expect(rival()).toBe(2);
  });

  it("your best jostled at the start keeps its first pass: the later overtake is 'Passed Your best' with the base", () => {
    const r = new Rig();
    const you = track(1001, 'you', 'Rider');
    r.tracks = [you];
    r.sim.tick = 120;
    r.poses.set(1001, pose(r.sim.s.z - 0.5));
    const jostle = of(r.frame([], { race: [{ type: 'pass', track: you, first: true }] }), 'pass');
    expect(jostle[0]).toMatchObject({ word: 'jostle', muted: true, gifts: 0 });
    // It rides your own line: it slips back past you in the bunch, then you overtake it for real.
    r.poses.set(1001, pose(r.sim.s.z + 3));
    r.frame([], { race: [{ type: 'passedBy', track: you }] });
    // (Just outside duel range, so no duel opens on the jump in ticks.)
    r.sim.tick = 560;
    r.poses.set(1001, pose(r.sim.s.z - 1.6));
    const real = of(r.frame([], { race: [{ type: 'pass', track: you, first: false }] }), 'pass');
    expect(real[0]).toMatchObject({ word: 'yourBest', text: 'Passed', muted: false, gifts: 5, first: false });
    expect(r.d.shownPasses.has(1001)).toBe(true);
    // Its first pass is spent now: the next one is a retake that pays nothing more.
    r.idle(1);
    const again = of(r.frame([], { race: [{ type: 'pass', track: you, first: false }] }), 'pass');
    expect(again[0]).toMatchObject({ word: 'tookBack', gifts: 0 });
    // Another ghost's start-line jostle still uses up its first pass (it paid its base then).
    const q = new Rig();
    const g = track(7);
    q.tracks = [g];
    q.sim.tick = 120;
    q.poses.set(7, pose(q.sim.s.z - 0.5));
    expect(of(q.frame([], { race: [{ type: 'pass', track: g, first: true }] }), 'pass')[0]).toMatchObject({ word: 'jostle', gifts: 5 });
    q.sim.tick = 560;
    q.poses.set(7, pose(q.sim.s.z - 1.6));
    expect(of(q.frame([], { race: [{ type: 'pass', track: g, first: false }] }), 'pass')[0]).toMatchObject({ word: 'tookBack', gifts: 0 });
  });

  it("your best jostled at the start, then beaten in a duel: one 'Passed Your best' with the base, and a re-pass is a retake", () => {
    const r = new Rig();
    const you = track(1001, 'you', 'Rider');
    r.tracks = [you];
    r.sim.tick = 120;
    r.poses.set(1001, pose(r.sim.s.z - 0.5));
    expect(of(r.frame([], { race: [{ type: 'pass', track: you, first: true }] }), 'pass')[0]).toMatchObject({ word: 'jostle', gifts: 0 });
    // A duel with it, held off with you two metres ahead the whole way (no pass inside it).
    r.sim.tick = 2000;
    r.poses.set(1001, pose(r.sim.s.z + 0.8));
    expect(of(r.idle(1.1), 'duel').map((d) => d.phase)).toEqual(['open']);
    you.status = 1;
    r.poses.set(1001, pose(r.sim.s.z - 2));
    const out = r.idle(10);
    expect(of(out, 'duel').map((d) => d.phase)).toEqual(['heldOff']);
    const pass = of(out, 'pass');
    expect(pass).toHaveLength(1);
    expect(pass[0]).toMatchObject({ word: 'yourBest', text: 'Passed', muted: false, gifts: 5 });
    // It slips past you and you take it back: its first pass was the duel's 'Passed Your best'.
    r.idle(3);
    you.status = -1;
    r.poses.set(1001, pose(r.sim.s.z + 3));
    r.frame([], { race: [{ type: 'passedBy', track: you }] });
    r.poses.set(1001, pose(r.sim.s.z - 1.6));
    const again = of(r.frame([], { race: [{ type: 'pass', track: you, first: false }] }), 'pass');
    expect(again[0]).toMatchObject({ word: 'tookBack', text: 'Took back', gifts: 0 });
    // Capped neck and neck instead: no pass claimed then; the later real overtake is the one
    // 'Passed Your best', with the base the jostle kept, and the next re-pass is a retake.
    const q = new Rig();
    const y2 = track(1001, 'you', 'Rider');
    q.tracks = [y2];
    q.sim.tick = 120;
    q.poses.set(1001, pose(q.sim.s.z - 0.5));
    q.frame([], { race: [{ type: 'pass', track: y2, first: true }] });
    q.sim.tick = 2000;
    q.poses.set(1001, pose(q.sim.s.z + 0.8));
    q.idle(1.1);
    q.poses.set(1001, pose(q.sim.s.z - 0.6));
    const capped = q.idle(8);
    expect(of(capped, 'duel').map((d) => d.phase)).toEqual(['heldOff']);
    expect(of(capped, 'pass')).toHaveLength(0);
    q.idle(3);
    q.poses.set(1001, pose(q.sim.s.z - 1.6));
    const real = of(q.frame([], { race: [{ type: 'pass', track: y2, first: false }] }), 'pass');
    expect(real[0]).toMatchObject({ word: 'yourBest', text: 'Passed', muted: false, gifts: 5 });
    q.idle(1);
    q.poses.set(1001, pose(q.sim.s.z - 1.6));
    expect(of(q.frame([], { race: [{ type: 'pass', track: y2, first: false }] }), 'pass')[0]).toMatchObject({ word: 'tookBack', gifts: 0 });
  });

  it('a pass muted inside its own duel pays its base and no extras', () => {
    const r = new Rig();
    const a = track(1001);
    const b = track(1002);
    r.tracks = [a, b];
    r.sim.tick = 2000;
    r.poses.set(1001, pose(r.sim.s.z + 0.8));
    r.poses.set(1002, pose(r.sim.s.z + 30));
    r.idle(1.1);
    expect((r.d as unknown as { out: { hud: { duel: boolean } } }).out.hud.duel).toBe(true);
    // A shown pass of another ghost, then the duel ghost passed muted inside the chain window: a
    // 'double' would take +2 extra, but nothing of it is seen.
    r.poses.set(1002, pose(r.sim.s.z - 1));
    expect(of(r.frame([], { race: [{ type: 'pass', track: b, first: true }] }), 'pass')[0]).toMatchObject({ muted: false, gifts: 5 });
    r.poses.set(1001, pose(r.sim.s.z - 0.5));
    const m = of(r.frame([{ type: 'boost', amount: 3, source: 'slingshot' }], { race: [{ type: 'pass', track: a, first: true }] }), 'pass');
    expect(m[0]).toMatchObject({ muted: true, gifts: 5 });
  });

  it('a slingshot through the pack is one growing moment: Slung past, Slung past 2, 3', () => {
    const r = new Rig();
    const gs = [track(1), track(2), track(3)];
    r.tracks = gs;
    for (const g of gs) r.poses.set(g.entry.id, pose(r.sim.s.z - 3));
    const sling = r.frame([{ type: 'boost', amount: 5, source: 'slingshot' }], { race: [{ type: 'pass', track: gs[0], first: true }] });
    const b = r.frame([], { ticks: 10, race: [{ type: 'pass', track: gs[1], first: true }] });
    const c = r.frame([], { ticks: 10, race: [{ type: 'pass', track: gs[2], first: true }] });
    expect([...sling, ...b, ...c].filter((x) => x.type === 'pass').map((x) => (x as BeatOf<'pass'>).text)).toEqual(['Slung past', 'Slung past 2', 'Slung past 3']);
    expect(of(c, 'pass')[0].gifts).toBe(7);
  });

  it('the lead beat once, from 10 s, with 3 or more ghosts and one riding', () => {
    const r = new Rig();
    r.tracks = [track(1), track(2), track(3)];
    for (const t of r.tracks) r.poses.set(t.entry.id, pose(50));
    r.of = 4;
    r.sim.tick = 700;
    // (Round 11, clear3: said once it has been held 45 ticks.)
    expect(of([...r.frame(), ...r.idle(1)], 'lead')).toHaveLength(1);
    expect(of(r.idle(1), 'lead')).toHaveLength(0);
  });

  it('a lead lost within its first moment says nothing (round 11, clear3)', () => {
    const r = new Rig();
    r.tracks = [track(1), track(2), track(3)];
    for (const t of r.tracks) r.poses.set(t.entry.id, pose(50));
    r.of = 4;
    r.rank = 2;
    r.sim.tick = 700;
    r.frame();
    r.rank = 1;
    const held = r.idle(0.5);
    r.rank = 2;
    expect(of([...held, ...r.idle(1)], 'lead')).toHaveLength(0);
  });

  it('says a rider passing you once, not again until a pass of yours is said (round 11, clear3)', () => {
    const r = new Rig();
    const g = track(7);
    r.tracks = [g];
    r.sim.tick = 2000;
    const by = () => of(r.frame([], { race: [{ type: 'passedBy', track: g }] }), 'passedBy')[0];
    r.poses.set(7, pose(r.sim.s.z + 3));
    expect(by()).toMatchObject({ muted: false });
    r.sim.tick += 60;
    expect(by()).toMatchObject({ muted: true });
    // A pass of yours said in between: the next is news again.
    r.sim.tick += 60;
    r.poses.set(7, pose(r.sim.s.z - 1.6));
    expect(of(r.frame([], { race: [{ type: 'pass', track: g, first: true }] }), 'pass')[0]).toMatchObject({ muted: false });
    r.sim.tick += 60;
    r.poses.set(7, pose(r.sim.s.z + 3));
    expect(by()).toMatchObject({ muted: false });
  });
});

describe('finales', () => {
  it('the Gift Storm counts what you caught once the last gifts are behind you', () => {
    const r = new Rig({ event: ChaosEvent.GiftStorm, triggerZ: 500 });
    const storm = r.sim.dyn.storm;
    for (let k = 0; k < 48; k++) storm.push({ z: 200 + k, collected: k < 40 });
    r.sim.s.z = 200;
    const a = r.frame([{ type: 'chaos', phase: 'end', event: ChaosEvent.GiftStorm }]);
    expect(of(a, 'finale')).toHaveLength(0);
    r.sim.s.z = 260;
    const b = r.frame();
    const f = of(b, 'finale')[0];
    expect(f).toMatchObject({ text: '40\u00a0of\u00a048\u00a0gifts', sub: 'Big haul', banner: true, gifts: 0 });
    expect(of(r.idle(3), 'finale')).toHaveLength(0);
  });

  it('a clean sweep pays 10, even when the last gift is caught 4 s after the end; never later than 6 s', () => {
    // The 48th gift drops 62 to 84 m ahead on the tick of 'end': it is still coming at 2.5 s.
    const late = new Rig({ event: ChaosEvent.GiftStorm, triggerZ: 500 });
    for (let k = 0; k < 48; k++) late.sim.dyn.storm.push({ z: k < 47 ? 0 : 180, collected: k < 47 });
    late.sim.s.z = 100;
    late.frame([{ type: 'chaos', phase: 'end', event: ChaosEvent.GiftStorm }]);
    expect(of(late.idle(4), 'finale')).toHaveLength(0);
    late.sim.dyn.storm[47].collected = true;
    expect(of(late.frame(), 'finale')[0]).toMatchObject({ text: '48\u00a0of\u00a048\u00a0gifts', sub: 'Clean sweep: +10\u00a0gifts', gifts: 10 });
    const r = new Rig({ event: ChaosEvent.GiftStorm, triggerZ: 500 });
    for (let k = 0; k < 48; k++) r.sim.dyn.storm.push({ z: 1000, collected: k < 47 });
    r.frame([{ type: 'chaos', phase: 'end', event: ChaosEvent.GiftStorm }]);
    expect(of(r.idle(5.9), 'finale')).toHaveLength(0);
    const out = r.idle(0.2);
    expect(of(out, 'finale')[0]).toMatchObject({ text: '47\u00a0of\u00a048\u00a0gifts' });
    const q = new Rig({ event: ChaosEvent.GiftStorm, triggerZ: 500 });
    for (let k = 0; k < 48; k++) q.sim.dyn.storm.push({ z: 0, collected: true });
    const s = q.frame([{ type: 'chaos', phase: 'end', event: ChaosEvent.GiftStorm }]);
    expect(of(s, 'finale')[0]).toMatchObject({ sub: 'Clean sweep: +10\u00a0gifts', gifts: 10 });
  });

  it('no Yeti dodged after a revive; dodged otherwise; the hop is a stamp', () => {
    const r = new Rig({ event: ChaosEvent.Yeti, triggerZ: 500 });
    r.frame([{ type: 'chaos', phase: 'warn', event: ChaosEvent.Yeti }]);
    const a = r.frame([{ type: 'chaos', phase: 'end', event: ChaosEvent.Yeti }]);
    expect(of(a, 'finale')[0]).toMatchObject({ outcome: 'dodged', gifts: 5, banner: false, say: { label: 'Yeti dodged' } });

    const q = new Rig({ event: ChaosEvent.Yeti, triggerZ: 500 });
    q.frame([{ type: 'chaos', phase: 'warn', event: ChaosEvent.Yeti }]);
    q.frame([{ type: 'crash', cause: 'yeti' }]);
    q.d.revive();
    expect(of(q.frame([{ type: 'chaos', phase: 'end', event: ChaosEvent.Yeti }, { type: 'revive' }]), 'finale')).toHaveLength(0);

    const h = new Rig({ event: ChaosEvent.Yeti, triggerZ: 500 });
    const hop = h.frame([style('yetiHop', 1500)]);
    expect(of(hop, 'finale')[0]).toMatchObject({ outcome: 'hopped', stamp: true, text: 'Yeti hop' });
    expect(of(hop, 'callout')).toHaveLength(0);
    h.idle(0.5);
    const st = h.frame([style('perfect', 300), land('perfect')]);
    // The hop's 1,500 is its finale stamp's: the stomp keeps the title but never shows 1,500 again.
    expect(of(st, 'stomp')[0]).toMatchObject({ title: 'Yeti hop', yetiHop: true, lead: [{ label: 'Perfect', points: 300 }] });
    expect(of(st, 'stomp')[0].lead.some((p) => p.points === 1500)).toBe(false);
  });

  it('the Spirit Train always ends on a finale', () => {
    const r = new Rig({ event: ChaosEvent.GhostTrain, triggerZ: 500 });
    r.frame([{ type: 'chaos', phase: 'start', event: ChaosEvent.GhostTrain }]);
    r.sim.stats.draftTicks += 372;
    const a = r.frame([{ type: 'chaos', phase: 'end', event: ChaosEvent.GhostTrain }]);
    expect(of(a, 'finale')[0]).toMatchObject({ outcome: 'rode', text: 'Train ridden: 6.2\u00a0s', sub: '+6\u00a0gifts', gifts: 6 });
    const q = new Rig({ event: ChaosEvent.GhostTrain, triggerZ: 500 });
    q.frame([{ type: 'chaos', phase: 'start', event: ChaosEvent.GhostTrain }]);
    q.sim.stats.draftTicks += 20;
    const b = q.frame([{ type: 'chaos', phase: 'end', event: ChaosEvent.GhostTrain }]);
    expect(of(b, 'finale')[0]).toMatchObject({ outcome: 'passed', text: 'Spirit Train went by', gifts: 0 });
  });

  it('the avalanche escape is the banner, and its +2,000 style callout is not shown twice', () => {
    const r = new Rig({ event: ChaosEvent.Avalanche, triggerZ: 500 });
    const a = r.frame([{ type: 'chaos', phase: 'success', event: ChaosEvent.Avalanche }, style('avalanche', 2000)]);
    expect(of(a, 'finale')[0]).toMatchObject({ text: 'Outran the avalanche', sub: null, banner: true });
    expect(of(a, 'callout')).toHaveLength(0);
  });

  it('the countdown steps in 10 m from 400 m, and the note when the event never came', () => {
    const r = new Rig({ event: ChaosEvent.Yeti, triggerZ: 900 });
    r.sim.dyn.triggerZ = 900;
    r.sim.s.z = 450;
    const step = () => r.d.step({ phase: 'run', dt: 1 / 60, sim: r.sim as unknown as Sim, events: [], race: [], tracks: [], poses: new Map(), standings: { next: null, rank: 1, of: 1 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false });
    expect(step().hud.countdown).toBeNull();
    r.sim.s.z = 501;
    expect(step().hud.countdown).toEqual({ event: ChaosEvent.Yeti, metres: 400 });
    r.sim.s.z = 685;
    expect(step().hud.countdown).toEqual({ event: ChaosEvent.Yeti, metres: 220 });
    r.sim.s.crashed = true;
    expect(r.d.eventNote(r.sim as unknown as Sim)).toBe('The yeti was 220 m away.');
    r.sim.dyn.yeti.phase = 1;
    expect(r.d.eventNote(r.sim as unknown as Sim)).toBeNull();
  });
});

describe('mission and unlock pops', () => {
  function popRig(): { r: Rig; calls: number[] } {
    const calls: number[] = [];
    let n = 0;
    const r = new Rig({
      missionsCrossed: () => {
        calls.push(++n);
        return n === 2 ? [{ id: 'pass1', text: 'Pass a ghost', reward: 25 }] : [];
      },
    });
    r.sim.tick = 1000;
    return { r, calls };
  }

  it('pops once the moment is clear, polled at 2 Hz', () => {
    const { r, calls } = popRig();
    const out = r.idle(2);
    expect(calls.length).toBeGreaterThanOrEqual(3);
    expect(calls.length).toBeLessThanOrEqual(5);
    expect(of(out, 'missionPop')).toHaveLength(1);
  });

  it('defers behind a stomp, and gives up after 8 s', () => {
    const { r } = popRig();
    r.idle(0.45);
    // Keep stomping: the pop waits for 1.6 s of quiet that never comes, then gives up.
    const out: Beat[] = [];
    for (let i = 0; i < 13; i++) {
      out.push(...r.frame([style('perfect'), land('perfect')]));
      out.push(...r.idle(0.7));
    }
    expect(of(out, 'missionPop')).toHaveLength(0);
    expect(of(r.idle(3), 'missionPop')).toHaveLength(0);
  });

  /** One frame of a long, varied chain ending on a stomp: the sim's flow is up, so 'In the flow'
   *  follows within a few frames. */
  const flowStomp = (r: Rig, from = 1): Beat[] => {
    const kinds = ['carve', 'air', 'spin', 'gate'] as const;
    const evs: SimEvent[] = [];
    for (let i = 0; i < 16; i++) evs.push(style(kinds[i % kinds.length], 100, from + i));
    evs.push(style('perfect', 300, from + 16), land('perfect'));
    r.sim.s.flow = 6;
    return r.frame(evs);
  };

  it("waits out 'In the flow': a mission met on the stomp that names it pops POP_DEFER.flow after the flow beat", () => {
    let met = false;
    const r = new Rig({ missionsCrossed: () => (met ? [{ id: 'perfects', text: 'Land 2 perfect landings', reward: 30 }] : []) });
    r.idle(1);
    met = true;
    const stompTick = r.sim.tick + 1;
    const out = [...flowStomp(r), ...r.idle(5)];
    const flow = of(out, 'flow').filter((b) => b.phase === 'in');
    const pop = of(out, 'missionPop');
    expect(flow).toHaveLength(1);
    expect(pop).toHaveLength(1);
    // The stomp alone would have let it go 1.6 s after the stomp, under the flow line's first second.
    expect((pop[0].tick - flow[0].tick) / 60).toBeGreaterThanOrEqual(POP_DEFER.flow / 1000 - 1 / 60);
    expect((pop[0].tick - stompTick) / 60).toBeGreaterThan(POP_DEFER.stomp / 1000 + 0.5);
    // Never on the frame the flow is named, nor in the 0.9 s that follow.
    expect(out.filter((b) => b.type === 'missionPop' && b.tick - flow[0].tick < 54)).toHaveLength(0);
  });

  it("a pop held by stomps and then by 'In the flow' still gives up at 8 s: the flow adds no time", () => {
    const { r } = popRig();
    r.idle(0.45);
    // Stomps keep the moment busy to 6 s; the last names the flow. The stomp alone would let the pop
    // go at 7.6 s, inside its 8 s; behind the flow it would be 8.8 s, so it gives up instead.
    const out: Beat[] = [];
    for (let i = 0; i < 8; i++) {
      out.push(...r.frame([style('perfect'), land('perfect')]));
      out.push(...r.idle(0.7));
    }
    out.push(...flowStomp(r, 10));
    out.push(...r.idle(6));
    expect(of(out, 'flow').filter((b) => b.phase === 'in')).toHaveLength(1);
    expect(of(out, 'missionPop')).toHaveLength(0);
  });

  it("a new combo or a snuff ends the flow's hold on a pop", () => {
    let met = false;
    const r = new Rig({ missionsCrossed: () => (met ? [{ id: 'perfects', text: 'Land 2 perfect landings', reward: 30 }] : []) });
    r.idle(1);
    met = true;
    const flowAt = r.sim.tick + 1;
    const out = [...flowStomp(r), ...r.idle(0.5)];
    expect(of(out, 'flow').filter((b) => b.phase === 'in')).toHaveLength(1);
    // A sketchy landing puts the flow out ('Flow broken'): the pop then waits only for the stomp's 1.6 s.
    out.push(...r.frame([land('sketchy')]));
    out.push(...r.idle(2));
    const pop = of(out, 'missionPop');
    expect(pop).toHaveLength(1);
    expect((pop[0].tick - flowAt) / 60).toBeLessThan(POP_DEFER.flow / 1000);
  });

  it('a mission met as an unlock pops as the unlock banner leaves (a fresh save)', () => {
    let n = 0;
    const r = new Rig({
      lifetimePassed: 3,
      unlockLadder: [{ id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier', need: 4 }],
      missionsCrossed: () => (++n === 1 ? [{ id: 'pass1', text: 'Pass a ghost', reward: 25 }] : []),
    });
    const g = track(1001);
    r.tracks = [g];
    r.poses.set(1001, pose(r.sim.s.z - 3));
    r.sim.tick = 1000;
    r.passed = 1;
    const out = [...r.frame([], { race: [{ type: 'pass', track: g, first: true }] }), ...r.idle(8)];
    const pops = out.filter((b) => b.type === 'unlockPop' || b.type === 'missionPop');
    expect(pops.map((b) => b.type)).toEqual(['unlockPop', 'missionPop']);
    // Past the unlock's 2.6 s on screen (one banner at a time), inside its 200 ms exit, and well under
    // the 3.5 s spacing that put 'Pass a ghost' after the crash of short first runs.
    const gap = (pops[1].tick - pops[0].tick) / 60;
    expect(gap).toBeGreaterThanOrEqual(2.6);
    expect(gap).toBeLessThan(2.8);
  });

  it('a ghost close enough to duel waits for the mission queued behind the unlock', () => {
    let n = 0;
    const r = new Rig({
      lifetimePassed: 3,
      unlockLadder: [{ id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier', need: 4 }],
      missionsCrossed: () => (++n === 1 ? [{ id: 'pass1', text: 'Pass a ghost', reward: 25 }] : []),
    });
    const g = track(1001);
    const near = track(1002);
    r.tracks = [g, near];
    r.poses.set(1001, pose(r.sim.s.z - 3));
    r.poses.set(1002, pose(r.sim.s.z + 30));
    r.sim.tick = 1000;
    r.passed = 1;
    const out = [...r.frame([], { race: [{ type: 'pass', track: g, first: true }] })];
    out.push(...r.idle(1.5));
    const unlock = of(out, 'unlockPop');
    expect(unlock).toHaveLength(1);
    // A ghost rides up alongside while the unlock shows: it has its 60 ticks within 1.5 m well before
    // the unlock's banner leaves, and it is still there when the mission is due.
    r.poses.set(1002, pose(r.sim.s.z + 0.8));
    out.push(...r.idle(4));
    const mission = of(out, 'missionPop');
    const open = of(out, 'duel').filter((d) => d.phase === 'open');
    expect(mission).toHaveLength(1);
    expect((mission[0].tick - unlock[0].tick) / 60).toBeLessThan(2.8);
    // The duel opens under no banner: after the mission's has had POP_BANNER_S (2.5 s).
    expect(open).toHaveLength(0);
    out.push(...r.idle(1.5));
    const later = of(out, 'duel').filter((d) => d.phase === 'open');
    expect(later).toHaveLength(1);
    expect((later[0].tick - mission[0].tick) / 60).toBeGreaterThanOrEqual(2.5);
  });

  it('two missions keep the usual spacing', () => {
    let n = 0;
    const r = new Rig({
      missionsCrossed: () => (++n === 1 ? [{ id: 'pass1', text: 'Pass a ghost', reward: 25 }, { id: 'air', text: 'Catch air', reward: 25 }] : []),
    });
    r.sim.tick = 1000;
    const pops = of(r.idle(8), 'missionPop');
    expect(pops).toHaveLength(2);
    expect((pops[1].tick - pops[0].tick) / 60).toBeGreaterThanOrEqual(POP_DEFER.spacing / 1000 - 0.02);
  });

  it("a mission's give-up clock runs only at the head of the queue (behind a slow unlock it loses no time)", () => {
    let n = 0;
    const r = new Rig({
      lifetimePassed: 3,
      unlockLadder: [{ id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier', need: 4 }],
      missionsCrossed: () => (++n === 1 ? [{ id: 'pass1', text: 'Pass a ghost', reward: 25 }] : []),
    });
    const g = track(1001);
    r.tracks = [g];
    r.poses.set(1001, pose(r.sim.s.z - 3));
    r.sim.tick = 1000;
    r.passed = 1;
    const out = [...r.frame([], { race: [{ type: 'pass', track: g, first: true }] })];
    // Stomps keep the moment busy for 6 s: the unlock waits at the head; the mission behind it.
    for (let i = 0; i < 6; i++) {
      out.push(...r.frame([style('perfect'), land('perfect')]));
      out.push(...r.idle(0.98));
    }
    out.push(...r.idle(8));
    const pops = out.filter((b) => b.type === 'unlockPop' || b.type === 'missionPop');
    expect(pops.map((b) => b.type)).toEqual(['unlockPop', 'missionPop']);
    // The mission popped about 9 s after it was met: more than its 8 s give-up, all of it spent waiting
    // behind the unlock, and still inside the 15 s hard cap.
    expect((pops[1].tick - 1001) / 60).toBeGreaterThan(8);
    expect((pops[1].tick - 1001) / 60).toBeLessThan(15);
  });

  it('a pop more than 15 s after its moment is dropped, however little it waited at the head', () => {
    let n = 0;
    const r = new Rig({
      lifetimePassed: 3,
      unlockLadder: [{ id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier', need: 4 }],
      missionsCrossed: () => (++n === 1 ? [{ id: 'pass1', text: 'Pass a ghost', reward: 25 }] : []),
    });
    const g = track(1001);
    r.tracks = [g];
    r.poses.set(1001, pose(r.sim.s.z - 3));
    r.passed = 1;
    const out = [...r.frame([], { race: [{ type: 'pass', track: g, first: true }] })];
    // Stomps for 16 s: the unlock gives up at the head after 12 s; the mission then waits only 3 s at
    // the head, but it is 15 s past its moment and goes.
    for (let i = 0; i < 16; i++) {
      out.push(...r.frame([style('perfect'), land('perfect')]));
      out.push(...r.idle(0.98));
    }
    out.push(...r.idle(4));
    expect(out.filter((b) => b.type === 'unlockPop' || b.type === 'missionPop')).toHaveLength(0);
  });

  it('waits for the start-line call while its ghost gets ready, then for the call to clear', () => {
    const { r } = popRig();
    const g = track(1001, 'grudge');
    g.ready = false;
    r.tracks = [g];
    r.poses.set(1001, pose(110));
    // The mission is met at about 1 s; the grudge's ghost is ready only at 2.5 s.
    const early = r.idle(2.5);
    expect(of(early, 'missionPop')).toHaveLength(0);
    g.ready = true;
    const call = r.idle(0.1);
    expect(of(call, 'raceCall')).toHaveLength(1);
    // The call shows for POP_DEFER.call; the pop follows once it has cleared.
    expect(of(r.idle(POP_DEFER.call / 1000 - 0.3), 'missionPop')).toHaveLength(0);
    expect(of(r.idle(1), 'missionPop')).toHaveLength(1);
  });

  it('a slow cold load: no track ready for 11 s, the call still comes once one is; pops do not wait all that time', () => {
    let n = 0;
    const r = new Rig({ missionsCrossed: () => (++n === 2 ? [{ id: 'm', text: 'Ride 200 m', reward: 25 }] : []) });
    r.sim.tick = 400;
    const g = track(1001, 'grudge', 'Mila');
    const h = track(1002);
    g.ready = false;
    h.ready = false;
    r.tracks = [g, h];
    r.poses.set(1001, pose(130));
    r.poses.set(1002, pose(120));
    const early = r.idle(11);
    expect(of(early, 'raceCall')).toHaveLength(0);
    // The mission (met at 0.5 s) pops once the call's usual wait (6 s) is over, not after 11 s.
    const pop = of(early, 'missionPop')[0];
    expect(pop).toBeDefined();
    expect((pop.tick - 400) / 60).toBeLessThan(8);
    // The tracks arrive: the call comes late rather than never.
    g.ready = true;
    h.ready = true;
    const late = r.idle(0.2);
    expect(of(late, 'raceCall')[0]).toMatchObject({ word: 'rematch', ghost: { name: 'Mila' } });
  });

  it("holds the start-line call and a showdown's start while the run's start waits for its first gate (round 11, first2)", () => {
    const r = new Rig({ callHeld: true });
    r.tracks = [track(1, 'pool', 'Old Wren'), track(2)];
    // (Old Wren 8 m ahead as the hold lifts: still a race.)
    r.poses.set(1, pose(108, 1));
    r.poses.set(2, pose(115, 0));
    (r.sim.s as { z: number }).z = 100;
    // A showdown starting while held: its start (its race card) is not said yet.
    const start = r.frame([], { rivals: [{ tick: r.sim.tick, e: { type: 'showdown', phase: 'start', rival: 0, markerZ: 402 } }] });
    expect(of(start, 'showdown')).toHaveLength(0);
    const held = r.idle(3);
    expect(of(held, 'raceCall')).toHaveLength(0);
    expect(of(held, 'showdown')).toHaveLength(0);
    // Lifted with a reveal of 2 s: the showdown's start once the reveal has gone (its card would wait behind it and go
    // stale), and the call 0.3 s after.
    r.d.liftStart(2);
    expect(of(r.idle(1.5), 'showdown')).toHaveLength(0);
    const lifted = r.idle(1);
    expect(of(lifted, 'showdown')).toHaveLength(1);
    expect(of(lifted, 'showdown')[0]).toMatchObject({ phase: 'start', markerZ: 402 });
    // The start-line call: held, then after the reveal.
    const c = new Rig({ callHeld: true });
    c.tracks = [track(1001, 'grudge')];
    c.poses.set(1001, pose(110));
    expect(of(c.idle(4), 'raceCall')).toHaveLength(0);
    c.d.liftStart(2);
    expect(of(c.idle(2), 'raceCall')).toHaveLength(0);
    expect(of(c.idle(0.5), 'raceCall')).toHaveLength(1);
  });

  it('names in a held start-line call only a rider still ahead (round 11, first2)', () => {
    const c = new Rig({ callHeld: true });
    c.tracks = [track(1001, 'grudge')];
    // (The rider at 100 m, the grudge 20 m behind it once the hold lifts.)
    (c.sim.s as { z: number }).z = 100;
    c.poses.set(1001, pose(80));
    c.idle(2);
    c.d.liftStart(0);
    expect(of(c.idle(3), 'raceCall')).toHaveLength(0);
  });

  it('says a hit a charm took with no cell spent as the charm\'s, and a spent cell as the lantern\'s (round 11, first2)', () => {
    const r = new Rig();
    (r.sim.s as unknown as { lantern: number }).lantern = 200;
    r.idle(0.1);
    const charm = r.frame([{ type: 'ward', cause: 'tree', cells: 2 }]);
    expect(of(charm, 'callout').map((b) => [b.source, b.say.label])).toEqual([['charmWard', 'Your power-up saved you']]);
    (r.sim.s as unknown as { lantern: number }).lantern = 100;
    const lantern = r.frame([{ type: 'ward', cause: 'tree', cells: 1 }]);
    expect(of(lantern, 'callout').map((b) => [b.source, b.say.label])).toEqual([['ward', 'Your lantern saved you']]);
  });

  it('names the charm that took a hit, as its arch named it (round 11, clear3)', () => {
    const r = new Rig();
    (r.sim as unknown as { charms: number[] }).charms = [CHARM.wisp];
    (r.sim.s as unknown as { lantern: number }).lantern = 200;
    r.idle(0.1);
    const charm = r.frame([{ type: 'ward', cause: 'tree', cells: 2 }]);
    expect(of(charm, 'callout').map((b) => b.say.label)).toEqual(['Guardian Wisp saved you']);
  });

  it('never says a held showdown that ended while held (round 11, first2)', () => {
    const r = new Rig({ callHeld: true });
    r.tracks = [track(1, 'pool', 'Old Wren')];
    r.poses.set(1, pose(130, 1));
    r.frame([], { rivals: [{ tick: r.sim.tick, e: { type: 'showdown', phase: 'start', rival: 0, markerZ: 402 } }] });
    const end = r.frame([], { rivals: [{ tick: r.sim.tick, e: { type: 'showdown', phase: 'lost', rival: 0, markerZ: 402 } }] });
    expect(of(end, 'showdown')).toEqual([]);
    r.d.liftStart(0);
    expect(of(r.idle(2), 'showdown')).toEqual([]);
    expect(r.d.bannerRace).toBe(false);
  });

  it('never says a held showdown whose rider is past SHOWDOWN_STALE_M when the hold lifts, nor its win (round 11, first2)', () => {
    const r = new Rig({ callHeld: true });
    r.tracks = [track(1, 'pool', 'Old Wren')];
    (r.sim.s as { z: number }).z = 100;
    r.poses.set(1, pose(102, 1));
    r.frame([], { rivals: [{ tick: r.sim.tick, e: { type: 'showdown', phase: 'start', rival: 0, markerZ: 402 } }] });
    expect(r.d.bannerRace).toBe(true);
    // (By the lift it has fallen 20 m behind: the race is decided.)
    r.poses.set(1, pose(100 - SHOWDOWN_STALE_M - 5, 1));
    r.d.liftStart(0);
    expect(of(r.idle(2), 'showdown')).toEqual([]);
    expect(r.d.bannerRace).toBe(false);
    const won = r.frame([], { rivals: [{ tick: r.sim.tick, e: { type: 'showdown', phase: 'won', rival: 0, markerZ: 402 } }] });
    expect(of(won, 'showdown')).toEqual([]);
    // (Its points' line, the sim's style a tick on, is quiet; the next showdown's is said.)
    expect(of(r.frame([style('showdown', 1000)]), 'callout')).toEqual([]);
    r.idle(1);
    expect(of(r.frame([style('showdown', 1000)]), 'callout')[0].say.label).toBe('First to the pillars');
  });

  it('defers behind a shown pass, then shows', () => {
    const { r } = popRig();
    const g = track(1001);
    r.tracks = [g];
    r.poses.set(1001, pose(110));
    r.idle(0.45);
    const a = r.frame([], { race: [{ type: 'pass', track: g, first: true }] });
    const soon = r.idle(1.2);
    expect(of([...a, ...soon], 'missionPop')).toHaveLength(0);
    expect(of(r.idle(1), 'missionPop')).toHaveLength(1);
  });

  it('waits while a duel is fresh, then shows while it runs on (the duel is in the pill)', () => {
    let n = 0;
    const r = new Rig({ missionsCrossed: () => (++n === 4 ? [{ id: 'pass1', text: 'Pass a ghost', reward: 25 }] : []) });
    const g = track(1001);
    r.tracks = [g];
    r.sim.tick = 2000;
    // (One frame clear first: the rig's first frame steps the director from tick 0.)
    r.poses.set(1001, pose(r.sim.s.z + 10));
    r.frame();
    r.poses.set(1001, pose(r.sim.s.z + 0.5));
    // The duel opens at about 1 s, the mission is met at about 1.5 s.
    const out = r.idle(3.4);
    const open = of(out, 'duel')[0];
    expect(open?.phase).toBe('open');
    expect(of(out, 'missionPop')).toHaveLength(0);
    const later = r.idle(0.3);
    const pop = of(later, 'missionPop')[0];
    expect(pop).toBeDefined();
    expect((pop.tick - open.tick) / 60).toBeGreaterThanOrEqual(2.45);
    expect(r.d.step({ phase: 'run', dt: 1 / 60, sim: r.sim as unknown as Sim, events: [], race: [], tracks: r.tracks, poses: r.poses, standings: { next: null, rank: 1, of: 2 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false }).hud.duel).toBe(true);
  });

  it('waits for the start-line call', () => {
    const calls: number[] = [];
    // The mission is met about 1 s in, after the call at 0.6 s.
    const r = new Rig({ missionsCrossed: () => (calls.push(1) === 3 ? [{ id: 'm', text: 'x', reward: 1 }] : []) });
    r.sim.tick = 400;
    const g = track(1001, 'friend', 'Mila');
    r.tracks = [g];
    r.poses.set(1001, pose(105));
    const a = r.idle(2.5);
    expect(of(a, 'raceCall')[0]).toMatchObject({ word: 'racing' });
    expect(of(a, 'missionPop')).toHaveLength(0);
    expect(of(r.idle(1), 'missionPop')).toHaveLength(1);
  });

  it('an unlock pops on the live count, once, from the first shown pass', () => {
    const r = new Rig({ lifetimePassed: 3, unlockLadder: [{ id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier', need: 4 }] });
    const g = track(1001);
    r.tracks = [g];
    r.poses.set(1001, pose(r.sim.s.z - 3));
    r.sim.tick = 1000;
    r.idle(0.2);
    r.passed = 1;
    const out = [...r.frame([], { race: [{ type: 'pass', track: g, first: true }] }), ...r.idle(2)];
    expect(of(out, 'unlockPop')[0]).toMatchObject({ id: 'frostfang', name: 'Frostfang Glacier' });
    expect(of(r.idle(8), 'unlockPop')).toHaveLength(0);
  });

  it('start-line jostles count toward an unlock but never pop it before a shown pass', () => {
    const r = new Rig({ lifetimePassed: 1, unlockLadder: [{ id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier', need: 4 }] });
    const gs = [track(1), track(2), track(3), track(4)];
    r.tracks = gs;
    for (const g of gs) r.poses.set(g.entry.id, pose(r.sim.s.z - 0.5));
    r.sim.tick = 100;
    // Three jostles in the start bunch: 4 lifetime passes, but nothing you saw.
    const jostles = r.frame([], { race: gs.slice(0, 3).map((g) => ({ type: 'pass' as const, track: g, first: true })) });
    expect(of(jostles, 'pass').every((p) => p.muted)).toBe(true);
    r.passed = 3;
    expect(of(r.idle(8), 'unlockPop')).toHaveLength(0);
    // The first overtake you saw: now the mountain is news.
    const shown = r.frame([], { race: [{ type: 'pass', track: gs[3], first: true }] });
    r.passed = 4;
    expect(of(shown, 'pass')[0].muted).toBe(false);
    expect(of(r.idle(2), 'unlockPop')).toHaveLength(1);
  });

  it('an unlock crossed mid duel waits out its fresh start, then pops (the duel runs on in the pill)', () => {
    let n = 0;
    const r = new Rig({
      lifetimePassed: 3,
      unlockLadder: [{ id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier', need: 4 }],
      missionsCrossed: () => (++n === 1 ? [{ id: 'm', text: 'Pass a ghost', reward: 25 }] : []),
    });
    const g = track(1001);
    const h = track(1002);
    r.tracks = [g, h];
    r.sim.tick = 2000;
    r.poses.set(1001, pose(r.sim.s.z + 10));
    r.poses.set(1002, pose(r.sim.s.z - 30));
    // A shown pass of the other ghost, the 4th of a lifetime: the unlock and a mission are met.
    r.passed = 1;
    const a = r.frame([], { race: [{ type: 'pass', track: h, first: true }] });
    r.poses.set(1001, pose(r.sim.s.z + 0.5));
    expect(of(a, 'pass')[0].muted).toBe(false);
    const fresh = r.idle(1.1);
    expect(of(fresh, 'duel')[0]?.phase).toBe('open');
    const open = of(fresh, 'duel')[0];
    const during = r.idle(6.5);
    const pops = during.filter((b) => b.type === 'unlockPop' || b.type === 'missionPop');
    // The unlock first, once the duel is 2.5 s old; then the mission after the spacing.
    expect(pops.map((b) => b.type)).toEqual(['unlockPop', 'missionPop']);
    expect((pops[0].tick - open.tick) / 60).toBeGreaterThanOrEqual(2.45);
  });

  it("a duel resolved under a pop's banner keeps its result's hold for after the banner", () => {
    // ver-3: 'Ember Peak unlocked' went up mid duel, the result landed under it, and the next banner
    // took the race row as it left, so the duel's ending never showed.
    let n = 0;
    const r = new Rig({
      lifetimePassed: 3,
      unlockLadder: [{ id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier', need: 4 }],
      missionsCrossed: () => (++n === 1 ? [{ id: 'm', text: 'Pass a ghost', reward: 25 }] : []),
    });
    const g = track(1001);
    const h = track(1002);
    r.tracks = [g, h];
    r.sim.tick = 2000;
    r.poses.set(1001, pose(r.sim.s.z + 10));
    r.poses.set(1002, pose(r.sim.s.z - 30));
    r.passed = 1;
    r.frame([], { race: [{ type: 'pass', track: h, first: true }] });
    r.poses.set(1001, pose(r.sim.s.z + 0.5));
    expect(of(r.idle(1.1), 'duel')[0]?.phase).toBe('open');
    const mid = r.idle(2.6);
    const unlock = of(mid, 'unlockPop')[0];
    expect(unlock).toBeDefined();
    // The duel ends right under the unlock's banner.
    r.poses.set(1001, pose(r.sim.s.z - 5));
    const after = r.idle(6);
    expect(of(after, 'duel')[0]?.phase).toBe('won');
    const mission = of(after, 'missionPop')[0];
    expect(mission).toBeDefined();
    // The result flashes for its 1.5 s once the banner (2.6 s) has gone; only then the mission.
    expect((mission.tick - unlock.tick) / 60).toBeGreaterThanOrEqual(2.6 + 1.5 - 0.05);
  });

  it('back-to-back duels leave a waiting unlock its moment between them', () => {
    const r = new Rig({ lifetimePassed: 3, unlockLadder: [{ id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier', need: 4 }] });
    const a = track(1001);
    const b = track(1002);
    r.tracks = [a, b];
    r.sim.tick = 2000;
    r.poses.set(1001, pose(r.sim.s.z + 0.5));
    r.poses.set(1002, pose(r.sim.s.z + 1.0));
    expect(of(r.idle(1.5), 'duel').map((d) => [d.phase, d.ghost.id])).toEqual([['open', 1001]]);
    r.passed = 1;
    expect(of(r.idle(3), 'unlockPop')).toHaveLength(0);
    // The first duel is won; the second ghost was right there all along.
    r.poses.set(1001, pose(r.sim.s.z - 5));
    const after = r.idle(5);
    const order = after.filter((x) => x.type === 'unlockPop' || x.type === 'duel').map((x) => (x.type === 'duel' ? `${x.phase}:${x.ghost.id}` : x.type));
    expect(order).toEqual(['won:1001', 'unlockPop', 'open:1002']);
    const won = after.find((x) => x.type === 'duel')!;
    const pop = after.find((x) => x.type === 'unlockPop')!;
    const open = after.filter((x) => x.type === 'duel')[1];
    expect((pop.tick - won.tick) / 60).toBeGreaterThanOrEqual(1.35);
    // The next duel waits out the pop's banner (it covers the race row; an unlock's is up 2.6 s), then
    // opens.
    expect((open.tick - pop.tick) / 60).toBeGreaterThanOrEqual(2.6);
    expect((open.tick - pop.tick) / 60).toBeLessThanOrEqual(2.85);
  });

  it("with nothing waiting, the next duel opens as soon as the last result's flash is over", () => {
    const r = new Rig();
    const a = track(1001);
    const b = track(1002);
    r.tracks = [a, b];
    r.sim.tick = 2000;
    r.poses.set(1001, pose(r.sim.s.z + 0.5));
    r.poses.set(1002, pose(r.sim.s.z + 1.0));
    r.idle(1.5);
    r.poses.set(1001, pose(r.sim.s.z - 5));
    const after = r.idle(1.6);
    const duels = of(after, 'duel');
    expect(duels.map((d) => `${d.phase}:${d.ghost.id}`)).toEqual(['won:1001', 'open:1002']);
    expect((duels[1].tick - duels[0].tick) / 60).toBeCloseTo(1.5, 1);
  });

  it('the pass that leaves one to go teases the unlock once', () => {
    const r = new Rig({ lifetimePassed: 2, unlockLadder: [{ id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier', need: 4 }] });
    const g = track(1001);
    r.tracks = [g];
    r.poses.set(1001, pose(110));
    r.passed = 1;
    const a = r.frame([], { race: [{ type: 'pass', track: g, first: true }] });
    // News about the field, keyed to no ghost: a duel ghost's pill never takes it for its own news.
    expect(of(a, 'raceNews')[0]).toMatchObject({ news: 'unlockTease', text: '1\u00a0more opens Frostfang Glacier', ghost: { id: -1, name: '' } });
  });
});

describe('the grudge settled', () => {
  const grudgeAtStart = { name: 'Mila', record: 'r', them: 3, streak: 3 };
  function nemesisRig(): { r: Rig; g: GhostTrack } {
    const r = new Rig({ grudgeAtStart });
    const g = track(1001, 'grudge', 'Mila');
    g.entry.nemesis = true;
    g.distance = 365;
    r.tracks = [g];
    return { r, g };
  }

  it('a start-line jostle settles nothing and pays only the base; a wreck ridden past settles, once', () => {
    const { r, g } = nemesisRig();
    r.sim.tick = 100;
    r.poses.set(1001, pose(100.5));
    const a = r.frame([], { race: [{ type: 'pass', track: g, first: true }] });
    expect(of(a, 'pass')[0]).toMatchObject({ word: 'jostle', muted: true, gifts: 5 });
    expect(of(a, 'grudgeSettled')).toHaveLength(0);
    expect(r.d.grudgeSettled).toBe(false);
    // It overtakes you back and crashes ahead at 365 m.
    r.poses.set(1001, pose(365, 0, true));
    r.sim.distance = 360;
    expect(of(r.idle(1), 'grudgeSettled')).toHaveLength(0);
    r.sim.distance = 366;
    const b = of(r.frame(), 'grudgeSettled');
    expect(b).toHaveLength(1);
    // The nemesis is worth 20 in all: the jostle paid its 5, the settle pays the rest.
    expect(b[0]).toMatchObject({ nemesis: true, after: 3, paid: 15, ghost: { name: 'Mila' } });
    expect(b[0].say).toBeUndefined();
    expect(r.d.grudgeSettled).toBe(true);
    r.sim.distance = 400;
    expect(of(r.idle(1), 'grudgeSettled')).toHaveLength(0);
  });

  it('still riding behind you past where it ended: the settle waits for its wipeout and takes it in', () => {
    const { r, g } = nemesisRig();
    r.sim.tick = 100;
    r.poses.set(1001, pose(100.5));
    r.frame([], { race: [{ type: 'pass', track: g, first: true }] });
    // You cross its end distance with it still riding, off screen behind you: nothing yet.
    r.sim.tick = 1200;
    r.sim.s.z = 370;
    r.sim.distance = 370;
    r.poses.set(1001, pose(350));
    expect(of(r.idle(1), 'grudgeSettled')).toHaveLength(0);
    // Its wipeout behind you is the moment: one banner with the wipeout on its sub-line, no news line.
    r.poses.set(1001, pose(358, 0, true));
    g.crashSeen = true;
    const w = r.frame([], { race: [{ type: 'crashed', track: g }] });
    const s = of(w, 'grudgeSettled');
    expect(s).toHaveLength(1);
    expect(s[0]).toMatchObject({ nemesis: true, paid: 15, say: { label: 'Wiped out behind you' } });
    expect(of(w, 'raceNews')).toHaveLength(0);
  });

  it('a shown pass pays the whole premium through the settle, never twice', () => {
    const r = new Rig({ grudgeAtStart: { name: 'Tess', record: 'r', them: 1, streak: 1 } });
    const g = track(1001, 'grudge', 'Tess');
    g.distance = 900;
    r.tracks = [g];
    r.poses.set(1001, pose(r.sim.s.z - 3));
    const a = r.frame([], { race: [{ type: 'pass', track: g, first: true }] });
    expect(of(a, 'grudgeSettled')[0]).toMatchObject({ paid: 10 });
    expect(of(a, 'pass')[0]).toMatchObject({ muted: false, gifts: 0 });
  });

  it('a shown pass settles it before its flash; a duel beaten settles it before its result', () => {
    const { r, g } = nemesisRig();
    r.poses.set(1001, pose(110));
    const a = r.frame([], { race: [{ type: 'pass', track: g, first: true }] });
    expect(a.map((b) => b.type).filter((t) => t === 'grudgeSettled' || t === 'pass')).toEqual(['grudgeSettled', 'pass']);

    const q = nemesisRig();
    q.r.sim.tick = 2000;
    q.r.poses.set(1001, pose(q.r.sim.s.z + 0.8));
    for (let i = 0; i < 61; i++) q.r.frame();
    q.r.poses.set(1001, pose(q.r.sim.s.z - 1));
    const p = q.r.frame([], { race: [{ type: 'pass', track: q.g, first: true }] });
    expect(of(p, 'grudgeSettled')).toHaveLength(0);
    q.r.poses.set(1001, pose(q.r.sim.s.z - 4.5));
    const w = q.r.frame();
    expect(w.map((b) => b.type).filter((t) => t === 'grudgeSettled' || t === 'duel')).toEqual(['grudgeSettled', 'duel']);
    // One moment, not a banner stacked on a result: the banner carries the duel's word.
    expect(of(w, 'grudgeSettled')[0].say?.label).toBe('You won the race');
    expect(q.r.d.grudgeSettled).toBe(true);
  });

  /** A second run's start bunch: the grudge, the opening duel's ghost and your best. */
  function bunchRig(): { r: Rig; g: GhostTrack; d: GhostTrack; y: GhostTrack } {
    const r = new Rig({ grudgeAtStart: { name: 'Tess', record: 'r', them: 1, streak: 1 } });
    const g = track(1001, 'grudge', 'Tess');
    g.distance = 900;
    const d = track(1002, 'pool', 'MarmotMateo');
    const y = track(1003, 'you', 'Rider');
    r.tracks = [g, d, y];
    r.sim.tick = 2000;
    r.poses.set(1001, pose(r.sim.s.z + 6));
    r.poses.set(1002, pose(r.sim.s.z + 0.8));
    r.poses.set(1003, pose(r.sim.s.z + 30));
    return { r, g, d, y };
  }

  it("passed while another ghost's duel runs: the banner waits out the duel and its result's flash, then no duel opens under it", () => {
    const { r, g, d, y } = bunchRig();
    expect(of(r.idle(1.1), 'duel').map((b) => b.phase)).toEqual(['open']);
    // You pass the grudge mid duel: its pass (the callout line's) is paid, its banner waits.
    r.poses.set(1001, pose(r.sim.s.z - 3));
    const p = r.frame([], { race: [{ type: 'pass', track: g, first: true }] });
    expect(of(p, 'pass')[0]).toMatchObject({ muted: false, gifts: 0 });
    expect(of(p, 'grudgeSettled')).toHaveLength(0);
    expect(r.d.grudgeSettled).toBe(false);
    expect(of(r.idle(2), 'grudgeSettled')).toHaveLength(0);
    // The duel resolves: 'Held off' (or 'Duel won') owns the pill for its 1.5 s hold, then the banner.
    r.poses.set(1002, pose(r.sim.s.z - 5));
    const res = r.frame();
    expect(of(res, 'duel').map((b) => b.phase)).toEqual(['won']);
    expect(of(res, 'grudgeSettled')).toHaveLength(0);
    // Your best rides up beside you meanwhile: close enough to duel, but the banner goes first.
    r.poses.set(1003, pose(r.sim.s.z + 0.5));
    expect(of(r.idle(1.45), 'grudgeSettled')).toHaveLength(0);
    const up = r.idle(0.1);
    const s = of(up, 'grudgeSettled');
    expect(s).toHaveLength(1);
    expect(s[0]).toMatchObject({ paid: 10, ghost: { name: 'Tess' } });
    expect(s[0].say).toBeUndefined();
    expect(r.d.grudgeSettled).toBe(true);
    // No duel opens under the rose banner (2.5 s): then your best's does.
    expect(of(r.idle(2.3), 'duel')).toHaveLength(0);
    expect(of(r.idle(0.3), 'duel').map((b) => `${b.phase}:${b.ghost.id}`)).toEqual([`open:${y.entry.id}`]);
    expect(of(r.idle(5), 'grudgeSettled')).toHaveLength(0);
    void d;
  });

  it("a duel with your best won while the grudge waits: 'Passed Your best' flashes first, then the banner", () => {
    // ver-3: both waited for the result's hold and went up on one tick, so the gold pass played 2.3 s
    // late under the rose banner.
    const { r, g, d, y } = bunchRig();
    r.poses.set(1002, pose(r.sim.s.z + 30));
    r.poses.set(1003, pose(r.sim.s.z + 0.8));
    expect(of(r.idle(1.1), 'duel').map((b) => `${b.phase}:${b.ghost.id}`)).toEqual([`open:${y.entry.id}`]);
    r.poses.set(1001, pose(r.sim.s.z - 3));
    expect(of(r.frame([], { race: [{ type: 'pass', track: g, first: true }] }), 'grudgeSettled')).toHaveLength(0);
    // Your best drops clear behind you with the crossing behind: the duel is won.
    y.status = 1;
    r.poses.set(1003, pose(r.sim.s.z - 5));
    const out = r.idle(6);
    const res = of(out, 'duel')[0];
    const pass = of(out, 'pass').find((b) => b.word === 'yourBest');
    const settle = of(out, 'grudgeSettled')[0];
    expect(res?.phase).toBe('won');
    expect(pass).toBeDefined();
    expect(settle).toBeDefined();
    expect(pass!.tick - res.tick).toBeGreaterThanOrEqual(89);
    expect(settle.tick - pass!.tick).toBeGreaterThanOrEqual(89);
    void d;
  });

  it("a slingshot burst through the bunch: the banner waits while it still counts, so 'Slung past Your best' shows", () => {
    const { r, g, y } = bunchRig();
    r.poses.set(1002, pose(r.sim.s.z + 30));
    r.poses.set(1001, pose(r.sim.s.z - 2));
    r.poses.set(1003, pose(r.sim.s.z - 2));
    const a = r.frame([{ type: 'boost', amount: 5, source: 'slingshot' }], { race: [{ type: 'pass', track: g, first: true }] });
    expect(of(a, 'pass')[0]).toMatchObject({ word: 'slung' });
    expect(of(a, 'grudgeSettled')).toHaveLength(0);
    const b = r.frame([], { ticks: 20, race: [{ type: 'pass', track: y, first: true }] });
    expect(of(b, 'pass')[0]).toMatchObject({ word: 'slung', text: 'Slung past 2', ghost: { kind: 'you' } });
    expect(of(b, 'grudgeSettled')).toHaveLength(0);
    // The burst stops counting 90 ticks after its last pass: then the banner.
    expect(of(r.frame([], { ticks: 89 }), 'grudgeSettled')).toHaveLength(0);
    expect(of(r.frame([], { ticks: 2 }), 'grudgeSettled')).toHaveLength(1);
  });

  it('a banner held by a burst goes before a mission met meanwhile, and a pass streak holds it 3 s at most', () => {
    let met = false;
    const r = new Rig({ grudgeAtStart: { name: 'Tess', record: 'r', them: 1, streak: 1 }, missionsCrossed: () => (met ? ((met = false), [{ id: 'm', text: 'Collect 20 gifts in one run', reward: 25 }]) : []) });
    const g = track(1001, 'grudge', 'Tess');
    g.distance = 900;
    const pack = [1, 2, 3, 4, 5, 6, 7].map((i) => track(i));
    r.tracks = [g, ...pack];
    r.sim.tick = 2000;
    for (const t of r.tracks) r.poses.set(t.entry.id, pose(r.sim.s.z + 20 + t.entry.id / 100));
    // (Past the start-line call.)
    r.idle(3.5);
    // A pass streak through the pack, one every 0.8 s: the grudge third.
    const order = [pack[0], pack[1], g, pack[2], pack[3], pack[4], pack[5], pack[6]];
    const beats: Array<{ at: number; b: Beat }> = [];
    let at = 0;
    for (const t of order) {
      r.poses.set(t.entry.id, pose(r.sim.s.z - 2));
      if (t === pack[2]) met = true;
      for (const b of r.frame([], { race: [{ type: 'pass', track: t, first: true }] })) beats.push({ at, b });
      for (let i = 0; i < 47; i++) for (const b of r.frame()) beats.push({ at: at + (i + 1) / 60, b });
      at += 0.8;
    }
    for (let i = 0; i < 300; i++) for (const b of r.frame()) beats.push({ at: at + i / 60, b });
    const settle = beats.find((x) => x.b.type === 'grudgeSettled');
    const pop = beats.find((x) => x.b.type === 'missionPop');
    expect(settle).toBeDefined();
    expect(pop).toBeDefined();
    // The grudge was passed at 1.6 s: the streak holds its banner 3 s, no more, and the mission waits for it.
    expect(settle!.at - 1.6).toBeGreaterThan(2.9);
    expect(settle!.at - 1.6).toBeLessThan(3.1);
    expect(pop!.at).toBeGreaterThan(settle!.at + 2.49);
  });

  it('a plain pass of the grudge with nothing else on: the banner at once, as its picture', () => {
    const { r, g } = bunchRig();
    r.poses.set(1002, pose(r.sim.s.z + 30));
    r.poses.set(1001, pose(r.sim.s.z - 2));
    const a = r.frame([], { race: [{ type: 'pass', track: g, first: true }] });
    expect(a.map((b) => b.type).filter((t) => t === 'grudgeSettled' || t === 'pass')).toEqual(['grudgeSettled', 'pass']);
  });

  it('a banner still waiting when the run ends goes up on the crash frame, with its gifts', () => {
    const { r, g } = bunchRig();
    r.idle(1.1);
    r.poses.set(1001, pose(r.sim.s.z - 3));
    expect(of(r.frame([], { race: [{ type: 'pass', track: g, first: true }] }), 'grudgeSettled')).toHaveLength(0);
    r.sim.s.crashed = true;
    const c = r.frame([{ type: 'crash', cause: 'tree' } as SimEvent]);
    expect(of(c, 'grudgeSettled')).toHaveLength(1);
    expect(of(c, 'grudgeSettled')[0].paid).toBe(10);
    expect(r.d.grudgeSettled).toBe(true);
  });

  it("pops wait out the grudge's banner", () => {
    let met = false;
    const r = new Rig({ grudgeAtStart: { name: 'Tess', record: 'r', them: 1, streak: 1 }, missionsCrossed: () => (met ? ((met = false), [{ id: 'm', text: 'Pass a ghost', reward: 0 }]) : []) });
    const g = track(1001, 'grudge', 'Tess');
    g.distance = 900;
    r.tracks = [g];
    r.sim.tick = 2000;
    // (The start-line call, 'Rematch Tess', has its 2.6 s first.)
    r.poses.set(1001, pose(r.sim.s.z + 20));
    r.idle(3.5);
    r.poses.set(1001, pose(r.sim.s.z - 2));
    met = true;
    const a = r.frame([], { race: [{ type: 'pass', track: g, first: true }] });
    expect(of(a, 'grudgeSettled')).toHaveLength(1);
    const wait = r.idle(2.4);
    expect(of(wait, 'missionPop')).toHaveLength(0);
    expect(of(r.idle(0.7), 'missionPop')).toHaveLength(1);
  });

  it('crashed past it settles nothing (the crash owns the moment)', () => {
    const { r } = nemesisRig();
    r.sim.s.crashed = true;
    r.sim.distance = 400;
    expect(of(r.frame([], { phase: 'crashed' }), 'grudgeSettled')).toHaveLength(0);
  });
});

describe('graveyards', () => {
  it(`riding ${GRAVE_SURE_M} m past one alive is its beat, once, with 3 gifts inside the extras cap`, () => {
    const r = new Rig({ graveyards: [{ z: 395, name: "Widow's Bend", fell: 4 }, { z: 600, name: 'Grim Gully', fell: 3 }] });
    r.sim.distance = 395 + GRAVE_SURE_M - 1;
    expect(of(r.frame(), 'graveyard')).toHaveLength(0);
    r.sim.distance = 395 + GRAVE_SURE_M + 0.5;
    const a = of(r.frame(), 'graveyard');
    expect(a).toHaveLength(1);
    expect(a[0]).toMatchObject({ name: 'Widow’s Bend', fell: 4, gifts: 3, say: { label: 'Survived Widow’s Bend', tone: 'big' } });
    expect(of(r.idle(1), 'graveyard')).toHaveLength(0);
    // Crashed past the next one: nothing; a revive keeps what was survived and still pays the rest.
    r.sim.s.crashed = true;
    r.sim.distance = 640;
    expect(of(r.frame([], { phase: 'crashed' }), 'graveyard')).toHaveLength(0);
    r.d.revive();
    r.sim.s.crashed = false;
    const b = of(r.frame(), 'graveyard');
    expect(b.map((g) => g.name)).toEqual(['Grim Gully']);
  });

  it('never says one survived after a wipeout at it (round 11, first2)', () => {
    const r = new Rig({ graveyards: [{ z: 395, name: "Widow's Bend", fell: 4 }, { z: 600, name: 'Grim Gully', fell: 3 }] });
    // (Down 40 m before it, up again and past it: not survived.)
    r.sim.distance = 395 - GRAVE_FELL_M + 20;
    r.frame([{ type: 'tumble', phase: 'start', cause: 'tree', left: 2 }]);
    r.sim.distance = 395 + GRAVE_SURE_M + 5;
    expect(of(r.frame(), 'graveyard')).toEqual([]);
    expect(of(r.idle(1), 'graveyard')).toEqual([]);
    // (The next one, ridden clean, is.)
    r.sim.distance = 600 + GRAVE_SURE_M + 1;
    expect(of(r.frame(), 'graveyard').map((g) => g.name)).toEqual(['Grim Gully']);
  });

  it('never says one survived with a save just past it (round 11, clear5)', () => {
    const r = new Rig({ graveyards: [{ z: 395, name: "Tumbler's Gate", fell: 4 }] });
    // (Past it by 23 m, the lantern takes a hit: "Survived Tumbler's Gate" came 0.3 s before "Your lantern saved you".)
    r.sim.distance = 418;
    r.frame([{ type: 'ward', cause: 'tree', cells: 1 }]);
    r.sim.distance = 395 + GRAVE_SURE_M + 5;
    expect(of(r.frame(), 'graveyard')).toEqual([]);
    expect(of(r.idle(1), 'graveyard')).toEqual([]);
  });

  it('pays only what the run has left of its extras', () => {
    const r = new Rig({ graveyards: [{ z: 300, name: 'Grim Gully', fell: 3 }] });
    // Spend the cap on finales and duels: take() is shared.
    (r.d as unknown as { extras: { take(n: number): number } }).extras.take(29);
    r.sim.distance = 300 + GRAVE_SURE_M + 1;
    expect(of(r.frame(), 'graveyard')[0].gifts).toBe(1);
  });
});

describe('the choir', () => {
  it('counts passed ghosts still riding within 150 m behind, at most 3; never a jostle', () => {
    const r = new Rig();
    r.sim.tick = 2000;
    const gs = [track(1), track(2), track(3), track(4), track(5)];
    r.tracks = gs;
    for (const g of gs) r.poses.set(g.entry.id, pose(r.sim.s.z + 30));
    const frameAudio = (race: RaceEvent[] = []) => {
      r.frame([], { race });
      return (r.d as unknown as { out: { audio: { choir: number } } }).out.audio.choir;
    };
    expect(frameAudio()).toBe(0);
    // Passed 1 and 2 (shown passes): they sit behind you now.
    r.poses.set(1, pose(r.sim.s.z - 5));
    r.poses.set(2, pose(r.sim.s.z - 40));
    expect(frameAudio([{ type: 'pass', track: gs[0], first: true }, { type: 'pass', track: gs[1], first: true }])).toBe(2);
    // One falls 160 m back, one crashes: neither sings.
    r.poses.set(2, pose(r.sim.s.z - 160));
    expect(frameAudio()).toBe(1);
    r.poses.set(1, pose(r.sim.s.z - 5, 0, true));
    expect(frameAudio()).toBe(0);
    // Four more passes: the choir tops out at 3.
    for (const id of [2, 3, 4, 5]) r.poses.set(id, pose(r.sim.s.z - 10));
    r.idle(2);
    expect(frameAudio([2, 3, 4].map((i) => ({ type: 'pass' as const, track: gs[i], first: true })))).toBe(3);
    // A ghost that passes you back is ahead again: out of the choir until passed.
    r.poses.set(3, pose(r.sim.s.z + 4));
    r.poses.set(4, pose(r.sim.s.z + 4));
    expect(frameAudio()).toBe(2);
  });

  it('a start-line jostle never joins it', () => {
    const r = new Rig();
    r.sim.tick = 100;
    const g = track(7);
    r.tracks = [g];
    r.poses.set(7, pose(r.sim.s.z - 2));
    r.frame([], { race: [{ type: 'pass', track: g, first: true }] });
    expect((r.d as unknown as { out: { audio: { choir: number } } }).out.audio.choir).toBe(0);
  });
});

describe('bests within a run', () => {
  it("a second bank under this run's best is no new best; a lost combo under it is no best combo lost", () => {
    const r = new Rig({ bestComboAtStart: 2000 });
    const chain = () => {
      for (const k of ['spin', 'flip', 'nearMiss'] as const) r.frame([style(k, 100, 2)]);
    };
    chain();
    const a = of(r.frame([{ type: 'comboBank', points: 3000, mult: 3 }]), 'bank')[0];
    expect(a).toMatchObject({ tier: 3, header: 'best', origin: 1000 });
    chain();
    const b = of(r.frame([{ type: 'comboBank', points: 2500, mult: 5 }]), 'bank')[0];
    expect(b).toMatchObject({ tier: 1, header: null, origin: 500 });
    const c = of(r.frame([{ type: 'comboLost', points: 2600 }]), 'comboLost')[0];
    expect(c).toMatchObject({ best: false, crack: true, say: { label: 'Combo lost' } });
  });
});

describe('a first record is no news', () => {
  it('a save with no best combo grades banks by size alone, and never says best combo lost', () => {
    const r = new Rig({ bestComboAtStart: 0 });
    const chain = () => {
      for (const k of ['spin', 'flip', 'nearMiss'] as const) r.frame([style(k, 100, 2)]);
    };
    chain();
    expect(of(r.frame([{ type: 'comboBank', points: 1200, mult: 3 }]), 'bank')[0]).toMatchObject({ header: null });
    chain();
    const b = of(r.frame([{ type: 'comboBank', points: 1875, mult: 3 }]), 'bank')[0];
    expect(b.header).toBeNull();
    expect(b.tier).toBeLessThan(3);
    const c = of(r.frame([{ type: 'comboLost', points: 2600 }]), 'comboLost')[0];
    expect(c).toMatchObject({ best: false, say: { label: 'Combo lost' } });
  });
});

describe('the crash beat', () => {
  it('starts the render curve and counts scaled time; reduced motion has no curve', () => {
    const r = new Rig();
    const a = r.frame([{ type: 'crash', cause: 'rock' }]);
    expect(of(a, 'crash')).toHaveLength(1);
    r.d.time.step(0.016);
    expect(r.d.time.render).toBe(0);
    const q = new Rig();
    q.frame([{ type: 'crash', cause: 'rock' }], { reduced: true });
    q.d.time.step(0.016);
    expect(q.d.time.render).toBe(1);
  });
});

describe('the pack past your wreck', () => {
  /** A rig with the rider at z 100 and these ghosts at their gaps (+ = ahead), then the crash frame. */
  const crashed = (gaps: Array<number | 'done'>) => {
    const r = new Rig();
    gaps.forEach((g, i) => {
      r.tracks.push(track(i + 1));
      r.poses.set(i + 1, g === 'done' ? pose(90, 0, true) : pose(100 + g));
    });
    r.sim.s.crashed = true;
    r.frame([{ type: 'crash', cause: 'tree' }]);
    return r;
  };
  const move = (r: Rig, id: number, gap: number) => r.poses.set(id, pose(100 + gap));
  const wrecks = (beats: Beat[]) => of(beats, 'passedBy').filter((b) => b.wreck);

  it('each ghost behind you at the crash says it passed you once, as it leads the wreck by 0.8 m', () => {
    // G1 and G2 ride behind, G3 is ahead, G4 crashed behind: only G1 and G2 can ride past.
    const r = crashed([-5, -30, 5, 'done']);
    // The first crashed frame records who is behind.
    expect(wrecks(r.frame([], { phase: 'crashed' }))).toHaveLength(0);
    move(r, 1, 0.5);
    expect(wrecks(r.frame([], { phase: 'crashed' }))).toHaveLength(0);
    move(r, 1, 0.9);
    const a = r.frame([], { phase: 'crashed' });
    expect(wrecks(a)).toHaveLength(1);
    expect(wrecks(a)[0]).toMatchObject({ type: 'passedBy', muted: false, wreck: true, ghost: { id: 1, name: 'G1' } });
    // Said, never paid: no pass beat, nothing to credit.
    expect(of(a, 'pass')).toHaveLength(0);
    move(r, 1, 6);
    expect(wrecks(r.frame([], { phase: 'crashed' }))).toHaveLength(0);
    move(r, 3, 12);
    move(r, 2, 1);
    expect(wrecks(r.frame([], { phase: 'crashed' })).map((b) => b.ghost.id)).toEqual([2]);
    expect(r.d.wreckPassed).toBe(2);
    // Telemetry can tell them from live passes.
    expect(r.d.log.filter((e) => e.type === 'passedBy' && e.grade === 'wreck')).toHaveLength(2);
  });

  it('a ghost that stops riding behind the wreck is dropped unsaid', () => {
    const r = crashed([-8]);
    r.frame([], { phase: 'crashed' });
    r.poses.set(1, pose(96, 0, true));
    r.frame([], { phase: 'crashed' });
    r.poses.set(1, pose(110, 0, false));
    expect(wrecks(r.frame([], { phase: 'crashed' }))).toHaveLength(0);
    expect(r.d.wreckPassed).toBe(0);
  });

  it('holds the results while a recorded ghost still rides within 25 m behind the wreck', () => {
    const r = crashed([-30, -12]);
    r.frame([], { phase: 'crashed' });
    // G2 at 12 m back holds; G1 at 30 m does not.
    expect(r.d.wreckPending()).toBe(true);
    move(r, 2, 1);
    r.frame([], { phase: 'crashed' });
    expect(r.d.wreckPending(25)).toBe(false);
    move(r, 1, -24);
    r.frame([], { phase: 'crashed' });
    expect(r.d.wreckPending(25)).toBe(true);
    expect(r.d.wreckPending(20)).toBe(false);
    // Gone by: the hold ends.
    move(r, 1, 2);
    r.frame([], { phase: 'crashed' });
    expect(r.d.wreckPending()).toBe(false);
  });

  it('says nothing in the run, once the results are up, or after a revive', () => {
    const live = new Rig();
    live.tracks.push(track(1));
    live.poses.set(1, pose(95));
    live.frame();
    live.poses.set(1, pose(101));
    expect(wrecks(live.frame())).toHaveLength(0);

    const r = crashed([-6, -9]);
    r.frame([], { phase: 'crashed' });
    move(r, 1, 1);
    expect(wrecks(r.frame([], { phase: 'crashed' }))).toHaveLength(1);
    // The results open: the rest of the pack rides by without a word, and nothing holds them.
    r.d.endCrash();
    expect(r.d.wreckPending()).toBe(false);
    move(r, 2, 1);
    expect(wrecks(r.frame([], { phase: 'crashed' }))).toHaveLength(0);

    // A revive rides on from where the ghosts were: no crossings replayed, the count starts over.
    const q = crashed([-6]);
    q.frame([], { phase: 'crashed' });
    q.d.revive();
    q.sim.s.crashed = false;
    expect(q.d.wreckPending()).toBe(false);
    expect(q.d.wreckPassed).toBe(0);
    move(q, 1, 3);
    expect(wrecks(q.frame())).toHaveLength(0);
    // The next crash records afresh.
    move(q, 1, -4);
    q.sim.s.crashed = true;
    q.frame([{ type: 'crash', cause: 'rock' }]);
    q.frame([], { phase: 'crashed' });
    move(q, 1, 1);
    expect(wrecks(q.frame([], { phase: 'crashed' }))).toHaveLength(1);
  });
});

describe('a descent with a finish', () => {
  const finish = (r: Rig, tick = r.sim.tick + 1): SimEvent => {
    r.sim.s.finished = true;
    r.sim.s.finishTick = tick;
    return { type: 'finish', tick, bonus: 1400 };
  };

  it('a survived wipeout is one short line, saying what it cost', () => {
    const r = new Rig();
    r.sim.s.z = 300;
    const free = of(r.frame([{ type: 'tumble', phase: 'start', cause: 'tree', left: 2 }]), 'tumble')[0];
    expect(free).toMatchObject({ phase: 'start', free: true, left: 2, say: { label: 'Wipeout', tone: 'lost' } });
    r.sim.s.z = 1200;
    expect(of(r.frame([{ type: 'tumble', phase: 'start', cause: 'rock', left: 1 }]), 'tumble')[0].say?.label).toBe('Wipeout. 1\u00a0fall left');
    expect(of(r.frame([{ type: 'tumble', phase: 'start', cause: 'rock', left: 0 }]), 'tumble')[0].say?.label).toBe('Wipeout. No falls left');
    // Back on the line says nothing, and none of it is a crash.
    const end = r.frame([{ type: 'tumble', phase: 'end', cause: 'rock', left: 0 }]);
    expect(of(end, 'tumble')[0].say).toBeUndefined();
    expect(of(end, 'crash')).toHaveLength(0);
  });

  // (Round 11, clear3: Second Wind's falls cost nothing, so none says a count: "2 falls left" stood beside "unlimited
  // falls", and the fall limit's card waits for a fall that counts, app.ts.)
  it('a wipeout under Second Wind is free, and says no count', () => {
    const r = new Rig();
    (r.sim as unknown as { charms: number[] }).charms = [CHARM.second];
    r.sim.s.z = 1200;
    const b = of(r.frame([{ type: 'tumble', phase: 'start', cause: 'tree', left: 2 }]), 'tumble')[0];
    expect(b).toMatchObject({ free: true, unlimited: true, say: { label: 'Wipeout' } });
    expect(of(r.frame([{ type: 'tumble', phase: 'end', cause: 'tree', left: 2 }]), 'tumble')[0]).toMatchObject({ free: true, unlimited: true });
  });

  // (Round 11, clear5: a full lantern drained by a fall under Comet's Tail said only "Wipeout": the lantern was read at the
  // frame's end, after the fall had emptied it.)
  it("a fall under Comet's Tail with cells lit as it came is told as the trade, even with the lantern drained by then", () => {
    const r = new Rig();
    (r.sim as unknown as { charms: number[] }).charms = [CHARM.second, CHARM.comet];
    r.sim.s.z = 1200;
    r.frame();
    (r.d as unknown as { cellsSeen: number }).cellsSeen = 3;
    (r.sim.s as unknown as { lantern: number }).lantern = 0;
    const b = of(r.frame([{ type: 'tumble', phase: 'start', cause: 'tree', left: 2 }]), 'tumble')[0];
    expect(b).toMatchObject({ noSave: true, free: true });
  });

  it('a stage line splits against the ghost just ahead and your best', () => {
    const r = new Rig({ bestSplitsAtStart: [70, 140, 210] });
    r.tracks = [track(1), track(2, 'grudge', 'Mila'), track(3), track(4, 'you', 'Me')];
    r.tracks[0].stageTicks = [4000];
    r.tracks[1].stageTicks = [4300];
    r.tracks[2].stageTicks = [4700];
    r.tracks[3].stageTicks = [4340];
    const s = of(r.frame([{ type: 'stage', index: 0, tick: 4380 }]), 'stage')[0];
    expect(s).toMatchObject({ name: 'Stage 1', last: false, vsGhost: { name: 'Mila', kind: 'grudge' } });
    expect(s.seconds).toBeCloseTo(73, 6);
    // 80 ticks behind Mila; 3 s behind your best, which never stands in for the ghost.
    expect(s.vsGhost!.delta).toBeCloseTo(80 / 60, 6);
    expect(s.vsBest).toBeCloseTo(3, 6);
  });

  it('a stage line splits against your rival, ahead of you or not, while it reached that line', () => {
    const r = new Rig();
    r.tracks = [track(1, 'pool', 'Near'), track(2, 'pool', 'Rival')];
    r.tracks[0].stageTicks = [4300];
    r.tracks[1].entry.rival = true;
    r.tracks[1].stageTicks = [4500];
    const s = of(r.frame([{ type: 'stage', index: 0, tick: 4380 }]), 'stage')[0];
    expect(s.vsGhost?.name).toBe('Rival');
    expect(s.vsGhost!.delta).toBeCloseTo(-2, 6);
  });

  it('a rival that never reached the line gives way to the ghost just ahead', () => {
    const r = new Rig();
    r.tracks = [track(1, 'pool', 'Near'), track(2, 'pool', 'Rival')];
    r.tracks[0].stageTicks = [4300];
    r.tracks[1].entry.rival = true;
    r.tracks[1].stageTicks = [];
    expect(of(r.frame([{ type: 'stage', index: 0, tick: 4380 }]), 'stage')[0].vsGhost?.name).toBe('Near');
  });

  it('in the lead it splits against the ghost just behind', () => {
    const r = new Rig();
    r.tracks = [track(1), track(2, 'pool', 'Bo')];
    r.tracks[0].stageTicks = [5000];
    r.tracks[1].stageTicks = [4500];
    const s = of(r.frame([{ type: 'stage', index: 0, tick: 4380 }]), 'stage')[0];
    expect(s.vsGhost?.name).toBe('Bo');
    expect(s.vsGhost!.delta).toBeCloseTo(-2, 6);
    expect(s.vsBest).toBeNull();
  });

  it('a ghost that never reached the line is no split', () => {
    const r = new Rig();
    r.tracks = [track(1)];
    expect(of(r.frame([{ type: 'stage', index: 1, tick: 9000 }]), 'stage')[0].vsGhost).toBeNull();
  });

  it('the finish names your place: only a ghost already over the line leads you', () => {
    const r = new Rig();
    r.tracks = [track(1), track(2), track(3)];
    r.tracks[0].finishTick = 9000;
    r.tracks[1].finishTick = 11000;
    const b = of(r.frame([finish(r, 10000)]), 'finish')[0];
    expect(b).toMatchObject({ rank: 2, of: 4, bonus: 1400 });
    expect(b.seconds).toBeCloseTo(10000 / 60, 6);
  });

  it('feels the time since the line, and it is no crash', () => {
    const r = new Rig();
    expect(of(r.frame([finish(r)]), 'crash')).toHaveLength(0);
    r.frame([], { phase: 'finished', dt: 0.5 });
    const f: DirectorFrame = { phase: 'finished', dt: 0.5, sim: r.sim as unknown as Sim, events: [], race: [], tracks: [], poses: r.poses, standings: { next: null, rank: 1, of: 1 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false };
    const feel = r.d.step(f).feel;
    expect(feel.finishT).toBeGreaterThan(0.9);
    expect(feel.crashT).toBe(-1);
  });

  it('the race ends on the line: an open duel closes with no result', () => {
    const q = new Rig();
    q.tracks = [track(5)];
    q.poses.set(5, pose(100.6));
    q.sim.tick = 1000;
    for (let i = 0; i < 90; i++) q.frame();
    const after = q.frame([finish(q)]);
    expect(of(after, 'duel').filter((d) => d.phase === 'won' || d.phase === 'lost')).toHaveLength(0);
    q.poses.set(5, pose(90));
    expect(of(q.frame([], { phase: 'finished' }), 'duel')).toHaveLength(0);
  });

  it('beats a grudge still riding to the line, in plain sight, and settles it', () => {
    const q = new Rig({ grudgeAtStart: { name: 'Mila', record: 'r', them: 2, streak: 2 } });
    q.tracks = [track(7, 'grudge', 'Mila')];
    q.tracks[0].finishTick = 12000;
    q.poses.set(7, pose(90));
    const beats = q.frame([finish(q, 10000)]);
    q.frame([], { phase: 'finished' });
    expect(q.d.grudgeSettled).toBe(true);
    expect(of(beats, 'grudgeSettled')).toHaveLength(1);
  });

  it('never settles a grudge that finished first, wherever it stopped', () => {
    const q = new Rig({ grudgeAtStart: { name: 'Mila', record: 'r', them: 2, streak: 2 } });
    q.tracks = [track(7, 'grudge', 'Mila')];
    q.tracks[0].finishTick = 9000;
    q.tracks[0].distance = 4510;
    const done = pose(4510, 0, true);
    q.poses.set(7, done);
    // Riding on toward the line, past where it stopped...
    q.sim.s.z = 4505;
    q.sim.distance = 4520;
    q.frame();
    // ...and over it.
    q.frame([finish(q, 10000)]);
    q.frame([], { phase: 'finished' });
    expect(q.d.grudgeSettled).toBe(false);
  });

  it('an old link\'s band is passed for a friend beaten, clamped right at the finish', () => {
    const q = new Rig({ friend: { name: 'Mila', distance: 4500, time: null } });
    q.sim.s.z = 4400;
    q.sim.distance = 4400;
    q.frame();
    q.sim.s.z = 4500;
    q.sim.distance = 4500;
    const beats = q.frame([finish(q)]);
    expect(of(beats, 'friendBeaten')).toHaveLength(1);
    expect(of(beats, 'friendBeaten')[0].say?.label).toBe('Beat Mila\u2019s 4,500 m');
  });

  it('marks an old link at its distance with the friend band', () => {
    const q = new Rig({ friend: { name: 'Mila', distance: 2340, time: null } });
    const out = q.d.step({ phase: 'run', dt: 1 / 60, sim: q.sim as unknown as Sim, events: [], race: [], tracks: [], poses: q.poses, standings: { next: null, rank: 1, of: 1 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false });
    expect(out.feel.friendLine).toEqual({ z: 2340, name: 'Mila', distance: 2340 });
  });

  it('a friend who finished is a time: no band, and beaten only over the line and faster', () => {
    const q = new Rig({ friend: { name: 'Mila', distance: 4620, time: 170 } });
    q.sim.s.z = 4619;
    q.sim.distance = 4630;
    expect(of(q.frame(), 'friendBeaten')).toHaveLength(0);
    const slow = q.frame([finish(q, 11000)]);
    expect(of(slow, 'friendBeaten')).toHaveLength(0);
    const w = new Rig({ friend: { name: 'Mila', distance: 4620, time: 170 } });
    expect(of(w.frame([finish(w, 9000)]), 'friendBeaten')[0].say?.label).toBe('Beat Mila\u2019s 2:50.0');
  });

  it('a best that finished is a time: no band, no New ground', () => {
    const q = new Rig({ bestDistAtStart: 4620, bestTimeAtStart: 170 });
    q.sim.s.z = 4700;
    q.sim.distance = 4700;
    expect(of(q.frame(), 'newGround')).toHaveLength(0);
    const out = q.d.step({ phase: 'run', dt: 1 / 60, sim: q.sim as unknown as Sim, events: [], race: [], tracks: [], poses: q.poses, standings: { next: null, rank: 1, of: 1 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false });
    expect(out.feel.bestLine).toBeNull();
    expect(out.hud.bestIn).toBeNull();
  });

  it('a best that did not finish keeps its band and its New ground', () => {
    const q = new Rig({ bestDistAtStart: 3000, bestTimeAtStart: null });
    q.sim.s.z = 3001;
    q.sim.distance = 3001;
    expect(of(q.frame(), 'newGround')).toHaveLength(1);
  });
});

describe('the stomp metronome', () => {
  it('ticks on the way down and opens on the stomp window, never repeating', () => {
    const r = new Rig();
    r.sim.s.grounded = false;
    const out: Beat[] = [];
    const seq = [1.0, 0.8, 0.62, 0.55, 0.44, 0.5, 0.4, 0.29, 0.2, 0.14, 0.05];
    for (const t of seq) out.push(...r.frame([], { timeToLand: t, airTicks: 40 }));
    expect(of(out, 'stompTick').map((b) => [b.step, b.open])).toEqual([
      [2, false],
      [3, false],
      [4, false],
      [5, true],
    ]);
  });
});

describe('legends', () => {
  it("forwards the sim's legend events as legend beats, with the legend's own name and line", () => {
    const rig = new Rig();
    (rig.sim as unknown as { legend: unknown }).legend = { slot: 1, key: 'stag', name: 'The White Stag', line: 'Follow its lights', kind: 'runner', side: -1 };
    const warn = of(rig.frame([{ type: 'legend', phase: 'warn', slot: 1, n: 0 }]), 'legend');
    expect(warn).toHaveLength(1);
    expect(warn[0]).toMatchObject({ phase: 'warn', key: 'stag', name: 'The White Stag', line: 'Follow the stag’s lights', kind: 'runner', side: -1 });
    const step = of(rig.frame([{ type: 'legend', phase: 'step', slot: 1, n: 3 }]), 'legend');
    expect(step[0]).toMatchObject({ phase: 'step', n: 3 });
    expect(of(rig.frame([{ type: 'legend', phase: 'end', slot: 1, n: 3 }]), 'legend')[0].phase).toBe('end');
  });

  it('says nothing on a run with no legend', () => {
    const rig = new Rig();
    expect(of(rig.frame([{ type: 'legend', phase: 'warn', slot: 1, n: 0 }]), 'legend')).toHaveLength(0);
  });
});

describe('round 8: charm gates, tricks and the rival rules', () => {
  const gate = (index: number, z: number, offers: [number, number, number], lane = -1) => ({ index, z, x: 0, offers, lane, pick: lane >= 0 ? offers[lane] : -1 });

  it('names a gate once as it comes up, its offers left to right; a take and a synergy are called by name', () => {
    const r = new Rig();
    const sim = r.sim as unknown as { charmGates: ReturnType<typeof gate>[]; s: { z: number } };
    sim.charmGates = [gate(0, 600, [CHARM.comet, CHARM.second, CHARM.owl]), gate(1, 2000, [-1, -1, -1])];
    sim.s.z = 100;
    expect(of(r.frame(), 'charmGate')).toHaveLength(0);
    sim.s.z = 330;
    const near = of(r.frame(), 'charmGate');
    expect(near).toHaveLength(1);
    // (Round 11, teach1: the arches wear their gists as tags, render/archtags.ts: the gate's beat says no line.)
    expect(near[0]).toMatchObject({ phase: 'near', gate: 0 });
    expect(near[0].say).toBeUndefined();
    expect(of(r.idle(1), 'charmGate')).toHaveLength(0);
    sim.charmGates[0].lane = 2;
    const take = r.frame([{ type: 'charm', gate: 0, lane: 2, id: CHARM.owl }, { type: 'synergy', id: 4 }]);
    expect(of(take, 'charmGate')[0]).toMatchObject({ phase: 'take', id: CHARM.owl, lane: 2, say: { label: 'Owl’s Breath', tone: 'big' } });
    expect(of(take, 'synergy')[0]).toMatchObject({ name: 'Night Chorus', say: { label: 'Night Chorus' } });
  });

  it('round 10: on a first ride a gate and its take still beat, and say nothing', () => {
    const r = new Rig();
    const sim = r.sim as unknown as { charmGates: ReturnType<typeof gate>[]; s: { z: number }; config?: { firstRun?: boolean } };
    sim.config = { firstRun: true };
    sim.charmGates = [gate(0, 600, [CHARM.comet, CHARM.second, CHARM.owl])];
    sim.s.z = 330;
    const near = of(r.frame(), 'charmGate');
    expect(near).toHaveLength(1);
    expect(near[0].say).toBeUndefined();
    sim.charmGates[0].lane = 2;
    const take = of(r.frame([{ type: 'charm', gate: 0, lane: 2, id: CHARM.owl }]), 'charmGate');
    expect(take[0]).toMatchObject({ phase: 'take', id: CHARM.owl });
    expect(take[0].say).toBeUndefined();
  });

  it('holds a pop while a showdown runs, its clock stopped, and lets it go once the showdown is decided', () => {
    let met = false;
    let given = false;
    const r = new Rig({ missionsCrossed: () => (met && !given ? ((given = true), [{ id: 'm', text: 'Pass a ghost', reward: 25 }]) : []) });
    r.tracks = [track(1, 'pool', 'Old Wren')];
    r.poses.set(1, pose(102, 1));
    (r.sim.s as { z: number }).z = 100;
    r.idle(4);
    r.frame([], { rivals: [{ tick: r.sim.tick, e: { type: 'showdown', phase: 'start', rival: 0, markerZ: 402 } }] });
    met = true;
    // Longer than a mission's give-up clock and its lateness cap: still held, never dropped.
    expect(of(r.idle(16), 'missionPop')).toHaveLength(0);
    r.frame([], { rivals: [{ tick: r.sim.tick, e: { type: 'showdown', phase: 'lost', rival: 0, markerZ: 402 } }] });
    expect(of(r.idle(6), 'missionPop')).toHaveLength(1);
  });

  it('calls a trick by its name, New the first time in a run', () => {
    const r = new Rig();
    const a = r.frame([style('trick', 300, 2, { trick: TRICK.paperWheel, halfTurns: 2, fresh: true })]);
    // (Round 10, wave B: "First", the run's first; "New" read to the reader test as never done before.)
    expect(of(a, 'callout')[0].say.label).toBe('First Paper Wheel 360');
    r.idle(1);
    const b = r.frame([style('trick', 300, 2, { trick: TRICK.paperWheel, halfTurns: 2, fresh: false })]);
    expect(of(b, 'callout')[0].say.label).toBe('Paper Wheel 360');
  });

  it("turns the rival rules' events into a showdown's beats, holding the pill on its rival until it is decided", () => {
    const r = new Rig();
    r.tracks = [track(1, 'pool', 'Old Wren'), track(2)];
    r.poses.set(1, pose(130, 1));
    r.poses.set(2, pose(115, 0));
    (r.sim.s as { z: number }).z = 100;
    const start = r.frame([], { rivals: [{ tick: r.sim.tick, e: { type: 'showdown', phase: 'start', rival: 0, markerZ: 402 } }] });
    expect(of(start, 'showdown')[0]).toMatchObject({ phase: 'start', markerZ: 402, ghost: { name: 'Old Wren' }, say: { label: 'Race to the pillars' } });
    // The pill names the showdown's rival (G1, 30 m ahead) though another rider is nearer (ahead of any duel, so
    // the player sees who they race).
    r.idle(0.5);
    expect(r.d.step({ phase: 'run', dt: 1 / 60, sim: r.sim as unknown as Sim, events: [], race: [], tracks: r.tracks, poses: r.poses, standings: { next: null, rank: 1, of: 3 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false }).rival?.id).toBe(1);
    const lost = r.frame([], { rivals: [{ tick: r.sim.tick, e: { type: 'showdown', phase: 'lost', rival: 0, markerZ: 402 } }] });
    // (Round 11, first2: a race to a line of light has its own words: "beat you" is the finish's alone.)
    expect(of(lost, 'showdown')[0]).toMatchObject({ phase: 'lost', say: { label: 'Old Wren took the pillars', tone: 'normal' } });
    // The result owns the pill for a moment, as a duel's does; then the nearest rider has it back.
    const pill = () => r.d.step({ phase: 'run', dt: 1 / 60, sim: r.sim as unknown as Sim, events: [], race: [], tracks: r.tracks, poses: r.poses, standings: { next: null, rank: 1, of: 3 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced: false }).rival?.id;
    r.idle(1);
    expect(pill()).toBe(1);
    r.idle(1);
    expect(pill()).toBe(2);
    // A won showdown and a stolen wisp are said by the sim's own style line, with their points.
    const won = r.frame([style('showdown', 1000)], { rivals: [{ tick: r.sim.tick, e: { type: 'steal', rival: 0 } }] });
    expect(of(won, 'steal')).toHaveLength(1);
    expect(of(won, 'callout')[0].say.label).toBe('First to the pillars');
    // (Round 11, first2: a wisp taken on a run without the new rules, a round 10 record replayed, has no 'Light stolen'
    // line: the pass's line says its light, as a gift's does.)
    const steal = r.frame([style('steal', 300)]);
    expect(of(steal, 'callout')).toEqual([]);
  });
});

// Round 12 (q2): what a flight jumped, said at its landing, and a set piece's decision with what it paid.
describe('q2: a clear named by what it jumped, a decision with its pay', () => {
  const land = (over?: string[], quality: 'clean' | 'perfect' | 'sketchy' | 'hop' = 'clean'): SimEvent => ({ type: 'land', quality, airtime: 0.8, halfTurns: 0, flips: 0, impact: 1, late: false, ...(over ? { over } : {}) }) as unknown as SimEvent;
  const windowRig = (firstRun = false): Rig => {
    const r = new Rig();
    const sim = r.sim as unknown as { w: boolean; config?: { firstRun?: boolean } };
    sim.w = true;
    sim.config = { firstRun };
    return r;
  };
  const clears = (beats: Beat[]) => of(beats, 'callout').filter((b) => b.source === 'cleared').map((b) => [b.say.label, b.say.points, b.over ?? null]);

  it('on a window run a clear waits for its landing and hands the router its flight\'s kinds, the latest first', () => {
    const r = windowRig();
    r.sim.tick = 60 * 30;
    expect(clears(r.frame([style('cleared', 150)]))).toEqual([]);
    expect(clears(r.frame([land(['log'])]))).toEqual([['Jumped a log', 150, ['log']]]);
    // (Two clears in one flight: one line, their points together, its kinds the latest first. Which is named, once a
    // kind a run once shown, is the router's: the critics' recheck v3.)
    r.frame([style('cleared', 150)]);
    r.frame([style('cleared', 150)]);
    expect(clears(r.frame([land(['log', 'rock', 'log'])]))).toEqual([['Jumped a log', 300, ['log', 'rock']]]);
    // (A perfect landing says it too: its stomp is its own beat.)
    r.frame([style('cleared', 150)]);
    expect(clears(r.frame([land(['iceblock'], 'perfect')]))).toEqual([['Jumped a block', 150, ['iceblock']]]);
  });

  it('a fall before the landing says nothing of the clear; the first run names nothing before 20 s', () => {
    const r = windowRig();
    r.frame([style('cleared', 150)]);
    r.frame([{ type: 'tumble', phase: 'start', cause: 'tree', left: 2 } as unknown as SimEvent]);
    expect(clears(r.frame([land(['log'])]))).toEqual([]);
    const first = windowRig(true);
    first.sim.tick = 60 * 19;
    first.frame([style('cleared', 150)]);
    expect(clears(first.frame([land(['log'])]))).toEqual([['Jumped over it', 150, null]]);
    first.sim.tick = 60 * 21;
    first.frame([style('cleared', 150)]);
    expect(clears(first.frame([land(['log'])]))).toEqual([['Jumped a log', 150, ['log']]]);
  });

  it("a crash, a fall or a save since the takeoff names nothing of the flight's list, and a botched landing names nothing (the critic's n6, n7)", () => {
    const r = windowRig();
    r.sim.tick = 60 * 30;
    // (A log cleared, a fall before the landing, a rock after it with no takeoff between: the sim keeps the log on its
    // list until a landing, so the landing names neither: decision 3 at the critics' recheck.)
    r.frame([{ type: 'takeoff', kind: 'pop', vy: 4 } as unknown as SimEvent]);
    r.frame([style('cleared', 150)]);
    r.frame([{ type: 'tumble', phase: 'start', cause: 'tree', left: 2 } as unknown as SimEvent]);
    r.frame([style('cleared', 150)]);
    expect(clears(r.frame([land(['log', 'rock'])]))).toEqual([['Jumped over it', 150, null]]);
    // (A takeoff clears it: the next flight is named.)
    r.frame([{ type: 'takeoff', kind: 'pop', vy: 4 } as unknown as SimEvent]);
    r.frame([style('cleared', 150)]);
    expect(clears(r.frame([land(['rock'])]))).toEqual([['Jumped a rock', 150, ['rock']]]);
    // (A save in the flight, the lantern's: the landing names nothing either, seen at the recheck's sitting.)
    r.frame([{ type: 'takeoff', kind: 'pop', vy: 4 } as unknown as SimEvent]);
    r.frame([style('cleared', 150)]);
    r.frame([{ type: 'ward', cause: 'tree', cells: 1 } as unknown as SimEvent]);
    r.frame([style('cleared', 150)]);
    // (Its points as before: a save keeps the flight's, so both clears are held to the landing.)
    expect(clears(r.frame([land(['pine'])]))).toEqual([['Jumped over it', 300, null]]);
    r.frame([{ type: 'takeoff', kind: 'pop', vy: 4 } as unknown as SimEvent]);
    // (A botched landing: today's words.)
    r.frame([style('cleared', 150)]);
    expect(clears(r.frame([{ ...land(['log'], 'sketchy'), botched: true } as unknown as SimEvent]))).toEqual([['Jumped over it', 150, null]]);
  });

  it('without the window a clear is said as it is made, as before', () => {
    const r = new Rig();
    expect(clears(r.frame([style('cleared', 150)]))).toEqual([['Jumped over it', 150, null]]);
    expect(clears(r.frame([land(['log'])]))).toEqual([]);
  });

  it("a set piece's decision carries what it paid the lantern; its steps carry nothing", () => {
    const r = new Rig({ marquee: [{ index: 0, key: 'firstdrop', verb: 'rings' }] as unknown as DirectorRun['marquee'] });
    const lost = r.frame([{ type: 'moment', index: 0, phase: 'lost', n: 2, of: 3, paid: 50, due: 0.5, lit: true, short: 1 } as unknown as SimEvent]);
    expect(of(lost, 'moment')[0]).toMatchObject({ phase: 'lost', paid: 50, due: 0.5, lit: true, short: 1 });
    const step = r.frame([{ type: 'moment', index: 0, phase: 'step', n: 1, of: 3 } as unknown as SimEvent]);
    expect(of(step, 'moment')[0]).not.toHaveProperty('paid');
  });
  it('in the last 300 m the rival\'s gap is also in seconds, one held number for the pill and the edge chip', () => {
    const r = new Rig();
    r.tracks = [track(1, 'pool', 'Juno Vale')];
    const sim = r.sim as unknown as { course: { finishZ: number }; distance: number; s: { z: number; speed: number } };
    sim.course.finishZ = 4500;
    sim.s.speed = 30;
    const at = (z: number, gz: number): { gap: number; s?: number } | null => {
      sim.distance = z;
      sim.s.z = z;
      r.poses.set(1, pose(gz));
      r.frame();
      const out = (r.d as unknown as { out: { rival: { gap: number; s?: number } | null } }).out.rival;
      return out ? { gap: out.gap, s: out.s } : null;
    };
    // (301 m out: metres alone.)
    expect(at(4199, 4208)?.s).toBeUndefined();
    // (In the stretch: 9 m at 30 m/s, 0.3 s.)
    expect(at(4210, 4219)?.s).toBe(0.3);
    // (Held: 10.5 m is 0.35 s, under a tenth from the shown 0.3.)
    r.idle(0.5);
    expect(at(4211, 4221.5)?.s).toBe(0.3);
    // (A tenth from it, after the dwell: it moves.)
    expect(at(4212, 4224.5)?.s).toBe(0.4);
    // (Past the line, none.)
    expect(at(4501, 4510)?.s).toBeUndefined();
  });

  it('gapSecs rounds to tenths, never under 0.1, and holds a figure until the raw one is a tenth away', () => {
    expect(gapSecs(9, 30, Number.NaN)).toBe(0.3);
    expect(gapSecs(1, 30, Number.NaN)).toBe(0.1);
    expect(gapSecs(-12, 30, Number.NaN)).toBe(0.4);
    // (A crawl reads at 8 m/s, never a figure blown up by a stop.)
    expect(gapSecs(8, 0, Number.NaN)).toBe(1);
    expect(gapSecs(10.5, 30, 0.3, 1)).toBe(0.3);
    expect(gapSecs(12.2, 30, 0.3, 1)).toBe(0.4);
    expect(gapSecs(12.2, 30, 0.3, 0.1)).toBe(0.3);
  });
  it("a start says one line: the goal's rider called, else the goal's own card in the call's place, else who to catch", () => {
    // (A rider goal, called: the call is the goal's.)
    const a = new Rig({ goal: { kind: 'rider', key: 'k', name: 'Bram Oakhollow', why: 'rematch', time: 143.6 } });
    const bram = track(1, 'pool', 'Bram Oakhollow');
    bram.entry.rival = true;
    a.tracks = [bram, track(2)];
    a.poses.set(1, pose(130));
    a.poses.set(2, pose(120));
    const ab = a.idle(3);
    expect(of(ab, 'raceCall')[0]).toMatchObject({ ghost: { name: 'Bram Oakhollow' }, goal: { time: 143.6 } });
    expect(of(ab, 'goal')).toEqual([]);
    // (The next mountain's ghosts: the goal's own card, and no call beside it, DECISIONS 523.)
    const unlock = { kind: 'unlock' as const, key: 'k', n: 2, of: 4, text: 'Frostfang' };
    const b = new Rig({ goal: unlock });
    b.tracks = [track(1, 'pool', 'Old Wren')];
    b.tracks[0].entry.role = 'pace';
    b.poses.set(1, pose(130));
    const bb = b.idle(3);
    expect(of(bb, 'raceCall')).toEqual([]);
    expect(of(bb, 'goal')).toEqual([expect.objectContaining({ goal: unlock, kind: 'pool' })]);
    expect(of(b.idle(5), 'goal')).toEqual([]);
    // (Your best, not the call's: its card in gold-white's kind.)
    const c = new Rig({ goal: { kind: 'best', key: 'k', time: 136.1 } });
    c.tracks = [track(1, 'pool', 'Old Wren')];
    c.tracks[0].entry.role = 'pace';
    c.poses.set(1, pose(130));
    expect(of(c.idle(3), 'goal')).toEqual([expect.objectContaining({ kind: 'you' })]);
    // (A save's first run: nothing; a first time here, Ride's alone; a rider not in the field, no one to beat.)
    const d = new Rig({ goal: unlock });
    (d.sim as unknown as { config: { firstRun: boolean } }).config = { firstRun: true };
    d.tracks = [track(1, 'pool', 'Old Wren')];
    d.poses.set(1, pose(130));
    expect(of(d.idle(25), 'goal')).toEqual([]);
    const e = new Rig({ goal: { kind: 'first', key: 'k' } });
    e.tracks = [track(1, 'pool', 'Old Wren')];
    e.poses.set(1, pose(130));
    expect(of(e.idle(5), 'goal')).toEqual([]);
    const f = new Rig({ goal: { kind: 'rider', key: 'k', name: 'Nessa Lumen', why: 'rung', time: 120 } });
    f.tracks = [track(1, 'pool', 'Old Wren')];
    f.poses.set(1, pose(130));
    f.tracks[0].entry.role = 'pace';
    const fb = f.idle(5);
    expect(of(fb, 'goal')).toEqual([]);
    expect(of(fb, 'raceCall')).toHaveLength(1);
    // (A friend's race is its own reason, over the goal; a line the app has said has nothing after it.)
    const g = new Rig({ goal: { kind: 'best', key: 'k', time: 136.1 } });
    g.tracks = [track(1, 'friend', 'Mara')];
    g.poses.set(1, pose(130));
    const gb = g.idle(5);
    expect(of(gb, 'raceCall')[0]).toMatchObject({ word: 'racing' });
    expect(of(gb, 'goal')).toEqual([]);
    const h = new Rig({ said: true, goal: { kind: 'best', key: 'k', time: 136.1 } });
    h.tracks = [track(1, 'pool', 'Old Wren')];
    h.tracks[0].entry.role = 'pace';
    h.poses.set(1, pose(130));
    const hb = h.idle(8);
    expect([...of(hb, 'goal'), ...of(hb, 'raceCall')]).toEqual([]);
  });

  it("in the last stretch the goal's rider holds the pill while within 3 s, over a nearer rider", () => {
    const r = new Rig({ goal: { kind: 'rider', key: 'k', name: 'Bram Oakhollow', time: 143.6 } });
    r.tracks = [track(1, 'pool', 'Bram Oakhollow'), track(2, 'pool', 'Old Wren')];
    const sim = r.sim as unknown as { course: { finishZ: number }; distance: number; s: { z: number; speed: number } };
    sim.course.finishZ = 4500;
    sim.s.speed = 30;
    const pill = (z: number, bram: number, wren: number): number | null => {
      sim.distance = z;
      sim.s.z = z;
      r.poses.set(1, pose(bram));
      r.poses.set(2, pose(wren));
      r.idle(1);
      return (r.d as unknown as { out: { rival: { id: number } | null } }).out.rival?.id ?? null;
    };
    r.idle(8);
    // (Before the stretch, the nearest.)
    expect(pill(4000, 4060, 4005)).toBe(2);
    // (In it, Bram 60 m ahead, 2 s: Bram.)
    expect(pill(4250, 4310, 4255)).toBe(1);
    // (Held, Bram keeps it to 4.5 s: 120 m at 30 m/s is 4 s.)
    expect(pill(4255, 4375, 4260)).toBe(1);
    // (Bram 150 m ahead, 5 s: the nearest again; and he is taken back only inside 3 s.)
    expect(pill(4260, 4410, 4265)).toBe(2);
    expect(pill(4265, 4385, 4270)).toBe(2);
  });

  it("in the last stretch the goal's rider behind you gives the pill to a rider just ahead, the race for the next place (the critics' recheck c2)", () => {
    const r = new Rig({ goal: { kind: 'rider', key: 'k', name: 'Bram Oakhollow', time: 143.6 } });
    r.tracks = [track(1, 'pool', 'Bram Oakhollow'), track(2, 'pool', 'Cleo_on_Fire')];
    const sim = r.sim as unknown as { course: { finishZ: number }; distance: number; s: { z: number; speed: number } };
    sim.course.finishZ = 4500;
    sim.s.speed = 30;
    const pill = (z: number, bram: number, cleo: number): number | null => {
      sim.distance = z;
      sim.s.z = z;
      r.poses.set(1, pose(bram));
      r.poses.set(2, pose(cleo));
      r.idle(1);
      return (r.d as unknown as { out: { rival: { id: number } | null } }).out.rival?.id ?? null;
    };
    r.idle(8);
    // (Bram 40 m behind, Cleo 8 m ahead, 0.3 s: Cleo.)
    expect(pill(4250, 4210, 4258)).toBe(2);
    // (Cleo 45 m ahead, 1.5 s: Bram again, behind, inside 3 s.)
    expect(pill(4255, 4215, 4300)).toBe(1);
    // (Bram ahead holds it over Cleo just ahead and nearer: ahead of you he is the goal's race.)
    expect(pill(4260, 4290, 4265)).toBe(1);
  });

  it("a rider just ahead hovering at 1 s takes the pill once, not frame by frame, and the goal's rider comes back once they draw away, kept to 4.5 s (the critics' second recheck k2)", () => {
    const r = new Rig({ goal: { kind: 'rider', key: 'k', name: 'Bram Oakhollow', time: 143.6 } });
    r.tracks = [track(1, 'pool', 'Bram Oakhollow'), track(2, 'pool', 'Cleo_on_Fire')];
    const sim = r.sim as unknown as { course: { finishZ: number }; distance: number; s: { z: number; speed: number } };
    sim.course.finishZ = 4500;
    sim.s.speed = 30;
    const id = (): number | null => (r.d as unknown as { out: { rival: { id: number } | null } }).out.rival?.id ?? null;
    const at = (z: number, bram: number, cleo: number): void => {
      sim.distance = z;
      sim.s.z = z;
      r.poses.set(1, pose(bram));
      r.poses.set(2, pose(cleo));
    };
    const pill = (z: number, bram: number, cleo: number): number | null => {
      at(z, bram, cleo);
      r.idle(1);
      return id();
    };
    r.idle(8);
    // (Bram 40 m behind, 1.3 s; Cleo 1.1 s ahead: Bram.)
    expect(pill(4250, 4210, 4283)).toBe(1);
    // (Cleo hovering at 1 s, 0.98 and 1.02 by turns, over 60 frames: the pill changes once.)
    let was = id();
    let changes = 0;
    for (let i = 0; i < 60; i++) {
      at(4250, 4210, 4250 + 30 * (i % 2 === 0 ? 0.98 : 1.02));
      r.frame();
      if (id() !== was) changes++;
      was = id();
    }
    expect(changes).toBeLessThanOrEqual(1);
    expect(id()).toBe(2);
    // (Cleo out to 1.2 s, inside the band: still Cleo.)
    expect(pill(4250, 4210, 4286)).toBe(2);
    // (Cleo out to 1.5 s and Bram fallen to 3.8 s behind: Bram again, held through the yield to 4.5 s, not lost at 3 s.)
    expect(pill(4255, 4255 - 114, 4300)).toBe(1);
  });

  it('goalCard says the goal as Ride does: a thing to beat over what it takes', () => {
    expect(goalCard({ kind: 'unlock', key: 'k', name: 'Pinecrest', text: 'Frostfang' })).toEqual({ title: 'Reach the finish', sub: 'Frostfang opens' });
    expect(goalCard({ kind: 'best', key: 'k', time: 136.1 })).toEqual({ title: 'Beat your best', sub: '2:16.1' });
    expect(goalCard({ kind: 'rider', key: 'k', name: 'Bram Oakhollow', time: 143.6 })).toEqual({ title: 'Beat Bram Oakhollow', sub: null, chase: 'Bram Oakhollow' });
    expect(goalCard({ kind: 'medal', key: 'k', medal: 2, time: 143.6 })).toEqual({ title: 'Go for silver', sub: '2:23.6' });
    expect(goalCard({ kind: 'first', key: 'k' })).toBeNull();
    // (Round 12, q2, the critics' recheck s8: a best from before the update says so, as Ride did.)
    expect(goalCard({ kind: 'best', key: 'k', time: 136.1, old: true })).toEqual({ title: 'Beat your best', sub: '2:16.1, before the update' });
    // (The second recheck's k5: every card an order; the grudge's by its rider's name where there is one.)
    expect(missionCard('draft4', 1)).toBe('Ride 4\u00a0s behind ghosts');
    expect(missionCard('grudge', 1)).toBe('Pay a ghost back');
    expect(missionCard('grudge', 1, 'Mila Frost')).toBe('Beat Mila Frost');
  });

  it('every mission at every tier says itself on the goal card in four words or fewer, a figure one (the critics\' recheck s5)', () => {
    for (const m of MISSIONS)
      for (const tier of [1, 2, 3]) {
        const w = missionCard(m.id, tier) as string;
        expect(w, m.id).toBeTruthy();
        // (A figure and its unit, "2,000 m" or "4 s" or "36 m/s" or "2:40", is one word.)
        const words = w.replace(/[\d,.:]+(\u00a0|\s)?(m\/s|m|s)\b/g, '9').split(/\s+/);
        expect(words.length, w).toBeLessThanOrEqual(4);
      }
  });
});
