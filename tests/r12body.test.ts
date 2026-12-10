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
import { LAMPLIT_HOLD_S, STOMP_HOLD_SCALE, WARD_CURVE, WARD_SHORT_CURVE, WIN_CURVE, sampleCurve } from '../src/game/timescale';
import { buzzFor, CLOSE_FINISH_BUZZ, CLOSE_FINISH_RUMBLE, Rumble, rumbleFor, rumbleLength } from '../src/game/rumble';
import { IDLE_FEEL, type Beat, type Feel } from '../src/game/beats';
import { ChaseCamera } from '../src/render/camera';
import { Vector3 } from 'three';
import { Rewards } from '../src/render/rewards';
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
function rig(planned = true): { d: Director; frame: (events: SimEvent[], reduced?: boolean) => Beat[] } {
  const d = new Director(() => false);
  // (`planned`: the run's marquee names the piece the sim wins, so the win's beat plays.)
  const marquee = planned ? [{ index: 0, key: 'k', name: 'k', verb: 'gates', style: '', line: '', goal: '' }] : [];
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
  return { d, frame };
}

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

  it("over the line the sim is never slowed: a fall's stop that began just before it ends at the line", () => {
    const r = rig();
    r.frame([{ type: 'tumble', phase: 'start', cause: 'obstacle' as never, left: 2 }]);
    r.d.time.step(0.01);
    expect(r.d.time.feed).toBeCloseTo(0.35, 6);
    r.frame([{ type: 'finish', tick: 1002, bonus: 0 } as unknown as SimEvent]);
    r.d.time.step(0.01);
    expect(r.d.time.feed).toBe(1);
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
  const photoShot = (off: Vector3 | null, n = 120, skip = Infinity): { far: number[]; step: number[]; own: number[] } => {
    const mk = (): ChaseCamera => {
      const c = new ChaseCamera();
      c.setAspect(16 / 9);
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
    const step: number[] = [];
    const own: number[] = [];
    for (let i = 0; i < n; i++) {
      at.z -= 8 / 60;
      cam.photo = off && i < skip ? off.clone().add(at) : null;
      cam.update(target(), 1 / 60);
      today.update(target(), 1 / 60);
      far.push(Math.hypot(p.x - at.x, p.z - at.z));
      step.push(p.distanceTo(prev));
      prev = p.clone();
      const o = p.clone().sub(q);
      own.push(o.distanceTo(prevOwn));
      prevOwn = o;
    }
    return { far, step, own };
  };

  it("a close finish's photo never stands the lens behind a rider who is behind you, and stands back for one beside you", () => {
    // Over the whole photo and past it (PHOTO_S 0.95 s, let go by 1.55 s, eased: 2 s).
    const today = photoShot(null);
    const todayFar = Math.max(...today.far);
    // (9.4 m: the game's 0.3 s behind, on the frame you crossed, where the third cut stood the lens 13 m off. The fourth cut
    // read "across the view" off the swinging lens, so as it went round a rider behind came across it and the lens stood
    // back up to 13 m in the photo's last half second; read off the line's view it stays today's.)
    for (const behind of [new Vector3(0, 0, 9.4), new Vector3(1.5, 0, 12), new Vector3(0.4, 0, 30), new Vector3(-3, 0, 15)]) {
      const s = photoShot(behind);
      expect(Math.max(...s.far)).toBeLessThan(todayFar + 0.6);
    }
    const beside = photoShot(new Vector3(7, 0, 0));
    expect(Math.max(...beside.far.slice(0, 57))).toBeGreaterThan(Math.max(...today.far.slice(0, 57)) + 1);
    // Let go, the lens is today's again.
    expect(beside.far[119]).toBeCloseTo(today.far[119], 1);
  });

  it("a close finish's photo comes and goes without a cut: under half a metre a frame, beside, ahead and on a skip", () => {
    const todayStep = Math.max(...photoShot(null).step);
    for (const [off, skip] of [
      [new Vector3(7, 0, 0), Infinity],
      [new Vector3(0, 0, -9), Infinity],
      [new Vector3(1.5, 0, -4), Infinity],
      [new Vector3(0, 0, 9.4), Infinity],
      [new Vector3(7, 0, 0), 30],
      [new Vector3(0, 0, -9), 30],
    ] as const) {
      const s = photoShot(off, 120, skip);
      expect(Math.max(...s.step)).toBeLessThan(0.5);
      expect(Math.max(...s.own)).toBeLessThan(0.25);
    }
    // A rider 14 m beside you (the widest a course lets it be): the photo's own step stays under half a metre, on top of
    // the swing's own (todayStep, about 0.3 m a frame at this clock).
    const wide = photoShot(new Vector3(14, 0, 0), 120, 30);
    expect(Math.max(...wide.own)).toBeLessThan(0.5);
    expect(todayStep).toBeLessThan(0.35);
  });
});

describe("the chase through a slow of the picture alone (camera.ts): it follows the sled at the feed's pace", () => {
  // The chase lens at 26 m/s, then `curve` played on the render channel (the feed too when `both`): the sled moves at the
  // feed's pace, the lens is stepped on the render's. Its distance from the rider, steady and through the curve.
  const through = (curve: readonly { at: number; scale: number }[], both: boolean): { steady: number; min: number; max: number } => {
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
      const f = both ? r : 1;
      cam.beats([], { ...IDLE_FEEL, timeRender: r, timeFeed: f });
      at.z -= (26 / 60) * f;
      cam.update({ pos: at, dir, speed: 26, steer: 0, airborne: false, boost: 0 }, (1 / 60) * r);
      d.push(Math.hypot(p.x - at.x, p.z - at.z));
    }
    const after = d.slice(120);
    return { steady: d[119], min: Math.min(...after), max: Math.max(...after) };
  };

  it("holds its distance through a ward on the picture's clock only (the dev A/B), a win's half speed and a line lit's hold", () => {
    // (On the render clock the lens fell behind a sled still at full speed: 7.2 m back from 3.3 through the ward, 5.3
    // through a win, 4.8 through a line lit's hold.)
    const hold = [{ at: 0, scale: STOMP_HOLD_SCALE }, { at: LAMPLIT_HOLD_S, scale: STOMP_HOLD_SCALE }, { at: LAMPLIT_HOLD_S + 1e-4, scale: 1 }];
    for (const curve of [WARD_CURVE, WIN_CURVE, hold]) {
      const t = through(curve, false);
      expect(t.max - t.steady).toBeLessThan(0.1);
      expect(t.steady - t.min).toBeLessThan(0.1);
    }
    // Today's ward, on both channels, is as it was.
    const today = through(WARD_CURVE, true);
    expect(today.max - today.steady).toBeLessThan(0.2);
  });
});

describe("a set piece won strikes at the rider (rewards.ts): a perfect landing's crater and burst, a flash", () => {
  const snap = { x: 1, y: 0, z: 500, vx: 0, vy: 0, vz: 26, heading: 0, grounded: true } as unknown as Snap;
  const rig = () => {
    const pulses: number[][] = [];
    const stamps: number[][] = [];
    const bursts: number[] = [];
    const noop = (): void => {};
    const particles = { perfect: (_p: Vector3, _v: Vector3, k: number) => bursts.push(k), ring: noop, sparkle: noop, line: noop, burst: noop, lamp: noop } as unknown as Particles;
    const course = { centerX: () => 0, halfWidth: () => 6, ground: () => 0 } as unknown as Course;
    const cam = { winLook: { yaw: 0, side: 0, photo: 0 }, photo: null } as unknown as Cam;
    const landing = { pulse: (x: number, z: number, _h?: number, k?: number) => pulses.push([x, z, k ?? 1]), stamp: (x: number, z: number, _h?: number, k?: number) => stamps.push([x, z, k ?? 1]) };
    const r = new Rewards({ particles, cam, course, landing });
    const won = (verb: string, events: SimEvent[] = [], reduced = false, opts: { quiet?: boolean; s?: Snap; low?: boolean } = {}): number =>
      r.frame('run', opts.s ?? snap, events, [{ type: 'moment', tick: 0, key: 'k', verb, phase: 'won', n: 1, of: 1 } as unknown as Beat], IDLE_FEEL, new Map(), 1 / 60, reduced, opts.low ?? false, opts.quiet ?? false);
    return { r, cam, pulses, stamps, bursts, won };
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
    // (The rule is world.ts's quietLanding, a swinging gates piece open: Ash Market's forge street. The Ice Cavern's gates
    // are not swinging ones, and its win presses the crater.)
    const b = rig();
    b.won('gates', [], false, { quiet: true });
    expect(b.pulses.length).toBe(0);
    expect(b.stamps.length).toBe(0);
    expect(b.bursts.length).toBe(1);
    const c = rig();
    c.won('rings', [], true);
    expect(c.pulses.length).toBe(1);
    expect(c.bursts.length).toBe(0);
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
    const course = { centerX: () => 0, halfWidth: () => 6, ground: () => 0 } as unknown as Course;
    const cam = { winLook: { yaw: 0, side: 0, photo: 0 }, photo: null } as unknown as Cam;
    const r = new Rewards({ particles, cam, course, landing: { pulse: noop, stamp: noop } });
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
  });
});
