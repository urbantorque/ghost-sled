import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AWNING_HOLDS, Bot } from '../src/bot/bot';
import { cupSeed } from '../src/game/cup';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import { FIRST_GATE_Z, START_GATE_Z } from '../src/sim/charms';
import { CHUNK_LEN, courseFor } from '../src/sim/course';
import { InputRecorder } from '../src/sim/input';
import { GLAZE_LAMP_U, GLAZE_W_FROM, GLAZE_W_TO, GLAZE_W_U, LINE_STEP, LAMPS, STREET_LEAD, STREET_OFF, lampLines } from '../src/sim/mech';
import { rollForVariant } from '../src/sim/moments';
import { MOUNTAINS, dailySeed } from '../src/sim/mountains';
import { driftsOf } from '../src/sim/gablefall';
import { turnsOf } from '../src/sim/oldrun';
import { type RunRecord, isWindowRecord, recordFromString, recordToString, replayRecord, simConfigOf } from '../src/sim/replay';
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

/** FNV-1a (32 bits) of a string, as hex: a digest of every lamp of a course's lines, to the last digit. */
function digest(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

describe("the window's lines on Gablefall and the Old Run (mech.ts)", () => {
  it('without the window every line stands where round 11 hung it, lamp for lamp', () => {
    const gable = courseFor(mountain('gablefall').seed);
    const old = courseFor(mountain('oldrun').seed);
    expect(at(lampLines(gable))).toEqual(['1:roof:1:1706,1719,1732,1745,1758', '2:roof:1:2538,2551,2564,2577,2590']);
    expect(at(lampLines(old))).toEqual(['2:glaze:1:2259,2272,2285,2298,2311']);
  });

  it("round 11's lines on the eight, three Dailies and a Cup are 283f274f's to the last digit of every lamp", () => {
    // (Each digest is of JSON.stringify(lampLines(courseFor(seed))) on an export of 283f274f, before this lane: the
    // window adds a cache beside round 11's and never writes to it.)
    const before: Record<string, string> = {
      pinecrest: '1adc2453',
      frostfang: '1d0f2a54',
      ember: '9eea98f9',
      sakura: 'bfd67c49',
      lanternfall: '9aacfa43',
      oldrun: 'e614f1be',
      gullhaven: '576e5ed1',
      gablefall: '3c054684',
      '2026-12-09': '82541af8',
      '2026-12-13': 'f99a13ea',
      '2027-01-01': '0c7daeb7',
      '2026-W50': 'd8a93198',
    };
    const seeds: [string, number][] = [...MOUNTAINS.map((m) => [m.id, m.seed] as [string, number]), ...['2026-12-09', '2026-12-13', '2027-01-01'].map((d) => [d, dailySeed(d)] as [string, number]), ['2026-W50', cupSeed('2026-W50')]];
    expect(seeds.length).toBe(12);
    for (const [k, seed] of seeds) {
      const c = courseFor(seed);
      // (Asked inside the window first, so a window line that leaked into round 11's cache would show.)
      lampLines(c, 110, true);
      expect(digest(JSON.stringify(lampLines(c))), k).toBe(before[k]);
    }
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

  it("the window's lines on Gablefall and the Old Run, every lamp to the millimetre, and their constants", () => {
    // (The critics' recheck, w4: the window's own lines frozen as wave B leaves them. They move only with the window's
    // contents, as r12winprint's prints do: re-pin here with the reason in the notes.)
    expect(GLAZE_W_U).toEqual([0.4, 0.66, 0.8, 0.56, 0.42]);
    expect([GLAZE_W_FROM, GLAZE_W_TO, STREET_LEAD, STREET_OFF]).toEqual([0.34, 0.85, 12, 1.5]);
    const r = (v: number): number => Math.round(v * 1000) / 1000;
    const of = (id: string): Any => lampLines(courseFor(mountain(id).seed), 110, true).map((l) => [l.ground, l.side, l.lamps.map((p) => [r(p.x), r(p.y), r(p.z), r(p.ry)])]);
    expect(of('gablefall')).toEqual([
      ['street', -1, [[-1.494, -329.6, 1590, 1.2], [-1.334, -332.46, 1603, 1.2], [-0.87, -335.32, 1616, 1.2], [-0.176, -338.18, 1629, 1.2], [0.549, -341.04, 1642, 1.2]]],
      ['roof', 1, [[13.35, -348.035, 1706, 1.2], [12.691, -350.965, 1719, 1.2], [11.953, -353.565, 1732, 1.2], [11.357, -356.615, 1745, 1.2], [11.05, -359.525, 1758, 1.2]]],
      ['roof', 1, [[7.933, -506.905, 2538, 1.2], [8.554, -509.965, 2551, 1.2], [9.34, -512.875, 2564, 1.2], [10.107, -515.475, 2577, 1.2], [10.678, -518.465, 2590, 1.2]]],
    ]);
    expect(of('oldrun')).toEqual([['glaze', 1, [[39.159, -647.786, 2268.575, 1.719], [41.918, -650.046, 2281.664, 2.249], [42.135, -652.67, 2294.752, 2.534], [38.527, -657.997, 2307.84, 2.045], [33.437, -662.361, 2320.929, 1.76]]]]);
  });

  it("no window glaze lamp hangs on one of the bend's gold sparks (the critics' recheck, p6)", () => {
    const c = courseFor(mountain('oldrun').seed);
    for (const l of lampLines(c, 110, true)[0].lamps) {
      let near = Infinity;
      for (let k = Math.floor(l.z / CHUNK_LEN) - 1; k <= Math.floor(l.z / CHUNK_LEN) + 1; k++)
        for (const s of c.chunk(k).lights) near = Math.min(near, Math.hypot(l.x - s.x, l.z - s.z, l.y - (c.ground(s.x, s.z) + s.hover)));
      // (At 0.7 up the wall the third lamp stood 1.2 m from the fourth spark and level with it; at 0.8, 1.55 m.)
      expect(near, `lamp at ${Math.round(l.z)} m`).toBeGreaterThan(1.5);
    }
  });

  it('the five, Gullhaven, every Daily and a Cup hang the same lines inside the window as out of it', () => {
    for (const m of MOUNTAINS) if (m.id !== 'gablefall' && m.id !== 'oldrun') expect(at(lampLines(courseFor(m.seed), 110, true)), m.id).toEqual(at(lampLines(courseFor(m.seed))));
    for (const [k, seed] of [...['2026-12-09', '2026-12-13', '2027-01-01'].map((d) => [d, dailySeed(d)] as const), ['2026-W50', cupSeed('2026-W50')] as const]) {
      const c = courseFor(seed);
      expect(at(lampLines(c, 110, true)), k).toEqual(at(lampLines(c)));
    }
    // (The critics' recheck, w11: and with a first gate moved, the lines stand where round 11 hung them, clear of it:
    // the table's places, and Lanternfall's 575 m, which waits on the arches' draw order, r12gates HELD.)
    for (const [id, z] of Object.entries({ lanternfall: 575, ...FIRST_GATE_Z })) {
      const c = courseFor(mountain(id).seed);
      expect(at(lampLines(c, z, true)), `${id} at ${z}`).toEqual(at(lampLines(c)));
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

/** The bot's ride, recorded as the game records a run, to z or the line; with whether it took the first gate's charm
 *  and the ground of each line it took a lamp on. */
function botRun(cfg: SimConfig, skill: number, k: number, toZ: number): { rec: RunRecord; hash: number; sim: Any; gate0: boolean; lamps: string[] } {
  const sim = new Sim(cfg) as Any;
  const bot = new Bot(sim, { skill, seed: (cfg.seed ^ Math.round(skill * 1000) ^ (k * 7919)) >>> 0, sled: cfg.sled, name: 'Lab', charmPool: POOL } as Any) as Any;
  const r = new InputRecorder();
  let gate0 = false;
  const lamps: string[] = [];
  while (sim.s.z < toZ && sim.tick < 60 * 200 && !sim.s.crashed && !sim.finished) {
    const b = bot.input();
    r.push(b);
    sim.step(b);
    bot.observe();
    for (const e of sim.events as Any[]) {
      if (e.type === 'charm' && e.gate === 0) gate0 = true;
      if (e.type === 'mech' && e.what === 'lamp') lamps.push(sim.mx.lines.find((l: Any) => l.index === e.line)?.ground ?? '?');
    }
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
  return { rec, hash: sim.hash(), sim, gate0, lamps };
}

/** The rides (roll, skill) the replay tests take, from 40 a mountain (k 0 to 9, skills 0.45, 0.6, 0.8, 0.9), each one
 *  that does what its mountain's window changed (shots/r12/f3/batch8.log, the first job): Gablefall's two light the
 *  street line, the Old Run's take four glaze lamps and light the line, Lanternfall's take the first gate's charm. */
const RIDES_GABLEFALL: [number, number][] = [[2, 0.6], [5, 0.9]];
const RIDES_OLDRUN: [number, number][] = [[2, 0.9], [0, 0.45]];
const RIDES_LANTERNFALL: [number, number][] = [[2, 0.6], [5, 0.9]];

describe('window rides through the new lines, the market and the first gate replay to their own hash', () => {
  // (The critics' recheck, w5: each ride does what the window changed on its mountain, and says so. Gablefall's takes
  // a lamp of the street line, the Old Run's a lamp of the glaze line, and each takes the first gate's charm where the
  // table puts the gate: 575 m on Lanternfall from run 2, 110 m on the other two.)
  const CASES: [string, number, [number, number][], string | null][] = [
    ['gablefall', 1800, RIDES_GABLEFALL, 'street'],
    ['oldrun', 2400, RIDES_OLDRUN, 'glaze'],
    ['lanternfall', 700, RIDES_LANTERNFALL, null],
  ];
  for (const [id, toZ, rides, ground] of CASES) {
    it(`${id}: a bot's window ride to ${toZ} m${ground ? `, through a lamp of the ${ground} line,` : ''} and through the first gate, recorded, replays to its hash and score`, () => {
      for (const [k, skill] of rides) {
        const live = botRun({ seed: mountain(id).seed, chaos: roll(k), sled: k % 3, charmPool: POOL, mech: { lines: true }, window: true }, skill, k, toZ);
        expect(live.sim.s.z, `${id} ${k}`).toBeGreaterThan(toZ - 1);
        expect(live.sim.charmGates[0].z, `${id} ${k}`).toBe(FIRST_GATE_Z[id] ?? START_GATE_Z);
        expect(live.gate0, `${id} ${k}: the first gate's charm`).toBe(true);
        if (ground) expect(live.lamps.filter((g) => g === ground).length, `${id} ${k}: lamps ${live.lamps.join(' ')}`).toBeGreaterThan(0);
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

  it('each pop down the market street is the shortest of AWNING_HOLDS whose flight reaches the next awning (traced)', () => {
    const def = mountain('gablefall');
    const c = courseFor(def.seed) as Any;
    let pops = 0;
    let shorter = 0;
    for (const skill of [0.6, 0.9])
      for (let v = 0; v < 3; v++)
        for (let i = 0; i < 4; i++) {
          const seed = 4321 + i * 53;
          const chaos = rollForVariant(c, { mood: 0, event: 0, seed: (0x1234 + seed * 2654435761) >>> 0 } as Any, v);
          const sim = new Sim({ seed: def.seed, chaos, sled: 0, charmPool: POOL, mech: { lines: true }, window: true }) as Any;
          const bot = new Bot(sim, { skill, seed: (def.seed ^ Math.round(skill * 1000) ^ (i * 7919)) >>> 0, sled: 0, name: 'Lab', charmPool: POOL } as Any) as Any;
          const p = sim.plays.find((q: Any) => q.key === 'marketday');
          // Every pop the bot sizes there: the hold it commits, against every hold of the list read off its own flights.
          const pop0 = bot.awningPop.bind(bot);
          const commit0 = bot.commitPop.bind(bot);
          let held = -1;
          bot.commitPop = (P: number, R: number) => {
            held = R - P;
            commit0(P, R);
          };
          bot.awningPop = (now: number, apply: number, zp: number, play: Any) => {
            const next = play.targets.find((t: Any) => t.z > zp + 8)?.z ?? -1;
            const tries = AWNING_HOLDS.map((h) => {
              const f = bot.popFlight(now, apply + h, apply);
              return { h, open: f.clearance >= 0.3 && bot.lines.edgeExcess(f.x, f.z) <= -1.2 && f.z <= play.z1 - 4, reaches: next < 0 || f.z >= next - 2 };
            });
            held = -1;
            const took = pop0(now, apply, zp, play);
            const open = tries.filter((t) => t.open);
            expect(took).toBe(open.length > 0);
            if (!took) return took;
            pops++;
            const want = open.find((t) => t.reaches) ?? open[open.length - 1];
            expect(held).toBe(want.h);
            // (No shorter hold of the list was open and reached it: the one taken is the least that lands there.)
            expect(tries.some((t) => t.h < held && t.open && t.reaches)).toBe(false);
            if (want.h < AWNING_HOLDS[AWNING_HOLDS.length - 1]) shorter++;
            return took;
          };
          while (!sim.s.crashed && !sim.finished && sim.s.z < p.z1 + 10 && sim.tick < 60 * 200) {
            sim.step(bot.input());
            bot.observe();
          }
        }
    // (The bots pop down the street on most rides, and most pops are shorter than the longest hold.)
    expect(pops).toBeGreaterThan(20);
    expect(shorter / pops).toBeGreaterThan(0.5);
  }, 120_000);
});

describe("the bundled pools meet wave B's changes (F3, DECISIONS 454 item 2: medals and the best's pay read on them)", () => {
  // (Turned round at F3, notes/r12-p1.md: until then not one bundled record carried the window. Now the pools are made
  // on it, so every pool ghost meets the moved gate, the window's lines and the window's bot, and the medals and the
  // best's pay are read on them. Round 11's pools are kept in tests/fixtures/pools-r11, and carry none.)
  const read = (dir: string): Record<string, { record: string }[]> =>
    Object.fromEntries(
      readdirSync(dir)
        .filter((f) => f.endsWith('.json'))
        .map((f) => [f.replace(/\.json$/, ''), (JSON.parse(readFileSync(join(dir, f), 'utf8')) as { ghosts: { record: string }[] }).ghosts]),
    );

  it('every bundled record carries the window, so every pool ghost meets the moved gate, the window lines and the window bot', () => {
    const pools = read(join(process.cwd(), 'src/data/ghosts'));
    expect(Object.keys(pools).sort()).toEqual(MOUNTAINS.map((m) => m.id).sort());
    let n = 0;
    for (const [id, ghosts] of Object.entries(pools))
      for (const g of ghosts) {
        expect(isWindowRecord(g.record), id).toBe(true);
        n++;
      }
    expect(n).toBeGreaterThan(300);
  });

  it("every Lanternfall pool record rides its first gate at 575 m, where a window run from a save's run 2 draws its arches", () => {
    // (DECISIONS 508: a run with the big walls stands no gate, so this is read on the core ride's pools, and the pools the
    // game carries now meet none on any mountain.)
    for (const [id, now] of Object.entries(read(join(process.cwd(), 'src/data/ghosts')))) expect(new Sim(simConfigOf(recordFromString(now[0].record))).charmGates, id).toEqual([]);
    const ghosts = read(join(process.cwd(), 'tests/fixtures/pools-core')).lanternfall;
    expect(ghosts.length).toBeGreaterThan(40);
    for (const g of ghosts) {
      const rec = recordFromString(g.record);
      // (A pool rider is never a save's first run: firstRun is not in its record, so its first gate is the table's.)
      expect(rec.firstRun).toBeUndefined();
      expect(new Sim(simConfigOf(rec)).charmGates[0].z).toBe(FIRST_GATE_Z.lanternfall);
    }
  });

  it("round 11's pools, kept, carry no record with the window", () => {
    const pools = read(join(process.cwd(), 'tests/fixtures/pools-r11'));
    expect(Object.keys(pools).length).toBe(8);
    for (const [id, ghosts] of Object.entries(pools)) for (const g of ghosts) expect(isWindowRecord(g.record), id).toBe(false);
  });
});

/** The course's set pieces as planned (moments.ts planMoments, through a sim's plays: the roll's variant moves none). */
function Any0(c: Any): Any[] {
  return (new Sim({ seed: c.seed, chaos: roll(0), sled: 0, charmPool: POOL }) as Any).plays;
}

/** A scratch Gablefall window pool's run (generate-ghosts.ts's seed, run 221 of 221, the bot at 0.95, not kept) made on
 *  c91bd61e, where the window read a house front's wall at a landing: it came down on Market Day's street 3 cm from the
 *  house front it was drifting toward (1,345.9 m), the slope across read the wall a tick away, and it left the street at
 *  362 m/s, flew 74.5 s to 6.8 km over the roofs and landed a 106 half-turn spin at the finish for 17,787,578
 *  (notes/r12-f3.md, the pool's expert band). */
const FLEW =
  'R1MEChnN4FsAAH7YURMFAR8AALpqDwGlcQAABVJpZGVy____cAQeFBQEAwMBCE4DIhMCAwwEFwAGAwcAAgIOBA0FFwQLgwQCgwQCgwQQBQ0UDRMkFQoUHhMNBAUUBBAiFBoECRQFBEMDCwSCARSYAQQBABAEFBQFBIsBFOQBBD0UEgQPFA4EAwMBEzADARADEygDDgAIBAsACwRMCBQEDRQFBJIBFCETJBQdNEw1EBUmBQEYGxALGAcIDRgBFQ0FAAQKRAIEHQUeBBgCCgMQBAcUDBUUBAMDARMEGC4ILRgBEwQDEwQHAwEQAxOeAQMREAAEAwMBEAMTYwMjEwEDBBMABAMFARgDFYsBBQ0EARQCBAIU4wYTJhSnARMFFFYTCRQpEwcUFxMFFBgTBRTiFRMOFA8TExQTExMUDRMNFA0TDRQOExcUFRMPFA4TEhQuExgUKgQLBQpFAgUgBAoUhgEEAkQCBBEUW1QCFAQEWEQCBDhEAgQm';

describe('a landing a tick from a house front (the window)', () => {
  it('reads the street level, not the wall: the run that left Market Day at 362 m/s stays near the snow', () => {
    const rec = recordFromString(FLEW);
    expect(rec.window).toBe(true);
    let vy = 0;
    let high = 0;
    replayRecord(rec, (sim: Sim) => {
      const s = (sim as Any).s;
      if (s.z > 1340 && s.z < 1352 && s.vy > vy) vy = s.vy;
      const h = s.y - sim.course.ground(s.x, s.z);
      if (h > high) high = h;
    });
    expect(vy).toBeLessThan(40);
    expect(high).toBeLessThan(60);
  });
});
