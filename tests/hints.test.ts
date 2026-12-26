import { describe, expect, it } from 'vitest';
import { BOOST_CALM_S, BOOST_DONE_S, BOOST_SETTLE_S, BOOST_SHOWS, BOOST_UP_S, COMBO_AFTER_S, CROUCH_HELD_S, CROUCH_UP_S, GAP_S, GATE_TIP_M, HINT_HOLD_S, HintCoach, JUMP_AIR_TICKS, LAND_SHOWS, LENS_WAIT_S, LIP_SHOWS, REST_S, RETIRE_RING_RUNS, RETIRE_RUNS, STEER_REST_S, STEER_SHOWS, STEER_UP_S, TIP_READ_S, TIP_RETIRE_RUNS, TRACKS_AFTER_RUN1_S, TRACKS_AFTER_S, TRACKS_HELD_S, TRACKS_OFF_S, WAKE_HOLD_S, type HintCounts, type HintFrame, type HintStep } from '../src/game/hints';
import { defaultSave, merge } from '../src/game/save';
import type { HintKind } from '../src/ui/contract';

// Round 10 (D1): the lessons by run. Run 1 steer, crouch and jump, one at a time, each at its moment; run 2 the boost;
// run 3 the landing; run 4 on one new lesson a run. Nothing repeats in a burst; a lesson done or untaken goes.

const DT = 1 / 60;
const ground = (o: Partial<HintFrame> = {}): HintFrame => ({
  dt: DT,
  timer: 10,
  steered: false,
  grounded: true,
  drifting: false,
  action: false,
  drafting: false,
  airTicks: 0,
  ttl: Infinity,
  runs: 3,
  z: 2000,
  kickerAhead: false,
  lipIn: Infinity,
  straight: true,
  bend: false,
  heldLip: false,
  draftTarget: false,
  chased: false,
  ...o,
});
const air = (ttl: number, o: Partial<HintFrame> = {}): HintFrame => ground({ grounded: false, airTicks: 30, ttl, ...o });

/** Steps `secs` of frames, returning every change in order (with what the step said). */
function play(c: HintCoach, h: HintCounts, frames: (i: number) => HintFrame, secs: number, seen: HintCounts = {}): Array<{ t: number; show: HintKind | null; st: HintStep }> {
  const out: Array<{ t: number; show: HintKind | null; st: HintStep }> = [];
  for (let i = 0; i < Math.round(secs * 60); i++) {
    const st = c.step(frames(i), h, seen);
    for (const k of st.learned) h[k] = Math.max(1, h[k] ?? 0);
    if (st.show !== undefined) out.push({ t: i * DT, show: st.show, st });
  }
  return out;
}
const shows = (xs: Array<{ show: HintKind | null }>): Array<HintKind | null> => xs.map((x) => x.show);

describe('the tracks (DECISIONS 527)', () => {
  // A rider who can steer, on open snow with a track in reach for as long as the run has been on.
  const done: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1, wall: 2 };
  const open = (runs: number, from: number, o: Partial<HintFrame> = {}) => (i: number): HintFrame => ground({ runs, timer: from + i * DT, offTracks: i * DT, ...o });

  it('says they are faster to a rider on open snow beside one, and is done once one is held', () => {
    const c = new HintCoach();
    const h = { ...done };
    const up = play(c, h, open(1, TRACKS_AFTER_S), TRACKS_OFF_S + 0.5);
    expect(shows(up)).toEqual(['tracks']);
    expect(up[0].t).toBeGreaterThanOrEqual(TRACKS_OFF_S - DT);
    const held = play(c, h, (i) => ground({ runs: 1, timer: 20 + i * DT, onTracks: true, offTracks: 0 }), TRACKS_HELD_S + HINT_HOLD_S);
    expect(held[0].show).toBeNull();
    expect(held[0].st.done).toBe('tracks');
    expect(h.tracks).toBe(1);
    expect(shows(play(c, h, open(1, 40), 6))).toEqual([]);
  });

  it('leaves the first twenty seconds of a first ride to steering and the crouch', () => {
    expect(shows(play(new HintCoach(), { ...done }, open(0, 0), TRACKS_AFTER_RUN1_S - 0.5))).toEqual([]);
    expect(shows(play(new HintCoach(), { ...done }, open(0, 0), TRACKS_AFTER_RUN1_S + 0.5))).toEqual(['tracks']);
  });

  it('says nothing to a rider in a track, or with none in reach', () => {
    expect(shows(play(new HintCoach(), { ...done }, (i) => ground({ runs: 1, timer: 10 + i * DT, onTracks: true, offTracks: 0 }), 8))).toEqual([]);
    expect(shows(play(new HintCoach(), { ...done }, (i) => ground({ runs: 1, timer: 10 + i * DT }), 8))).toEqual([]);
  });
});

describe('the first ride: steer, crouch, jump', () => {
  const first = (o: Partial<HintFrame> = {}): HintFrame => ground({ runs: 0, timer: 0, z: 0, ...o });

  it('teaches steering at once, and it goes the moment the rider steers, with its check', () => {
    const c = new HintCoach();
    expect(c.step(first(), {}).show).toBe('steer');
    const st = c.step(first({ steered: true }), {});
    expect(st.show).toBeNull();
    expect(st.done).toBe('steer');
    expect(st.learned).toContain('steer');
  });

  it('waits for the lens to come to the rider before the first lesson, and only so long (round 11, clear3)', () => {
    const c = new HintCoach();
    const far = play(c, {}, (i) => first({ timer: i * DT, lensNear: i < 30 ? false : true }), 1);
    expect(far[0]).toMatchObject({ show: 'steer' });
    expect(far[0].t).toBeCloseTo(0.5, 1);
    // Once in, a lens that pulls back later (a vista, a crash) holds nothing back.
    const d = new HintCoach();
    expect(d.step(first({ lensNear: true }), {}).show).toBe('steer');
    // A lens that never comes in holds the lesson LENS_WAIT_S at most.
    const e = new HintCoach();
    const never = play(e, {}, (i) => first({ timer: i * DT, lensNear: false }), 3);
    expect(never[0].show).toBe('steer');
    expect(never[0].t).toBeCloseTo(LENS_WAIT_S, 1);
    // Steering under the opening shot still counts as learned.
    const g = new HintCoach();
    const st = g.step(first({ lensNear: false, steered: true }), {});
    expect(st.learned).toContain('steer');
  });

  it('runs in order, one at a time, and each is done by doing it', () => {
    const c = new HintCoach();
    const h: HintCounts = {};
    const seen: Array<HintKind | null> = [];
    const go = (f: (i: number) => HintFrame, secs: number) => {
      for (const x of play(c, h, f, secs)) seen.push(x.show);
    };
    // The gate: steer, and the player steers a second in.
    go(() => first({ timer: 0.5 }), 1);
    go(() => first({ timer: 1.5, steered: true }), 0.2);
    // The first straight, the drop far off: hold to crouch, and the player holds.
    go(() => first({ timer: 4, z: 80, steered: true }), 1);
    go(() => first({ timer: 5, z: 100, action: true }), 0.6);
    // Still holding, the lip a second away: release to jump.
    go(() => first({ timer: 7, z: 180, action: true, lipIn: 1 }), 0.5);
    expect(seen.filter((x) => x !== null)).toEqual(['steer', 'crouch', 'pop']);
    expect(h.crouch).toBe(1);
  });

  it('holding for 0.4 s on the snow is the crouch learned; a drift is not', () => {
    const c = new HintCoach();
    const h: HintCounts = { steer: 1 };
    play(c, h, () => first({ timer: 4, action: true, drifting: true }), 1);
    expect(h.crouch).toBeUndefined();
    // (Its lesson comes up as the hold starts, and goes with its check once the hold has been long enough.)
    const out = play(c, h, () => first({ timer: 4, action: true }), CROUCH_HELD_S + 0.05);
    expect(h.crouch).toBe(1);
    expect(shows(out)).toEqual(['crouch', null]);
    expect(out[1].st.done).toBe('crouch');
  });

  it('a roller lifting the sled for a frame is still the snow: the crouch shows, and a hold over bumps counts', () => {
    const c = new HintCoach();
    const h: HintCounts = { steer: 1 };
    const bumpy = (i: number, o: Partial<HintFrame> = {}): HintFrame => first({ timer: 4, grounded: i % 2 === 0, airTicks: i % 2, ...o });
    expect(shows(play(c, h, (i) => bumpy(i), 0.5))).toEqual(['crouch']);
    play(c, h, (i) => bumpy(i, { action: true }), CROUCH_HELD_S + 0.1);
    expect(h.crouch).toBe(1);
  });

  it('asks for the crouch only on a straight with no lip close, and for at most its time', () => {
    const c = new HintCoach();
    const h: HintCounts = { steer: 1 };
    expect(shows(play(c, h, () => first({ timer: 4, straight: false }), 2))).toEqual([]);
    expect(shows(play(c, h, () => first({ timer: 4, lipIn: 2 }), 2))).toEqual([]);
    const up = play(c, h, () => first({ timer: 4, z: 90 }), CROUCH_UP_S + 1);
    expect(shows(up)).toEqual(['crouch', null]);
    expect(up[1].t - up[0].t).toBeGreaterThanOrEqual(CROUCH_UP_S - 2 * DT);
  });

  it('the jump stands only while the button is held, a second from the lip, and stays for a late release', () => {
    const c = new HintCoach();
    const h: HintCounts = { steer: 1, crouch: 1 };
    expect(shows(play(c, h, () => first({ timer: 7, lipIn: 1 }), 0.5))).toEqual(['crouch']);
    c.reset();
    expect(shows(play(c, h, () => first({ timer: 7, action: true, lipIn: 1.6 }), 0.3))).toEqual([]);
    expect(shows(play(c, h, () => first({ timer: 7, action: true, lipIn: 1 }), 0.3))).toEqual(['pop']);
    // Off the lip, still holding: it stays a moment (a release then still pops), then goes.
    const off = play(c, h, (i) => first({ timer: 8, action: true, grounded: false, airTicks: i + 1, ttl: 1 }), 0.5);
    expect(shows(off)).toEqual([null]);
    expect(off[0].t).toBeGreaterThanOrEqual((JUMP_AIR_TICKS - 1) * DT);
  });

  it('a player who never holds is asked to crouch once more as a lip comes, once a run', () => {
    const c = new HintCoach();
    const h: HintCounts = { steer: 1, crouch: 1 };
    const lip = (i: number): HintFrame => first({ timer: 7 + i * DT, lipIn: Math.max(0.05, 2.2 - i * DT) });
    expect(shows(play(c, h, lip, 2.2)).filter(Boolean)).toEqual(['crouch']);
    play(c, h, () => first({ timer: 12 }), 8);
    expect(shows(play(c, h, lip, 2.2)).filter(Boolean)).toEqual([]);
  });

  // (Round 11, DECISIONS 435: the boost is taught at run 1's first quiet lit cell, once its three lessons are done.)
  it('teaches nothing else on a first ride but the boost: no landing, no drift, no slipstream, no gate', () => {
    const c = new HintCoach();
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    const out = play(c, h, (i) => (i % 120 < 60 ? air(1.2 - (i % 60) * DT, { runs: 0, airTicks: 40 + (i % 60) }) : first({ timer: 30, lit: true, bend: true, draftTarget: true, drafting: true, gateIn: 40 })), 60);
    expect([...new Set(out.filter((x) => x.show).map((x) => x.show))]).toEqual(['dash']);
    // (On a straight, as the brief has it: on a bend it waits.)
    expect(shows(play(new HintCoach(), { steer: 1, crouch: 1, pop: 1 }, () => first({ timer: 30, lit: true, straight: false, bend: true }), 3))).toEqual([]);
  });

  it('brings the boost on run 1 as soon as a caught power waits for it, before the crouch and with its ghost near', () => {
    const h = { steer: 1 };
    const at = (o: Partial<HintFrame>) => () => first({ timer: 14, lit: true, cells: 2, near: true, litCard: false, ...o });
    expect(shows(play(new HintCoach(), h, at({ power: true }), BOOST_SETTLE_S + 0.6))).toEqual(['dash']);
    expect(shows(play(new HintCoach(), h, at({}), BOOST_SETTLE_S + 0.6))).toEqual(['crouch']);
    // (Up, it has its whole time: the crouch does not take its place, nor does a hop.)
    expect(shows(play(new HintCoach(), h, at({ power: true }), BOOST_SETTLE_S + BOOST_UP_S - 1))).toEqual(['dash']);
    const c = new HintCoach();
    play(c, h, at({ power: true }), BOOST_SETTLE_S + 0.6);
    expect(shows(play(c, h, at({ power: true, grounded: false, airTicks: 20 }), 3))).toEqual([]);
    // (One cell is the only save: the crouch first, the power waits.)
    expect(shows(play(new HintCoach(), h, at({ power: true, cells: 1 }), BOOST_SETTLE_S + 0.6))).toEqual(['crouch']);
  });

  it('from run 2 the boost waits for no card, no straight and no rider to leave, only a calm moment (DECISIONS 530)', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    const later = (o: Partial<HintFrame>) => () => first({ runs: 1, timer: 20, lit: true, litCard: false, near: true, straight: false, ...o });
    expect(shows(play(new HintCoach(), h, later({}), BOOST_SETTLE_S + 0.5))).toEqual(['dash']);
    for (const o of [{ busy: true }, { setPiece: true }, { drifting: true }, { lit: false }]) expect(shows(play(new HintCoach(), h, later(o), 2)).filter((k) => k === 'dash'), JSON.stringify(o)).toEqual([]);
  });

  it('brings the boost on run 1 at the first quiet lit cell, once the three lessons are done or spent', () => {
    // Lit, but the lessons not done: nothing.
    const c = new HintCoach();
    expect(shows(play(c, { steer: 1 }, () => first({ timer: 1, lit: true, lipIn: 1.8 }), 1)).filter((k) => k === 'dash')).toEqual([]);
    // Done: the boost, on the snow, out of a set piece, no rider within 10 m, the card slot quiet.
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    // (Round 11, first2: and not before the lantern's card has been seen.)
    for (const o of [{ near: true }, { busy: true }, { setPiece: true }, { drifting: true }, { chased: true }, { litCard: false }]) expect(shows(play(new HintCoach(), h, () => first({ timer: 20, lit: true, ...o }), 2)), JSON.stringify(o)).toEqual([]);
    const d = new HintCoach();
    // (Round 12, q3: after BOOST_SETTLE_S of its moment, a beat in which a fall or a save still stops it.)
    expect(shows(play(d, h, () => first({ timer: 20, lit: true }), BOOST_SETTLE_S + 0.5))).toEqual(['dash']);
    // The cell spent another way (a ward): it goes, and waits for the next lit one.
    expect(d.step(first({ timer: 21, lit: false }), h).show).toBeNull();
    // A first-time card taking the slot sends it up at once, inside its hold.
    const e = new HintCoach();
    expect(shows(play(e, h, () => first({ timer: 20, lit: true }), BOOST_SETTLE_S + 0.1))).toEqual(['dash']);
    expect(e.step(first({ timer: 20.1, lit: true, busy: true }), h).show).toBeNull();
  });

  // (Round 11, clear3, DECISIONS 437: spend one, keep one. At the first lit cell the tip spent the only save.)
  it('on run 1 waits for two lit cells, so the tip never spends the only save; from run 2 one will do', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    expect(shows(play(new HintCoach(), h, () => first({ timer: 20, lit: true, cells: 1 }), 2))).toEqual([]);
    expect(shows(play(new HintCoach(), h, () => first({ timer: 20, lit: true, cells: 2 }), BOOST_SETTLE_S + 0.5))).toEqual(['dash']);
    expect(shows(play(new HintCoach(), h, () => ground({ runs: 1, timer: 20, lit: true, cells: 1 }), BOOST_SETTLE_S + 0.5))).toEqual(['dash']);
    // (And on run 1 it goes once a save has taken the spare cell: the third reading had the tip up at two cells, a crash
    // saved 0.4 s later, the boost spending the last and a wipeout over an empty lantern 4 s on.)
    const c = new HintCoach();
    expect(shows(play(c, h, () => first({ timer: 20, lit: true, cells: 2 }), BOOST_SETTLE_S + 0.1))).toEqual(['dash']);
    expect(c.step(first({ timer: 21.2, lit: true, cells: 1 }), h).show).toBeNull();
    // (Round 12, q3: from run 2 too, a save that leaves a cell lit takes the tip at once: m1's sheet had it read as the
    // tap's doing. And it waits BOOST_CALM_S before it may come again.)
    const r2 = new HintCoach();
    expect(shows(play(r2, h, () => ground({ runs: 1, timer: 20, lit: true, cells: 2 }), BOOST_SETTLE_S + 0.1))).toEqual(['dash']);
    expect(r2.step(ground({ runs: 1, timer: 21.2, lit: true, cells: 1 }), h).show).toBeNull();
    const back = play(r2, h, (i) => ground({ runs: 1, timer: 21.3 + i * DT, lit: true, cells: 1 }), BOOST_CALM_S + BOOST_SETTLE_S + 4);
    expect(shows(back)[0]).toBe('dash');
    expect(back[0].t).toBeGreaterThanOrEqual(BOOST_CALM_S - 2 * DT);
  });

  // (Round 12, q3: m1's sheet, run 1 by touch: "Tap here to boost" up at 74.0 s, a crash's save took a cell at 74.2 s.)
  it('the boost tip never starts around a fall or a save: a beat of its moment first, and none for BOOST_CALM_S after', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    // A crash inside the beat: nothing came up.
    const c = new HintCoach();
    expect(shows(play(c, h, () => ground({ runs: 1, timer: 20, lit: true, cells: 2 }), BOOST_SETTLE_S - 0.1))).toEqual([]);
    expect(shows(play(c, h, () => ground({ runs: 1, timer: 21, lit: true, cells: 2, tumbling: true }), 1))).toEqual([]);
    // Up again: not for BOOST_CALM_S.
    const after = play(c, h, (i) => ground({ runs: 1, timer: 22 + i * DT, lit: true, cells: 2 }), BOOST_CALM_S + 2);
    expect(shows(after)[0]).toBe('dash');
    expect(after[0].t).toBeGreaterThanOrEqual(BOOST_CALM_S - 2 * DT);
    // A cell gone with no boost (a save) is the same as a fall.
    const d = new HintCoach();
    play(d, h, () => ground({ runs: 1, timer: 20, lit: true, cells: 3 }), BOOST_SETTLE_S - 0.1);
    const saved = play(d, h, (i) => ground({ runs: 1, timer: 21 + i * DT, lit: true, cells: 2 }), BOOST_CALM_S + 2);
    expect(saved[0].t).toBeGreaterThanOrEqual(BOOST_CALM_S - 2 * DT);
    // (Round 12, q3: a save that takes no whole cell, a Guardian Wisp's, a Last Lamp's or a Stone Lantern's half, is a save
    // too: the run's wards rose, the critic's q5.)
    const w = new HintCoach();
    play(w, h, () => ground({ runs: 1, timer: 20, lit: true, cells: 2, wards: 0 }), BOOST_SETTLE_S - 0.1);
    const warded = play(w, h, (i) => ground({ runs: 1, timer: 21 + i * DT, lit: true, cells: 2, wards: 1 }), BOOST_CALM_S + 2);
    expect(shows(warded)[0]).toBe('dash');
    expect(warded[0].t).toBeGreaterThanOrEqual(BOOST_CALM_S - 2 * DT);
    // (A boost spent is no save, and wards unchanged are none: the tip comes after its beat.)
    const calm = new HintCoach();
    expect(shows(play(calm, h, () => ground({ runs: 1, timer: 20, lit: true, cells: 2, wards: 1 }), BOOST_SETTLE_S + 0.5))).toEqual(['dash']);
  });

  it('a rider who never steers is not told for a whole run: it is up for its time, then back only in the bank', () => {
    const c = new HintCoach();
    const h: HintCounts = { crouch: 1, pop: 1 };
    const out = play(c, h, (i) => first({ timer: i * DT, z: i * 0.4 }), 60);
    expect(shows(out)).toEqual(['steer', null]);
    expect(out[1].t).toBeGreaterThanOrEqual(STEER_UP_S - 2 * DT);
    const back = play(c, h, () => first({ timer: 70, astray: true }), 300).filter((x) => x.show === 'steer' || x.show === null);
    expect(shows(back)).toEqual(['steer', null, 'steer', null]);
    expect(back[2].t - back[1].t).toBeGreaterThanOrEqual(STEER_REST_S - 2 * DT);
    expect(1 + back.filter((x) => x.show === 'steer').length).toBe(STEER_SHOWS);
  });
});

describe('the runs after', () => {
  it('run 2 teaches the boost once a lantern is lit, on the snow and out of a set piece', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    const c = new HintCoach();
    expect(shows(play(c, h, () => ground({ runs: 1, lit: false }), 2))).toEqual([]);
    expect(shows(play(c, h, () => ground({ runs: 1, lit: true, setPiece: true }), 2))).toEqual([]);
    const out = play(c, h, () => ground({ runs: 1, lit: true }), 2);
    expect(shows(out)).toEqual(['dash']);
    const st = c.step(ground({ runs: 1, lit: true, dashed: true }), h);
    expect(st).toMatchObject({ show: null, done: 'dash' });
    expect(st.learned).toContain('dash');
    // At most BOOST_SHOWS a run, ignored.
    const c2 = new HintCoach();
    const n = play(c2, { steer: 1, crouch: 1, pop: 1 }, () => ground({ runs: 1, lit: true }), 120).filter((x) => x.show === 'dash').length;
    expect(n).toBe(BOOST_SHOWS);
  });

  it('run 3 teaches the landing on a long flight only, at most three times a run, never in a burst', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1 };
    const c = new HintCoach();
    // A short hop: nothing.
    expect(shows(play(c, h, (i) => air(0.5 - i * DT, { runs: 2, airTicks: 10 + i }), 0.4))).toEqual([]);
    // Flights back to back: the cue, gone on touchdown, and not again inside REST_S.
    const out: Array<{ t: number; show: HintKind | null }> = [];
    let t0 = 0;
    for (let k = 0; k < 30; k++) {
      for (const x of play(c, h, (i) => air(1 - i * DT, { runs: 2, airTicks: 30 + i }), 1)) out.push({ ...x, t: x.t + t0 });
      t0 += 1;
      for (const x of play(c, h, () => ground({ runs: 2 }), 0.5)) out.push({ ...x, t: x.t + t0 });
      t0 += 0.5;
    }
    const ups = out.filter((x) => x.show === 'stomp');
    expect(ups.length).toBe(LAND_SHOWS);
    for (let i = 1; i < ups.length; i++) expect(ups[i].t - ups[i - 1].t).toBeGreaterThanOrEqual(REST_S);
    // Not before run 3.
    const c2 = new HintCoach();
    expect(shows(play(c2, h, (i) => air(1 - i * DT, { runs: 1, airTicks: 30 + i }), 1))).toEqual([]);
  });

  it('from run 4, one new lesson a run, in order: the drift first', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1, stomp: 2 };
    const seen: HintCounts = {};
    const c = new HintCoach();
    // A long flight before any bend: the spin may not jump the drift's turn.
    expect(shows(play(c, h, (i) => air(2 - i * DT, { runs: 3 }), 1.5, seen))).toEqual([]);
    const d = play(c, h, () => ground({ runs: 3, bend: true }), 1, seen);
    expect(shows(d)).toEqual(['drift']);
    if (d[0].st.seen) seen[d[0].st.seen] = 1;
    // The run's lesson is the drift: nothing else new this run.
    c.step(ground({ runs: 3, drifting: true }), h, seen);
    play(c, h, () => ground({ runs: 3 }), 8, seen);
    expect(shows(play(c, h, (i) => air(2 - i * DT, { runs: 3 }), 1.5, seen))).toEqual([]);
    // The next run, the drift met: the spin may claim it.
    c.reset();
    expect(shows(play(c, h, (i) => air(2 - i * DT, { runs: 4 }), 1.5, seen))).toEqual(['spin']);
    expect(c.step(ground({ runs: 4 }), h, seen).show).toBeNull();
  });

  it('from run 2, "Ride through a charm" as a gate comes up, gone once it is ridden; never on run 1', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1 };
    expect(shows(play(new HintCoach(), h, () => ground({ runs: 0, gateIn: 40 }), 2))).toEqual([]);
    const c = new HintCoach();
    expect(shows(play(c, h, () => ground({ runs: 1, gateIn: GATE_TIP_M + 20 }), 1))).toEqual([]);
    expect(shows(play(c, h, (i) => ground({ runs: 1, gateIn: GATE_TIP_M - 2 - i * 0.5 }), 1))).toEqual(['charm']);
    // Ridden: the next gate is far, so its moment has passed.
    expect(c.step(ground({ runs: 1, gateIn: Infinity }), h).show).toBeNull();
    // (It stands with the field near: a run's first gate comes with the pack still together.)
    expect(shows(play(new HintCoach(), h, () => ground({ runs: 1, gateIn: 40, near: true }), 1))).toEqual(['charm']);
  });

  it("while a run's start is held for its first gate, the gate's is the only tip (round 11, first2)", () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1 };
    // A combo worth keeping at the start, the gate far: no combo tip while held; the gate's tip as it comes up.
    expect(shows(play(new HintCoach(), h, () => ground({ runs: 1, timer: 3, combo: true, gateIn: GATE_TIP_M + 30, gateFirst: true }), 2))).toEqual([]);
    expect(shows(play(new HintCoach(), h, () => ground({ runs: 1, timer: 3, combo: true, gateIn: 40, gateFirst: true }), 1))).toEqual(['charm']);
    // Lifted, the combo's tip may come.
    expect(shows(play(new HintCoach(), h, () => ground({ runs: 1, timer: 8, combo: true, gateIn: Infinity, gateFirst: false }), 1))).toEqual(['combo']);
  });

  it('waits with the wake while a race to the banner is on, and starts the combo only with time on its clock (round 11, first2)', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1, charm: 1 };
    expect(shows(play(new HintCoach(), h, () => ground({ runs: 1, drafting: true, racing: true }), 1))).toEqual([]);
    expect(shows(play(new HintCoach(), h, () => ground({ runs: 1, drafting: true, racing: false }), 0.5))).toEqual(['draft']);
    // (Round 12, q3: in a wake is a live ghost 1.5 to 14 m dead ahead, rivals.ts draftsOn: the tip never points at a far
    // dot, and the pill's 10 m is not asked of it. A rule of 10 m cut the 10 to 14 m stretch and lost the tip on runs 2
    // and 3 of the count.)
    expect(shows(play(new HintCoach(), h, () => ground({ runs: 1, drafting: true, racing: false, near: false }), 0.5))).toEqual(['draft']);
    const hc: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1 };
    expect(shows(play(new HintCoach(), hc, () => ground({ runs: 1, timer: 20, combo: true, comboClock: 0.3 }), 1)).filter((k) => k === 'combo')).toEqual([]);
    expect(shows(play(new HintCoach(), hc, () => ground({ runs: 1, timer: 20, combo: true, comboClock: 0.9 }), 1))).toEqual(['combo']);
  });

  it('from run 2, "Stay in their wake" in the first wake; held, it is done', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1, charm: 1 };
    expect(shows(play(new HintCoach(), h, () => ground({ runs: 0, timer: 30, drafting: true }), 2))).toEqual([]);
    const c = new HintCoach();
    const out = play(c, h, () => ground({ runs: 1, drafting: true }), WAKE_HOLD_S + 0.5);
    expect(shows(out)).toEqual(['draft', null]);
    expect(out[1].st.done).toBe('draft');
    expect(h.draft).toBe(1);
    // Left before it was held: it goes, its moment passed, but not before it can be read (round 11, clear3).
    const c2 = new HintCoach();
    const h2: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1, charm: 1 };
    play(c2, h2, () => ground({ runs: 1, drafting: true }), 0.5);
    expect(c2.step(ground({ runs: 1, drafting: false }), h2).show).toBeUndefined();
    const left = play(c2, h2, () => ground({ runs: 1, drafting: false }), 1);
    expect(shows(left)).toEqual([null]);
    expect(left[0].t).toBeCloseTo(HINT_HOLD_S - 0.5, 1);
    expect(h2.draft ?? 0).toBe(0);
  });

  it('gives the lamplit line and the gift a tip at their first moment, read once', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1 };
    const c = new HintCoach();
    expect(shows(play(c, h, () => ground({ runs: 5, lineSince: 1 }), TIP_READ_S + 0.2))).toEqual(['line', null]);
    expect(h.line).toBe(1);
    expect(shows(play(new HintCoach(), h, () => ground({ runs: 5, lineSince: 30 }), 1))).toEqual([]);
    const g = new HintCoach();
    expect(shows(play(g, h, () => ground({ runs: 0, timer: 40, giftSince: 2, draftTarget: true }), 0.5))).toEqual(['gift']);
  });

  // Round 11 (T3, "a set piece"): a set piece asking for a move not yet learned teaches it as it plays, on any run.
  it('teaches the move a set piece asks for while it plays, even on run 1: the drift on a slide, the landing on steps', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    expect(shows(play(new HintCoach(), h, () => ground({ runs: 0, timer: 50, setPiece: true }), 2))).toEqual([]);
    const c = new HintCoach();
    expect(shows(play(c, h, () => ground({ runs: 0, timer: 50, setPiece: true, piece: 'drift' }), 1))).toEqual(['drift']);
    expect(c.step(ground({ runs: 0, timer: 51, setPiece: true, piece: 'drift', drifting: true }), h).done).toBe('drift');
    // A landing's cue on the steps' short hops, a beat before touchdown.
    const d = new HintCoach();
    expect(shows(play(d, h, (i) => air(0.6 - i * DT, { runs: 0, timer: 50, airTicks: 20 + i, setPiece: true, piece: 'stomp' }), 0.3))).toEqual(['stomp']);
    // Learned: never asked again.
    expect(shows(play(new HintCoach(), { ...h, drift: 1 }, () => ground({ runs: 0, timer: 50, piece: 'drift' }), 2))).toEqual([]);
  });

  it('says "Keep jumping for combos" at the first combo worth keeping, once run 1’s lessons are done, read once', () => {
    expect(shows(play(new HintCoach(), { steer: 1 }, () => ground({ runs: 0, timer: 20, combo: true, lipIn: 1.8 }), 1)).filter((k) => k === 'combo')).toEqual([]);
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1 };
    const c = new HintCoach();
    // (Round 11, first2: read, it stays with its combo, and goes with its check as the combo pays.)
    // (Round 11, clear3: on run 1, COMBO_AFTER_S after the lessons, as the lantern comes onto the HUD.)
    const early = play(c, h, () => ground({ runs: 0, timer: 20, combo: true }), COMBO_AFTER_S + TIP_READ_S + 0.2);
    expect(shows(early)).toEqual(['combo']);
    expect(early[0].t).toBeCloseTo(COMBO_AFTER_S, 1);
    expect(h.combo).toBe(1);
    const paid = c.step(ground({ runs: 0, timer: 23, combo: false, comboPaid: true }), h);
    expect(paid.show).toBeNull();
    expect(paid.done).toBe('combo');
    // (Lost to a fall: it goes with no check.)
    const e = new HintCoach();
    const h3: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1 };
    play(e, h3, () => ground({ runs: 0, timer: 20, combo: true }), COMBO_AFTER_S + TIP_READ_S + 0.2);
    const fell = e.step(ground({ runs: 0, timer: 23, combo: false, tumbling: true }), h3);
    expect(fell.show).toBeNull();
    expect(fell.done).toBeUndefined();
    // Gone with its combo, before it was read.
    const d = new HintCoach();
    const h2: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1 };
    play(d, h2, () => ground({ runs: 1, combo: true }), 0.5);
    expect(d.step(ground({ runs: 1, combo: false }), h2).show).toBeNull();
  });

  // Round 11: never straight from one lesson or tip to the next (a crouch's check and a tip shared the lane).
  it('leaves GAP_S between a lesson that went and the next tip, even one waiting', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    const c = new HintCoach();
    // (Round 11, clear3: on run 2, where the combo's tip does not wait COMBO_AFTER_S for run 1's lessons.)
    // (Round 12, q3: the boost's tip has its beat first, BOOST_SETTLE_S, before the combo is up.)
    expect(shows(play(c, h, () => ground({ runs: 1, timer: 20, lit: true }), BOOST_SETTLE_S + 0.1))).toEqual(['dash']);
    // Boosted: the boost's tip goes with its check, and the combo's waits its gap. (Round 11, clear5: the boost's done
    // pill, its tick and then its cost, BOOST_DONE_S: "Gold lights fill it" came up over its cost.)
    const went = c.step(ground({ runs: 1, timer: 20.1, lit: true, combo: true, dashed: true }), h);
    expect(went.show).toBeNull();
    expect(went.done).toBe('dash');
    const next = play(c, h, () => ground({ runs: 1, timer: 21, lit: true, combo: true, dashed: true }), 4);
    expect(shows(next)[0]).toBe('combo');
    expect(next[0].t).toBeGreaterThanOrEqual(BOOST_DONE_S - 2 * DT);
  });

  it('the run 1 lessons keep asking on later runs until learned or retired', () => {
    const c = new HintCoach();
    const out = play(c, {}, (i) => ground({ runs: 2, timer: i * DT }), 1);
    expect(shows(out)).toEqual(['steer']);
  });
});

describe('lessons that leave', () => {
  /** Plays whole runs of `frames`, counting each run's first showings into `seen` as the app does. */
  function runs(n: number, h: HintCounts, seen: HintCounts, frames: (i: number) => HintFrame, secs: number): HintKind[][] {
    const out: HintKind[][] = [];
    const c = new HintCoach();
    for (let r = 0; r < n; r++) {
      c.reset();
      const shown: HintKind[] = [];
      for (let i = 0; i < Math.round(secs * 60); i++) {
        const st = c.step(frames(i), h, seen);
        if (st.show) shown.push(st.show);
        if (st.seen) seen[st.seen] = (seen[st.seen] ?? 0) + 1;
      }
      out.push(shown);
    }
    return out;
  }

  it('a lesson shown in two runs and never taken up is not shown in a third', () => {
    const h: HintCounts = { steer: 1, pop: 1 };
    const seen: HintCounts = {};
    const shown = runs(RETIRE_RUNS + 2, h, seen, (i) => ground({ runs: 0, timer: 3 + i * DT, z: 60 }), 20);
    for (let r = 0; r < RETIRE_RUNS; r++) expect(shown[r]).toContain('crouch');
    expect(shown[RETIRE_RUNS]).toEqual([]);
    expect(seen.crouch).toBe(RETIRE_RUNS);
  });

  it('a tip has three runs: the boost shown in three and never taken up is not shown in a fourth', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    const seen: HintCounts = {};
    const shown = runs(TIP_RETIRE_RUNS + 1, h, seen, () => ground({ runs: 1, lit: true }), 3);
    for (let r = 0; r < TIP_RETIRE_RUNS; r++) expect(shown[r]).toContain('dash');
    expect(shown[TIP_RETIRE_RUNS]).toEqual([]);
  });

  it('the landing has longer: four runs', () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1, dash: 1, drift: 1, spin: 1, flip: 1, draft: 1 };
    const seen: HintCounts = {};
    const shown = runs(RETIRE_RING_RUNS + 1, h, seen, (i) => air(1 - (i % 60) * DT, { runs: 2, airTicks: 30 + (i % 60) }), 2);
    for (let r = 0; r < RETIRE_RING_RUNS; r++) expect(shown[r]).toContain('stomp');
    expect(shown[RETIRE_RING_RUNS]).toEqual([]);
  });

  it('no lesson follows another inside GAP_S, and none comes back inside REST_S', () => {
    const c = new HintCoach();
    const h: HintCounts = {};
    const out = play(c, h, (i) => ground({ runs: 0, timer: i * DT, z: 60, steered: i === 30 }), 30);
    const ups = out.filter((x) => x.show);
    expect(shows(ups)).toEqual(['steer', 'crouch', 'crouch']);
    expect(ups[1].t - 0.5).toBeGreaterThanOrEqual(GAP_S - DT);
    expect(ups[2].t - (ups[1].t + CROUCH_UP_S)).toBeGreaterThanOrEqual(REST_S - 2 * DT);
  });

  it('the jump stands at three lips a run at most', () => {
    const c = new HintCoach();
    const h: HintCounts = { steer: 1, crouch: 1 };
    let n = 0;
    for (let k = 0; k < 6; k++) {
      n += play(c, h, (i) => ground({ runs: 0, action: true, lipIn: Math.max(0.05, 2.2 - i * DT) }), 2.2).filter((x) => x.show === 'pop').length;
      play(c, h, (i) => ground({ runs: 0, grounded: false, airTicks: i + 1, ttl: 1, action: true }), 1);
      play(c, h, () => ground({ runs: 0, timer: 30 }), 7);
    }
    expect(n).toBe(LIP_SHOWS);
  });

  it('the avalanche and a tumble clear every lesson', () => {
    const c = new HintCoach();
    const h: HintCounts = {};
    expect(c.step(ground({ runs: 0, timer: 0 }), h).show).toBe('steer');
    expect(c.step(ground({ runs: 0, chased: true }), h).show).toBeNull();
    c.reset();
    expect(c.step(ground({ runs: 0, timer: 0 }), h).show).toBe('steer');
    expect(c.step(ground({ runs: 0, tumbling: true }), h).show).toBeNull();
  });

  it('the save carries the runs each lesson was shown in, and an old save starts them at none', () => {
    expect(defaultSave('Ada').hintsSeen ?? {}).toEqual({});
    const old = merge(defaultSave('Ada'), { v: 1, name: 'Ada', hints: { steer: 1 } } as never, '2026-01-01');
    expect(old.hints).toEqual({ steer: 1 });
    expect(old.hintsSeen).toEqual({});
    const kept = merge(defaultSave('Ada'), { v: 1, name: 'Ada', hints: { steer: 1 }, hintsSeen: { drift: 3, spin: 1 } } as never, '2026-01-01');
    expect(kept.hintsSeen).toEqual({ drift: 3, spin: 1 });
    expect(merge(defaultSave('Ada'), { v: 1, name: 'Ada', hintsSeen: 7 } as never, '2026-01-01').hintsSeen).toEqual({});
  });
});
