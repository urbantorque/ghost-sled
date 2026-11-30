import { describe, expect, it } from 'vitest';
import { courseFacts, digest } from '../scripts/r9/fivedigest';
import { POOL, mechHands, mechSpend, rollOf, seedOf } from '../scripts/r11/mechlib';
import { classic, spenderFor, trickster } from '../scripts/playtest/labpilots';
import { ChaosEvent, type ChaosRoll, Mood } from '../src/sim/chaos';
import { Course, courseFor } from '../src/sim/course';
import { InputRecorder, LogEvent, packInput } from '../src/sim/input';
import { LAMPS, MECH_TUNE, MechState, lampLines } from '../src/sim/mech';
import { gateX, machineZ, pathX, planLegends } from '../src/sim/moments';
import { MOUNTAINS, dailySeed } from '../src/sim/mountains';
import { applyLogEvent, decodeRecord, encodeRecord, replayRecord } from '../src/sim/replay';
import { GIFT_DX, GIFT_FROM_TICK, GIFT_MAX, RivalWatch, STEAL_DX, STEAL_MAX } from '../src/sim/rivals';
import { Sim, type SimEvent, TRACK_BANK, TRACK_DAMP, wallYaw } from '../src/sim/sim';

// Round 11 (DECISIONS 435, notes/r11-mech1.md): the lamplit line and the ghosts' gift, on a run opened by its record's
// bit (tests/r11open.test.ts holds the opening). Here: the lines are laid from the course alone, the same for every
// player of a Daily, from each newer mountain's own ground, and leave the course as it was; a line is taken lamp by lamp
// and lights a lantern, and only a hard knock or a boost puts it out; a run with them replays to its own hash; the gift
// is the steal widened, once a ghost.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const ROLL: ChaosRoll = { mood: Mood.None, event: ChaosEvent.None, seed: 0x5eed };
const seedOfId = (id: string): number => MOUNTAINS.find((m) => m.id === id)!.seed;
const KIT = { gateX, pathX, machineZ, track: { wallYaw, damp: TRACK_DAMP, bank: TRACK_BANK } };

/** A lab pilot's ride with its hands on the line (scripts/r11/mechlib.ts), recorded as the game records a run: its
 *  input log, and a gift token now and then as the field's rules would give one. */
function ride(id: string, pilot: 'mid' | 'expert' | 'novice', i: number, opts: { gifts?: boolean; boostAt?: (sim: Any) => boolean } = {}): { sim: Any; events: SimEvent[]; rec: InputRecorder } {
  const seed = seedOf(i);
  const sim = new Sim({ seed: seedOfId(id), chaos: rollOf(seed), sled: 0, charmPool: POOL, mech: { lines: true } }) as Any;
  const base = pilot === 'novice' ? classic('novice', sim, seed, KIT) : trickster(pilot, sim, seed, KIT);
  const hands = mechHands(base, sim, pilot, seed);
  const spend = mechSpend(spenderFor(pilot, sim, seed), sim, pilot, false);
  const rec = new InputRecorder();
  const events: SimEvent[] = [];
  let k = 0;
  while (!sim.s.crashed && !sim.finished && sim.tick < 300 * 60) {
    if (opts.gifts && ++k % 1500 === 0) {
      rec.event(LogEvent.Steal);
      applyLogEvent(sim, LogEvent.Steal);
      events.push(...sim.events);
    }
    const o = hands();
    const byte = packInput(o.steer | 0, o.action, false, opts.boostAt?.(sim) || spend());
    rec.push(byte);
    sim.step(byte);
    hands.after?.();
    events.push(...sim.events);
  }
  return { sim, events, rec };
}

describe('the lamplit lines are laid from the course alone', () => {
  it('every mountain stands lines, the five and every Daily through a gap, the newer three from their own ground', () => {
    const ground: Record<string, string> = { oldrun: 'glaze', gullhaven: 'lip', gablefall: 'roof' };
    for (const m of MOUNTAINS) {
      const lines = lampLines(courseFor(m.seed));
      expect(lines.length, m.id).toBeGreaterThanOrEqual(1);
      expect(lines.length, m.id).toBeLessThanOrEqual(3);
      for (const l of lines) {
        expect(l.lamps.length, m.id).toBe(LAMPS);
        if (ground[m.id]) expect(l.ground, m.id).toBe(ground[m.id]);
        else expect(['gap', 'edge'], m.id).toContain(l.ground);
        for (let k = 1; k < LAMPS; k++) expect(l.lamps[k].z, m.id).toBeGreaterThan(l.lamps[k - 1].z);
      }
      // (Once a stage at most.)
      expect(new Set(lines.map((l) => l.stage)).size, m.id).toBe(lines.length);
    }
    // The five thread a gap on most of their stages.
    const five = MOUNTAINS.slice(0, 5).flatMap((m) => lampLines(courseFor(m.seed)));
    expect(five.filter((l) => l.ground === 'gap').length).toBeGreaterThanOrEqual(12);
  });

  it('a Daily hangs the same lines for every player: from its seed alone, whatever the roll, the course fresh or shared', () => {
    for (const key of ['2026-12-01', '2027-02-14', '2027-06-30']) {
      const seed = dailySeed(key);
      const a = JSON.stringify(lampLines(new Course(seed)));
      expect(JSON.stringify(lampLines(courseFor(seed))), key).toBe(a);
      // (A run's roll moves a line only by its legend, below: a Daily's lines are the course's.)
      expect(JSON.stringify(new MechState(new Course(seed), { lines: true }, null).lines), key).toBe(a);
    }
  });

  it('laying them leaves the course as it was', () => {
    for (const id of ['sakura', 'oldrun', 'gullhaven', 'gablefall']) {
      const seed = seedOfId(id);
      const before = digest(courseFacts(seed));
      lampLines(new Course(seed));
      expect(digest(courseFacts(seed)), id).toBe(before);
    }
  }, 60_000);

  it('a run whose legend rides over a line drops that line, and a run before its sixth stands none', () => {
    for (const m of MOUNTAINS) {
      const c = courseFor(m.seed);
      const all = lampLines(c);
      expect(new MechState(c, { lines: false }, null).lines, m.id).toEqual([]);
      for (const lg of planLegends(c)) {
        if (!lg) continue;
        const kept = new MechState(c, { lines: true }, lg).lines;
        for (const l of all) {
          const over = l.lamps[LAMPS - 1].z + 10 >= lg.z0 && l.lamps[0].z - 70 <= lg.z1;
          expect(kept.includes(l), `${m.id} ${lg.key} line ${l.index}`).toBe(!over || lg.kind === 'sky');
        }
      }
    }
  });
});

describe('a line is ridden lamp by lamp', () => {
  it('the mid pilot lights lines on the five and on the newer three: five lamps in order, then a whole lantern', () => {
    for (const id of ['pinecrest', 'ember', 'oldrun', 'gullhaven']) {
      let lit = 0;
      for (let i = 0; i < 3 && !lit; i++) {
        const { events } = ride(id, 'mid', i);
        const mine = events.filter((e): e is Extract<SimEvent, { type: 'mech' }> => e.type === 'mech');
        for (let j = 0; j < mine.length; j++) {
          if (mine[j].what !== 'lineLit') continue;
          lit++;
          expect(mine.slice(j - LAMPS, j).map((e) => `${e.what} ${e.n}`), id).toEqual([1, 2, 3, 4, 5].map((n) => `lamp ${n}`));
          expect(mine[j].gain, id).toBeGreaterThan(0);
          expect(mine[j].gain, id).toBeLessThanOrEqual(MECH_TUNE.lineUnits);
        }
      }
      expect(lit, id).toBeGreaterThan(0);
    }
  }, 120_000);

  it('a boost on the way puts the line out, named; a line passed by is said with nothing taken', () => {
    // (A lantern lit at the second lamp, and E pressed there.)
    const { events } = ride('pinecrest', 'mid', 0, {
      boostAt: (sim) => {
        if (sim.mx.lampAt === 2) sim.s.lantern = 300;
        return sim.mx.lampAt === 2;
      },
    });
    const outs = events.filter((e): e is Extract<SimEvent, { type: 'mech' }> => e.type === 'mech' && e.what === 'lineOut');
    expect(outs.some((e) => e.why === 'boost' && e.n === 2)).toBe(true);
    expect(events.some((e) => e.type === 'mech' && e.what === 'lineLit')).toBe(false);
  }, 60_000);

  it('a run with the lines and gifts replays to its own hash, and its record says so', () => {
    const { sim, rec } = ride('sakura', 'mid', 1, { gifts: true });
    expect(sim.mx.stats.lamps).toBeGreaterThan(0);
    expect(sim.mx.gifts).toBeGreaterThan(0);
    const bytes = encodeRecord({ seed: seedOfId('sakura'), chaos: rollOf(seedOf(1)), sled: 0, charmPool: POOL, mech: { lines: true }, inputs: rec.encode(), ticks: rec.tickCount, score: sim.score, distance: sim.distance, name: 'Lab' });
    const back = decodeRecord(bytes);
    expect(back.mech).toEqual({ lines: true });
    const again = replayRecord(back) as Any;
    expect(again.hash()).toBe(sim.hash());
    expect(again.score).toBe(sim.score);
    expect(again.mx.stats).toEqual(sim.mx.stats);
  }, 60_000);
});

describe('the ghosts’ gift is the steal, widened', () => {
  const ghost = { x: 0, y: 0, z: 100, riding: true, clean: true, finished: false };
  const me = (x: number, z: number, clean = true) => ({ x, y: 0, z, riding: true, clean, finished: false });

  it('a ghost passed within 1.5 m gives once; round 10’s watch keeps its 0.6 m', () => {
    const w = new RivalWatch(1, () => false, () => true, 4500, true);
    expect(w.canGive(0)).toBe(true);
    const T = GIFT_FROM_TICK;
    expect(w.step(T, me(1.2, 99), [ghost])).toEqual([]);
    expect(w.step(T + 1, me(1.2, 101), [ghost])).toEqual([{ type: 'gift', rival: 0 }]);
    expect(w.canGive(0)).toBe(false);
    w.step(T + 2, me(1.2, 99), [ghost]);
    expect(w.step(T + 3, me(1.2, 101), [ghost])).toEqual([]);
    const old = new RivalWatch(1, () => false, () => true, 4500);
    old.step(0, me(1.2, 99), [ghost]);
    expect(old.step(1, me(1.2, 101), [ghost])).toEqual([]);
    expect(old.canGive(0)).toBe(false);
    expect(GIFT_DX).toBeGreaterThan(STEAL_DX);
  });

  it('never to a rider not clean, never in the start’s jostle, and at most GIFT_MAX a run', () => {
    const T = GIFT_FROM_TICK;
    const u = new RivalWatch(1, () => false, () => true, 4500, true);
    u.step(T, me(0.5, 99, false), [ghost]);
    expect(u.step(T + 1, me(0.5, 101, false), [ghost])).toEqual([]);
    const early = new RivalWatch(1, () => false, () => true, 4500, true);
    early.step(10, me(0.5, 99), [ghost]);
    expect(early.step(11, me(0.5, 101), [ghost])).toEqual([]);
    const n = GIFT_MAX + 3;
    const many = new RivalWatch(n, () => false, () => true, 4500, true);
    const field = Array.from({ length: n }, () => ghost);
    many.step(T, me(0, 99), field);
    expect(many.step(T + 1, me(0, 101), field).length).toBe(GIFT_MAX);
    expect(GIFT_MAX).toBeGreaterThan(STEAL_MAX);
  });

  it('its token is the steal’s: on a run with the new rules it lights a gift’s worth and says so', () => {
    const a = new Sim({ seed: seedOfId('ember'), chaos: ROLL, sled: 0 });
    const b = new Sim({ seed: seedOfId('ember'), chaos: ROLL, sled: 0, mech: { lines: false } });
    for (let t = 0; t < 300; t++) {
      a.step(packInput(4, false, false));
      b.step(packInput(4, false, false));
    }
    applyLogEvent(a, LogEvent.Steal);
    expect(a.events.some((e) => e.type === 'rival' && e.kind === 'steal')).toBe(true);
    applyLogEvent(b, LogEvent.Steal);
    const g = b.events.find((e) => e.type === 'mech');
    expect(g).toEqual({ type: 'mech', what: 'gift', n: 1, gain: MECH_TUNE.giftUnits });
    expect(b.events.some((e) => e.type === 'style' && e.kind === 'gift')).toBe(true);
    expect(b.stats.steals).toBe(0);
  });
});
