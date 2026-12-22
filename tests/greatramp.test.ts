import { describe, expect, it } from 'vitest';
import { planShots } from '../src/game/shots';
import { SHORT_STAGE, greatLift } from '../src/game/shortrun';
import { CHUNK_LEN, Course, GREAT_RAMP, courseFor } from '../src/sim/course';
import { packInput } from '../src/sim/input';
import { planMoments } from '../src/sim/moments';
import { MOUNTAINS } from '../src/sim/mountains';
import { STARTER_POOL } from '../src/sim/charms';
import { recordFromString, recordToString, simConfigOf, type RunRecord } from '../src/sim/replay';
import { Sim, type SimConfig } from '../src/sim/sim';
import { classic, clumsy, type Pilot } from '../scripts/playtest/labpilots';

// A save's short first run helps a beginner (21 December 2026, "Implement all of the improvements you suggested"): the
// great ramp across the whole course at 295 m, and a quicker get-up (sim.ts SimConfig.starter, course.ts GREAT_RAMP).
// These pin that everybody flies it, and that nobody else's run, and no record, carries any of it.

const SEED = MOUNTAINS[0].seed;
const plain = courseFor(SEED);
const help = courseFor(SEED, true);
const ramp = help.greatRamp!;
const LIP = ramp.z + ramp.len;
const config = (over: Partial<SimConfig> = {}): SimConfig => ({ seed: SEED, chaos: { mood: 0, event: 0, seed: 1 }, sled: 0, charmPool: STARTER_POOL, firstRun: true, window: true, mech: { lines: false }, endStage: SHORT_STAGE, ...over });

describe('the great ramp on the course', () => {
  it('is on the short first run’s course and no other', () => {
    expect(plain.greatRamp).toBeNull();
    expect(plain.starter).toBe(false);
    expect(help).not.toBe(plain);
    expect(courseFor(SEED, true)).toBe(help);
    expect(courseFor(SEED)).toBe(plain);
    // Asking for one first never changes what the other is.
    expect(new Course(SEED).ground(3, 290)).toBe(plain.ground(3, 290));
  });

  it('spans the corridor from bank to bank, high enough to throw a sled', () => {
    for (let z = ramp.z; z <= LIP; z += 2) for (const side of [-1, 1]) expect(Math.abs(help.centerX(z) + side * (help.halfWidth(z) + help.edgeLimit(z)) - ramp.x)).toBeLessThan(ramp.w / 2 + 1);
    for (const x of [-18, -9, 0, 9, 18]) expect(help.ground(x, LIP - 0.05) - plain.ground(x, LIP - 0.05)).toBeGreaterThan(GREAT_RAMP.h - 2);
  });

  it('has nothing solid across its run-in or under its flight', () => {
    for (let i = Math.floor((ramp.z - 40) / CHUNK_LEN); i <= Math.floor((LIP + 200) / CHUNK_LEN); i++) {
      for (const o of help.chunk(i).obstacles) if (o.z > ramp.z - 26 && o.z < LIP + 200) expect(help.edgeExcess(o.x, o.z), `${o.x},${o.z}`).toBeGreaterThan(-3);
      expect(help.zones(i).ramps.filter((r) => !r.online && r.z > ramp.z - 40 && r.z < LIP + 200)).toEqual([]);
    }
  });

  it('leaves the rest of the mountain as it was, metre for metre', () => {
    expect(help.stages).toEqual(plain.stages);
    expect(help.stageGates).toEqual(plain.stageGates);
    expect(planMoments(help)).toEqual(planMoments(plain));
    expect(help.leaps).toEqual(plain.leaps);
    const from = Math.floor((ramp.z - 40) / CHUNK_LEN) - 1;
    const to = Math.ceil((LIP + GREAT_RAMP.clear) / CHUNK_LEN) + 1;
    for (let i = 0; i < Math.ceil(plain.finishZ / CHUNK_LEN); i++) {
      if (i > from && i < to) continue;
      expect(help.chunk(i), `chunk ${i}`).toEqual(plain.chunk(i));
      for (const x of [-12, 0, 12]) expect(help.ground(x, i * CHUNK_LEN + 7)).toBe(plain.ground(x, i * CHUNK_LEN + 7));
    }
  });

  it('has the wide shot and the slow frame, which the great cliff has on every other run', () => {
    const wide = planShots(help).filter((s) => s.kind === 'wide');
    expect(wide).toHaveLength(1);
    expect(wide[0].at).toBeCloseTo(LIP, 5);
    expect(planShots(plain).find((s) => s.kind === 'wide')!.key).toBe('bigleap');
  });
});

/** One ride to a little past the ramp's landing: its seconds of air over the lip, when it reached the lip, and the falls
 *  the landing cost. */
function ride(make: (sim: Sim) => Pilot, over: Partial<SimConfig>): { air: number; lipS: number; landFalls: number } {
  const sim = new Sim(config(over));
  const pilot = make(sim);
  let up = 0;
  let air = 0;
  let lipS = Infinity;
  let landFalls = 0;
  for (let t = 0; t < 60 * 90 && sim.s.z < LIP + 180; t++) {
    const i = pilot();
    sim.step(packInput(Math.round(i.steer * 4) + 4, i.action, false));
    pilot.after?.();
    if (sim.s.z >= LIP && lipS === Infinity) lipS = sim.tick / 60;
    up = sim.s.grounded ? 0 : up + 1;
    if (sim.s.z > LIP) air = Math.max(air, up / 60);
    for (const e of sim.events) if (e.type === 'tumble' && e.phase === 'start' && e.cause === 'landing' && sim.s.z > LIP) landFalls++;
  }
  return { air, lipS, landFalls };
}

describe('a beginner on it', () => {
  it('flies, whoever they are, inside half a minute, and a landing never floors them', () => {
    const rides = [];
    for (let seed = 0; seed < 8; seed++) {
      rides.push(ride((sim) => clumsy(sim, seed), { starter: true }));
      rides.push(ride((sim) => classic('novice', sim, seed), { starter: true }));
    }
    expect(rides.filter((r) => r.air >= 1.4).length).toBeGreaterThanOrEqual(15);
    for (const r of rides) {
      expect(r.lipS).toBeLessThan(30);
      expect(r.landFalls).toBe(0);
    }
  }, 60_000);

  it('flies with no hand on the keys at all', () => {
    const none = (): Pilot => (() => ({ steer: 0, action: false })) as Pilot;
    expect(ride(none, { starter: true }).air).toBeGreaterThan(1.4);
  });

  it('is up from a fall sooner, and pushed off harder', () => {
    const down = (starter: boolean): { s: number; v: number } => {
      const sim = new Sim(config(starter ? { starter } : {}));
      for (let t = 0; t < 60 * 9; t++) sim.step(packInput(4, false, false));
      sim.s.lantern = 0;
      sim.s.invuln = 0;
      (sim as unknown as { wipeout(cause: string): void }).wipeout('tree');
      const at = sim.tick;
      for (let t = 0; t < 600; t++) {
        sim.step(packInput(4, false, false));
        if (sim.s.tumble === 0) break;
      }
      return { s: (sim.tick - at) / 60, v: sim.s.speed };
    };
    const [slow, quick] = [down(false), down(true)];
    expect(quick.s).toBeLessThan(slow.s - 0.35);
    expect(quick.v).toBeGreaterThan(slow.v * 1.3);
  });
});

describe('what never carries it', () => {
  it('a record: written, it is the plain course’s', () => {
    const rec: RunRecord = { ...config({ starter: true }), charmGates: undefined, inputs: new Uint8Array([4, 60]), ticks: 60, score: 100, distance: 20, name: 'Ada' } as unknown as RunRecord;
    expect(simConfigOf(rec).starter).toBe(true);
    const back = recordFromString(recordToString(rec));
    expect(back.starter).toBeUndefined();
    expect(back.endStage).toBeUndefined();
    expect(new Sim(simConfigOf(back)).course).toBe(plain);
  });
});

describe('the other riders over it', () => {
  it('are lifted up the face and thrown off the lip, with no step in the air, and are down again', () => {
    expect(greatLift(ramp, ramp.z - 1, 28)).toBe(0);
    expect(greatLift(ramp, LIP, 28)).toBeCloseTo(GREAT_RAMP.h, 5);
    for (const v of [16, 24, 34]) {
      let was = 0;
      let top = 0;
      for (let z = ramp.z; z < LIP + GREAT_RAMP.clear; z += 0.25) {
        const up = greatLift(ramp, z, v);
        expect(Math.abs(up - was)).toBeLessThan(0.45);
        was = up;
        top = Math.max(top, up);
      }
      expect(top).toBeGreaterThan(GREAT_RAMP.h);
      expect(was).toBe(0);
    }
  });
});
