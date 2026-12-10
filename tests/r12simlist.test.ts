import { afterEach, describe, expect, it, vi } from 'vitest';
import { Bot } from '../src/bot/bot';
import { GhostManager } from '../src/game/ghosts';
import { type TrialTally, newTally, tallyStep, trialValue } from '../src/game/trial';
import { datan2, wrapAngle } from '../src/sim/dmath';
import { MOUNTAINS } from '../src/sim/mountains';
import { type RiderPoint, SHOWDOWN_POINTS } from '../src/sim/rivals';
import { LANTERN, Sim, type SimConfig } from '../src/sim/sim';

// Round 12, f2 (notes/r12-f2.md, DECISIONS 454 item 1): round 11's sim list, each behind the window (the record's bit
// 30). Without the window every one rides as it always did.

const POOL = (1 << 24) - 1;
const WIN: Partial<SimConfig> = { mech: { lines: true }, window: true };
const pine = MOUNTAINS.find((m) => m.id === 'pinecrest')!;
const cfg = (win: boolean, k = 0): SimConfig => ({ seed: pine.seed, chaos: { mood: 0, event: 0, seed: (0x1234 + k * 2654435761) >>> 0 }, sled: 0, charmPool: POOL, ...(win ? WIN : {}) });

/** A bot's ride to the line and on past it for `coast` ticks; the score as the line was crossed and at the end. */
function toTheLine(win: boolean, coast: number): { atLine: number; after: number; finishZ: number; maxZ: number } {
  const sim = new Sim(cfg(win, 3));
  const bot = new Bot(sim, { skill: 0.8, seed: 99, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL });
  let atLine = -1;
  while (!sim.s.crashed && sim.tick < 60 * 400 && !(sim.finished && sim.tick >= sim.s.finishTick + coast)) {
    sim.step(bot.input());
    bot.observe();
    if (atLine < 0 && sim.finished) atLine = sim.score;
  }
  return { atLine, after: sim.score, finishZ: sim.course.finishZ, maxZ: sim.distance };
}

describe("round 12: a run's points stop at the line (DECISIONS 441)", () => {
  it('a window run scores every metre to the line and none past it: the finish and the results agree', () => {
    const r = toTheLine(true, 300);
    expect(r.atLine).toBeGreaterThan(0);
    expect(r.maxZ).toBeGreaterThan(r.finishZ + 20);
    expect(r.after).toBe(r.atLine);
  }, 60_000);

  it('a run without it counts the metres it coasts past the line, as every old record shows', () => {
    const r = toTheLine(false, 300);
    expect(r.after - r.atLine).toBeGreaterThanOrEqual(Math.floor(r.maxZ) - Math.ceil(r.finishZ) - 1);
    expect(r.after).toBeGreaterThan(r.atLine + 20);
  }, 60_000);

  /** The same ride to the line, then a showdown's token at the start of the tick after it (as replay.ts applies it, and
   *  as run.ts and the bot's generator push it once rivals.ts has decided a showdown whose marker is the line), or none;
   *  the score after a coast, and what the showdown's style paid. */
  const showdownAtLine = (win: boolean, token: boolean): { atLine: number; after: number; paid: number; level: number } => {
    const sim = new Sim(cfg(win, 3));
    const bot = new Bot(sim, { skill: 0.8, seed: 99, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL });
    while (!sim.s.crashed && !sim.finished && sim.tick < 60 * 400) {
      sim.step(bot.input());
      bot.observe();
    }
    const atLine = sim.score;
    let paid = 0;
    let level = -1;
    if (token) {
      sim.showdownWon();
      for (const e of sim.events) if (e.type === 'style' && e.kind === 'showdown') paid = e.points * e.mult;
      level = sim.s.flowLevel;
    }
    for (let k = 0; k < 300; k++) {
      sim.step(bot.input());
      bot.observe();
    }
    return { atLine, after: sim.score, paid, level };
  };

  it("a showdown decided on the line is paid into the line's score: its token comes the tick after (rivals.ts markerZ)", () => {
    const plain = showdownAtLine(true, false);
    const won = showdownAtLine(true, true);
    expect(won.atLine).toBe(plain.atLine);
    expect(plain.after).toBe(plain.atLine);
    // (The showdown's own points, as Spirit Flow pays them: SHOWDOWN_POINTS at level 0, +10% a level.)
    expect(won.paid).toBe(Math.round(SHOWDOWN_POINTS * (1 + 0.1 * won.level)));
    expect(won.paid).toBeGreaterThanOrEqual(SHOWDOWN_POINTS);
    expect(won.after - plain.after).toBe(won.paid);
    // A run without the window was paid the same, on its coast.
    const old = showdownAtLine(false, true);
    const oldPlain = showdownAtLine(false, false);
    expect(old.after - oldPlain.after).toBe(old.paid);
  }, 120_000);

  it("a Trial's tally reads that showdown too: its style points are the results' (the recheck's n0 and n16)", () => {
    /** A ride to the line tallied tick by tick as app.ts and trialfield.ts tally it, then the showdown's token at the
     *  start of the tick after the line, then two seconds' coast. */
    const ride = (win: boolean): { tally: TrialTally; atLine: number; score: number } => {
      const sim = new Sim(cfg(win, 3));
      const bot = new Bot(sim, { skill: 0.8, seed: 99, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL });
      const tally = newTally();
      while (!sim.s.crashed && !sim.finished && sim.tick < 60 * 400) {
        sim.step(bot.input());
        bot.observe();
        tallyStep(tally, sim);
      }
      const atLine = sim.score;
      sim.showdownWon();
      for (let k = 0; k < 120; k++) {
        sim.step(bot.input());
        bot.observe();
        tallyStep(tally, sim);
      }
      return { tally, atLine, score: sim.score };
    };
    const w = ride(true);
    expect(w.score).toBeGreaterThan(w.atLine);
    expect(w.tally.line?.score).toBe(w.score);
    expect(trialValue('score', w.tally)).toBe(w.score);
    // Without the window the tally keeps the figure the line was crossed with, as it always has.
    const o = ride(false);
    expect(trialValue('score', o.tally)).toBe(o.atLine);
  }, 120_000);
});

describe('round 12: a save heads down the course, with a 2 s grace (DECISIONS 443, 437)', () => {
  /** A sim on Pinecrest's open snow at z, the sled headed `off` radians from the course's way, a lantern lit, then hit. */
  const saved = (win: boolean, off: number, x = 0): { d: number; invuln: number; way: number; saves: number } => {
    const sim = new Sim(cfg(win));
    const s = sim.s;
    const c = sim.course;
    const z = 900;
    const way = datan2(c.centerX(z + 4) - c.centerX(z - 4), 8);
    s.z = z;
    s.x = c.centerX(z) + x;
    s.speed = 30;
    s.velHeading = way + off;
    s.heading = s.velHeading;
    s.lantern = LANTERN * 2;
    (sim as unknown as { wipeout: (cause: string) => void }).wipeout('tree');
    return { d: wrapAngle(s.velHeading - way), invuln: s.invuln, way, saves: sim.stats.wards };
  };

  it('a window save turns a sled headed 0.8 rad off back to within 0.25 of the course, and holds its grace 2 s', () => {
    for (const off of [0.8, -0.8, 0.6]) {
      const r = saved(true, off);
      expect(r.saves).toBe(1);
      expect(Math.abs(r.d)).toBeLessThanOrEqual(0.25 + 1e-9);
      expect(Math.sign(r.d)).toBe(Math.sign(off));
    }
    expect(saved(true, 0.1).d).toBeCloseTo(0.1, 9);
    expect(saved(true, 0.5).invuln).toBe(120);
  });

  it('near an edge a window save leaves the sled no heading outward', () => {
    const hw = 6;
    expect(saved(true, 0.5, hw).d).toBe(0);
    expect(saved(true, -0.5, -hw).d).toBe(0);
    // Inward it keeps what it had, within the spread.
    expect(saved(true, -0.5, hw).d).toBeCloseTo(-0.25, 9);
  });

  it('without the window a save keeps its heading and a 50-tick grace, as before', () => {
    const r = saved(false, 0.8);
    expect(r.saves).toBe(1);
    expect(r.d).toBeCloseTo(0.8, 9);
    expect(r.invuln).toBe(50);
  });
});

describe('round 12: no showdown on run 1 (DECISIONS 437)', () => {
  afterEach(() => vi.unstubAllGlobals());

  /** A field of one of The Twelve's riders level with you down the course for 5 s; the showdowns started. */
  const starts = (duels: boolean | undefined): number => {
    vi.stubGlobal('Worker', class {
      postMessage(): void {}
      terminate(): void {}
    });
    const gm = new GhostManager();
    gm.tracks = [{ entry: { kind: 'you', name: 'You' } } as unknown as GhostManager['tracks'][number]];
    (gm as unknown as { pose: (t: unknown, tick: number, out: Record<string, unknown>) => boolean }).pose = (_t, tick, out) => {
      Object.assign(out, { x: 1, y: 0, z: 200 + tick * 0.5, done: false, finished: false, fall: 0, warded: false });
      return true;
    };
    const probe = duels === undefined ? gm.rivalProbe(4000, true) : gm.rivalProbe(4000, true, duels);
    let n = 0;
    for (let tick = 300; tick < 600; tick++) {
      const me: RiderPoint = { x: 0, y: 0, z: 200 + tick * 0.5, riding: true, clean: true, finished: false };
      for (const e of probe(tick, me)) if (e.type === 'showdown' && e.phase === 'start') n++;
    }
    return n;
  };

  it('a field level with you starts one, as before; with duels off none starts', () => {
    expect(starts(undefined)).toBe(1);
    expect(starts(true)).toBe(1);
    expect(starts(false)).toBe(0);
  });
});

describe('round 12: the sim says what a flight jumped (DECISIONS 443)', () => {
  it("a window run's touchdowns name what was cleared, in order, and a clean jump names nothing", () => {
    const ride = (win: boolean): { over: string[][]; cleared: number; lands: number; withOver: number } => {
      const sim = new Sim(cfg(win, 5));
      const bot = new Bot(sim, { skill: 0.8, seed: 7, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL });
      const over: string[][] = [];
      let cleared = 0;
      let lands = 0;
      let withOver = 0;
      while (!sim.s.crashed && !sim.finished && sim.tick < 60 * 300) {
        sim.step(bot.input());
        bot.observe();
        for (const e of sim.events) {
          if (e.type === 'style' && e.kind === 'cleared') cleared++;
          if (e.type === 'land' && !e.late) {
            lands++;
            if (e.over) {
              withOver++;
              over.push(e.over);
            }
          }
        }
      }
      return { over, cleared, lands, withOver };
    };
    const w = ride(true);
    expect(w.lands).toBeGreaterThan(5);
    expect(w.withOver).toBe(w.lands);
    expect(w.over.reduce((n, o) => n + o.length, 0)).toBe(w.cleared);
    expect(w.over.some((o) => o.length === 0)).toBe(true);
    const old = ride(false);
    expect(old.withOver).toBe(0);
  }, 60_000);
});
