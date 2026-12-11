import { describe, expect, it } from 'vitest';
import { FINISH_CLOSE_MS, FINISH_RESULTS_MS, finishWaitMs } from '../src/game/beats';
import { CLOSE_FINISH_S, CLOSE_HOLD_S, CLOSE_SLOW, closeFinishOf, FINISH_SLOW, FinishClock, finishRate } from '../src/game/timescale';
import { emptySnap } from '../src/game/run';
import { Moments, type MomentWorld } from '../src/render/moments';
import type { Sim } from '../src/sim/sim';
import { Director, type DirectorFrame, type DirectorRun } from '../src/game/director';
import type { GhostPose, GhostTrack } from '../src/game/ghosts';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import type { SimEvent } from '../src/sim/sim';
import { VERBS } from '../src/sim/moments';
import { winFamily } from '../src/game/winbeat';
import { wardPickOf, wardTime } from '../src/game/wardab';
import { LAMPLIT_HOLD_S, STOMP_HOLD_SCALE, WARD_CURVE, WARD_SHORT_CURVE, WIN_CURVE, sampleCurve, stompHoldS } from '../src/game/timescale';
import { buzzFor, CLOSE_FINISH_BUZZ, CLOSE_FINISH_RUMBLE, Rumble, rumbleFor, rumbleLength } from '../src/game/rumble';
import { IDLE_FEEL, type Beat, type Feel } from '../src/game/beats';
import { ChaseCamera } from '../src/render/camera';
import { Vector3 } from 'three';
import { Rewards, type QuietPieces } from '../src/render/rewards';
import { MarqueeWorld } from '../src/render/marqueeworld';
import { planMarquee } from '../src/game/marquee';
import { courseFor } from '../src/sim/course';
import { momentPlays } from '../src/sim/moments';
import { MOUNTAINS } from '../src/sim/mountains';
import type { Particles } from '../src/render/particles';
import type { Course } from '../src/sim/course';
import type { Snap } from '../src/game/run';
import type { ChaseCamera as Cam } from '../src/render/camera';
import { readFileSync } from 'node:fs';
import { beginLocalLights, localLights, setLocalLightTier } from '../src/render/lights';
import { curtainState } from '../src/render/verbworld';
import { canBuzz } from '../src/ui/settings';

// Round 12, the b1 lane: rewards with a body. The finish's one clock, the close finish and its wait.

const DT = 1 / 60;

describe('the finish wait (finishWaitMs: the results follow it; the finish card and the score are joined to it at the merge)', () => {
  it('is FINISH_RESULTS_MS when the finish is not close, and longer for a close one', () => {
    expect(finishWaitMs(false)).toBe(FINISH_RESULTS_MS);
    expect(FINISH_RESULTS_MS).toBe(3000);
    expect(finishWaitMs(true)).toBe(FINISH_CLOSE_MS);
    expect(FINISH_CLOSE_MS).toBeGreaterThan(FINISH_RESULTS_MS);
  });

  it('a close finish waits out its hold, and leaves less of its ease under the results than today\'s wait does', () => {
    // Real seconds until each curve is back to full speed, and its rate when the results open.
    const run = (close: boolean, waitMs: number) => {
      const c = new FinishClock();
      c.setClose(close);
      c.step(0, 0, false);
      let full = -1;
      let atWait = -1;
      for (let i = 1; i < 600; i++) {
        c.step(i, DT, false);
        const real = i * DT;
        if (atWait < 0 && real >= waitMs / 1000 - 1e-9) atWait = c.rate;
        if (full < 0 && real > 1 && c.rate >= 0.999) full = real;
      }
      return { full, atWait, left: full - waitMs / 1000 };
    };
    const today = run(false, finishWaitMs(false));
    const close = run(true, finishWaitMs(true));
    // Today's results open at 3 s with the world still at 0.42 and 1.3 s of its ease to come.
    expect(today.atWait).toBeLessThan(0.5);
    // A close one opens them with the world nearly back to speed.
    expect(close.atWait).toBeGreaterThan(0.95);
    expect(close.left).toBeLessThan(today.left);
  });
});

describe('the finish curve', () => {
  it('keeps every finish as it was (FINISH_SLOW, held to 1.1 s of the eased clock, back by 2.2 s)', () => {
    expect(finishRate(0)).toBeCloseTo(1, 6);
    expect(finishRate(0.5)).toBeCloseTo(FINISH_SLOW, 6);
    expect(finishRate(1.05)).toBeCloseTo(FINISH_SLOW, 6);
    expect(finishRate(2.2)).toBeCloseTo(1, 6);
  });

  it('goes deeper and holds for a close one, then comes back', () => {
    expect(finishRate(0, true)).toBeCloseTo(1, 6);
    expect(finishRate(0.3, true)).toBeCloseTo(CLOSE_SLOW, 6);
    expect(finishRate(CLOSE_HOLD_S - 0.01, true)).toBeCloseTo(CLOSE_SLOW, 6);
    expect(finishRate(CLOSE_HOLD_S + 1.1, true)).toBeCloseTo(1, 6);
    expect(CLOSE_SLOW).toBeLessThan(FINISH_SLOW);
    for (let t = 0; t < 3; t += 0.05) expect(finishRate(t, true)).toBeGreaterThanOrEqual(CLOSE_SLOW - 1e-9);
    // On the eased clock it turns back sooner; in real seconds it is held longer.
    const below = [0, 0];
    for (const close of [false, true]) {
      const c = new FinishClock();
      c.setClose(close);
      c.step(0, 0, false);
      for (let i = 1; i < 600; i++) {
        c.step(i, DT, false);
        if (c.rate <= 0.4) below[close ? 1 : 0] += DT;
      }
    }
    expect(below[1]).toBeGreaterThan(below[0] + 0.5);
  });
});

describe('the finish clock (FinishClock): one clock for the sled and the ghosts', () => {
  it('starts on the sim tick, never runs ahead of it, and eases behind it', () => {
    const c = new FinishClock();
    expect(c.step(1000, DT, false)).toBe(1000);
    let raw = 1000;
    let last = 1000;
    for (let i = 0; i < 180; i++) {
      raw += 1;
      const t = c.step(raw, DT, false);
      expect(t).toBeLessThanOrEqual(raw);
      expect(t).toBeGreaterThanOrEqual(last);
      last = t;
    }
    // Three seconds over the line: the picture stands well behind the sim, and agrees with the eased seconds.
    expect(raw - c.tick).toBeGreaterThan(60);
    expect(c.tick - 1000).toBeCloseTo(c.shown * 60, 0);
    expect(c.lag).toBeCloseTo(c.real - c.shown, 9);
  });

  it('is the sim tick under reduced motion', () => {
    const c = new FinishClock();
    c.step(10, DT, true);
    for (let i = 1; i <= 120; i++) expect(c.step(10 + i, DT, true)).toBe(10 + i);
    expect(c.lag).toBe(0);
    expect(c.rate).toBe(1);
  });

  it('a rider crossing 0.3 s after you crosses after you in the picture, slowed with you, and slower still when close', () => {
    const at: number[] = [];
    for (const close of [false, true]) {
      const c = new FinishClock();
      const F = 5000;
      c.step(F, DT, false);
      c.setClose(close);
      let real = 0;
      let crossedAt = -1;
      for (let i = 1; i < 600 && crossedAt < 0; i++) {
        real += DT;
        if (c.step(F + i, DT, false) >= F + 18) crossedAt = real;
      }
      at.push(crossedAt);
    }
    // On the sim's own clock it crossed at 0.3 s, which is where the ghosts were drawn before round 12.
    expect(at[0]).toBeGreaterThan(0.4);
    // A close finish stretches the same gap to twice the sim's.
    expect(at[1]).toBeGreaterThanOrEqual(0.6 - 1e-9);
    expect(at[1]).toBeGreaterThan(at[0]);
  });

  it('reset starts it again for the next run', () => {
    const c = new FinishClock();
    c.setClose(true);
    c.step(0, DT, false);
    c.step(60, 1, false);
    c.reset();
    expect(c.on).toBe(false);
    expect(c.close).toBe(false);
    expect(c.step(7, DT, false)).toBe(7);
  });
});

describe('a close finish (closeFinishOf)', () => {
  const t = (id: number, finishTick: number, ready = true) => ({ ready, finishTick, entry: { id, name: `G${id}`, kind: 'pool' as const } });

  it('names the nearest rider within half a second either way, with its gap', () => {
    const c = closeFinishOf([t(1, 1000 + 25), t(2, 1000 - 12), t(3, 1000 + 70)], 1000);
    expect(c).toEqual({ id: 2, name: 'G2', kind: 'pool', gap: -0.2 });
    expect(closeFinishOf([t(1, 1030)], 1000)?.gap).toBeCloseTo(CLOSE_FINISH_S, 9);
  });

  it('ignores a rider further off, one that did not finish, and one not ready', () => {
    expect(closeFinishOf([t(1, 1031), t(2, -1), t(3, 1001, false)], 1000)).toBeNull();
  });
});

describe('the sled\'s coast plays on the same clock as the ghosts (moments.ts ease)', () => {
  it('shows the sled where the sim had it at the clock\'s eased tick', () => {
    const m = new Moments({} as MomentWorld);
    const c = new FinishClock();
    const sim = { s: { finished: true, speed: 30 } } as unknown as Sim;
    const F = 3000;
    // The sim's sled moves 0.5 m a tick past the line; the picture must show it at the eased tick's metre.
    for (let i = 0; i <= 120; i++) {
      const raw = F + i;
      c.step(raw, DT, false);
      const snap = { ...emptySnap(), z: 4000 + 0.5 * i, speed: 30 };
      const v = { mode: 'run' as const, snap, dt: DT, time: i * DT, sim, feel: { reduced: false, finish: c } };
      m.ease(v);
      expect(v.snap.z).toBeCloseTo(4000 + 0.5 * (c.tick - F), 4);
    }
    expect(c.tick).toBeLessThan(F + 120 - 30);
  });
});

// ------------------------------------------------------------------------------------------------- F4 and S2: the body


/** A director fed synthetic batches (as director.test.ts's Rig, cut down to what the time lines read). */
function rig(planned: boolean | NonNullable<DirectorRun['marquee']> = true): { d: Director; frame: (events: SimEvent[], reduced?: boolean) => Beat[]; tracks: GhostTrack[] } {
  const d = new Director(() => false);
  // (`planned`: the run's marquee names the piece the sim wins, so the win's beat plays; or the run's own, planMarquee's.)
  const marquee = planned === true ? [{ index: 0, key: 'k', name: 'k', verb: 'gates', style: '', line: '', goal: '' }] : planned === false ? [] : planned;
  const run: DirectorRun = { mood: Mood.None, event: ChaosEvent.None, triggerZ: Infinity, hasReveal: false, revealLeaveS: 0, bestDistAtStart: 0, bestScoreAtStart: 0, bestComboAtStart: 0, grudgeAtStart: null, friend: null, lifetimePassed: 0, unlockLadder: [], missionsCrossed: () => [], marquee: marquee as unknown as DirectorRun['marquee'] };
  d.beginRun(run);
  const sim = {
    tick: 1000,
    score: 0,
    distance: 100,
    s: { x: 0, y: 0, z: 100, heading: 0, speed: 20, grounded: true, drifting: false, driftCharge: 0, driftTier: 0, driftDir: 0, drafting: false, flow: 0, crashed: false, finished: false, finishTick: -1, lantern: 0, dash: 0 },
    course: { stages: [{ index: 0, name: 'Stage 1', z0: 0, z1: 4500 }], chunk: () => ({ obstacles: [] }) },
    combo: { active: false, pending: 0, multiplier: 1, window: 156, timer: 0 },
    dyn: { triggerZ: Infinity, avalanche: { phase: 0 }, yeti: { phase: 0, hopped: false }, storm: [], stormPhase: 0, trainPhase: 0 },
    stats: { yetiHop: false, draftTicks: 0 },
    mx: { lines: [{ index: 0, lamps: [{}, {}, {}, {}, {}], ground: 'open', side: 1 }] },
  };
  const tracks: GhostTrack[] = [];
  const poses = new Map<number, GhostPose | null>();
  const frame = (events: SimEvent[], reduced = false): Beat[] => {
    sim.tick += 1;
    const f: DirectorFrame = { phase: 'run', dt: DT, sim: sim as unknown as Sim, events: events.map((e) => ({ tick: sim.tick, e })), race: [], tracks, poses, standings: { next: null, rank: 1, of: 1 }, passedThisRun: 0, settledPassed: 0, timeToLand: Infinity, airTicks: 0, reduced };
    return [...d.step(f).beats];
  };
  return { d, frame, tracks };
}
/** (The rewards' tests have a rig of their own by that name.) */
const dirRig = rig;

describe('the rewards\' time (director.ts\'s time lines, DECISIONS 454)', () => {
  it('a set piece won eases the picture only, never the feed, and nothing under reduced motion', () => {
    const r = rig();
    r.frame([{ type: 'moment', index: 0, phase: 'won', n: 3, of: 3 }]);
    // (A curve is sampled where it stands as the frame begins, then advanced.)
    r.d.time.step(0.1);
    r.d.time.step(0.1);
    expect(r.d.time.render).toBeCloseTo(0.5, 6);
    expect(r.d.time.feed).toBe(1);
    const q = rig();
    q.frame([{ type: 'moment', index: 0, phase: 'won', n: 3, of: 3 }], true);
    q.d.time.step(0.1);
    expect(q.d.time.render).toBe(1);
    // The curve is back to full by 0.45 s and never below a half.
    for (let t = 0; t <= 0.5; t += 0.01) expect(sampleCurve(WIN_CURVE, t)).toBeGreaterThanOrEqual(0.5);
    expect(sampleCurve(WIN_CURVE, 0.45)).toBe(1);
  });

  it('a lamplit line lit holds the picture a moment, never the feed', () => {
    const r = rig();
    r.frame([{ type: 'mech', what: 'lineLit', n: 5, gain: 50, line: 0 }]);
    r.d.time.step(0.01);
    expect(r.d.time.render).toBeLessThan(0.2);
    expect(r.d.time.feed).toBe(1);
    r.d.time.step(0.06);
    r.d.time.step(0.01);
    expect(r.d.time.render).toBe(1);
  });

  it('a fall\'s hit stops the world (the rider has nothing to steer in a tumble); its get-up does not', () => {
    const r = rig();
    r.frame([{ type: 'tumble', phase: 'start', cause: 'obstacle' as never, left: 2 }]);
    r.d.time.step(0.01);
    expect(r.d.time.feed).toBeCloseTo(0.35, 6);
    r.d.time.step(0.11);
    r.d.time.step(0.01);
    expect(r.d.time.feed).toBe(1);
    const e = rig();
    e.frame([{ type: 'tumble', phase: 'end', cause: 'obstacle' as never, left: 2 }]);
    e.d.time.step(0.01);
    expect(e.d.time.feed).toBe(1);
    expect(e.d.time.render).toBe(1);
    const q = rig();
    q.frame([{ type: 'tumble', phase: 'start', cause: 'obstacle' as never, left: 2 }], true);
    q.d.time.step(0.01);
    expect(q.d.time.feed).toBe(1);
  });

  it('nothing new touches the feed while the rider steers: a cell lit, a line lit and a win leave it whole', () => {
    const r = rig();
    r.frame([{ type: 'lantern', phase: 'lit', cells: 1 }, { type: 'mech', what: 'lineLit', n: 5, gain: 50, line: 0 }, { type: 'moment', index: 0, phase: 'won', n: 3, of: 3 }]);
    for (let i = 0; i < 40; i++) {
      r.d.time.step(DT);
      expect(r.d.time.feed).toBe(1);
    }
  });

  it("the win's ease plays only with its beat, and never cuts a curve still playing (a ward's: today's time)", () => {
    // No piece planned under that index: no beat, so no ease.
    const none = rig(false);
    none.frame([{ type: 'moment', index: 0, phase: 'won', n: 3, of: 3 }]);
    none.d.time.step(0.1);
    none.d.time.step(0.1);
    expect(none.d.time.render).toBe(1);
    // A ward's curve (both channels, as app.ts plays it before the director's step) then a win in the same frame: the ward
    // plays on as it would have alone.
    const alone = rig();
    alone.d.time.curve(WARD_CURVE, 'both');
    const both = rig();
    both.d.time.curve(WARD_CURVE, 'both');
    both.frame([{ type: 'moment', index: 0, phase: 'won', n: 3, of: 3 }]);
    for (let i = 0; i < 40; i++) {
      alone.d.time.step(DT);
      both.d.time.step(DT);
      expect(both.d.time.render).toBe(alone.d.time.render);
      expect(both.d.time.feed).toBe(alone.d.time.feed);
    }
    // Once the ward is over, a win eases again.
    const later = rig();
    later.frame([{ type: 'moment', index: 0, phase: 'won', n: 3, of: 3 }]);
    later.d.time.step(0.1);
    later.d.time.step(0.1);
    expect(later.d.time.render).toBeCloseTo(0.5, 6);
  });

  it("a fall's stop that began just before the line ends at it; today's stops play out as they did", () => {
    const r = rig();
    r.frame([{ type: 'tumble', phase: 'start', cause: 'obstacle' as never, left: 2 }]);
    r.d.time.step(0.01);
    expect(r.d.time.feed).toBeCloseTo(0.35, 6);
    r.frame([{ type: 'finish', tick: 1002, bonus: 0 } as unknown as SimEvent]);
    r.d.time.step(0.01);
    expect(r.d.time.feed).toBe(1);
    // (The critics' recheck: a combo banked on the line keeps today's stop, 0.08 s at tier 3, a fall the same frame or not.)
    for (const fall of [false, true]) {
      const b = rig();
      (b.d as unknown as { skillChain: number }).skillChain = 5;
      const events: SimEvent[] = [];
      if (fall) events.push({ type: 'tumble', phase: 'start', cause: 'obstacle' as never, left: 2 });
      events.push({ type: 'comboBank', points: 25000, mult: 5 }, { type: 'finish', tick: 1002, bonus: 0 } as unknown as SimEvent);
      const beats = b.frame(events);
      expect(beats.find((x) => x.type === 'bank')).toMatchObject({ tier: 3, bump: false });
      b.d.time.step(0.01);
      expect(b.d.time.feed).toBeCloseTo(0.35, 6);
      b.d.time.step(0.06);
      expect(b.d.time.feed).toBeCloseTo(0.35, 6);
      b.d.time.step(0.02);
      b.d.time.step(0.001);
      expect(b.d.time.feed).toBe(1);
    }
    // A stomp's stop begun before the line plays out too.
    const t = rig();
    t.d.time.pulse(0.35, 0.13, 'feed');
    t.frame([{ type: 'finish', tick: 1002, bonus: 0 } as unknown as SimEvent]);
    t.d.time.step(0.01);
    expect(t.d.time.feed).toBeCloseTo(0.35, 6);
  });

  it("a close finish: its beat says so either way; the picture's hold and the long wait are motion's only (n7)", () => {
    for (const reduced of [false, true]) {
      const r = rig();
      // A rider crossing 12 ticks (0.2 s) after you.
      r.tracks.push({ ready: true, finishTick: 1002 + 12, entry: { id: 2, name: 'G2', kind: 'pool' } } as unknown as GhostTrack);
      const beats = r.frame([{ type: 'finish', tick: 1002, bonus: 0 } as unknown as SimEvent], reduced);
      const b = beats.find((x) => x.type === 'finish') as { close?: { id: number; gap: number } } | undefined;
      expect(b?.close?.id).toBe(2);
      expect(b?.close?.gap).toBeCloseTo(0.2, 6);
      expect(r.d.finish.close).toBe(!reduced);
      expect(finishWaitMs(r.d.finish.close)).toBe(reduced ? FINISH_RESULTS_MS : FINISH_CLOSE_MS);
    }
    // No rider within half a second: no close, today's wait.
    const far = rig();
    far.tracks.push({ ready: true, finishTick: 1002 + 40, entry: { id: 2, name: 'G2', kind: 'pool' } } as unknown as GhostTrack);
    const beats = far.frame([{ type: 'finish', tick: 1002, bonus: 0 } as unknown as SimEvent]);
    expect((beats.find((x) => x.type === 'finish') as { close?: unknown }).close).toBeUndefined();
    expect(far.d.finish.close).toBe(false);
    // (app.ts waits on the director's flag.)
    const app = readFileSync(new URL('../src/game/app.ts', import.meta.url), 'utf8');
    expect(app).toContain('finishWaitMs(this.director.finish.close)');
  });
});

describe('the win\'s family (winbeat.ts)', () => {
  it('names every verb, by S0\'s four families', () => {
    const fams = VERBS.map((v) => winFamily(v));
    expect(fams.filter((f) => f === 'air')).toHaveLength(4);
    expect(fams.filter((f) => f === 'counted')).toHaveLength(10);
    expect(fams.filter((f) => f === 'held')).toHaveLength(5);
    expect(fams.filter((f) => f === 'race')).toHaveLength(2);
    expect(winFamily('steps')).toBe('air');
    expect(winFamily('gates')).toBe('counted');
    expect(winFamily('collapse')).toBe('held');
    expect(winFamily('split')).toBe('race');
  });
});

describe('the ward\'s A/B (wardab.ts): today\'s ships', () => {
  it('reads the switch, and anything else is today\'s', () => {
    expect(wardPickOf(null)).toBe('today');
    expect(wardPickOf('')).toBe('today');
    expect(wardPickOf('SHORT')).toBe('short');
    expect(wardPickOf('render')).toBe('render');
    expect(wardPickOf('both')).toBe('today');
    expect(wardTime('today')).toEqual({ keys: WARD_CURVE, channel: 'both' });
    expect(wardTime('short')).toEqual({ keys: WARD_SHORT_CURVE, channel: 'both' });
    expect(wardTime('render')).toEqual({ keys: WARD_CURVE, channel: 'render' });
  });

  it('the short ward is today\'s, a third shorter', () => {
    const end = (k: readonly { at: number }[]) => k[k.length - 1].at;
    expect(end(WARD_SHORT_CURVE)).toBeCloseTo(0.35, 9);
    expect(end(WARD_CURVE)).toBeCloseTo(0.52, 9);
    expect(Math.min(...WARD_SHORT_CURVE.map((k) => k.scale))).toBe(Math.min(...WARD_CURVE.map((k) => k.scale)));
  });
});

describe('the pad and the phone (rumble.ts)', () => {
  it('a touch pulse for each reward and fall, short, and none for the rest', () => {
    const lit = buzzFor({ type: 'lantern', phase: 'lit', cells: 1 });
    expect(lit).toEqual([15]);
    expect(buzzFor({ type: 'mech', what: 'lineLit', n: 5, gain: 50, line: 0 })).toEqual([20, 40, 20]);
    expect(buzzFor({ type: 'moment', index: 0, phase: 'won', n: 3, of: 3 })).toEqual([30, 40, 60]);
    expect(buzzFor({ type: 'land', quality: 'perfect', airtime: 1, halfTurns: 0, flips: 0, impact: 9, late: false })).toEqual([25]);
    expect(buzzFor({ type: 'tumble', phase: 'start', cause: 'obstacle' as never, left: 1 })).toEqual([40]);
    expect(buzzFor({ type: 'tumble', phase: 'end', cause: 'obstacle' as never, left: 1 })).toEqual([15]);
    expect(buzzFor({ type: 'ward', cause: 'obstacle' as never, cells: 0 })).toEqual([30]);
    expect(buzzFor({ type: 'moment', index: 0, phase: 'lost', n: 1, of: 3 })).toBeNull();
    expect(buzzFor({ type: 'land', quality: 'clean', airtime: 1, halfTurns: 0, flips: 0, impact: 9, late: false })).toBeNull();
    expect(buzzFor({ type: 'bump', id: 1 })).toBeNull();
    expect(CLOSE_FINISH_BUZZ.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(200);
  });

  it('the touch pulse plays only when the phone may buzz, and never throws', () => {
    const got: number[][] = [];
    let may = false;
    const r = new Rumble({ pad: () => null, on: () => false, buzz: () => may, vibrate: (p) => (got.push(p), true), now: () => 0 });
    r.simEvent({ type: 'lantern', phase: 'lit', cells: 1 });
    expect(got).toHaveLength(0);
    may = true;
    r.simEvent({ type: 'lantern', phase: 'lit', cells: 1 });
    expect(got).toEqual([[15]]);
    const bad = new Rumble({ pad: () => null, on: () => false, buzz: () => true, vibrate: () => { throw new Error('no motor'); } });
    expect(() => bad.simEvent({ type: 'ward', cause: 'obstacle' as never, cells: 0 })).not.toThrow();
  });

  it('a close finish plays its own, heavier than the line\'s, which follows it the same frame and does not cut it', () => {
    const played: Array<{ duration: number; weak: number; strong: number }> = [];
    const pad = { vibrationActuator: { playEffect: (_t: string, p: { duration: number; weakMagnitude: number; strongMagnitude: number }) => void played.push({ duration: p.duration, weak: p.weakMagnitude, strong: p.strongMagnitude }) } };
    const got: number[][] = [];
    const r = new Rumble({ pad: () => pad, on: () => true, buzz: () => true, vibrate: (p) => (got.push(p), true), now: () => 0 });
    const close = { id: 2, name: 'G2', kind: 'pool' as const, gap: 0.2 };
    r.beats([{ type: 'finish', tick: 0, bonus: 0, seconds: 60, rank: 1, of: 4, close } as Beat]);
    r.simEvent({ type: 'finish', tick: 0, bonus: 0 } as unknown as SimEvent);
    expect(played).toHaveLength(1);
    expect(played[0].duration).toBe(CLOSE_FINISH_RUMBLE.pulses[0].duration);
    expect(got).toEqual([[...CLOSE_FINISH_BUZZ]]);
    expect(CLOSE_FINISH_RUMBLE.weight).toBeGreaterThan(rumbleFor({ type: 'finish', tick: 0, bonus: 0 } as unknown as SimEvent)!.weight);
    expect(CLOSE_FINISH_RUMBLE.pulses).toHaveLength(3);
    // (Its third pulse comes over a second later, past pad.test's 260 ms for a single moment: the photo's own.)
    expect(rumbleLength(CLOSE_FINISH_RUMBLE)).toBeLessThan(1400);
    // A plain finish's beat plays nothing of its own.
    const quiet = new Rumble({ pad: () => pad, on: () => true, buzz: () => true, vibrate: (p) => (got.push(p), true), now: () => 0 });
    played.length = 0;
    quiet.beats([{ type: 'finish', tick: 0, bonus: 0, seconds: 60, rank: 1, of: 4 } as Beat]);
    expect(played).toHaveLength(0);
  });
});

describe('the win\'s look (camera.ts): a few degrees, then home; never under reduced motion or in a tumble', () => {
  const run = (verb: string, feel: Feel, piece: { x: number; y: number; z: number } | null, tumble = 0): number[] => {
    const cam = new ChaseCamera();
    cam.setAspect(16 / 9);
    cam.ground = () => 0;
    cam.mode = 'chase';
    cam.beats([], feel);
    const at = new Vector3(0, 0, -400);
    const dir = new Vector3(0, 0, -1);
    const step = (p: typeof piece): void => {
      at.z -= 26 / 60;
      cam.update({ pos: at, dir, speed: 26, steer: 0, airborne: false, boost: 0, piece: p ? { ...p, z: p.z + at.z + 400, w: 1 } : null, tumble }, 1 / 60);
    };
    for (let i = 0; i < 90; i++) step(piece);
    // The race's card names its machine's side (+x).
    cam.beats([{ type: 'marquee', tick: 0, phase: 'enter', key: 'k', name: 'k', verb, line: '', cam: 'wide', light: null, side: 1, took: 0, total: 0, clean: false, won: false } as unknown as Beat], feel);
    for (let i = 0; i < 30; i++) step(piece);
    cam.beats([{ type: 'moment', tick: 0, key: 'k', verb, phase: 'won', n: 3, of: 3 } as unknown as Beat], feel);
    const yaws: number[] = [];
    for (let i = 0; i < 70; i++) {
      step(null);
      cam.beats([], feel);
      yaws.push(cam.winLook.yaw);
    }
    return yaws;
  };

  it('a counted win looks back toward the last object\'s side, a race toward its machine, at most 6 degrees, gone by 0.8 s', () => {
    const counted = run('gates', IDLE_FEEL, { x: 8, y: 2, z: -430 });
    expect(Math.max(...counted)).toBeGreaterThan(0.05);
    expect(Math.max(...counted.map(Math.abs))).toBeLessThanOrEqual(0.105 + 1e-9);
    expect(counted[counted.length - 1]).toBe(0);
    const left = run('rings', IDLE_FEEL, { x: -8, y: 2, z: -430 });
    expect(Math.min(...left)).toBeLessThan(-0.05);
    const race = run('race', IDLE_FEEL, null);
    expect(Math.max(...race)).toBeGreaterThan(0.05);
    expect(race.slice(40).every((y) => y === 0)).toBe(true);
  });

  it('none for the air and held verbs (their breath is the lens\'s), none under reduced motion, none in a tumble', () => {
    expect(run('surge', IDLE_FEEL, null).every((y) => y === 0)).toBe(true);
    expect(run('slide', IDLE_FEEL, null).every((y) => y === 0)).toBe(true);
    expect(run('gates', { ...IDLE_FEEL, reduced: true }, { x: 8, y: 2, z: -430 }).every((y) => y === 0)).toBe(true);
    expect(run('gates', IDLE_FEEL, { x: 8, y: 2, z: -430 }, 1).every((y) => y === 0)).toBe(true);
  });

  it("a win lets go of the set piece's wide framing at once: the lens is home on the rider in about a third of a second", () => {
    const home = (win: boolean): number[] => {
      const cam = new ChaseCamera();
      cam.setAspect(16 / 9);
      cam.ground = () => 0;
      cam.mode = 'chase';
      const at = new Vector3(0, 0, -400);
      const dir = new Vector3(0, 0, -1);
      const step = (): void => {
        at.z -= 26 / 60;
        cam.update({ pos: at, dir, speed: 26, steer: 0, airborne: false, boost: 0 }, 1 / 60);
        cam.beats([], IDLE_FEEL);
      };
      cam.beats([{ type: 'marquee', tick: 0, phase: 'enter', key: 'k', name: 'k', verb: 'race', line: '', cam: 'wide', light: null, side: 1, took: 0, total: 0, clean: false, won: false } as unknown as Beat], IDLE_FEEL);
      for (let i = 0; i < 180; i++) step();
      if (win) cam.beats([{ type: 'moment', tick: 0, key: 'k', verb: 'race', phase: 'won', n: 1, of: 1 } as unknown as Beat], IDLE_FEEL);
      const k: number[] = [];
      for (let i = 0; i < 40; i++) {
        step();
        k.push((cam as unknown as { mqK: number }).mqK);
      }
      return k;
    };
    const held = home(false);
    const won = home(true);
    expect(held[0]).toBeGreaterThan(0.85);
    expect(held[20]).toBeGreaterThan(0.85);
    expect(won[20]).toBeLessThan(0.3);
  });

  // The finish lens through a close finish's photo, the other rider held at an offset from you (travel is toward -z: +z
  // is behind you, between you and the chase lens), for `n` frames of the finish's clock at 1/60 (in the game a close
  // finish runs it at a quarter to a half of that, so each frame's step there is smaller still). `skip`: the frame the
  // photo is let go (a skip to the results). Each frame: the lens's distance from you, its step from the frame before,
  // and its step against today's lens (no photo) fed the same.
  // `aspect`: a wide screen's 16:9, or a phone held upright (390 by 844). `tfar`: today's lens's distance, frame by frame.
  const PHONE = 390 / 844;
  // `you`, `them`: where you and the other rider (0.6 m up) project across the frame (ndc x, -1 to 1) through the real
  // camera; `k`: the photo's weight. `rotateAt`: the frame the screen turns (wide to phone, or back).
  const photoShot = (off: Vector3 | null, n = 120, skip = Infinity, aspect = 16 / 9, rotateAt = -1): { far: number[]; tfar: number[]; step: number[]; own: number[]; you: number[]; them: number[]; k: number[] } => {
    const mk = (): ChaseCamera => {
      const c = new ChaseCamera();
      c.setAspect(aspect);
      c.ground = () => 0;
      c.mode = 'chase';
      return c;
    };
    const cam = mk();
    const today = mk();
    const at = new Vector3(0, 0, -400);
    const dir = new Vector3(0, 0, -1);
    const target = () => ({ pos: at, dir, speed: 26, steer: 0, airborne: false, boost: 0 });
    for (let i = 0; i < 120; i++) {
      at.z -= 26 / 60;
      cam.update(target(), 1 / 60);
      today.update(target(), 1 / 60);
    }
    cam.mode = 'finish';
    today.mode = 'finish';
    const p = (cam as unknown as { pos: Vector3 }).pos;
    const q = (today as unknown as { pos: Vector3 }).pos;
    let prev = p.clone();
    let prevOwn = new Vector3();
    const far: number[] = [];
    const tfar: number[] = [];
    const step: number[] = [];
    const own: number[] = [];
    const you: number[] = [];
    const them: number[] = [];
    const k: number[] = [];
    const up = new Vector3(0, 0.6, 0);
    for (let i = 0; i < n; i++) {
      if (i === rotateAt) {
        cam.setAspect(aspect > 1 ? PHONE : 16 / 9);
        today.setAspect(aspect > 1 ? PHONE : 16 / 9);
      }
      at.z -= 8 / 60;
      cam.photo = off && i < skip ? off.clone().add(at) : null;
      cam.update(target(), 1 / 60);
      today.update(target(), 1 / 60);
      cam.camera.updateMatrixWorld();
      you.push(at.clone().add(up).project(cam.camera).x);
      them.push(off ? off.clone().add(at).add(up).project(cam.camera).x : 0);
      k.push((cam as unknown as { photoK: number }).photoK);
      far.push(Math.hypot(p.x - at.x, p.z - at.z));
      tfar.push(Math.hypot(q.x - at.x, q.z - at.z));
      step.push(p.distanceTo(prev));
      prev = p.clone();
      const o = p.clone().sub(q);
      own.push(o.distanceTo(prevOwn));
      prevOwn = o;
    }
    return { far, tfar, step, own, you, them, k };
  };

  it("a close finish's photo never stands the lens behind a rider who is behind you, and stands back for one beside you", () => {
    // Over the whole photo and past it (PHOTO_S 0.95 s, let go by 1.55 s, eased: 2 s).
    // (9.4 m: the game's 0.3 s behind, on the frame you crossed, where the third cut stood the lens 13 m off. The fourth cut
    // read "across the view" off the swinging lens, so as it went round a rider behind came across it and the lens stood
    // back up to 13 m in the photo's last half second; read off the line's view it stays today's. The recheck: on a phone
    // held upright the part of it beside you stood the lens 2 m back at the line, for a rider 1.5 m aside and 12 m behind.)
    for (const aspect of [16 / 9, PHONE]) {
      const today = photoShot(null, 150, Infinity, aspect);
      const todayFar = Math.max(...today.far.slice(0, 120));
      for (const behind of [new Vector3(0, 0, 9.4), new Vector3(1.5, 0, 12), new Vector3(0.4, 0, 30), new Vector3(-3, 0, 15)]) {
        const s = photoShot(behind, 120, Infinity, aspect);
        expect(Math.max(...s.far)).toBeLessThan(todayFar + 0.6);
        // The photo's first third of a second, frame by frame: within 0.3 m of today's lens.
        for (let i = 0; i < 20; i++) expect(s.far[i]).toBeLessThan(s.tfar[i] + 0.3);
      }
      const beside = photoShot(new Vector3(7, 0, 0), 150, Infinity, aspect);
      expect(Math.max(...beside.far.slice(0, 57).map((f, i) => f - beside.tfar[i]))).toBeGreaterThan(1);
      // Let go, the lens is today's again: within 0.05 m at 2 s on a wide screen. A phone's photo stands the lens back to
      // the cap, 3.5 m, so its eased tail is longer: within 0.1 m by 2.5 s.
      expect(Math.abs(beside.far[119] - today.far[119])).toBeLessThan(aspect > 1 ? 0.05 : 0.2);
      expect(Math.abs(beside.far[149] - today.far[149])).toBeLessThan(aspect > 1 ? 0.05 : 0.1);
    }
  });

  it("a close finish's photo holds you within PHOTO_FILL of the half width on every frame, wide and on a phone, whoever it frames", () => {
    // (The second recheck: capped, the stand-back no longer held the look's pan, and a phone's photo panned you to the
    // frame's edge and past it: by hand, 1.1 of the half width for a rider 7 m beside you. Now the look goes only as far as
    // the lens can hold you.)
    const offs = [new Vector3(3, 0, 0), new Vector3(7, 0, 0), new Vector3(14, 0, 0), new Vector3(0, 0, -9), new Vector3(1.5, 0, -4), new Vector3(5, 0, -6), new Vector3(0, 0, 9.4), new Vector3(-3, 0, 15), new Vector3(-6, 0, 9.4), new Vector3(6, 0, 8)];
    for (const aspect of [16 / 9, PHONE]) {
      for (const off of offs) {
        for (const skip of [Infinity, 30]) {
          const s = photoShot(off, 120, skip, aspect);
          const framed = s.you.filter((_, i) => s.k[i] > 0.01);
          expect(framed.length).toBeGreaterThan(0);
          expect(Math.max(...framed.map(Math.abs))).toBeLessThan(0.7);
        }
      }
      // A rider 3 m beside you is well inside the frame by 0.85 s (on a phone held upright: within 0.7 of the half width by
      // 0.68 s; today's lens, 1.05 s).
      const near = photoShot(new Vector3(3, 0, 0), 120, Infinity, aspect);
      expect(Math.abs(near.them[50])).toBeLessThan(0.7);
    }
  });

  it("a turn of the screen mid-photo: the lens steps once, in the frame the picture is laid out again, and you stay framed", () => {
    // (n9, stated rather than eased: the photo's stand-back and look are framed by the screen's width, so they move with
    // it. Measured: the photo's part 0.9 to 4.6 m in that frame, the lens all told up to 5.2 m; today's lens steps up to
    // 0.8 m there. Then under 0.15 m a frame.)
    for (const aspect of [16 / 9, PHONE]) {
      for (const rot of [10, 30, 50]) {
        for (const off of [new Vector3(3, 0, 0), new Vector3(7, 0, 0)]) {
          const s = photoShot(off, 120, Infinity, aspect, rot);
          expect(s.own[rot]).toBeLessThan(5);
          expect(Math.max(...s.own.slice(rot + 1))).toBeLessThan(0.25);
          expect(Math.max(...s.you.filter((_, i) => s.k[i] > 0.01).map(Math.abs))).toBeLessThan(0.7);
        }
      }
    }
  });

  it("a close finish's photo comes and goes without a cut, on a wide screen and a phone: beside, ahead and on a skip", () => {
    // The bound per aspect (the critics' recheck): the photo's own step under a quarter metre a frame, and the lens's whole
    // step within 0.15 m of today's swing's (about 0.3 m a frame at this clock on a wide screen, 0.42 on a phone).
    for (const aspect of [16 / 9, PHONE]) {
      const todayStep = Math.max(...photoShot(null, 120, Infinity, aspect).step);
      expect(todayStep).toBeLessThan(aspect > 1 ? 0.35 : 0.45);
      for (const [off, skip] of [
        [new Vector3(7, 0, 0), Infinity],
        [new Vector3(0, 0, -9), Infinity],
        [new Vector3(1.5, 0, -4), Infinity],
        [new Vector3(0, 0, 9.4), Infinity],
        [new Vector3(7, 0, 0), 30],
        [new Vector3(0, 0, -9), 30],
      ] as const) {
        const s = photoShot(off, 120, skip, aspect);
        expect(Math.max(...s.step)).toBeLessThan(todayStep + 0.15);
        expect(Math.max(...s.own)).toBeLessThan(0.25);
      }
      // A rider 14 m beside you (the widest a course lets it be): the photo's own step under 0.4 m. (Framed by the width
      // alone, a phone stood the lens 22 m back for it and stepped 1.2 m a frame; PHOTO_BACK caps the stand-back.)
      const wide = photoShot(new Vector3(14, 0, 0), 120, 30, aspect);
      expect(Math.max(...wide.own)).toBeLessThan(0.4);
      expect(Math.max(...wide.far.map((f, i) => f - wide.tfar[i]))).toBeLessThan(7.5);
    }
  });
});

describe("the chase through a slow of the picture alone (camera.ts): it follows the sled at the feed's pace", () => {
  // The chase lens at 26 m/s, then `curve` played on the render channel (the feed too when `both`): the sled moves at the
  // feed's pace, the lens is stepped on the render's. Its distance from the rider, steady and through the curve.
  const through = (curve: readonly { at: number; scale: number }[], feed: readonly { at: number; scale: number }[] | null): { steady: number; min: number; max: number; d: number[] } => {
    const cam = new ChaseCamera();
    cam.setAspect(16 / 9);
    cam.ground = () => 0;
    cam.mode = 'chase';
    const at = new Vector3(0, 0, -400);
    const dir = new Vector3(0, 0, -1);
    const p = (cam as unknown as { pos: Vector3 }).pos;
    const d: number[] = [];
    for (let i = 0; i < 180; i++) {
      const r = i >= 120 ? sampleCurve(curve, (i - 120) / 60) : 1;
      const f = i >= 120 && feed ? sampleCurve(feed, (i - 120) / 60) : 1;
      cam.beats([], { ...IDLE_FEEL, timeRender: r, timeFeed: f });
      at.z -= (26 / 60) * f;
      cam.update({ pos: at, dir, speed: 26, steer: 0, airborne: false, boost: 0 }, (1 / 60) * r);
      d.push(Math.hypot(p.x - at.x, p.z - at.z));
    }
    const after = d.slice(120);
    return { steady: d[119], min: Math.min(...after), max: Math.max(...after), d };
  };

  it("holds its distance through a ward on the picture's clock only (the dev A/B), a win's half speed and a line lit's hold", () => {
    // (On the render clock the lens fell behind a sled still at full speed: 7.2 m back from 3.3 through the ward, 5.3
    // through a win, 4.8 through a line lit's hold.)
    const hold = [{ at: 0, scale: STOMP_HOLD_SCALE }, { at: LAMPLIT_HOLD_S, scale: STOMP_HOLD_SCALE }, { at: LAMPLIT_HOLD_S + 1e-4, scale: 1 }];
    for (const curve of [WARD_CURVE, WIN_CURVE, hold]) {
      const t = through(curve, null);
      expect(t.max - t.steady).toBeLessThan(0.1);
      expect(t.steady - t.min).toBeLessThan(0.1);
    }
    // Today's ward, on both channels, is as it was: within 0.2 m either side (it stood 3.32 to 3.41 m back).
    const today = through(WARD_CURVE, WARD_CURVE);
    expect(today.max - today.steady).toBeLessThan(0.2);
    expect(today.steady - today.min).toBeLessThan(0.2);
  });

  it("on a hero leap's landing, the hero frame fading: a stomp, a ward and a fall are followed at the feed's pace", () => {
    // (The second recheck, n4: the hero frame's arm followed on real time whole while it faded, whatever the feed. A hero
    // frame from the leap's first air frame to its landing, heroK about 0.7 there and fading at 20 a second; on the
    // landing frame a stomp (the feed 0.35 for 0.13 s, the picture 0.1 for its hold), today's ward on both channels, or a
    // fall (the feed 0.35 for 0.1 s, the picture 0.1 for 0.12 s). Against the same leap with nothing slowed, frame by frame:
    // within 0.1 m. The old arm closed 0.6 m in through the stomp's hold, 1.3 m through the ward and 0.8 m through the fall.)
    type Key = { at: number; scale: number };
    const leap = (render: readonly Key[] | null, feed: readonly Key[] | null): { d: number[]; hk: number[]; L: number } => {
      const cam = new ChaseCamera();
      cam.setAspect(16 / 9);
      cam.ground = () => 0;
      cam.mode = 'chase';
      const at = new Vector3(0, 0, -400);
      const dir = new Vector3(0, 0, -1);
      const p = (cam as unknown as { pos: Vector3 }).pos;
      const d: number[] = [];
      const hk: number[] = [];
      const L = 105;
      for (let i = 0; i < L + 40; i++) {
        const airborne = i >= 60 && i < L;
        const r = i >= L && render ? sampleCurve(render, (i - L) / 60) : 1;
        const f = i >= L && feed ? sampleCurve(feed, (i - L) / 60) : 1;
        const beats = i === 60 ? [{ type: 'heroFrame', tick: 0, phase: 'apex', secs: 2 } as unknown as Beat] : [];
        cam.beats(beats, { ...IDLE_FEEL, timeRender: r, timeFeed: f });
        at.z -= (26 / 60) * f;
        const u = airborne ? (i - 60) / (L - 60) : 0;
        at.y = airborne ? 16 * u * (1 - u) : 0;
        cam.update({ pos: at, dir, speed: 26, steer: 0, airborne, boost: 0 }, (1 / 60) * r);
        d.push(Math.hypot(p.x - at.x, p.z - at.z));
        hk.push((cam as unknown as { heroK: number }).heroK);
      }
      return { d, hk, L };
    };
    const plain = leap(null, null);
    expect(plain.hk[plain.L - 1]).toBeGreaterThan(0.95);
    expect(plain.hk[plain.L]).toBeGreaterThan(0.5);
    expect(plain.hk[plain.L + 8]).toBeGreaterThan(0.01);
    const h = stompHoldS(1);
    const stomp = leap([{ at: 0, scale: STOMP_HOLD_SCALE }, { at: h, scale: STOMP_HOLD_SCALE }, { at: h + 1e-4, scale: 1 }], [{ at: 0, scale: 0.35 }, { at: 0.13, scale: 0.35 }, { at: 0.13 + 1e-4, scale: 1 }]);
    const ward = leap(WARD_CURVE, WARD_CURVE);
    const fall = leap([{ at: 0, scale: STOMP_HOLD_SCALE }, { at: 0.12, scale: STOMP_HOLD_SCALE }, { at: 0.12 + 1e-4, scale: 1 }], [{ at: 0, scale: 0.35 }, { at: 0.1, scale: 0.35 }, { at: 0.1 + 1e-4, scale: 1 }]);
    const L = plain.L;
    for (let i = L; i <= L + Math.floor(h * 60 + 1e-9); i++) expect(Math.abs(stomp.d[i] - plain.d[i])).toBeLessThan(0.1);
    for (let i = L; i < L + 20; i++) {
      expect(Math.abs(ward.d[i] - plain.d[i])).toBeLessThan(0.1);
      expect(Math.abs(fall.d[i] - plain.d[i])).toBeLessThan(0.1);
    }
    // (The camera's rule, so the arm cannot come back unseen.)
    const cam = readFileSync(new URL('../src/render/camera.ts', import.meta.url), 'utf8');
    expect(cam).toContain('const fdt = this.mode !== \'chase\' || !(realDt > 0) ? dt : feedNow > tr ? realDt * feedNow : dt;');
  });

  it("a stomp: the lens keeps its distance through the picture's hold, at the feed's pace, then comes in as the stop plays on", () => {
    // director.ts's stomp: the feed at 0.35 for STOMP_STOP by streak, the picture at STOMP_HOLD_SCALE for stompHoldS.
    const STOMP_STOP = [0.13, 0.15, 0.17, 0.19, 0.19];
    const dir = readFileSync(new URL('../src/game/director.ts', import.meta.url), 'utf8');
    expect(dir).toContain('const STOMP_STOP = [0.13, 0.15, 0.17, 0.19, 0.19];');
    expect(dir).toContain("this.time.pulse(HITSTOP_SCALE, STOMP_STOP[Math.min(n, STOMP_STOP.length) - 1] ?? 0.13, 'feed');");
    expect(dir).toContain("this.time.pulse(STOMP_HOLD_SCALE, stompHoldS(n), 'render');");
    for (let n = 1; n <= 5; n++) {
      const h = stompHoldS(n);
      const st = STOMP_STOP[n - 1];
      const render = [{ at: 0, scale: STOMP_HOLD_SCALE }, { at: h, scale: STOMP_HOLD_SCALE }, { at: h + 1e-4, scale: 1 }];
      const feed = [{ at: 0, scale: 0.35 }, { at: st, scale: 0.35 }, { at: st + 1e-4, scale: 1 }];
      const t = through(render, feed);
      // Through the hold: the follow steps on real time at the feed's 0.35, so within 0.1 m. (Fed by the picture's 0.1 it
      // trailed, the rider pulling 0.43 to 0.63 m away; fed real time whole, the hero frame's old
      // arm, it closed 0.79 to 1.03 m in.)
      const hold = t.d.slice(120, 121 + Math.floor(h * 60 + 1e-9));
      expect(Math.max(...hold.map((x) => Math.abs(x - t.steady)))).toBeLessThan(0.1);
      // Then the picture at full with the sled still stopped: the lens comes in, 0.77 m at one stomp to 1.02 m at five
      // (today's, from 0.43 to 0.63 m out: 0.55 to 0.86 m in), and is home within half a second.
      expect(t.steady - t.min).toBeGreaterThan(0.7);
      expect(t.steady - t.min).toBeLessThan(1.1);
      expect(Math.abs(t.d[179] - t.steady)).toBeLessThan(0.1);
    }
  });
});

describe("a set piece won strikes at the rider (rewards.ts): a perfect landing's crater and burst, a flash", () => {
  const snap = { x: 1, y: 0, z: 500, vx: 0, vy: 0, vz: 26, heading: 0, grounded: true } as unknown as Snap;
  const rig = () => {
    const pulses: number[][] = [];
    const stamps: number[][] = [];
    const bursts: number[] = [];
    const plain: number[] = [];
    const plainV: Vector3[] = [];
    const rings: number[] = [];
    const hushes: number[] = [];
    const noop = (): void => {};
    const particles = { perfect: (_p: Vector3, _v: Vector3, k: number) => bursts.push(k), ring: (_p: Vector3, _c: unknown, n: number) => rings.push(n), sparkle: noop, line: noop, burst: (_p: Vector3, _speed: number, n: number, v: Vector3) => (plain.push(n), plainV.push(v.clone())), lamp: noop } as unknown as Particles;
    // (A slope falling 0.2 m a metre down the course, +z in the sim.)
    const course = { centerX: () => 0, halfWidth: () => 6, ground: () => 0, gradient: (_x: number, _z: number, o: { x: number; z: number }) => ((o.x = 0), (o.z = -0.2)) } as unknown as Course;
    const cam = { winLook: { yaw: 0, side: 0, photo: 0 }, photo: null } as unknown as Cam;
    const landing = { pulse: (x: number, z: number, _h?: number, k?: number) => pulses.push([x, z, k ?? 1]), stamp: (x: number, z: number, _h?: number, k?: number) => stamps.push([x, z, k ?? 1]), hush: () => hushes.push(1) };
    const r = new Rewards({ particles, cam, course, landing });
    const won = (verb: string, events: SimEvent[] = [], reduced = false, opts: { quiet?: boolean; s?: Snap; low?: boolean } = {}): number =>
      r.frame('run', opts.s ?? snap, events, [{ type: 'moment', tick: 0, key: 'k', verb, phase: 'won', n: 1, of: 1 } as unknown as Beat], IDLE_FEEL, new Map(), 1 / 60, reduced, opts.low ?? false, opts.quiet ? { quietWin: (k: string) => k === 'k' } : null);
    const glows = (): number => (r as unknown as { glows: unknown[] }).glows.length;
    return { r, cam, pulses, stamps, bursts, plain, plainV, rings, hushes, glows, won };
  };

  it("every win: the widest crater under the sled, the burst and a flash stronger than a perfect landing's", () => {
    for (const verb of ['rings', 'slide', 'race', 'surge', 'gates']) {
      const { pulses, bursts, won } = rig();
      expect(won(verb)).toBeGreaterThanOrEqual(0.35);
      expect(pulses).toEqual([[1, 500, 1.6]]);
      expect(bursts.length).toBe(1);
    }
  });

  it("not twice when a perfect landing pressed its own this moment, none under a forge street's swinging gates, no burst under reduced motion", () => {
    const a = rig();
    a.won('surge', [{ type: 'land', quality: 'perfect', airtime: 1.2 } as unknown as SimEvent]);
    expect(a.pulses.length).toBe(0);
    expect(a.bursts.length).toBe(0);
    // (The rule is the won piece's own, MarqueeWorld.quietWin: swinging gates, Ash Market's forge street. The Ice Cavern's
    // gates are not swinging ones, and its win presses the crater. The critics' recheck: there the stomp's ring of powder is
    // held with the crater, and the win throws the plain burst a perfect landing there throws, world.ts.)
    const b = rig();
    expect(b.won('gates', [], false, { quiet: true })).toBeGreaterThanOrEqual(0.45);
    expect(b.pulses.length).toBe(0);
    expect(b.stamps.length).toBe(0);
    expect(b.bursts.length).toBe(0);
    expect(b.plain).toEqual([22]);
    // (The second recheck: and nothing else round the sled a clean landing there does not have. No ring of stars at its
    // chest, flat round the sled as a ghost's stomp is; no light pooled round it; the flash kept. The landing's hush
    // clears round the rider as a crater's pulse does; its powder carried along the slope, 22 motes on Low too.)
    expect(b.rings).toEqual([]);
    expect(b.glows()).toBe(0);
    expect(b.hushes).toEqual([1]);
    expect(b.plainV[0].y).toBeCloseTo(-0.2 * 26, 6);
    const bl = rig();
    bl.won('gates', [], false, { quiet: true, low: true });
    expect(bl.plain).toEqual([22]);
    // In the air nothing is hushed: the landing's telegraph stays for the landing to come.
    const ba = rig();
    ba.won('gates', [], false, { quiet: true, s: { ...snap, grounded: false } as Snap });
    expect(ba.hushes).toEqual([]);
    expect(ba.stamps).toEqual([]);
    // A win that is not quiet keeps its ring and its light.
    const loud = rig();
    loud.won('gates');
    expect(loud.rings.length).toBe(1);
    expect(loud.glows()).toBe(1);
    expect(loud.hushes).toEqual([]);
    const c = rig();
    c.won('rings', [], true);
    expect(c.pulses.length).toBe(1);
    expect(c.bursts.length).toBe(0);
  });

  it("Ash Market's win keeps its clean snow on the game's own path: the beat, then the frame, its piece already decided", async () => {
    // (The critics' recheck, n0: keyed on quietLanding(), the rule never held. The sim decides a piece on the tick it says
    // 'won', so by the frame the win's beat is handled the set piece is over and the landing's rule has let go.)
    const ember = MOUNTAINS.find((m) => m.id === 'ember')!;
    const course = courseFor(ember.seed);
    const plays = momentPlays(course);
    const noop = (): void => {};
    const mw = new MarqueeWorld(new Proxy({}, { get: () => noop }) as unknown as Particles);
    mw.setCourse(course);
    expect(await mw.loadWorlds()).toBe(true);
    mw.stage(0, false, null, null);
    const seen: string[] = [];
    for (const p of plays) {
      const d = dirRig(planMarquee(course, 'ember'));
      const z = (p.z0 + p.z1) / 2;
      const x = course.centerX(z);
      const s = { x, y: course.ground(x, z), z, vx: 0, vy: 0, vz: 26, heading: 0, grounded: true } as unknown as Snap;
      const mo = { active: p.index, next: p.index, t0: 0, n: 0, of: 0, ahead: false, close: false, at: 0, ok: true, pace: 0, mask: 0, aux: 0 };
      const sim = { course, plays, mo, tick: 600, charmGates: [] } as unknown as Sim;
      // The piece open: the frame before it is won.
      mw.update(1 / 60, 10, 'run', s, sim, true);
      const open = mw.quietLanding();
      // The tick it is won: the sim has moved on and says so; the director's beat, then world.ts's frame (the set pieces'
      // stages, then the rewards, handed the marquee).
      mo.active = -1;
      mo.next = p.index + 1;
      const beats = d.frame([{ type: 'moment', index: p.index, phase: 'won', n: 3, of: 3 }]);
      const beat = beats.find((b) => b.type === 'moment') as { key: string; verb: string } | undefined;
      expect(beat?.key).toBe(p.key);
      mw.update(1 / 60, 10 + 1 / 60, 'run', s, sim, true);
      const quietNow = mw.quietLanding();
      const at = (pieces: QuietPieces) => {
        const g = rig();
        g.r.frame('run', snap, [], beats, IDLE_FEEL, new Map(), 1 / 60, false, false, pieces);
        return g;
      };
      const g = at(mw);
      // What the last cut read: the landing's rule as it stands on this frame.
      const old = at({ quietWin: () => quietNow });
      if (p.key === 'emberstreet') {
        expect(open).toBe(true);
        expect(quietNow).toBe(false);
        expect(old.pulses.length).toBe(1);
        expect(g.pulses.length + g.stamps.length).toBe(0);
        expect(g.bursts.length).toBe(0);
        expect(g.plain.length).toBe(1);
        expect(g.rings).toEqual([]);
        expect(g.glows()).toBe(0);
      } else {
        expect(open).toBe(false);
        expect(g.pulses.length).toBe(1);
        expect(g.bursts.length).toBe(1);
        expect(g.rings.length).toBeGreaterThan(0);
        expect(g.glows()).toBe(1);
      }
      seen.push(`${p.key}:${p.verb}:${p.style}`);
    }
    expect(seen).toEqual(['cindergate:race:sprint', 'caldera:surge:', 'emberstreet:gates:swing']);
    // world.ts: the set pieces' stages step before the rewards, which are handed the marquee.
    const world = readFileSync(new URL('../src/render/world.ts', import.meta.url), 'utf8');
    const call = world.indexOf('this.rewards.frame(v.mode');
    const stages = world.indexOf("this.marquee.update(dt, v.time, v.mode, s, v.sim, this.quality.detail === 'low');");
    expect(stages).toBeGreaterThan(0);
    expect(call).toBeGreaterThan(stages);
    expect(world.slice(call, world.indexOf('\n', call))).toContain("this.quality.detail === 'low', this.marquee));");
  });

  it("a win in the air presses the crater alone, the landing's telegraph left for the landing to come", () => {
    const a = rig();
    a.won('rings', [], false, { s: { ...snap, grounded: false } as Snap });
    expect(a.pulses.length).toBe(0);
    expect(a.stamps).toEqual([[1, 500, 1.6]]);
  });

  it('on Low a reward is one light at the rider at most: three at once leave three of the four slots to the set piece', () => {
    const lit = (low: boolean): number => {
      const { r } = rig();
      setLocalLightTier(low);
      beginLocalLights(1, 1, -500);
      r.frame('run', snap, [{ type: 'lantern', phase: 'lit', cells: 1 } as unknown as SimEvent], [{ type: 'lamplit', tick: 0, phase: 'lit', line: 0, n: 5, of: 5 } as unknown as Beat, { type: 'moment', tick: 0, key: 'k', verb: 'gates', phase: 'won', n: 1, of: 1 } as unknown as Beat], IDLE_FEEL, new Map(), 1 / 60, false, low);
      const n = localLights.count;
      setLocalLightTier(false);
      return n;
    };
    expect(lit(false)).toBeGreaterThanOrEqual(3);
    expect(lit(true)).toBe(1);
  });

  it("on Low the one light blends its glows and reaches as far as the widest: a reward joining never draws the pool in", () => {
    // A win and, `at` frames on, a cell lit (`event`) or a line lit (`beat`). Picking the strongest switched the light whole
    // (14 m white-gold to 7 m marigold and back, in one frame); the weighted mean of the radii drew the win's pool in 3 m
    // the frame a cell lit (the second recheck). Now each glow reaches its radius by the root of its own flare, and the
    // light the widest of them.
    const ride = (at: number, extra: 'cell' | 'line' | null): { rad: number[]; pow: number[]; blue: number[] } => {
      const { r } = rig();
      setLocalLightTier(true);
      const rad: number[] = [];
      const pow: number[] = [];
      const blue: number[] = [];
      try {
        for (let i = 0; i < 48; i++) {
          beginLocalLights(1, 1, -500);
          const events = i === at && extra === 'cell' ? [{ type: 'lantern', phase: 'lit', cells: 1 } as unknown as SimEvent] : [];
          const beats: Beat[] = i === 0 ? [{ type: 'moment', tick: 0, key: 'k', verb: 'race', phase: 'won', n: 1, of: 1 } as unknown as Beat] : [];
          if (i === at && extra === 'line') beats.push({ type: 'lamplit', tick: 0, phase: 'lit', line: 0, n: 5, of: 5 } as unknown as Beat);
          r.frame('run', snap, events, beats, IDLE_FEEL, new Map(), 1 / 60, false, true);
          expect(localLights.count).toBe(1);
          rad.push(localLights.pos[3]);
          blue.push(localLights.col[2]);
          pow.push(localLights.col[3]);
        }
      } finally {
        setLocalLightTier(false);
      }
      return { rad, pow, blue };
    };
    const alone = ride(-1, null);
    const cell = ride(18, 'cell');
    // The win's own flare: its reach comes up with its power over its first three frames (from no light, 7.8, 11 and
    // 13.5 m), then draws in as it fades, under 0.3 m a frame. That is the one place the reach moves faster.
    for (let i = 4; i < 48; i++) expect(Math.abs(alone.rad[i] - alone.rad[i - 1])).toBeLessThan(0.3);
    expect(Math.max(...alone.rad)).toBeGreaterThan(13);
    // A cell lit as the win fades: its 7 m never reaches past the win's, so the pool is the win's, frame for frame.
    for (let i = 0; i < 48; i++) expect(cell.rad[i]).toBeCloseTo(alone.rad[i], 5);
    // Its colour and power come in over its own attack (frames 18 and 19), as a marigold light joins on Medium; else
    // smoothly.
    for (let i = 1; i < 48; i++) {
      const attack = i <= 3 || (i >= 18 && i <= 19);
      expect(Math.abs(cell.blue[i] - cell.blue[i - 1])).toBeLessThan(attack ? 0.25 : 0.04);
      expect(Math.abs(cell.pow[i] - cell.pow[i - 1])).toBeLessThan(attack ? 0.85 : 0.15);
    }
    // A line lit as the win fades (its 11 m past the win's by then): the pool only widens, over the line's attack.
    const line = ride(30, 'line');
    for (let i = 0; i < 48; i++) expect(line.rad[i]).toBeGreaterThanOrEqual(alone.rad[i] - 1e-5);
    expect(Math.max(...line.rad.slice(31))).toBeGreaterThan(10);
    for (let i = 33; i < 48; i++) expect(Math.abs(line.rad[i] - line.rad[i - 1])).toBeLessThan(0.3);
  });

  it('a new run starts with none of the last one in flight: its lights, its wave, its photo', () => {
    const { r, cam, won } = rig();
    won('gates');
    beginLocalLights(1, 1, -500);
    r.frame('run', snap, [], [], IDLE_FEEL, new Map(), 1 / 60, false, false);
    expect(localLights.count).toBeGreaterThan(0);
    (cam as unknown as { photo: Vector3 | null }).photo = new Vector3();
    r.reset();
    expect(cam.photo).toBeNull();
    beginLocalLights(1, 1, -500);
    r.frame('run', snap, [], [], IDLE_FEEL, new Map(), 1 / 60, false, false);
    expect(localLights.count).toBe(0);
    // (World calls it at a run's start and a revive, render/world.ts beginRun and resetFeel.)
    const world = readFileSync(new URL('../src/render/world.ts', import.meta.url), 'utf8');
    for (const fn of ['beginRun(snap: Snap', 'resetFeel(): void {']) {
      const body = world.slice(world.indexOf(fn), world.indexOf('\n  }', world.indexOf(fn)));
      expect(body).toContain('this.rewards.reset()');
    }
  });
});

describe("a close finish's flashes and photo (rewards.ts): none of either under reduced motion", () => {
  // A close finish against rider 2, 0.3 s behind you: its beat on the line's frame, then the finish clock run on, the
  // rider's pose given while `pose` says.
  const run = (reduced: boolean, poseUntil = Infinity, skipAt = Infinity): { flash: number[]; photo: Array<Vector3 | null> } => {
    const noop = (): void => {};
    const particles = { perfect: noop, ring: noop, sparkle: noop, line: noop, burst: noop, lamp: noop } as unknown as Particles;
    const course = { centerX: () => 0, halfWidth: () => 6, ground: () => 0, gradient: noop } as unknown as Course;
    const cam = { winLook: { yaw: 0, side: 0, photo: 0 }, photo: null } as unknown as Cam;
    const r = new Rewards({ particles, cam, course, landing: { pulse: noop, stamp: noop, hush: noop } });
    const close = { id: 2, name: 'G2', kind: 'pool' as const, gap: 0.3 };
    const snap = { x: 0, y: 0, z: 4000, vx: 0, vy: 0, vz: 26, heading: 0, grounded: true } as unknown as Snap;
    const flash: number[] = [];
    const photo: Array<Vector3 | null> = [];
    for (let i = 0; i < 60; i++) {
      const tick = 1000 + i * 0.5;
      const feel = { ...IDLE_FEEL, reduced, finish: { tick, raw: tick, rate: 0.5, lag: 0 }, close } as unknown as Feel;
      const poses = new Map<number, GhostPose | null>();
      if (i < poseUntil) poses.set(2, { x: 1.5, y: 0, z: 3992 + i * 0.2, done: false } as unknown as GhostPose);
      const beats = i === 0 ? [{ type: 'finish', tick: 1000, bonus: 0, seconds: 60, rank: 1, of: 4, close } as Beat] : [];
      flash.push(r.frame(i >= skipAt ? 'results' : 'run', snap, [], beats, feel, poses, 1 / 60, reduced, false));
      photo.push(cam.photo ? cam.photo.clone() : null);
    }
    return { flash, photo };
  };

  it('flashes on the line and again as the other rider crosses it in the picture, and frames it', () => {
    const { flash, photo } = run(false);
    expect(flash[0]).toBeCloseTo(0.45, 6);
    // (0.3 s behind: 18 ticks of the finish clock, here half a tick a frame.)
    const second = flash.findIndex((f, i) => i > 0 && f > 0);
    expect(second).toBe(36);
    expect(flash[second]).toBeCloseTo(0.35, 6);
    expect(flash.filter((f) => f > 0)).toHaveLength(2);
    expect(photo[0]).not.toBeNull();
  });

  it('under reduced motion: no flash at the line, none at the crossing, no photo', () => {
    const { flash, photo } = run(true);
    expect(flash.every((f) => f === 0)).toBe(true);
    expect(photo.every((p) => p === null)).toBe(true);
  });

  it("holds the rider where it was last seen if its pose drops, and lets go (the lens eases out) on a skip", () => {
    const held = run(false, 10);
    expect(held.photo[30]).not.toBeNull();
    expect(held.photo[30]!.z).toBeCloseTo(-(3992 + 9 * 0.2), 6);
    const skip = run(false, Infinity, 30);
    expect(skip.photo[29]).not.toBeNull();
    expect(skip.photo[30]).toBeNull();
  });
});

describe('the critics\' small rules (rumble.ts, settings.ts, verbworld.ts)', () => {
  it("a phone's touch pulse is not cut by a lighter one the same frame, and plays the lighter once it is over", () => {
    let now = 0;
    const got: number[][] = [];
    const r = new Rumble({ pad: () => null, on: () => false, buzz: () => true, vibrate: (p) => (got.push(p), true), now: () => now });
    const close = { id: 2, name: 'G2', kind: 'pool' as const, gap: 0.2 };
    r.beats([{ type: 'finish', tick: 0, bonus: 0, seconds: 60, rank: 1, of: 4, close } as Beat]);
    r.simEvent({ type: 'land', quality: 'perfect', airtime: 1, halfTurns: 0, flips: 0, impact: 9, late: false });
    r.simEvent({ type: 'lantern', phase: 'lit', cells: 1 });
    expect(got).toEqual([[...CLOSE_FINISH_BUZZ]]);
    now = 1000;
    r.simEvent({ type: 'lantern', phase: 'lit', cells: 1 });
    expect(got).toEqual([[...CLOSE_FINISH_BUZZ], [15]]);
  });

  it('the Vibration row: shown from the start on a touch screen that can buzz, not where the browser has no vibration', () => {
    const vib = { vibrate: () => true };
    expect(canBuzz(vib, () => true)).toBe(true);
    expect(canBuzz({}, () => true)).toBe(false);
    expect(canBuzz(vib, () => false)).toBe(false);
    expect(canBuzz(null, () => true)).toBe(false);
    // (Hidden without a pad unless it can buzz: the row's class, kit9.css.)
    const css = readFileSync(new URL('../src/ui/kit9.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.gs-ui:not\(\.gs-has-pad\) \.gs9-set-rumble:not\(\.gs9-set-buzz\) \{\s*display: none;/);
  });

  it("Ash Market's curtain: parts as a gate is threaded and is gone by 0.8 s, falls and cools as one is missed, neither under reduced motion", () => {
    const at = (st: number, age: number, reduced = false) => curtainState(st, age, reduced, false);
    expect(at(0, 0)).toEqual({ part: 0, fall: 0, cool: 0, fade: 1 });
    expect(at(1, 0.15)!.part).toBeGreaterThan(0.5);
    expect(at(1, 0.3)!.part).toBe(1);
    expect(at(1, 0.79)).not.toBeNull();
    expect(at(1, 0.8)).toBeNull();
    expect(at(-1, 0.55)!.fall).toBe(1);
    expect(at(-1, 0.5)!.cool).toBe(1);
    expect(at(-1, 2.19)).not.toBeNull();
    expect(at(-1, 2.2)).toBeNull();
    expect(at(1, 0.1, true)!.part).toBe(1);
    expect(at(1, 0.5, true)).toBeNull();
    expect(at(-1, 0.55, true)!.fall).toBe(0);
    // (A waiting gate on a piece already decided draws none.)
    expect(curtainState(0, 0, false, true)).toBeNull();
    // One object, filled in each call (the critics' recheck: none made a frame for each gate); read before the next call.
    const a = at(1, 0.15);
    const aPart = a!.part;
    const b = at(-1, 0.55);
    expect(b).toBe(a);
    expect(b!.fall).toBe(1);
    expect(b!.part).not.toBe(aPart);
  });
});
