import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import { courseFor } from '../src/sim/course';
import { InputRecorder } from '../src/sim/input';
import { GLAZE_LAMP_U, GLAZE_W_FROM, GLAZE_W_TO, LINE_STEP, LAMPS, STREET_LEAD, STREET_OFF, lampLines } from '../src/sim/mech';
import { rollForVariant } from '../src/sim/moments';
import { MOUNTAINS, dailySeed } from '../src/sim/mountains';
import { driftsOf } from '../src/sim/gablefall';
import { turnsOf } from '../src/sim/oldrun';
import { type RunRecord, isWindowRecord, recordFromString, recordToString, replayRecord } from '../src/sim/replay';
import { Sim, type SimConfig } from '../src/sim/sim';

// Round 12, f3 (notes/r12-f3.md, DECISIONS 454, notes/r12-f2.md decisions 9 and 10): wave B's part of the window, the
// lines and the market. Inside the window (the record's bit 30) Gablefall's street holds a lamp line between Market Day
// and the Washing Lines, the Old Run's glaze lamps hang where its riders go, and the bot pops down the market street to
// land on the next awning. A run without the window stands round 11's lines, lamp for lamp, and its bots ride as before
// (tests/five.test.ts, r11mech, r12winprint's round 11 pins). The first gate's place is tests/r12gates.test.ts's.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const POOL = (1 << 24) - 1;
const mountain = (id: string) => MOUNTAINS.find((m) => m.id === id)!;
const roll = (k: number) => ({ mood: Mood.None, event: ChaosEvent.None, seed: (0x1234 + k * 2654435761) >>> 0 });
const at = (lines: readonly Any[]): string[] => lines.map((l) => `${l.stage}:${l.ground}:${l.side}:${l.lamps.map((p: Any) => `${Math.round(p.z)}`).join(',')}`);

describe("the window's lines on Gablefall and the Old Run (mech.ts)", () => {
  it('without the window every line stands where round 11 hung it, lamp for lamp', () => {
    const gable = courseFor(mountain('gablefall').seed);
    const old = courseFor(mountain('oldrun').seed);
    expect(at(lampLines(gable))).toEqual(['1:roof:1:1706,1719,1732,1745,1758', '2:roof:1:2538,2551,2564,2577,2590']);
    expect(at(lampLines(old))).toEqual(['2:glaze:1:2259,2272,2285,2298,2311']);
    // (The default call is the round 11 call: the same objects, the cache's.)
    expect(lampLines(gable, 110, false)).toBe(lampLines(gable));
  });

  it("inside the window Gablefall's street holds one line more: down the cobbles past Market Day, on the side of the next corner drift; its roof lines stay", () => {
    const c = courseFor(mountain('gablefall').seed);
    const lines = lampLines(c, 110, true);
    expect(at(lines)).toEqual(['1:street:-1:1590,1603,1616,1629,1642', '1:roof:1:1706,1719,1732,1745,1758', '2:roof:1:2538,2551,2564,2577,2590']);
    expect(lines.map((l) => l.index)).toEqual([0, 1, 2]);
    const street = lines[0];
    const market = Any0(c).find((p: Any) => p.verb === 'awnings');
    const washing = Any0(c).find((p: Any) => p.verb === 'washing');
    expect(street.lamps[0].z).toBeGreaterThan(market.z1);
    expect(street.lamps[LAMPS - 1].z).toBeLessThan(washing.z0);
    const drift = driftsOf(c).find((d) => d.z0 > street.lamps[LAMPS - 1].z)!;
    expect(drift.side).toBe(street.side);
    expect(drift.z0 - street.lamps[LAMPS - 1].z).toBeCloseTo(STREET_LEAD, 6);
    street.lamps.forEach((l, k) => {
      expect(l.z - street.lamps[0].z).toBeCloseTo(k * LINE_STEP, 6);
      expect((l.x - c.centerX(l.z)) * street.side).toBeCloseTo(STREET_OFF, 6);
      // (On the street's cobbles: the street there, and the lamp a metre over its level.)
      expect(c.streetAt(l.z)).not.toBeNull();
      expect(l.y - c.baseY(l.z)).toBeLessThan(2);
    });
  });

  it("inside the window the Old Run's glaze lamps hang lower and later in the same bend, where its riders go", () => {
    const c = courseFor(mountain('oldrun').seed);
    const r11 = lampLines(c)[0];
    const win = lampLines(c, 110, true);
    expect(at(win)).toEqual(['2:glaze:1:2269,2282,2295,2308,2321']);
    const t = turnsOf(c).find((q) => q.z0 <= r11.lamps[0].z && q.z0 + q.len >= r11.lamps[LAMPS - 1].z)!;
    expect(win[0].lamps[0].z).toBeCloseTo(t.z0 + t.len * GLAZE_W_FROM, 6);
    expect(win[0].lamps[LAMPS - 1].z).toBeCloseTo(t.z0 + t.len * GLAZE_W_TO, 6);
    // (Each lower up the wall than round 11's GLAZE_LAMP_U: nearer the bend's floor line, the wall's outside on side 1.)
    for (let k = 0; k < LAMPS; k++) expect(Math.abs(win[0].lamps[k].x - c.centerX(win[0].lamps[k].z))).toBeLessThan(Math.abs(r11.lamps[k].x - c.centerX(r11.lamps[k].z)));
    expect(GLAZE_LAMP_U).toBe(0.86);
  });

  it('the five, Gullhaven, every Daily and a Cup hang the same lines inside the window as out of it', () => {
    for (const m of MOUNTAINS) if (m.id !== 'gablefall' && m.id !== 'oldrun') expect(at(lampLines(courseFor(m.seed), 110, true)), m.id).toEqual(at(lampLines(courseFor(m.seed))));
    for (const d of ['2026-12-09', '2026-12-13', '2027-01-01']) {
      const c = courseFor(dailySeed(d));
      expect(at(lampLines(c, 110, true)), d).toEqual(at(lampLines(c)));
    }
  });

  it("a run's lines follow its record: the window's on a window run, round 11's on a run with the lines and no window", () => {
    for (const id of ['gablefall', 'oldrun']) {
      const c = courseFor(mountain(id).seed);
      const win = new Sim({ seed: mountain(id).seed, chaos: roll(3), sled: 0, charmPool: POOL, mech: { lines: true }, window: true }) as Any;
      const r11 = new Sim({ seed: mountain(id).seed, chaos: roll(3), sled: 0, charmPool: POOL, mech: { lines: true } }) as Any;
      // (A legend over a line drops it on that run: roll 3 rides none over these.)
      expect(at(win.mx.lines), id).toEqual(at(lampLines(c, 110, true)));
      expect(at(r11.mx.lines), id).toEqual(at(lampLines(c)));
    }
  });
});

/** The bot's ride, recorded as the game records a run, to z or the line. */
function botRun(cfg: SimConfig, skill: number, k: number, toZ: number): { rec: RunRecord; hash: number; sim: Any } {
  const sim = new Sim(cfg) as Any;
  const bot = new Bot(sim, { skill, seed: (cfg.seed ^ Math.round(skill * 1000) ^ (k * 7919)) >>> 0, sled: cfg.sled, name: 'Lab', charmPool: POOL } as Any) as Any;
  const r = new InputRecorder();
  while (sim.s.z < toZ && sim.tick < 60 * 200 && !sim.s.crashed && !sim.finished) {
    const b = bot.input();
    r.push(b);
    sim.step(b);
    bot.observe();
  }
  const rec: RunRecord = {
    seed: cfg.seed,
    chaos: cfg.chaos,
    sled: cfg.sled,
    charmPool: POOL,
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

describe('window rides through the new lines, the market and a moved gate replay to their own hash', () => {
  for (const [id, toZ] of [['gablefall', 1800], ['oldrun', 2400], ['lanternfall', 700]] as const) {
    it(`${id}: a bot's window ride to ${toZ} m, recorded, replays to its hash and score`, () => {
      for (const [k, skill] of [[2, 0.6], [5, 0.9]] as const) {
        const live = botRun({ seed: mountain(id).seed, chaos: roll(k), sled: k % 3, charmPool: POOL, mech: { lines: true }, window: true }, skill, k, toZ);
        expect(live.sim.s.z, `${id} ${k}`).toBeGreaterThan(toZ - 1);
        const back = recordFromString(recordToString(live.rec));
        expect(back.window).toBe(true);
        const re = replayRecord(back);
        expect(re.hash(), `${id} ${k}`).toBe(live.hash);
        expect(re.score, `${id} ${k}`).toBe(live.sim.score);
      }
    }, 60_000);
  }
});

describe("Market Day's bot inside the window (bot.ts awningPop; notes/r12-f2.md decision 9)", () => {
  /** Twelve rides through Market Day at a skill, three variants and four rolls (scripts/r12/f2-market.ts's): won, and
   *  the metres between one landing on the street's level and the next. */
  function market(win: boolean, skill: number): { won: number; met: number; gaps: number[] } {
    const def = mountain('gablefall');
    const c = courseFor(def.seed) as Any;
    let won = 0;
    let met = 0;
    const gaps: number[] = [];
    for (let v = 0; v < 3; v++)
      for (let i = 0; i < 4; i++) {
        const seed = 4321 + i * 53;
        const chaos = rollForVariant(c, { mood: 0, event: 0, seed: (0x1234 + seed * 2654435761) >>> 0 } as Any, v);
        const sim = new Sim({ seed: def.seed, chaos, sled: 0, charmPool: POOL, ...(win ? { mech: { lines: true }, window: true } : {}) }) as Any;
        const bot = new Bot(sim, { skill, seed: (def.seed ^ Math.round(skill * 1000) ^ (i * 7919)) >>> 0, sled: 0, name: 'Lab', charmPool: POOL } as Any) as Any;
        const p = sim.plays.find((q: Any) => q.key === 'marketday');
        let last = -1;
        while (!sim.s.crashed && !sim.finished && sim.s.z < p.z1 + 10 && sim.tick < 60 * 200) {
          sim.step(bot.input());
          bot.observe();
          for (const e of sim.events) {
            if (e.type === 'moment' && e.index === p.index && (e.phase === 'won' || e.phase === 'lost')) {
              met++;
              if (e.phase === 'won') won++;
            }
            if (e.type === 'land' && e.quality !== 'hop' && sim.s.z > p.z0 && sim.s.z < p.z1 && sim.s.y - c.baseY(sim.s.z) < 1) {
              if (last >= 0) gaps.push(sim.s.z - last);
              last = sim.s.z;
            }
          }
        }
      }
    return { won, met, gaps };
  }
  const median = (a: number[]): number => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

  it('pops sized to the next awning: shorter flights down the street, and more of the piece won, than the bot without the window', () => {
    const before = [0.6, 0.9].map((s) => market(false, s));
    const after = [0.6, 0.9].map((s) => market(true, s));
    const won = (r: typeof before): number => r.reduce((a, q) => a + q.won, 0);
    const gaps = (r: typeof before): number[] => r.flatMap((q) => q.gaps);
    for (const r of [...before, ...after]) expect(r.met).toBe(12);
    expect(median(gaps(after))).toBeLessThan(median(gaps(before)));
    expect(won(after)).toBeGreaterThan(won(before));
    // (Not every time: the piece is as hard as it was, and a bot at 0.9 still loses most.)
    expect(won(after)).toBeLessThan(12);
  }, 120_000);
});

describe("the bundled pools never meet wave B's changes (DECISIONS 467: medals and the best's pay)", () => {
  it('not one bundled record carries the window, so no pool ghost meets a moved gate, a window line or the window bot', () => {
    const dir = join(process.cwd(), 'src/data/ghosts');
    const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
    expect(files.length).toBeGreaterThanOrEqual(8);
    let n = 0;
    for (const f of files) {
      for (const g of (JSON.parse(readFileSync(join(dir, f), 'utf8')) as { ghosts: { record: string }[] }).ghosts) {
        expect(isWindowRecord(g.record), f).toBe(false);
        n++;
      }
    }
    expect(n).toBeGreaterThan(300);
  });
});

/** The course's set pieces as planned (moments.ts planMoments, through a sim's plays: the roll's variant moves none). */
function Any0(c: Any): Any[] {
  return (new Sim({ seed: c.seed, chaos: roll(0), sled: 0, charmPool: POOL }) as Any).plays;
}
