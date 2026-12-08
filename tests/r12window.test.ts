import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import { STARTER_POOL } from '../src/sim/charms';
import { WINDOW_FEEL } from '../src/sim/feel';
import { InputRecorder } from '../src/sim/input';
import { MOUNTAINS } from '../src/sim/mountains';
import { type RunRecord, isWindowRecord, recordFromString, recordToString, replayRecord, simConfigOf } from '../src/sim/replay';
import { Sim, type SimConfig } from '../src/sim/sim';

// Round 12, the sim's window (DECISIONS 454, notes/r12-f2.md): one SimConfig field, `window`, carried by the record's bit
// 30 inside format 4 (with bit 28: a window run rides round 11's rules too). With it absent not one statement of a run
// changes: tests/five.test.ts, r11open, r11mech, r12feel, determinism and encoding hold with their cases unchanged. Here:
// the export r1 reads, the config a record rides on, and a window record replaying to its own hash.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const poolOf = (id: string): { record: string }[] => (JSON.parse(readFileSync(join(process.cwd(), 'src', 'data', 'ghosts', `${id}.json`), 'utf8')) as { ghosts: { record: string }[] }).ghosts;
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
