import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import { STARTER_POOL } from '../src/sim/charms';
import { WINDOW_FEEL } from '../src/sim/feel';
import { InputRecorder } from '../src/sim/input';
import { MOUNTAINS } from '../src/sim/mountains';
import { type RunRecord, encodeRecord, isWindowRecord, recordFromString, recordToString, replayRecord, simConfigOf, toBase64Url } from '../src/sim/replay';
import { Sim, type SimConfig } from '../src/sim/sim';

// Round 12, the sim's window (DECISIONS 454, notes/r12-f2.md): one SimConfig field, `window`, carried by the record's bit
// 30 inside format 4 (with bit 28: a window run rides round 11's rules too). With it absent not one statement of a run
// changes: tests/five.test.ts, r11open, r11mech, r12feel, determinism and encoding hold with their cases unchanged. Here:
// the export r1 reads, the config a record rides on, and a window record replaying to its own hash.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

// (Round 12, p1: F3 made the bundled pools again on the window, so the records without bit 30 this file reads are round
// 11's pools as they were bundled until then, kept byte for byte in tests/fixtures/pools-r11. r12f3 holds the bundled
// ones to bit 30.)
const poolOf = (id: string): { record: string }[] => (JSON.parse(readFileSync(join(process.cwd(), 'tests', 'fixtures', 'pools-r11', `${id}.json`), 'utf8')) as { ghosts: { record: string }[] }).ghosts;
const roll = (k: number) => ({ mood: Mood.None, event: ChaosEvent.None, seed: (0x1234 + k * 2654435761) >>> 0 });

/** The bot's ride, recorded as the game records a run, with its hash. */
function windowRun(cfg: SimConfig, skill: number, k: number, ticks = 60 * 70): { rec: RunRecord; hash: number; sim: Any } {
  const sim = new Sim(cfg) as Any;
  const bot = new Bot(sim, { skill, seed: (cfg.seed ^ Math.round(skill * 1000) ^ (k * 7919)) >>> 0, sled: cfg.sled, name: 'Lab', charmPool: cfg.charmPool ?? STARTER_POOL } as Any) as Any;
  const r = new InputRecorder();
  while (sim.tick < ticks && !sim.s.crashed && !sim.finished) {
    const b = bot.input();
    r.push(b);
    sim.step(b);
    bot.observe();
  }
  const rec: RunRecord = {
    seed: cfg.seed,
    chaos: cfg.chaos,
    sled: cfg.sled,
    charmPool: cfg.charmPool ?? STARTER_POOL,
    ...(cfg.firstRun ? { firstRun: true } : {}),
    ...(cfg.mech ? { mech: cfg.mech } : {}),
    ...(cfg.window ? { window: true } : {}),
    inputs: r.encode(),
    ticks: r.tickCount,
    score: sim.score,
    distance: sim.distance,
    name: 'Lab',
  };
  return { rec, hash: sim.hash(), sim };
}

describe('isWindowRecord: the export r1 reads a best by', () => {
  it('is false for an empty record, garbage, a round 10 record and a round 11 one', () => {
    expect(isWindowRecord('')).toBe(false);
    expect(isWindowRecord('hello')).toBe(false);
    expect(isWindowRecord('R1M')).toBe(false);
    for (const m of MOUNTAINS) expect(isWindowRecord(poolOf(m.id)[0].record), m.id).toBe(false);
    const r11 = windowRun({ seed: MOUNTAINS[0].seed, chaos: roll(1), sled: 0, mech: { lines: true } }, 0.5, 1, 600).rec;
    expect(isWindowRecord(recordToString(r11))).toBe(false);
  });

  it('is true for a record ridden in the window, and its string form says so after a round trip', () => {
    const w = windowRun({ seed: MOUNTAINS[0].seed, chaos: roll(2), sled: 0, mech: { lines: false }, window: true }, 0.5, 2, 600).rec;
    const s = recordToString(w);
    expect(isWindowRecord(s)).toBe(true);
    expect(recordFromString(s).window).toBe(true);
    // (A record cut short is unreadable, so the old rules'.)
    expect(isWindowRecord(s.slice(0, 20))).toBe(false);
  });

  it('agrees with recordFromString on window, old-rules, empty, garbage, cut and altered records, from the header alone', () => {
    const slow = (r: string): boolean => {
      try {
        return recordFromString(r).window === true;
      } catch {
        return false;
      }
    };
    const w = windowRun({ seed: MOUNTAINS[0].seed, chaos: roll(3), sled: 0, mech: { lines: true }, window: true }, 0.5, 3, 600).rec;
    const r11 = windowRun({ seed: MOUNTAINS[1].seed, chaos: roll(4), sled: 0, mech: { lines: false } }, 0.5, 4, 600).rec;
    const bases: RunRecord[] = [
      w,
      { ...w, name: 'A Much Longer Name', firstRun: true },
      { ...w, carry: { lantern: 120, getUps: 2, charms: [3, 17] } },
      r11,
      { ...r11, carry: { lantern: 300, getUps: 3, charms: [] } },
      recordFromString(poolOf('gullhaven')[0].record),
    ];
    const cases: string[] = ['', 'hello', 'R1M', '====', 'R1M=x', '!!!!', 'R1M ', 'A'.repeat(40), '_'.repeat(400)];
    for (const rec of bases) {
      const str = recordToString(rec);
      cases.push(str, `${str}=`, `${str}==`, str.replace(/-/g, '+').replace(/_/g, '/'));
      // Cut short at every length through the header, the name, the word and a carry, and a few past them.
      for (let n = 0; n <= Math.min(str.length, 80); n++) cases.push(str.slice(0, n));
      for (const n of [100, 200, 400]) if (n < str.length) cases.push(str.slice(0, n));
      // A bad letter in the log, far past anything this reads: recordFromString throws, so this must say false too.
      cases.push(`${str.slice(0, 120)}*${str.slice(121)}`);
      // Every byte through the word and a carry set to values on each side of decodeRecord's ranges.
      const bytes = encodeRecord(rec);
      for (let i = 0; i < Math.min(bytes.length, 50); i++)
        for (const v of [0, 1, 2, 3, 4, 5, 6, 7, 15, 16, 23, 24, 0x10, 0x40, 0x50, 0x80, 0xc0, 255, bytes[i] ^ 0x40, bytes[i] ^ 0x80]) {
          const b = bytes.slice();
          b[i] = v;
          cases.push(toBase64Url(b));
        }
    }
    let windows = 0;
    for (const c of cases) {
      const want = slow(c);
      expect(isWindowRecord(c), c.slice(0, 48)).toBe(want);
      if (want) windows++;
    }
    expect(windows).toBeGreaterThan(100);
    expect(cases.length - windows).toBeGreaterThan(1000);
  });

  it("reads a carry's last byte behind the longest name, holds a carry's lantern to 300, and is false for a non-string (the recheck's n25 and n27)", () => {
    const slow = (r: string): boolean => {
      try {
        return recordFromString(r).window === true;
      } catch {
        return false;
      }
    };
    const w = windowRun({ seed: MOUNTAINS[0].seed, chaos: roll(3), sled: 0, mech: { lines: true }, window: true }, 0.5, 3, 600).rec;
    const bytes = encodeRecord({ ...w, carry: { lantern: 120, getUps: 2, charms: [3, 17] } });
    // A 255-letter name puts the carry's third charm at byte 292, the last of the 293 the header read decodes.
    const n = bytes[27];
    const long = new Uint8Array(bytes.length - n + 255);
    long.set(bytes.subarray(0, 27));
    long[27] = 255;
    long.fill(65, 28, 28 + 255);
    long.set(bytes.subarray(28 + n), 28 + 255);
    expect(long[292]).toBe(255);
    for (const [v, want] of [[255, true], [23, true], [24, false]] as const) {
      const b = long.slice();
      b[292] = v;
      const s = toBase64Url(b);
      expect(slow(s), `third charm ${v}`).toBe(want);
      expect(isWindowRecord(s), `third charm ${v}`).toBe(want);
    }
    // A carry's lantern is 300 at most: 300 reads, 301 does not.
    const c = 28 + n + 4;
    for (const [l, want] of [[300, true], [301, false]] as const) {
      const b = bytes.slice();
      b[c] = l & 255;
      b[c + 1] = l >> 8;
      const s = toBase64Url(b);
      expect(slow(s), `lantern ${l}`).toBe(want);
      expect(isWindowRecord(s), `lantern ${l}`).toBe(want);
    }
    // (A BestRun's record is typed a string and loadBest keeps only strings; anything else is the old rules'.)
    for (const x of [123, ['AAAA'], {}, true]) expect(isWindowRecord(x as unknown as string)).toBe(false);
  });
});

describe('the config a record rides on', () => {
  it('carries the window only beside round 11 rules, as the record does', () => {
    const base = { seed: 1, chaos: roll(0), sled: 0 };
    expect(simConfigOf({ ...base, mech: { lines: true }, window: true }).window).toBe(true);
    expect(simConfigOf({ ...base, mech: { lines: true } }).window).toBeUndefined();
    expect(simConfigOf({ ...base, window: true }).window).toBeUndefined();
  });

  it('a window run rides the switches the owner picked, and none is picked yet (re-pin when F1 lands)', () => {
    expect(WINDOW_FEEL).toEqual({});
    const sim = new Sim({ seed: MOUNTAINS[0].seed, chaos: roll(0), sled: 0, mech: { lines: true }, window: true });
    expect(sim.w).toBe(true);
    expect(sim.fe).toBeNull();
    expect(new Sim({ seed: MOUNTAINS[0].seed, chaos: roll(0), sled: 0 }).w).toBe(false);
  });
});

describe('a window record replays to its own hash', () => {
  for (const m of MOUNTAINS) {
    it(`${m.id}: a bot's window ride, recorded, replays to the hash and the score it ended on`, () => {
      for (const [k, skill, lines] of [[4, 0.35, false], [5, 0.75, true]] as const) {
        const live = windowRun({ seed: m.seed, chaos: roll(k), sled: k % 3, mech: { lines }, window: true, ...(k === 4 ? { firstRun: true } : {}) }, skill, k, 60 * 45);
        const back = recordFromString(recordToString(live.rec));
        expect(back.window, `${m.id} ${k}`).toBe(true);
        const re = replayRecord(back);
        expect(re.hash(), `${m.id} ${k}`).toBe(live.hash);
        expect(re.score, `${m.id} ${k}`).toBe(live.sim.score);
      }
    }, 60_000);
  }
});
