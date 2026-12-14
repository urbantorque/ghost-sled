import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import { STARTER_POOL } from '../src/sim/charms';
import { VERBS, rollForVariant } from '../src/sim/moments';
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
    // (Round 12, q2, the critics' recheck s2: into a full lantern, none named.)
    expect(momentLine('rings', 'firstdrop', 'won', 3, 3, { paid: 0, due: 1, lit: false, short: 0 })).toBe('All three rings');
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
    let litLost = 0;
    for (const m of MOUNTAINS) {
      for (const [k, skill] of [[2, 0.45], [3, 0.8], [4, 0.6], [5, 0.45], [6, 0.8], [7, 0.6]] as const) {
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
          else {
            // (A full count can be lost, and pays a quarter: partcredit.ts. The exact shortfalls: the decision made by hand, below.)
            expect(e.short, tag).toBeGreaterThanOrEqual(0);
            expect(e.n, tag).toBeLessThanOrEqual(e.of);
          }
          if (e.phase === 'lost') {
            lost++;
            if (e.due > 0) lostPaid++;
            if (e.lit) litLost++;
          }
        }
      }
    }
    expect(lost).toBeGreaterThan(10);
    expect(lostPaid).toBeGreaterThan(0);
    // (Part credit lights a cell on a loss now and then: twice in these 48 rides at the critics' pass, which start from
    // the starter charms; the lab's bots with every charm open, one ride in five or six, shots/r12/f2/part-probe.json. When it does, the
    // moment says so beside the lantern's own event. The exact case is the decision made by hand, below.)
    expect(litLost).toBeGreaterThan(0);
  }, 120_000);
});
/** A window run on mountain `id`, its roll moved to variant v, and one of its plays whose verb is `verb` (and which
 *  passes `want`), set up as the sim sets a piece up as the rider reaches it, for a decision made by hand. */
function scripted(verb: string, want: (p: Any) => boolean = () => true): { sim: Any; p: Any } {
  for (const m of MOUNTAINS)
    for (let v = 0; v < 3; v++) {
      const probe = new Sim({ seed: m.seed, chaos: roll(0), sled: 0 }) as Any;
      const sim = new Sim({ seed: m.seed, chaos: rollForVariant(probe.course, roll(0), v), sled: 0, mech: { lines: true }, window: true }) as Any;
      const i = sim.plays.findIndex((p: Any) => p.verb === verb && want(p));
      if (i < 0) continue;
      sim.mo.active = i;
      sim.pcStart();
      sim.events.length = 0;
      return { sim, p: sim.plays[i] };
    }
  throw new Error(`no ${verb} play`);
}

describe('a decision made by hand: what it is short, what it pays and lights', () => {
  /** A gates piece of five lost with `got` threaded and the lantern at `lantern`: the loss's event, and whether the
   *  lantern's own lit event fired. */
  const gates = (got: number, lantern: number): { e: Any; cell: boolean; gain: number } => {
    const { sim, p } = scripted('gates');
    sim.mo.of = 5;
    sim.mo.n = 0;
    sim.pc.got = got;
    sim.s.lantern = lantern;
    sim.momentPaid(p, false);
    const e = sim.events.find((x: Any) => x.type === 'moment');
    return { e, cell: sim.events.some((x: Any) => x.type === 'lantern' && x.phase === 'lit'), gain: sim.s.lantern - lantern };
  };

  it('a counted loss says the count reached and how far short, whatever ran since the last miss', () => {
    for (const [got, short] of [[0, 5], [2, 3], [3, 2], [4, 1]]) {
      const { e } = gates(got, 0);
      expect(e.phase).toBe('lost');
      expect(e.n).toBe(got);
      expect(e.short).toBe(short);
      expect(e.of).toBe(5);
    }
  });

  it('a loss that pays the lantern over a cell says lit, and the lantern says so too; one that does not, neither', () => {
    // One short of five: four fifths, so half a lantern (partcredit.ts counted).
    const over = gates(4, LANTERN - 1);
    expect(over.e.due).toBe(0.5);
    expect(over.e.paid).toBeGreaterThan(0);
    expect(over.e.lit).toBe(true);
    expect(over.cell).toBe(true);
    const under = gates(4, 0);
    expect(under.e.due).toBe(0.5);
    expect(under.e.paid).toBeGreaterThan(0);
    expect(under.e.lit).toBe(false);
    expect(under.cell).toBe(false);
    // Two short of five pays nothing, and lights nothing however near a cell the lantern stands.
    const none = gates(2, LANTERN - 1);
    expect(none.e.due).toBe(0);
    expect(none.e.paid).toBe(0);
    expect(none.e.lit).toBe(false);
    expect(none.cell).toBe(false);
  });

  it("a stomp that is sketchy counts at 0.6, as Soar's other asks do: four seconds landed sketchy pay nothing", () => {
    const share = (air: number, quality: string): number => {
      const { sim, p } = scripted('soar', (q) => q.row && !(q.need > 0));
      sim.pc.air = air;
      sim.pc.quality = quality;
      return sim.partMeasure(p).share;
    };
    expect(share(4.2, 'clean')).toBeCloseTo(0.67, 9);
    expect(share(4.2, 'sketchy')).toBeCloseTo(0.67 * 0.6, 9);
    expect(partDue('soar', false, M({ share: share(4.2, 'clean') }))).toBe(0.25);
    expect(partDue('soar', false, M({ share: share(4.2, 'sketchy') }))).toBe(0);
    expect(share(2, 'sketchy')).toBeCloseTo(0.5 * 0.6 * 0.6, 9);
  });
});

