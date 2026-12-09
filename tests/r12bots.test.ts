import { afterEach, describe, expect, it, vi } from 'vitest';
import { Bot, runBot } from '../src/bot/bot';
import { generatePool } from '../src/bot/pool';
import { cupMountain, weekKey } from '../src/game/cup';
import type { WorkerIn, WorkerOut } from '../src/game/ghostdata';
import { GhostManager, JOB_WINDOW, poolAsk, trialAsk } from '../src/game/ghosts';
import { trialConfig, trialFor } from '../src/game/trial';
import { trialField } from '../src/game/trialfield';
import { hashString } from '../src/sim/prng';
import { dailyKey, dailyMountain, MOUNTAINS } from '../src/sim/mountains';
import { courseFor } from '../src/sim/course';
import { rollForVariant } from '../src/sim/moments';
import { isWindowRecord, recordFromString } from '../src/sim/replay';
import { Sim } from '../src/sim/sim';

// Round 12, f2 (notes/r12-f2.md, DECISIONS 454): the bots ride what the player rides. A Daily's, a Cup's and a Trial's
// job carries the window, the worker hands it to the bot, and every record it makes has bit 30 beside round 11's. A bot
// job without it rides round 10's rules as every pool so far was made.

const POOL = (1 << 24) - 1;

describe('round 12: a bot job carries the window', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is on for the game', () => expect(JOB_WINDOW).toBe(true));

  it("a Daily's, a Cup's and a Trial's job, as the game asks them, carry window: true", () => {
    const sent: WorkerIn[] = [];
    class FakeWorker {
      onmessage: ((e: MessageEvent<WorkerOut>) => void) | null = null;
      onerror: (() => void) | null = null;
      postMessage(m: WorkerIn): void {
        sent.push(m);
      }
      terminate(): void {}
    }
    vi.stubGlobal('Worker', FakeWorker);
    const gm = new GhostManager();
    const day = new Date(Date.UTC(2026, 11, 9));
    const daily = dailyMountain(dailyKey(day));
    const cup = cupMountain(weekKey(day));
    // As app.ts generateDaily, generateCup and generateTrial ask them.
    void gm.generatePool(daily.seed, 10, hashString(daily.tagline), 16, 60 * 60 * 3.5);
    void gm.generatePool(cup.seed, 10, hashString(cup.tagline), 16, 60 * 60 * 3.5);
    void gm.generateTrial(weekKey(day), 60 * 60 * 3.5);
    const jobs = sent.filter((m) => m.type === 'pool' || m.type === 'trial');
    expect(jobs.map((m) => m.type)).toEqual(['pool', 'pool', 'trial']);
    for (const m of jobs) expect(m).toMatchObject({ window: true });
    expect(sent[0]).toMatchObject({ type: 'pool', seed: daily.seed, count: 10 });
    expect(sent[1]).toMatchObject({ type: 'pool', seed: cup.seed, count: 10 });
  });

  it('the builders say so for every job', () => {
    expect(poolAsk(1, 7, 10, 3).window).toBe(true);
    expect(trialAsk(2, '2026-W50').window).toBe(true);
  });

  it("the worker hands a pool job's window to the bot, and every rider it makes is a window record", async () => {
    const out: WorkerOut[] = [];
    const me: { postMessage: (m: WorkerOut) => void; onmessage: ((e: { data: WorkerIn }) => void) | null } = { postMessage: (m) => out.push(m), onmessage: null };
    vi.stubGlobal('self', me);
    await import('../src/workers/ghost.worker');
    const ask = (window: boolean): WorkerIn => ({ ...poolAsk(9, 0x51ed, 2, 5, 2, 60 * 12), window });
    me.onmessage!({ data: ask(true) });
    me.onmessage!({ data: ask(false) });
    const [on, off] = out as Extract<WorkerOut, { type: 'pool' }>[];
    expect(on.type).toBe('pool');
    expect(on.ghosts.length).toBeGreaterThan(0);
    for (const g of on.ghosts) expect(isWindowRecord(g.record)).toBe(true);
    for (const g of off.ghosts) {
      expect(isWindowRecord(g.record)).toBe(false);
      expect(recordFromString(g.record).mech).toBeUndefined();
    }
  });
});

describe('round 12: the window bots', () => {
  it("generatePool's window makes window records, its riders on round 11's lines", () => {
    const g = generatePool(0x51ed, 2, 5, { budgetRuns: 2, maxTicks: 60 * 12, window: true });
    expect(g.length).toBe(2);
    for (const r of g) {
      expect(isWindowRecord(r.record)).toBe(true);
      expect(recordFromString(r.record).mech).toEqual({ lines: true });
    }
    for (const r of generatePool(0x51ed, 2, 5, { budgetRuns: 2, maxTicks: 60 * 12 })) expect(isWindowRecord(r.record)).toBe(false);
  });

  it("a Trial's window field rides the Trial's rules and the window's", () => {
    const t = trialFor('2026-W50');
    expect(Object.keys(trialConfig(t, 0)).sort()).toEqual(['chaos', 'charmPool', 'seed', 'sled']);
    expect(trialConfig(t, 0, true)).toMatchObject({ mech: { lines: true }, window: true });
    const runs = trialField(t, 60 * 8, true);
    expect(runs.length).toBeGreaterThan(0);
    for (const r of runs) expect(isWindowRecord(r.ghost.record)).toBe(true);
  });

  it('runBot with no rules rides as it always did: the same record as before the window', () => {
    const def = MOUNTAINS[0];
    const chaos = { mood: 1, event: 0, seed: 0x1234 };
    const a = runBot(def.seed, chaos, { skill: 0.5, seed: 77, sled: 0, name: 'A' }, 60 * 20);
    const b = runBot(def.seed, chaos, { skill: 0.5, seed: 77, sled: 0, name: 'A' }, 60 * 20, undefined, {});
    expect(b.record).toEqual(a.record);
    expect(a.record.window).toBeUndefined();
    const w = runBot(def.seed, chaos, { skill: 0.5, seed: 77, sled: 0, name: 'A' }, 60 * 20, undefined, { window: true });
    expect(w.record).toMatchObject({ mech: { lines: true }, window: true });
  });

  it('a window bot gets up from a fall in the air and rides on; without the window it waited for its next flight', () => {
    // Gablefall, rides 4 and 17 of the f2 lab (stuck.ts): 80 s held in the air mode on the snow without the window.
    const def = MOUNTAINS.find((m) => m.id === 'gablefall')!;
    const stuck = (i: number, win: boolean): number => {
      const sim = new Sim({ seed: def.seed, chaos: { mood: i % 4, event: 0, seed: (0x9e37 + i * 2654435761) >>> 0 }, sled: 0, charmPool: POOL, ...(win ? { mech: { lines: true }, window: true } : {}) });
      const bot = new Bot(sim, { skill: [0.15, 0.45, 0.8][i % 3], seed: (i * 7919 + 13) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL });
      const mode = (): string => (bot as unknown as { mode: string }).mode;
      let run = 0;
      let most = 0;
      while (!sim.s.crashed && !sim.finished && sim.tick < 60 * 240) {
        sim.step(bot.input());
        bot.observe();
        run = mode() === 'air' && sim.s.grounded && !sim.s.tumble ? run + 1 : 0;
        most = Math.max(most, run);
      }
      return most;
    };
    expect(stuck(4, false)).toBeGreaterThan(60 * 30);
    expect(stuck(4, true)).toBeLessThan(60);
    expect(stuck(17, true)).toBeLessThan(60);
  }, 60_000);
});

describe('round 12: the window bot on the beam, the stacks and the lamplit lines', () => {
  const ride = (id: string, v: number, i: number, win: boolean, skill = 0.45): { sim: Sim; won: string[] } => {
    const def = MOUNTAINS.find((m) => m.id === id)!;
    const seed = 1234 + i * 37;
    const roll = rollForVariant(courseFor(def.seed), { mood: 0, event: 0, seed: (0x1234 + seed * 2654435761) >>> 0 }, v);
    const sim = new Sim({ seed: def.seed, chaos: roll, sled: 0, charmPool: POOL, ...(win ? { mech: { lines: true }, window: true } : {}) });
    const bot = new Bot(sim, { skill, seed: (def.seed ^ Math.round(skill * 1000) ^ (i * 7919)) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL });
    const won: string[] = [];
    while (!sim.s.crashed && !sim.finished && sim.tick < 60 * 300) {
      sim.step(bot.input());
      bot.observe();
      for (const e of sim.events) if (e.type === 'moment' && e.phase === 'won') won.push(sim.plays.find((p) => p.index === e.index)!.key);
    }
    return { sim, won };
  };
  const won = (rides: { won: string[] }[], key: string): number => rides.reduce((n, r) => n + r.won.filter((k) => k === key).length, 0);

  it('threads the beam and the stacks as one slalom each (s0: the bot at 0.45 won 1% and 7%)', () => {
    const on: { won: string[] }[] = [];
    const off: { won: string[] }[] = [];
    for (let v = 0; v < 3; v++)
      for (let i = 0; i < 4; i++) {
        on.push(ride('gullhaven', v, i, true));
        off.push(ride('gullhaven', v, i, false));
      }
    expect(won(off, 'lighthouse')).toBe(0);
    // (12 rides: 8 and 9 won with S1 on, the f2 lab's figure; at least half asked.)
    expect(won(on, 'lighthouse')).toBeGreaterThanOrEqual(6);
    expect(won(on, 'seastacks')).toBeGreaterThanOrEqual(6);
    expect(won(on, 'seastacks')).toBeGreaterThan(won(off, 'seastacks'));
  }, 60_000);

  it('goes for a lamplit line and lights it, keeping its lantern on it', () => {
    let lit = 0;
    let boost = 0;
    for (let i = 0; i < 3; i++) {
      const { sim } = ride('pinecrest', 0, i, true);
      lit += sim.mx!.stats.lit;
      boost += sim.mx!.stats.outs.boost;
    }
    expect(lit).toBeGreaterThanOrEqual(2);
    expect(boost).toBe(0);
  }, 60_000);
});
