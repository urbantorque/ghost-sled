import { describe, expect, it } from 'vitest';
import { Bot } from '../src/bot/bot';
import { GATE_LATE_M, GATE_SOON_M, GATE_TIP_M, HintCoach, type HintCounts, type HintFrame, type HintStep } from '../src/game/hints';
import { Teacher } from '../src/game/teach';
import { holdGateZ, NEWS_MS, NEWS_SETTLE_MS, RANK, ROW_LEAD_S, ROW_S, rowDue, rowFrom, rowReserveDue, rowReserveFrom, Voice, type Ask } from '../src/game/voice';
import { COAST_REACH_M, rowSpeed } from '../src/render/archtags';
import { FIRST_GATE_Z, START_GATE_Z } from '../src/sim/charms';
import { DRAFT_BIT, packInput, STEER_CENTER } from '../src/sim/input';
import { coastFrom, coastSeconds, coastTable } from '../src/sim/moments';
import { MOUNTAINS } from '../src/sim/mountains';
import { Sim, type SimConfig } from '../src/sim/sim';
import type { HintKind } from '../src/ui/contract';

// Round 12 (q2): the critics' second recheck of f3's window (shots/r12/critics/recheck2-f3-stills.json e2 and e3,
// recheck2-f3-code.json d6), on the gate's row and the gate's tip.
//   e3: on run 2's held start the row of Gullhaven's first gate (110 m) stood about 2 s, not 3. The sled gathers speed all
//       the way to that gate, so three seconds at the speed now are well under three seconds to the gate, and the Voice's
//       1.5 s clear before the row, reckoned the same way, was under a second: a new thing just before it held the row on.
//       Both are now reckoned by the coast the course gives the sled as well (voice.ts rowDue, archtags.ts coastTo), at the
//       speed the sled will have (archtags.ts rowSpeed: a wake's slingshot, the sixth sitting's touch start on Gullhaven).
//   e2: in f3's fastest ride at 575 m the gate's tip went a frame before its charm was taken, with no check.
//   d6: with no start hold (575 m), the boost's tip could take the gate's second.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const POOL = (1 << 24) - 1;
const DT = 1 / 60;
/** A run past a save's first, inside the window (as the game rides run 2: sim.ts gate0). */
const run2 = (seed: number): SimConfig => ({ seed, chaos: { mood: 0, event: 0, seed: 77 }, sled: 0, charmPool: POOL, mech: { lines: true }, window: true });

describe('the coast read from a table (moments.ts coastTable, coastFrom)', () => {
  it('gives coastSeconds’s seconds over a gate’s reach, to within a few hundredths', () => {
    for (const m of MOUNTAINS) {
      const sim = new Sim(run2(m.seed)) as Any;
      const gz = sim.charmGates[0].z;
      const t = coastTable(sim.course, gz - COAST_REACH_M, gz, true);
      // (Points before the gate, inside its reach: a 110 m gate's are 0, 20, 45 and 70 m; Lanternfall's 575 m from run 2
      // is past the reach from the start, where the game reckons the row by its speed alone, archtags.ts coastTo.)
      for (const [back, v] of [[110, 14], [90, 18], [65, 22], [40, 28]] as const) {
        const z = gz - back;
        const a = coastFrom(t, z, gz, v);
        const b = coastSeconds(sim.course, z, gz, v, true);
        expect(Math.abs(a - b), `${m.id} ${z} m`).toBeLessThan(0.06);
      }
    }
  });

  it('reads nothing past its reach: the row is reckoned by its speed alone there', () => {
    expect(rowDue(COAST_REACH_M + 50, 20, Infinity)).toBe(false);
    expect(rowDue(50, 20, Infinity)).toBe(true);
    expect(rowDue(80, 20, ROW_LEAD_S)).toBe(true);
    expect(rowReserveDue(80, 20, ROW_LEAD_S + NEWS_MS / 1000)).toBe(true);
    expect(rowReserveDue(rowReserveFrom(20), 20, Infinity)).toBe(true);
    // (The settle, and the frames round it: the row stands 167 to 183 ms after its due.)
    expect(ROW_LEAD_S - ROW_S).toBeGreaterThanOrEqual((NEWS_SETTLE_MS + 2 * (1000 / 60)) / 1000);
  });
});

/** One ride to the first gate, the Voice settled each frame as the game does (voice.frame, then the arch tags' draw), with
 *  a new thing asked at every chance it has: the row is due by rowDue, and stands from its due, and when the gate is met.
 *  `leave`: a wake ridden from the start is left this far (m) before the gate (its slingshot paid there). */
function heldStart(seed: number, ride: Ride, rush: boolean): { gz: number; dueAt: number; standAt: number; crossAt: number; byOld: number; held: boolean } {
  const sim = new Sim(run2(seed)) as Any;
  const bot = ride.bot === null ? null : (new Bot(sim, { skill: ride.bot, seed: (seed ^ 77) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL } as Any) as Any);
  const g = sim.charmGates[0];
  const gz = g.z;
  const held = holdGateZ(sim) === gz;
  const v = new Voice();
  v.start(2);
  const table = coastTable(sim.course, gz - COAST_REACH_M, gz, true);
  const row: Ask = { id: 'row', place: 'low', rank: RANK.row, words: 'longer combos / a free hit / follow for light', hush: 'line' };
  let dueAt = -1;
  let standAt = -1;
  let crossAt = -1;
  let byOld = -1;
  // (The rush: a new thing on the callout line whenever one may go, each standing half a second: what the start's first
  // seconds could hold, at its worst.)
  let k = 0;
  let upAt = -1;
  while (sim.tick < 60 * 20 && !sim.s.crashed) {
    const t = (sim.tick * 1000) / 60;
    v.frame(t);
    if (rush && t >= 500) {
      const a: Ask = { id: `rush:${k}`, place: 'top', rank: RANK.landing, words: `word ${String.fromCharCode(97 + (k % 26))}${k}` };
      if (upAt < 0 || t - upAt < 500) {
        if (v.state(a) && upAt < 0) upAt = t;
      } else {
        k++;
        upAt = -1;
      }
    }
    const z = sim.s.z;
    const speed = sim.s.speed;
    const dz = gz - z;
    if (g.lane >= 0 || dz <= 0) {
      crossAt = sim.tick;
      break;
    }
    // (As world.ts gives the arch tags: the speed the sled will have.)
    const ahead = rowSpeed(sim);
    const secs = dz <= COAST_REACH_M ? coastFrom(table, z, gz, ahead) : Infinity;
    const due = dueAt >= 0 || rowDue(dz, ahead, secs);
    if (!due && rowReserveDue(dz, ahead, secs)) v.reserve(RANK.row);
    if (due && dueAt < 0) dueAt = sim.tick;
    if (dz <= rowFrom(speed) && byOld < 0) byOld = sim.tick;
    if (due && dz >= 3 && v.state(row) && standAt < 0) standAt = sim.tick;
    // (In a wake: the draft bit, as the app sets it behind a rider; left at `leave`.)
    const wake = ride.wake === true && dz > (ride.leave ?? 0);
    const b = bot ? (bot.input() & ~DRAFT_BIT) | (wake ? DRAFT_BIT : 0) : packInput(STEER_CENTER, ride.tuck, wake, false);
    sim.step(b);
    if (bot) bot.observe();
  }
  return { gz, dueAt, standAt, crossAt, byOld, held };
}

type Ride = { name: string; bot: number | null; tuck: boolean; wake?: boolean; leave?: number };
const RIDES: Ride[] = [
  { name: 'straight', bot: null, tuck: false },
  { name: 'tucked', bot: null, tuck: true },
  { name: 'tucked in a wake', bot: null, tuck: true, wake: true },
  // (The sixth sitting's touch start on Gullhaven: a ghost's wake from the start, left at 88 m with 26 m/s, the gate met
  // at 32: a wake left inside the row's three seconds.)
  { name: 'in a wake left 22 m before', bot: null, tuck: false, wake: true, leave: 22 },
  { name: 'in a wake left 45 m before', bot: null, tuck: false, wake: true, leave: 45 },
  { name: 'tucked in a wake left 30 m before', bot: null, tuck: true, wake: true, leave: 30 },
  { name: 'tucked in a wake left 60 m before', bot: null, tuck: true, wake: true, leave: 60 },
  { name: 'a bot at 0.6 in a wake left 22 m before', bot: 0.6, tuck: false, wake: true, leave: 22 },
  { name: 'a bot at 0.9 in a wake left 30 m before', bot: 0.9, tuck: false, wake: true, leave: 30 },
  { name: 'a bot at 0.3', bot: 0.3, tuck: false },
  { name: 'a bot at 0.6', bot: 0.6, tuck: false },
  { name: 'a bot at 0.9', bot: 0.9, tuck: false },
];

describe("e3: run 2's held start, the row of every mountain's first gate (110 m)", () => {
  it('every mountain holds run 2 for its first gate at 110 m', () => {
    for (const m of MOUNTAINS) {
      const sim = new Sim(run2(m.seed)) as Any;
      expect(sim.charmGates[0].z, m.id).toBe(FIRST_GATE_Z[m.id] ?? START_GATE_Z);
      if (sim.charmGates[0].z === START_GATE_Z) expect(holdGateZ(sim), m.id).toBe(START_GATE_Z);
    }
  });

  for (const m of MOUNTAINS) {
    it(`${m.id}: the row stands from its due, a news settle at most, and three seconds or more before the gate, with a new thing asked at every chance`, () => {
      for (const ride of RIDES) {
        for (const rush of [false, true]) {
          const r = heldStart(m.seed, ride, rush);
          if (!r.held) continue;
          const tag = `${m.id} ${ride.name}${rush ? ' rushed' : ''}`;
          expect(r.crossAt, tag).toBeGreaterThan(0);
          expect(r.dueAt, tag).toBeGreaterThanOrEqual(0);
          // Due no later than three seconds at the speed now would have had it.
          expect(r.dueAt, tag).toBeLessThanOrEqual(r.byOld);
          // Granted at its due: the news settle and a frame.
          expect(r.standAt, tag).toBeGreaterThanOrEqual(r.dueAt);
          expect(((r.standAt - r.dueAt) * 1000) / 60, tag).toBeLessThanOrEqual(NEWS_SETTLE_MS + 2 * (1000 / 60));
          // And whole three seconds before the gate is met.
          expect((r.crossAt - r.standAt) / 60, tag).toBeGreaterThanOrEqual(ROW_S);
        }
      }
    });
  }
});

// ---------------------------------------------------------------------------------------------------------------- tips

const ground = (o: Partial<HintFrame> = {}): HintFrame => ({
  dt: DT,
  timer: 15,
  steered: false,
  grounded: true,
  drifting: false,
  action: false,
  drafting: false,
  airTicks: 0,
  ttl: Infinity,
  runs: 1,
  z: 500,
  kickerAhead: false,
  lipIn: Infinity,
  straight: true,
  bend: false,
  heldLip: false,
  draftTarget: false,
  chased: false,
  ...o,
});

/** Steps frames until `until` says stop, returning each change (with the gate's distance then). */
function ride(c: HintCoach, h: HintCounts, frame: (i: number) => HintFrame, n: number): Array<{ i: number; show: HintKind | null; gateIn: number; st: HintStep }> {
  const out: Array<{ i: number; show: HintKind | null; gateIn: number; st: HintStep }> = [];
  for (let i = 0; i < n; i++) {
    const f = frame(i);
    const st = c.step(f, h);
    for (const k of st.learned) h[k] = Math.max(1, h[k] ?? 0);
    if (st.show !== undefined) out.push({ i, show: st.show, gateIn: f.gateIn ?? Infinity, st });
  }
  return out;
}

describe("e2: the gate's tip stands until its gate is ridden", () => {
  // A gate at 575 m met at 40 m/s (f3's fastest ride: 39 to 42 m/s), the tip unknown on run 2.
  const pace = 40 / 60;
  const at = (i: number, from: number): number => from - i * pace;

  it('through a card, a hop, a rider by and its six seconds, until the frame its charm is taken', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1 };
    const c = new HintCoach();
    const from = 90;
    const n = Math.ceil(from / pace);
    const seen = ride(c, h, (i) => {
      const gateIn = at(i, from);
      // A first-time card at 30 m (the lantern's, a combo's), a hop at 20 m, a rider leaving 10 m at 15 m.
      return ground({ gateIn, busy: gateIn < 30 && gateIn > 26, grounded: !(gateIn < 20 && gateIn > 17), airTicks: gateIn < 20 && gateIn > 17 ? 12 : 0, near: gateIn > 15 });
    }, n);
    expect(seen.map((x) => x.show)).toEqual(['charm']);
    expect(seen[0].gateIn).toBeLessThanOrEqual(GATE_TIP_M);
    expect(seen[0].gateIn).toBeGreaterThan(GATE_TIP_M - 1);
    // Up at the crossing: the app ticks it as the charm is taken (app.ts markHint, then drop()).
    expect(c.shown).toBe('charm');
    // Ridden, the next gate far off: it is over.
    c.drop();
    expect(c.step(ground({ gateIn: Infinity }), h).show).toBeUndefined();
    expect(c.shown).toBeNull();
  });

  it('a slow approach keeps it up past its six seconds, to the gate', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1 };
    const c = new HintCoach();
    const slow = 8 / 60;
    const seen = ride(c, h, (i) => ground({ gateIn: GATE_TIP_M - 1 - i * slow }), Math.floor((GATE_TIP_M - 1) / slow));
    expect(seen.map((x) => x.show)).toEqual(['charm']);
    expect(c.shown).toBe('charm');
  });

  it('a chase or a tumble still takes it, and a lip’s jump', () => {
    const h: HintCounts = { steer: 1, crouch: 1, dash: 1 };
    const c = new HintCoach();
    ride(c, h, (i) => ground({ gateIn: 58 - i * pace }), 30);
    expect(c.shown).toBe('charm');
    expect(c.step(ground({ gateIn: 30, tumbling: true }), h).show).toBeNull();
    const d = new HintCoach();
    ride(d, h, (i) => ground({ gateIn: 58 - i * pace }), 30);
    expect(d.step(ground({ gateIn: 30, action: true, lipIn: 0.8, kickerAhead: true }), h).show).toBe('pop');
  });
});

describe("d6: the gate's tip wins over the boost's while its gate is coming", () => {
  const pace = 40 / 60;

  it('a lit cell before the gate: no boost tip inside GATE_SOON_M, the gate’s from 60 m to the gate', () => {
    // Run 2, the boost not yet learned, a cell lit from 200 m out; the field near until 100 m.
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    const c = new HintCoach();
    const from = 110;
    const seen = ride(c, h, (i) => ground({ gateIn: from - i * pace, lit: true, near: from - i * pace > 100 }), Math.ceil(from / pace));
    expect(seen.map((x) => x.show)).toEqual(['charm']);
    expect(seen[0].gateIn).toBeLessThanOrEqual(GATE_TIP_M);
    expect(c.shown).toBe('charm');
  });

  it('a boost tip up before the gate came near gives the gate’s the lane at once', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    const c = new HintCoach();
    const from = 220;
    const seen = ride(c, h, (i) => ground({ gateIn: from - i * pace, lit: true }), Math.ceil(from / pace));
    expect(seen.map((x) => x.show)).toEqual(['dash', 'charm']);
    expect(seen[0].gateIn).toBeGreaterThan(GATE_SOON_M);
    expect(seen[1].gateIn).toBeLessThanOrEqual(GATE_TIP_M);
    expect(seen[1].gateIn).toBeGreaterThan(GATE_TIP_M - 1);
    expect(c.shown).toBe('charm');
  });

  it('once the gate is ridden, the boost may come again', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    const c = new HintCoach();
    ride(c, h, (i) => ground({ gateIn: 58 - i * pace, lit: true }), Math.ceil(58 / pace));
    expect(c.shown).toBe('charm');
    c.drop();
    const after = ride(c, h, () => ground({ gateIn: Infinity, lit: true }), 60 * 8);
    expect(after[0]?.show).toBe('dash');
  });

  it("in the sim: Lanternfall's 575 m (the window's table, f3), a lit cell before it, the tip up until the charm is taken", () => {
    const places = FIRST_GATE_Z as Record<string, number>;
    const had = places.lanternfall;
    places.lanternfall = 575;
    try {
      const m = MOUNTAINS.find((x) => x.id === 'lanternfall')!;
      let met = 0;
      for (const skill of [0.3, 0.5, 0.7, 0.9]) {
        const sim = new Sim(run2(m.seed)) as Any;
        expect(sim.charmGates[0].z).toBe(575);
        expect(holdGateZ(sim)).toBe(-1);
        const bot = new Bot(sim, { skill, seed: (m.seed ^ 91) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL } as Any) as Any;
        const teach = new Teacher();
        const c = new HintCoach();
        const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
        const shows: Array<{ k: HintKind | null; gateIn: number }> = [];
        let atTake: HintKind | null | undefined;
        let shownAtCross: HintKind | null | undefined;
        while (sim.tick < 60 * 40 && !sim.s.crashed && sim.charmGates[0].lane < 0) {
          sim.step(bot.input());
          bot.observe();
          // (A cell lit before the gate: the lantern's first.)
          if (sim.s.z >= 400 && sim.s.lantern < 100) sim.s.lantern = 100;
          // (The frame's events first, as app.ts frameRun handles them before the coach: a charm taken is its tip done.)
          for (const e of sim.events) {
            if (e.type === 'charm') {
              atTake = c.shown;
              if (e.id >= 0 && c.shown === 'charm') c.drop();
            }
          }
          if (sim.charmGates[0].lane >= 0) shownAtCross = atTake ?? c.shown;
          const s = sim.s;
          const st = c.step(ground({ timer: sim.tick / 60, z: s.z, grounded: s.grounded, airTicks: s.grounded ? 0 : 12, drifting: s.drifting, lit: s.lantern >= 100, cells: Math.floor(s.lantern / 100), dashed: sim.stats.dashes > 0, gateIn: teach.gateIn(sim), tumbling: s.tumble > 0 }), h);
          if (st.show !== undefined) shows.push({ k: st.show, gateIn: teach.gateIn(sim) });
        }
        const tag = `skill ${skill}`;
        expect(sim.s.crashed, tag).toBe(false);
        // No boost tip came inside GATE_SOON_M of the gate.
        expect(shows.filter((x) => x.k === 'dash' && x.gateIn <= GATE_SOON_M && x.gateIn > GATE_LATE_M), tag).toEqual([]);
        // The gate's came at 60 m or under, and was up when its gate was ridden.
        // (A ride in the air from before 60 m to the gate has no moment for it: tips start on the snow.)
        const gate = shows.find((x) => x.k === 'charm');
        if (!gate) continue;
        met++;
        expect(gate.gateIn, tag).toBeLessThanOrEqual(GATE_TIP_M);
        expect(shownAtCross, tag).toBe('charm');
      }
      expect(met).toBeGreaterThanOrEqual(2);
    } finally {
      if (had === undefined) delete places.lanternfall;
      else places.lanternfall = had;
    }
  });
});
