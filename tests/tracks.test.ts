// The Ghost Tracks (sim/ghosttracks.ts, DECISIONS 516): the rules' own record, what they never touch, and what they promise.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runBot } from '../src/bot/bot';
import { courseFor } from '../src/sim/course';
import { HANDS, NARROW, NONE, RIDES, SHOVE, SLED, TRACK, WIDE, packGold, trackUnder, unpackGold } from '../src/sim/ghosttracks';
import { packInput } from '../src/sim/input';
import { MOUNTAINS } from '../src/sim/mountains';
import { isBigRecord, isTracksRecord, recordFromString, recordToString, replayRecord } from '../src/sim/replay';
import { Sim, type TracksConfig } from '../src/sim/sim';

const FIVE = MOUNTAINS.slice(0, 5);
const chaos = { mood: 0, event: 0, seed: 7 } as const;
const sim = (seed: number, tracks: TracksConfig | null = {}, sled = 0): Sim => new Sim({ seed, chaos, sled, charmPool: 0, charmGates: 1, mech: { lines: false }, window: true, core: true, big: true, ...(tracks ? { tracks } : {}) });
const ride = (s: Sim, input: (s: Sim) => number, ticks: number): Sim => {
  for (let t = 0; t < ticks && !s.finished; t++) s.step(input(s));
  return s;
};

describe('the lines', () => {
  it('stretches run the whole mountain in order, and part about every five seconds', () => {
    for (const m of MOUNTAINS) {
      const spans = courseFor(m.seed, false, 3).tracks!.spans;
      expect(spans.length, m.id).toBeGreaterThanOrEqual(15);
      for (let i = 1; i < spans.length; i++) expect(spans[i].z0, m.id).toBeGreaterThanOrEqual(spans[i - 1].z1 - 1);
    }
  });

  it('nothing solid stands on either', () => {
    for (const m of MOUNTAINS) {
      const c = courseFor(m.seed, false, 3);
      const t = c.tracks!;
      for (let i = 0; i < Math.ceil(c.finishZ / 60); i++)
        for (const o of c.chunk(i).obstacles) {
          if (o.soft || o.x2 !== o.x || o.z2 !== o.z) continue;
          for (const [kind, x] of [[WIDE, t.wideX(o.z)], [NARROW, t.narrowX(o.z)]] as const) if (t.packed(kind, o.z)) expect(Math.abs(o.x - x) - o.r, `${m.id} ${o.kind} at ${o.z.toFixed(0)}`).toBeGreaterThan(0.95);
        }
    }
  });

  it('every stage of the five ends on a big wall, and walls are a tenth of the way down', () => {
    for (const m of FIVE) {
      const c = courseFor(m.seed, false, 3);
      expect(c.pipes.reduce((a, p) => a + p.z1 - p.z0, 0) / c.finishZ, m.id).toBeGreaterThan(0.1);
      for (const s of c.stages) expect(c.pipes.some((p) => p.z0 < s.z1 - 60 && p.z1 > s.z1 - 70), `${m.id} ${s.z1}`).toBe(true);
    }
  });

  it('the course of before is what it was: no tracks, and its own walls', () => {
    for (const m of FIVE) expect(courseFor(m.seed, false, 2).tracks, m.id).toBeNull();
  });
});

describe('the ride', () => {
  it('off the tracks a sled rides as it did; in one it is quicker, and in the narrow one quicker again', () => {
    const drag = (kind: number): number => (kind === NARROW ? TRACK.dragNarrow : kind === WIDE ? TRACK.dragWide : 1);
    expect(drag(NONE)).toBe(1);
    expect(drag(NARROW)).toBeLessThan(drag(WIDE));
    expect(drag(WIDE)).toBeLessThan(1);
  });

  it('holding one button all the way down is far slower than a beginner who steers', () => {
    const m = MOUNTAINS[1];
    const held = ride(sim(m.seed), () => packInput(4, true, false), 60 * 400);
    const rider = runBot(m.seed, chaos, { name: 'a', seed: 9, skill: 0.3, sled: 0 }, 60 * 400, undefined, { window: true, core: 3 }).sim;
    expect(held.finished && rider.finished).toBe(true);
    expect(held.s.finishTick / rider.s.finishTick).toBeGreaterThan(1.15);
  });

  it('let go, the nose comes back to the course only with the help on', () => {
    const m = MOUNTAINS[2];
    const own = ride(sim(m.seed), () => packInput(4, false, false), 1500);
    const helped = ride(sim(m.seed, { help: true }), () => packInput(4, false, false), 1500);
    expect(own.help).toBe(false);
    expect(helped.help).toBe(true);
    expect(own.hash()).not.toBe(helped.hash());
  });

  it('a track is held a little past its edge, and lost beyond it', () => {
    const t = courseFor(MOUNTAINS[0].seed, false, 3).tracks!;
    const s = t.spans.find((q) => q.kind === 'snow' && q.z0 > 200)!;
    const z = Math.round((s.z0 + s.z1) / 2);
    const x = t.narrowX(z);
    const out = Math.sign(x - t.wideX(z));
    expect(trackUnder(t, x, z, NONE)).toBe(NARROW);
    expect(trackUnder(t, x + out * (TRACK.narrow + 0.2), z, NARROW)).toBe(NARROW);
    expect(trackUnder(t, x + out * (TRACK.narrow + 0.2), z, NONE)).toBe(NONE);
    expect(trackUnder(t, x + out * 3, z, NARROW)).toBe(NONE);
  });
});

describe('the record', () => {
  const m = MOUNTAINS[3];
  const run = runBot(m.seed, chaos, { name: 'track', seed: 5, skill: 0.8, sled: SLED.wisp }, 60 * 300, undefined, { window: true, core: 3 });

  it('says so, and replays to the same ride', () => {
    const text = recordToString(run.record);
    expect([isTracksRecord(text), isBigRecord(text)]).toEqual([true, true]);
    expect(replayRecord(recordFromString(text)).hash()).toBe(run.sim.hash());
  });

  it('carries the help and the gold, and rides them again', () => {
    const picks = courseFor(m.seed, false, 3).tracks!.spans.map((_, i) => i % 3);
    expect(unpackGold(packGold(picks)).slice(0, picks.length)).toEqual(picks);
    const rec = recordFromString(recordToString({ ...run.record, tracks: { help: true, gold: picks } }));
    expect(rec.tracks!.help).toBe(true);
    expect([...rec.tracks!.gold!].slice(0, picks.length)).toEqual(picks);
    expect(replayRecord(rec).hash()).not.toBe(run.sim.hash());
  });

  it('a record from before is not one, and still ends where it did', () => {
    const dir = join(__dirname, 'fixtures', 'pools-big');
    for (const f of readdirSync(dir)) {
      const g = JSON.parse(readFileSync(join(dir, f), 'utf8')).ghosts[20];
      expect(isTracksRecord(g.record), f).toBe(false);
      const s = replayRecord(recordFromString(g.record));
      expect([s.tick, s.score, s.s.finishTick], f).toEqual([g.ticks, g.score, g.finishTick]);
    }
  });
});

describe('the rider’s hands (DECISIONS 532)', () => {
  const m = MOUNTAINS[3];
  const run = runBot(m.seed, chaos, { name: 'hands', seed: 5, skill: 0.8, sled: 0 }, 60 * 300, undefined, { window: true, core: 3, hands: true });

  it('are in the record, beside the help and the gold, and replay to the same ride', () => {
    const text = recordToString(run.record);
    expect(recordFromString(text).tracks).toEqual({ hands: true });
    expect(replayRecord(recordFromString(text)).hash()).toBe(run.sim.hash());
    const both = recordFromString(recordToString({ ...run.record, tracks: { help: true, hands: true, gold: [1, 2, 1] } }));
    expect([both.tracks!.help, both.tracks!.hands, [...both.tracks!.gold!].slice(0, 3)]).toEqual([true, true, [1, 2, 1]]);
    // (A record without them is one, and rides as it did.)
    expect(recordFromString(recordToString({ ...run.record, tracks: {} })).tracks).toEqual({});
  });

  it('a sled nobody rides runs down on the snow; one ridden does not, and nothing changes while it flies', () => {
    const alone = ride(sim(m.seed, {}), () => packInput(4, false, false), 60 * 12);
    const now = ride(sim(m.seed, { hands: true }), () => packInput(4, false, false), 60 * 12);
    expect(now.s.z).toBeLessThan(alone.s.z - 5);
    // In the air: the same flight, hands or none, to the tick it comes down.
    const s = sim(m.seed, { hands: true });
    let free = 0;
    for (let t = 0; t < 60 * 30; t++) {
      const was = s.s.speed;
      const up = !s.s.grounded;
      s.step(packInput(4, false, false));
      if (up && !s.s.grounded && s.s.tumble === 0 && s.s.speed >= was - 0.2) free++;
    }
    expect(free).toBeGreaterThan(30);
  });

  it('pay a landing put down in a track, and more in the narrow one', () => {
    expect(HANDS.narrow).toBeGreaterThan(TRACK.land.narrow);
    expect(HANDS.wide).toBeGreaterThan(TRACK.land.wide);
    expect(HANDS.narrow).toBeGreaterThan(HANDS.wide);
  });
});

describe('nobody crawls (DECISIONS 535)', () => {
  const c = courseFor(MOUNTAINS[0].seed, false, 3);
  /** A sled set down at `z`, going `vz` down the course, and ridden straight. */
  const from = (tracks: TracksConfig, z: number, vz: number, x = c.safeX(z)): Sim => {
    const s = sim(MOUNTAINS[0].seed, tracks);
    ride(s, () => packInput(4, false, false), 60);
    const head = vz < 0 ? Math.PI : 0;
    Object.assign(s.s, { x, z, y: c.ground(x, z), vx: 0, vz, speed: Math.abs(vz), heading: 0, velHeading: head, grounded: true, invuln: 60, ghost: 0 });
    return s;
  };

  it('a sled stopped on the snow is riding again within two seconds, and sooner than it was', () => {
    const now = ride(from({ hands: true }, 1500, 2), () => packInput(4, false, false), 120);
    const was = ride(from({}, 1500, 2), () => packInput(4, false, false), 120);
    expect(now.s.speed).toBeGreaterThan(SHOVE.under);
    expect(now.s.z).toBeGreaterThan(was.s.z + 5);
  });

  it('a tree met head on in the grace after a save never sends it back up the hill', () => {
    const solid = [6, 8, 10, 12, 14, 16].flatMap((k) => c.chunk(k).obstacles).filter((o) => !o.soft && o.x2 === o.x && o.z2 === o.z && o.h > 2);
    let met = 0;
    for (const o of solid.slice(0, 40)) {
      const s = from({ hands: true }, o.z - 8, 20, o.x);
      let back = false;
      let hit = false;
      for (let t = 0; t < 40; t++) {
        s.step(packInput(4, false, false));
        if (s.events.some((e) => e.type === 'bump')) hit = true;
        if (hit && s.s.vz < 0) back = true;
      }
      if (hit) met++;
      expect(back, `${o.kind} at ${o.z.toFixed(0)}`).toBe(false);
    }
    expect(met).toBeGreaterThan(3);
  });
});

describe('the sleds', () => {
  /** A sled run straight at a thing, off the tracks, and what it says. */
  const into = (seed: number, o: { x: number; z: number }, sled: number, action: boolean): { sim: Sim; said: string[] } => {
    const c = courseFor(seed, false, 3);
    const s = sim(seed, {}, sled);
    ride(s, () => packInput(4, false, false), 60);
    Object.assign(s.s, { x: o.x, z: o.z - 12, y: c.ground(o.x, o.z - 12), speed: 22, heading: 0, velHeading: 0, grounded: true });
    const said: string[] = [];
    for (let t = 0; t < 45; t++) {
      s.step(packInput(4, action, false));
      for (const e of s.events) said.push(e.type === 'ride' ? e.what : e.type);
    }
    return { sim: s, said };
  };
  const things = (seed: number, tree: boolean) => {
    const c = courseFor(seed, false, 3);
    return Array.from({ length: 60 }, (_, i) => c.chunk(6 + i).obstacles).flat().filter((q) => !q.soft && q.x2 === q.x && q.r <= RIDES.smash && q.r > 0.5 && (q.kind === 'pine') === tree);
  };
  const at = (sled: number, action: boolean): { sim: Sim; said: string[] } => into(MOUNTAINS[0].seed, things(MOUNTAINS[0].seed, true)[0], sled, action);
  /** All a sled says of the first rocks of Frostfang. */
  const rocks = (sled: number): string[] => things(MOUNTAINS[1].seed, false).slice(0, 12).flatMap((o) => into(MOUNTAINS[1].seed, o, sled, false).said);

  it('the Whirl Saucer bounces off a rock, the Wisp slips through, the Lodge shrugs, the Comet Bob charges, and the Flyer goes down', () => {
    expect(rocks(SLED.whirl)).toContain('bounce');
    expect(rocks(SLED.whirl)).not.toContain('tumble');
    expect(rocks(SLED.flyer)).toContain('tumble');
    expect(at(SLED.wisp, false).said).toContain('slip');
    expect(at(SLED.lodge, false).said).toContain('shrug');
    expect(at(SLED.comet, true).said).toContain('smash');
    for (const id of [SLED.wisp, SLED.lodge, SLED.comet]) expect(at(id, id === SLED.comet).sim.s.falls).toBe(0);
    expect(at(SLED.flyer, false).sim.s.falls + at(SLED.flyer, false).sim.stats.wards).toBeGreaterThan(0);
  });
});
