import { describe, expect, it } from 'vitest';
import { CATCH, CAUGHT, FIRED, POWER, WAVE, fieldPowers } from '../src/sim/core';
import { InputRecorder, LogEvent, packInput } from '../src/sim/input';
import { MOUNTAINS } from '../src/sim/mountains';
import { applyLogEvent, recordFromString, recordToString, replayRecord } from '../src/sim/replay';
import { type RiderPoint, RivalWatch, catchToken } from '../src/sim/rivals';
import { Sim } from '../src/sim/sim';

// Power-ups caught from ghosts (22 December 2026, DECISIONS 508; sim/core.ts CAUGHT, rivals.ts RivalWatch, sim.ts
// catchPower): ride in a carrier's trail and it is yours; a boost fires it; no arch stands.

const rules = { mech: { lines: false }, window: true, core: true } as const;
const config = (big = true) => ({ seed: MOUNTAINS[1].seed, chaos: { mood: 0, event: 0, seed: 7 }, sled: 0, charmPool: 0, ...rules, ...(big ? { big: true as const } : {}) });
const at = (z: number, x = 0): RiderPoint => ({ x, y: 0, z, riding: true, clean: true, finished: false, hands: true });
const ride = (sim: Sim, n: number, spirit = false): void => {
  for (let i = 0; i < n; i++) sim.step(packInput(4, false, false, spirit));
};
const lit = (sim: Sim): Sim => {
  sim.s.lantern = 200;
  return sim;
};

describe('what the field carries', () => {
  it('is dealt the same from the same seed: three carry one each, every power once', () => {
    for (let seed = 0; seed < 40; seed++) {
      const p = fieldPowers(5, seed);
      expect(p).toEqual(fieldPowers(5, seed));
      for (const id of CAUGHT) expect(p).toContain(id);
      expect(p.filter((v) => v >= 0).length).toBeGreaterThanOrEqual(3);
    }
    expect(fieldPowers(2, 3).every((v) => v >= 0)).toBe(true);
    expect(new Set(fieldPowers(5, 3, POWER.wave).filter((v) => v >= 0))).toEqual(new Set([POWER.wave]));
  });
});

describe('the catch', () => {
  const watch = (powers: number[]) => new RivalWatch(powers.length, () => false, () => false, 5000, false, { of: (i) => powers[i], take: (i) => void (powers[i] = -1) });

  it('takes a moment in the trail, once', () => {
    const powers = [POWER.wings];
    const w = watch(powers);
    const got: number[] = [];
    for (let t = 0; t < 200; t++) for (const e of w.step(t, at(1000 + t), [at(1006 + t)])) if (e.type === 'catch') got.push(t);
    expect(got).toHaveLength(1);
    expect(got[0]).toBeGreaterThanOrEqual(CATCH.ticks - 1);
    expect(got[0]).toBeLessThan(CATCH.ticks + 3);
    expect(powers[0]).toBe(-1);
  });

  it('runs back out of the trail, and none is taken beside, ahead of, or far behind a ghost, or with one held', () => {
    const w = watch([POWER.wave]);
    for (let t = 0; t < 30; t++) w.step(t, at(1000), [at(1006)]);
    const k = w.tuck.k;
    expect(k).toBeGreaterThan(0.4);
    for (let t = 30; t < 40; t++) w.step(t, at(1000), [at(1006, 6)]);
    expect(w.tuck.k).toBeLessThan(k);
    for (const them of [at(1000, 2.5), at(996), at(1030)]) {
      const v = watch([POWER.wave]);
      for (let t = 0; t < 200; t++) expect(v.step(t, at(1000), [them])).toEqual([]);
    }
    const full = watch([POWER.wave]);
    for (let t = 0; t < 200; t++) expect(full.step(t, { ...at(1000), hands: false }, [at(1006)])).toEqual([]);
  });

  it('is never made in the start, where the whole pack is in front of you', () => {
    const w = watch([POWER.wings]);
    for (let t = 0; t < 200; t++) expect(w.step(t, at(CATCH.from - 1), [at(CATCH.from + 4)])).toEqual([]);
  });
});

describe('held, and fired', () => {
  it('waits in the lantern with some light, and one is held at a time', () => {
    const sim = new Sim(config());
    ride(sim, 60);
    const before = sim.s.lantern;
    sim.catchPower(POWER.wave);
    expect(sim.held).toBe(POWER.wave);
    expect(sim.s.lantern).toBeGreaterThan(before);
    sim.catchPower(POWER.wall);
    expect(sim.held).toBe(POWER.wave);
    expect(sim.wave).toBe(0);
  });

  it('needs a lit cell: the boost that fires it is the save it spends', () => {
    const sim = new Sim(config());
    ride(sim, 60);
    sim.catchPower(POWER.wave);
    sim.s.lantern = 60;
    ride(sim, 2, true);
    expect(sim.held).toBe(POWER.wave);
    ride(sim, 2);
    sim.s.lantern = 150;
    ride(sim, 2, true);
    expect(sim.held).toBe(-1);
    expect(sim.s.lantern).toBeLessThan(100);
    expect(sim.firing?.id).toBe(POWER.wave);
    expect(sim.wave).toBeGreaterThan(WAVE.ticks - 4);
  });

  it('the wings lift at once and fold when their time is up; the wall runners wait for a wall', () => {
    const sim = lit(new Sim(config()));
    ride(sim, 120);
    lit(sim).catchPower(POWER.wings);
    ride(sim, 2, true);
    expect(sim.power(POWER.wings)).toBe(true);
    expect(sim.s.grounded).toBe(false);
    ride(sim, FIRED.wings + 400);
    expect(sim.power(POWER.wings)).toBe(false);
    const b = lit(new Sim(config()));
    ride(b, 120);
    lit(b).catchPower(POWER.wall);
    ride(b, 2, true);
    expect(b.power(POWER.wall)).toBe(true);
    expect(b.firing?.id).toBe(POWER.wall);
  });

  it('is nothing on any rules before it, whose arches stand', () => {
    const old = new Sim(config(false));
    old.catchPower(POWER.wave);
    expect(old.held).toBe(-1);
    expect(old.charmGates.length).toBeGreaterThan(0);
    expect(new Sim(config()).charmGates).toHaveLength(0);
  });

  it('goes in the log, and the record replays to the same end', () => {
    const live = new Sim(config());
    const rec = new InputRecorder();
    for (let t = 0; t < 1500 && !live.s.crashed; t++) {
      const token = t === 200 ? catchToken(POWER.wave) : t === 700 ? catchToken(POWER.wings) : null;
      if (token) {
        rec.event(token);
        applyLogEvent(live, token);
      }
      if (t === 260 || t === 760) {
        for (let k = 0; k < 2; k++) {
          rec.event(LogEvent.Showdown);
          applyLogEvent(live, LogEvent.Showdown);
        }
      }
      const b = packInput(live.course.safeX(live.s.z + 20) > live.s.x ? 5 : 3, t % 90 < 40, false, (t > 300 && t < 304) || (t > 800 && t < 804));
      rec.push(b);
      live.step(b);
    }
    expect(live.stats.dashes).toBe(2);
    const { seed, chaos, sled } = config();
    const text = recordToString({ seed, chaos, sled, charmPool: 0, ...rules, big: true, inputs: rec.encode(), ticks: rec.tickCount, score: live.score, distance: live.distance, name: 'x' });
    expect(replayRecord(recordFromString(text)).hash()).toBe(live.hash());
  });
});
