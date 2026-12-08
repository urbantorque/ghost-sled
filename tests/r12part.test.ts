import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import { STARTER_POOL } from '../src/sim/charms';
import { VERBS } from '../src/sim/moments';
import { MOUNTAINS } from '../src/sim/mountains';
import { PART_FAMILY, type PartMeasure, partDue } from '../src/sim/partcredit';
import { LANTERN, Sim, type SimConfig } from '../src/sim/sim';
import { machineName, momentLine } from '../src/ui/momentcopy';

// Round 12, the sim's window (DECISIONS 454 item 7): part credit is S0's form B (notes/r12-s0.md section 5), paid only on
// a window run, and every set piece's loss says its result in four words or fewer, never as a count.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const M = (o: Partial<PartMeasure>): PartMeasure => ({ got: 0, of: 0, share: 0, ok: false, fell: false, ...o });
const roll = (k: number) => ({ mood: Mood.None, event: ChaosEvent.None, seed: (0x77 + k * 2654435761) >>> 0 });

describe('part credit B, by verb family', () => {
  it('names a family for every verb', () => {
    for (const v of VERBS) expect(PART_FAMILY[v], v).toBeTruthy();
  });

  it('a win is a whole lantern, whatever the measure, and a fall pays nothing', () => {
    for (const v of VERBS) {
      expect(partDue(v, true, M({ fell: true })), v).toBe(1);
      expect(partDue(v, false, M({ got: 4, of: 5, share: 0.99, ok: true, fell: true })), v).toBe(0);
    }
  });

  it('counted: one short at two thirds or more a half, two or more short a quarter, a full count lost a quarter, under two thirds nothing', () => {
    for (const v of ['rings', 'gates', 'beam', 'steps', 'shatter', 'peal', 'stacks', 'kindle', 'chain', 'awnings', 'washing'] as const) {
      expect(PART_FAMILY[v]).toBe('counted');
      expect(partDue(v, false, M({ got: 2, of: 3 })), `${v} 2 of 3`).toBe(0.5);
      expect(partDue(v, false, M({ got: 4, of: 5 })), `${v} 4 of 5`).toBe(0.5);
      expect(partDue(v, false, M({ got: 5, of: 7 })), `${v} 5 of 7`).toBe(0.25);
      expect(partDue(v, false, M({ got: 4, of: 6 })), `${v} 4 of 6`).toBe(0.25);
      expect(partDue(v, false, M({ got: 7, of: 7 })), `${v} 7 of 7, lost`).toBe(0.25);
      expect(partDue(v, false, M({ got: 1, of: 3 })), `${v} 1 of 3`).toBe(0);
      expect(partDue(v, false, M({ got: 3, of: 5 })), `${v} 3 of 5`).toBe(0);
      expect(partDue(v, false, M({ got: 1, of: 2 })), `${v} 1 of 2`).toBe(0);
      expect(partDue(v, false, M({ got: 0, of: 0 })), `${v} nothing to count`).toBe(0);
    }
  });

  it('a way held: nine tenths a half, two thirds a quarter, less nothing', () => {
    for (const v of ['slide', 'follow', 'glaze', 'soar'] as const) {
      expect(PART_FAMILY[v]).toBe('way');
      expect(partDue(v, false, M({ share: 0.95 })), v).toBe(0.5);
      expect(partDue(v, false, M({ share: 0.9 })), v).toBe(0.5);
      expect(partDue(v, false, M({ share: 0.8 })), v).toBe(0.25);
      expect(partDue(v, false, M({ share: 2 / 3 })), v).toBe(0.25);
      expect(partDue(v, false, M({ share: 0.6 })), v).toBe(0);
    }
  });

  it('the flame and the span: only the last tenth, a quarter', () => {
    for (const v of ['carry', 'collapse'] as const) {
      expect(PART_FAMILY[v]).toBe('tail');
      expect(partDue(v, false, M({ share: 0.95 })), v).toBe(0.25);
      expect(partDue(v, false, M({ share: 0.89 })), v).toBe(0);
    }
  });

  it('the surge: fast enough but short, or off at 95% of the speed, a quarter', () => {
    expect(partDue('surge', false, M({ share: 1.02, ok: true }))).toBe(0.25);
    expect(partDue('surge', false, M({ share: 0.96 }))).toBe(0.25);
    expect(partDue('surge', false, M({ share: 0.94 }))).toBe(0);
    expect(partDue('surge', false, M({ share: 0 }))).toBe(0);
  });

  it('the flourish: landed clean with two thirds of the trick a half, a third a quarter, not landed nothing', () => {
    expect(partDue('flourish', false, M({ share: 2 / 3, ok: true }))).toBe(0.5);
    expect(partDue('flourish', false, M({ share: 0.5, ok: true }))).toBe(0.25);
    expect(partDue('flourish', false, M({ share: 1 / 3, ok: true }))).toBe(0.25);
    expect(partDue('flourish', false, M({ share: 0, ok: true }))).toBe(0);
    expect(partDue('flourish', false, M({ share: 1, ok: false }))).toBe(0);
  });

  it('a race and the split pay nothing, however close', () => {
    for (const v of ['race', 'split'] as const) expect(partDue(v, false, M({ got: 2, of: 3, share: 0.99, ok: true })), v).toBe(0);
  });
});

describe("a set piece's result line", () => {
  it('a counted verb lost says how far short, in words, never its count', () => {
    expect(momentLine('rings', 'firstdrop', 'lost', 2, 3)).toBe('One ring short');
    expect(momentLine('rings', 'firstdrop', 'lost', 1, 3)).toBe('Two rings short');
    expect(momentLine('rings', 'firstdrop', 'lost', 0, 3)).toBe('No ring flown');
    expect(momentLine('chain', 'roofrun', 'lost', 4, 5)).toBe('One roof short');
    expect(momentLine('stacks', 'seastacks', 'lost', 5, 7)).toBe('Two gaps short');
    expect(momentLine('awnings', 'marketday', 'lost', 1, 3)).toBe('Two awnings short');
    expect(momentLine('washing', 'washing', 'lost', 3, 4)).toBe('One line short');
    expect(momentLine('shatter', 'temple', 'lost', 1, 2)).toBe('One bell short');
    expect(momentLine('peal', 'bendbells', 'lost', 3, 6)).toBe('Three bells short');
    expect(momentLine('steps', 'petals', 'lost', 2, 3)).toBe('One stomp short');
    // (Enough lamps, a row still short: a full count that lost.)
    expect(momentLine('kindle', 'lamproad', 'lost', 7, 7)).toBe('A row still dark');
    expect(momentLine('kindle', 'lamproad', 'lost', 5, 7)).toBe('Two lamps short');
    for (const v of VERBS) {
      const line = momentLine(v, 'x', 'lost', 4, 5)!;
      expect(line, v).toBeTruthy();
      expect(line, v).not.toMatch(/\d/);
      // (A machine's name is one word: "The cable car beat you" is four.)
      expect(line.replace(machineName('x'), 'M').split(/\s+/).length, `${v}: ${line}`).toBeLessThanOrEqual(4);
    }
  });

  it('gates and the beam count again after a miss: their plain line, until the sim says how far short', () => {
    expect(momentLine('gates', 'cavern', 'lost', 2, 5)).toBe('Not every gate');
    expect(momentLine('beam', 'lighthouse', 'lost', 2, 4)).toBe('Missed a beam');
    expect(momentLine('gates', 'cavern', 'lost', 4, 5, { paid: 0, due: 0, lit: false, short: 1 })).toBe('One gate short');
    expect(momentLine('beam', 'lighthouse', 'lost', 1, 4, { paid: 0, due: 0, lit: false, short: 3 })).toBe('Three beams short');
  });

  it("without the sim's pay the line has no lantern part; with it, the lantern is named only when one lit", () => {
    expect(momentLine('rings', 'firstdrop', 'won', 3, 3)).toBe('All three rings');
    expect(momentLine('rings', 'firstdrop', 'won', 3, 3, { paid: 100, due: 1, lit: true, short: 0 })).toBe('All three rings · Lantern lit');
    expect(momentLine('rings', 'firstdrop', 'won', 3, 3, { paid: 40, due: 1, lit: false, short: 0 })).toBe('All three rings');
    expect(momentLine('rings', 'firstdrop', 'won', 3, 3, { paid: 0, due: 1, lit: false, short: 0 })).toBe('All three rings · Lanterns full');
    // (A part credit that fills a cell: the cell is named beside the loss; the piece is not called won.)
    expect(momentLine('chain', 'roofrun', 'lost', 4, 5, { paid: 50, due: 0.5, lit: true, short: 1 })).toBe('One roof short · Lantern lit');
    expect(momentLine('chain', 'roofrun', 'lost', 4, 5, { paid: 50, due: 0.5, lit: false, short: 1 })).toBe('One roof short');
    // (A loss with the lantern full says nothing of it.)
    expect(momentLine('chain', 'roofrun', 'lost', 4, 5, { paid: 0, due: 0.5, lit: false, short: 1 })).toBe('One roof short');
    // (A beat that is no decision ignores it.)
    expect(momentLine('chain', 'roofrun', 'step', 2, 5, { paid: 0, due: 0, lit: true, short: 0 })).toBe(momentLine('chain', 'roofrun', 'step', 2, 5));
  });
});

/** A bot's ride with the moment and lantern events of each tick. */
function ride(cfg: SimConfig, skill: number, k: number, ticks = 60 * 150): { moments: Any[]; sim: Any } {
  const sim = new Sim(cfg) as Any;
  const bot = new Bot(sim, { skill, seed: (cfg.seed ^ (k * 7919)) >>> 0, sled: cfg.sled, name: 'Lab', charmPool: STARTER_POOL } as Any) as Any;
  const moments: Any[] = [];
  while (sim.tick < ticks && !sim.s.crashed && !sim.finished) {
    const before = sim.s.lantern;
    sim.step(bot.input());
    bot.observe();
    for (const e of sim.events) if (e.type === 'moment' && (e.phase === 'won' || e.phase === 'lost')) moments.push({ ...e, cellLit: sim.events.some((x: Any) => x.type === 'lantern'), delta: sim.s.lantern - before, play: sim.plays[e.index] });
  }
  return { moments, sim };
}

describe('the sim pays it on a window run, and says what a decision paid', () => {
  it('a run without the window says nothing more than it did, and pays a loss nothing', () => {
    for (const m of [MOUNTAINS[0], MOUNTAINS[7]]) {
      const { moments } = ride({ seed: m.seed, chaos: roll(1), sled: 0, mech: { lines: true } }, 0.55, 1);
      expect(moments.length, m.id).toBeGreaterThan(0);
      for (const e of moments) expect(Object.keys(e).filter((x) => ['paid', 'due', 'lit', 'short'].includes(x)), m.id).toEqual([]);
    }
  });

  it('every decision on a window run carries paid, due, lit and short, and part credit pays some losses', () => {
    let lostPaid = 0;
    let lost = 0;
    for (const m of MOUNTAINS) {
      for (const [k, skill] of [[2, 0.45], [3, 0.8]] as const) {
        const { moments } = ride({ seed: m.seed, chaos: roll(k), sled: k % 3, mech: { lines: true }, window: true }, skill, k);
        for (const e of moments) {
          const tag = `${m.id} ${e.play.key} ${e.phase}`;
          expect([0, 0.25, 0.5, 1], tag).toContain(e.due);
          expect(e.due === 1, tag).toBe(e.phase === 'won');
          expect(e.paid, tag).toBeGreaterThanOrEqual(0);
          expect(e.paid, tag).toBeLessThanOrEqual(e.due * LANTERN * 2);
          // (A cell lit by the pay fires the lantern's own event too, apart from the moment's.)
          if (e.lit) expect(e.cellLit, tag).toBe(true);
          const counted = PART_FAMILY[e.play.verb as keyof typeof PART_FAMILY] === 'counted';
          if (!counted) expect(e.short, tag).toBe(-1);
          else if (e.phase === 'won') expect(e.short, tag).toBe(0);
          else expect(e.n + e.short, tag).toBe(e.of);
          if (e.phase === 'lost') {
            lost++;
            if (e.due > 0) lostPaid++;
          }
        }
      }
    }
    expect(lost).toBeGreaterThan(10);
    expect(lostPaid).toBeGreaterThan(0);
  }, 120_000);
});
