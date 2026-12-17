import { describe, expect, it } from 'vitest';
import { CHARM, CHARMS, offersFor, STARTER_POOL } from '../src/sim/charms';
import { charmPoolOf, FIRST_RUN_POOL } from '../src/game/charmpool';
import { defaultSave } from '../src/game/save';
import { cardKey, firstLessonsDone, firstMet, hudTeachOf, LANTERN_IN_S, SEASONED_RUNS, taughtRows, Teacher, WARD_COMBO_GAP_S, type TeachSim } from '../src/game/teach';
import { ARCH_TOP_M, DROP_PX, MEDAL, dropClear, fitRow, partTags, pointers, rowFloor, tagHits } from '../src/render/archtags';
import { ARCH_TOP, MEDAL_CAP, MEDAL_FLOOR_PX, MEDAL_HALF } from '../src/render/charmgates';
import { pointsLine } from '../src/ui/sequence';
import { lessonWords } from '../src/ui/hint';
import { words as howWords } from '../src/ui/howto';
import { tm } from '../src/ui/deck/mech';
import type { FirstKind, GameUI, HudTeach } from '../src/ui/contract';
import type { SimEvent } from '../src/sim/sim';

// Round 11 (teach1, T1 to T4: DECISIONS 435, notes/r11-teach0.md 7): the teaching map's game half. The lantern on run 1
// once its lessons are done; each first-time card once a save; motes for charge that landed; the combo's own charge;
// run 1's arches leave the lantern alone; "How to ride" lists only what was taught; the results' points line.

/** A stand-in UI that records what the teacher asks of it. */
function ui(take = true) {
  const said: Array<[string, ...unknown[]]> = [];
  const u = {
    teach: (t: HudTeach) => void said.push(['teach', { ...t }]),
    first: (what: FirstKind, n?: number) => (said.push(['first', what, n]), take),
    lanternGain: (from: string, gain: number) => void said.push(['gain', from, Math.round(gain)]),
  } as unknown as GameUI;
  return { u, said };
}

function sim(o: Partial<{ z: number; lantern: number; skill: number; combo: boolean; gates: Array<{ z: number; lane: number; offers: number[] }> }> = {}): TeachSim & { s: { z: number; lantern: number }; stats: { litBySkill: number }; combo: { active: boolean } } {
  return { s: { z: o.z ?? 0, lantern: o.lantern ?? 0 }, stats: { litBySkill: o.skill ?? 0 }, combo: { active: o.combo ?? false }, charmGates: o.gates ?? [] };
}

describe('the lantern on the HUD, and the key cap', () => {
  it('waits on run 1 for its three lessons, and is there from the start of run 2 on', () => {
    expect(hudTeachOf({}, {}, 0).lantern).toBe(false);
    expect(hudTeachOf({ steer: 1, crouch: 1 }, {}, 0).lantern).toBe(false);
    expect(hudTeachOf({ steer: 1, crouch: 1, pop: 1 }, {}, 0).lantern).toBe(true);
    expect(hudTeachOf({}, {}, 1).lantern).toBe(true);
    expect(firstLessonsDone({ steer: 2, crouch: 1, pop: 4 })).toBe(true);
  });

  it('shows the key cap once the boost tip has shown or a boost was spent, on any run', () => {
    expect(hudTeachOf({}, {}, 0).boost).toBe(false);
    expect(hudTeachOf({}, { dash: 1 }, 0).boost).toBe(true);
    expect(hudTeachOf({ dash: 1 }, {}, 1).boost).toBe(true);
    expect(hudTeachOf({}, {}, 5).boost).toBe(false);
    expect(hudTeachOf({}, {}, SEASONED_RUNS + 1).boost).toBe(true);
  });

  it('sends it as a run begins, and again only when it changes', () => {
    const t = new Teacher();
    const { u, said } = ui();
    const h: Record<string, number> = { steer: 1, crouch: 1 };
    t.begin(0, h, {}, sim(), u);
    t.sync(h, {}, u);
    h.pop = 1;
    t.sync(h, {}, u);
    t.sync(h, {}, u);
    // (Round 11, clear4: on run 1 the lantern comes in on its own beat, LANTERN_IN_S after the lessons are done, not with
    // the next tip shown.)
    expect(said.filter((x) => x[0] === 'teach')).toHaveLength(1);
    t.frame(LANTERN_IN_S - 0.1, [], sim(), h, u);
    expect(said.filter((x) => x[0] === 'teach')).toHaveLength(1);
    t.frame(0.2, [], sim(), h, u);
    t.sync(h, {}, u);
    expect(said.filter((x) => x[0] === 'teach').map((x) => x[1])).toEqual([
      { lantern: false, boost: false, ward: false, lit: false, wake: false, drift: false, combo: false, gift: false },
      { lantern: true, boost: false, ward: false, lit: false, wake: false, drift: false, combo: false, gift: false },
    ]);
  });

  // (Round 11, clear3: no style word before its time.)
  it('says the wake and the drift once their lessons have shown or been done', () => {
    expect(hudTeachOf({}, {}, 1)).toMatchObject({ wake: false, drift: false });
    expect(hudTeachOf({}, { draft: 1 }, 1)).toMatchObject({ wake: true, drift: false });
    // (Round 11, clear5: a ghost's light is said once the gift's tip has shown.)
    expect(hudTeachOf({}, {}, 1).gift).toBe(false);
    expect(hudTeachOf({}, { gift: 1 }, 1).gift).toBe(true);
    // (Round 11, clear3: done by chance, a move is taught from its lesson's run, the drift's the fourth and the wake's the
    // second: "Max drift +700" on run 2 named a thing taught on run 4.)
    expect(hudTeachOf({ drift: 1 }, {}, 2)).toMatchObject({ wake: false, drift: false });
    expect(hudTeachOf({ drift: 1 }, {}, 3)).toMatchObject({ wake: false, drift: true });
    expect(hudTeachOf({ draft: 1 }, {}, 0)).toMatchObject({ wake: false });
    expect(hudTeachOf({ draft: 1 }, {}, 1)).toMatchObject({ wake: true });
    expect(hudTeachOf({}, {}, 11)).toMatchObject({ wake: true, drift: true });
    // ...and the combo once its card or its tip has shown.
    expect(hudTeachOf({}, {}, 1)).toMatchObject({ combo: false });
    expect(hudTeachOf({ 'card.combo': 1 }, {}, 1)).toMatchObject({ combo: true });
    expect(hudTeachOf({}, { combo: 1 }, 1)).toMatchObject({ combo: true });
  });
});

describe('a thing met for the first time', () => {
  it('is a card once a save, kept in the lesson counts', () => {
    const t = new Teacher();
    const { u, said } = ui();
    const h: Record<string, number> = { steer: 1, crouch: 1, pop: 1 };
    t.begin(0, h, {}, sim(), u);
    expect(t.first('ward', h, u)).toBe(true);
    expect(h[cardKey('ward')]).toBe(1);
    expect(t.first('ward', h, u)).toBe(false);
    expect(said.filter((x) => x[0] === 'first')).toEqual([['first', 'ward', undefined]]);
  });

  it('is said again at the next one when the slot could not take it (a set piece held it)', () => {
    const t = new Teacher();
    const busy = ui(false);
    const h: Record<string, number> = {};
    t.begin(0, h, {}, sim(), busy.u);
    expect(t.first('lantern', h, busy.u)).toBe(false);
    expect(h[cardKey('lantern')]).toBeUndefined();
    expect(t.first('lantern', h, ui(true).u)).toBe(true);
  });

  it('waits, for the combo, until run 1 lessons are done; and never comes to a seasoned save', () => {
    const t = new Teacher();
    const { u } = ui();
    const h: Record<string, number> = { steer: 1 };
    t.begin(0, h, {}, sim(), u);
    expect(t.first('combo', h, u, 4296)).toBe(false);
    h.crouch = h.pop = 1;
    // (Round 11, first2: and the lantern's card first, so "Moves fill it too" follows "Gold lights fill it".)
    expect(t.first('combo', h, u, 4296)).toBe(false);
    h['card.lantern'] = 1;
    // (Round 11, first2: and on the first two runs, a combo whose moves lit a cell.)
    expect(t.first('combo', h, u, 4296)).toBe(false);
    const s = sim({ lantern: 90, skill: 10 });
    t.frame(1 / 60, [], s, h, u);
    s.combo.active = true;
    t.frame(1 / 60, [], s, h, u);
    // (A cell lit by a gold light in a combo is not the moves'.)
    s.s.lantern = 110;
    t.frame(1 / 60, [{ type: 'lantern', phase: 'lit', cells: 1 } as SimEvent], s, h, u);
    expect(t.first('combo', h, u, 4296)).toBe(false);
    s.s.lantern = 210;
    s.stats.litBySkill = 30;
    t.frame(1 / 60, [{ type: 'lantern', phase: 'lit', cells: 2 } as SimEvent], s, h, u);
    // (A boost spending a cell after the moves lit it: the meter shows nothing filled by them, so not this combo.)
    const tb = new Teacher();
    const hb: Record<string, number> = { steer: 1, crouch: 1, pop: 1, 'card.lantern': 1 };
    tb.begin(0, hb, {}, sim(), u);
    const sb = sim({ lantern: 190, skill: 10, combo: true });
    tb.frame(1 / 60, [], sb, hb, u);
    sb.s.lantern = 210;
    sb.stats.litBySkill = 30;
    tb.frame(1 / 60, [{ type: 'lantern', phase: 'lit', cells: 2 } as SimEvent], sb, hb, u);
    sb.s.lantern = 110;
    tb.frame(1 / 60, [], sb, hb, u);
    sb.combo.active = false;
    tb.frame(1 / 60, [], sb, hb, u);
    expect(tb.first('combo', hb, u, 4296)).toBe(false);
    s.combo.active = false;
    t.frame(1 / 60, [], s, h, u);
    expect(t.first('combo', h, u, 4296)).toBe(true);
    // (Round 11, first2: never within WARD_COMBO_GAP_S of a save: that moment is the save's card.)
    const tw = new Teacher();
    const hw: Record<string, number> = { steer: 1, crouch: 1, pop: 1, 'card.lantern': 1 };
    tw.begin(2, hw, {}, sim(), u);
    tw.frame(1 / 60, [{ type: 'ward', cause: 'tree', cells: 1 } as SimEvent], sim(), hw, u);
    expect(tw.first('combo', hw, u, 4296)).toBe(false);
    tw.frame(WARD_COMBO_GAP_S, [], sim(), hw, u);
    expect(tw.first('combo', hw, u, 4296)).toBe(true);
    // (The HUD hears a card met at once: the save's, for "Wipeout: lantern empty"; the lantern's, for a ghost's light.)
    const tl = new Teacher();
    const hl: Record<string, number> = { steer: 1, crouch: 1, pop: 1 };
    const ul = ui();
    tl.begin(0, hl, {}, sim(), ul.u);
    expect(tl.first('lantern', hl, ul.u)).toBe(true);
    expect(ul.said.filter((x) => x[0] === 'teach').at(-1)?.[1]).toMatchObject({ lit: true, ward: false });
    expect(tl.first('ward', hl, ul.u)).toBe(true);
    expect(ul.said.filter((x) => x[0] === 'teach').at(-1)?.[1]).toMatchObject({ lit: true, ward: true });
    // (From run 3, any combo worth its card.)
    const t3 = new Teacher();
    const h3: Record<string, number> = { steer: 1, crouch: 1, pop: 1, 'card.lantern': 1 };
    t3.begin(2, h3, {}, sim(), u);
    expect(t3.first('combo', h3, u, 4296)).toBe(true);
    expect(firstMet('ward', {}, SEASONED_RUNS + 1)).toBe(true);
    // (Round 10 showed the lantern's card on run 2: a save past it that has boosted has met it.)
    expect(firstMet('lantern', { dash: 1 }, 3)).toBe(true);
    expect(firstMet('lantern', {}, 3)).toBe(false);
  });
});

describe('charge seen reaching the lantern', () => {
  it('sends a mote for a light taken and for a move\'s share, never for charge that did not land', () => {
    const t = new Teacher();
    const { u, said } = ui();
    const s = sim();
    t.begin(1, {}, {}, s, u);
    const light: SimEvent = { type: 'light', id: 1, value: 1, gain: 6, x: 0, y: 0, z: 0 };
    const capped: SimEvent = { type: 'light', id: 2, value: 1, gain: 0, x: 0, y: 0, z: 0 };
    t.frame(1 / 60, [light, capped], s, {}, u);
    s.stats.litBySkill = 16;
    t.frame(1 / 60, [], s, {}, u);
    t.frame(1 / 60, [], s, {}, u);
    expect(said.filter((x) => x[0] === 'gain')).toEqual([
      ['gain', 'light', 6],
      ['gain', 'move', 16],
    ]);
  });

  it('counts the charge the running combo\'s moves have sent, from its start', () => {
    const t = new Teacher();
    const { u } = ui();
    const s = sim({ skill: 40 });
    t.begin(1, {}, {}, s, u);
    s.combo.active = true;
    t.frame(1 / 60, [], s, {}, u);
    s.stats.litBySkill = 58;
    t.frame(1 / 60, [], s, {}, u);
    expect(t.comboCharge(s)).toBe(18);
    s.combo.active = false;
    t.frame(1 / 60, [], s, {}, u);
    expect(t.comboCharge(s)).toBe(0);
  });
});

describe("the tips' moments", () => {
  it('reads the next gate not yet ridden, and the line\'s and the gift\'s first moments', () => {
    const t = new Teacher();
    const { u } = ui();
    const s = sim({ z: 100, gates: [{ z: 90, lane: 1, offers: [1, 2, 3] }, { z: 150, lane: -1, offers: [1, -1, 3] }] });
    t.begin(5, {}, {}, s, u);
    expect(t.gateIn(s)).toBe(50);
    expect(t.lineSince).toBe(Infinity);
    t.frame(0.5, [{ type: 'mech', what: 'lamp', n: 1, gain: 0 }], s, {}, u);
    t.frame(1, [{ type: 'mech', what: 'lamp', n: 2, gain: 0 }], s, {}, u);
    expect(t.lineSince).toBeCloseTo(1);
    // (A save that has read the gift's tip has its first moment behind it.)
    t.frame(1, [{ type: 'mech', what: 'gift', n: 1, gain: 100 }], s, { gift: 1 }, u);
    expect(t.giftSince).toBe(Infinity);
  });
});

describe("the lamplit line's second tip (mech1's tip.lineMissed)", () => {
  it('comes at the first lamp of the line after the save’s first line went out, once', () => {
    const t = new Teacher();
    const { u } = ui();
    const s = sim();
    const h: Record<string, number> = {};
    t.begin(6, h, {}, s, u);
    t.frame(1, [{ type: 'mech', what: 'lamp', n: 1, gain: 0 }], s, h, u);
    t.frame(0.5, [{ type: 'mech', what: 'lineOut', n: 1, gain: 0 }], s, h, u);
    expect(t.missSince).toBe(Infinity);
    expect(h['line.out']).toBe(1);
    // The next line, well after: its first lamp.
    t.frame(10, [{ type: 'mech', what: 'lamp', n: 1, gain: 0 }], s, h, u);
    t.frame(1, [], s, h, u);
    expect(t.missSince).toBeCloseTo(1);
  });

  it('says mech1’s words in the lesson lane', () => {
    expect(lessonWords('line', 'keyboard')).toBe(tm('tip.line'));
    expect(lessonWords('lineMissed', 'touch')).toBe(tm('tip.lineMissed'));
    expect(lessonWords('gift', 'gamepad')).toBe(tm('tip.gift'));
  });
});

describe("run 1's arches", () => {
  it('offer only charms that leave the lantern alone: Long Stride and Owl\'s Breath, the middle arch empty', () => {
    const fresh = defaultSave('Ada');
    expect(charmPoolOf(fresh)).toBe(FIRST_RUN_POOL);
    for (let seed = 1; seed < 40; seed++) {
      const o = offersFor(seed * 7919, 0, charmPoolOf(fresh), []);
      expect(o[1]).toBe(-1);
      for (const id of o) if (id >= 0) expect([CHARM.stride, CHARM.owl]).toContain(id);
    }
    // None of the four that change the lantern's rules.
    for (const k of ['comet', 'second', 'wisp', 'hearth']) expect(FIRST_RUN_POOL & (1 << CHARMS.findIndex((c) => c.key === k))).toBe(0);
    const later = defaultSave('Ada');
    later.runs = 1;
    expect(charmPoolOf(later)).toBe(STARTER_POOL);
  });
});

describe('"How to ride"', () => {
  it('lists only what the save has been taught, in the order the first runs teach it', () => {
    expect(taughtRows({}, {}, 0)).toEqual([]);
    expect(taughtRows({ steer: 1, crouch: 1, pop: 1 }, {}, 0)).toEqual(['steer', 'crouch', 'jump']);
    expect(taughtRows({ steer: 1, crouch: 1, pop: 1, [cardKey('lantern')]: 1, [cardKey('ward')]: 1 }, { dash: 1 }, 1)).toEqual(['steer', 'crouch', 'jump', 'lantern', 'boost', 'saved']);
    expect(taughtRows({}, {}, SEASONED_RUNS + 1)).toEqual(expect.arrayContaining(['steer', 'boost', 'saved', 'combo', 'charm', 'wake', 'drift']));
  });
});

// (Round 11, the main lane at qa's merge, DECISIONS 444: qa's guidelines sweep found a mouse player read the keys' words,
// "Steer with A and D", after a lesson that said "Move to steer".)
describe('"How to ride" in the way the player plays', () => {
  it("says the mouse's words to a mouse player, as its lessons did", () => {
    expect(howWords('steer', 'mouse')).toBe('Move the mouse to steer.');
    expect(howWords('boost', 'mouse')).toMatch(/^Right-click to boost/);
    expect(howWords('land', 'mouse')).toBe('Click when landing.');
    expect(howWords('steer', 'keys')).toBe('Steer with A and D, or the arrows.');
    expect(howWords('land', 'keys')).toBe('Tap when landing.');
    expect(howWords('crouch', 'mouse')).toBe(howWords('crouch', 'keys'));
  });

  it("names the lamplit line's row in Title Case, as the sheet's other rows, and counts its lamps figure first", () => {
    expect(tm('sheet.line.name')).toBe('Lamplit Line');
    expect(tm('line.chip.count', { n: 2, of: 5 })).toBe('2\u00a0of\u00a05\u00a0lamps');
  });
});

describe("the charm arches' tags", () => {
  it('part to stand side by side, never overlapping, in the arches\' order', () => {
    const at = partTags([400, 410, 420], [90, 100, 90], 6);
    expect(at[1] - at[0]).toBeGreaterThanOrEqual(95 + 6 - 0.01);
    expect(at[2] - at[1]).toBeGreaterThanOrEqual(95 + 6 - 0.01);
    expect(partTags([100, 400, 700], [90, 90, 90])).toEqual([100, 400, 700]);
  });

  // (Round 11, clear3: the second reading met the second gate's tags as a trace under a combo's line.)
  it("step down clear of the HUD's words when a few pixels will do, and are hushed when they will not", () => {
    const line = [{ x0: 380, y0: 90, x1: 520, y1: 118 }];
    // Tips at 132, words 14 px tall: tops at 107, 11 px under the line.
    expect(dropClear([420, 480], [90, 90], [14, 14], 132, line)).toBe(11);
    expect(dropClear([200], [90], [14], 132, line)).toBe(0);
    expect(dropClear([420], [90], [14], 132)).toBe(0);
    expect(dropClear([420], [90], [14], 112, line)).toBeNull();
    expect(DROP_PX).toBeLessThanOrEqual(12);
    // (Stepped down onto another box, it stays and is hushed.)
    expect(dropClear([420], [90], [14], 132, [...line, { x0: 380, y0: 136, x1: 520, y1: 160 }])).toBeNull();
  });

  it('stand over the medallions as the gates draw them', () => {
    expect([...ARCH_TOP_M]).toEqual([...ARCH_TOP]);
    expect(MEDAL).toEqual({ half: MEDAL_HALF, floorPx: MEDAL_FLOOR_PX, cap: MEDAL_CAP });
  });
});

describe("the results' points line", () => {
  const m = { comboPaid: true, score: 15942, best: 15942, newBest: true };
  it('says where a paid combo\'s points went, once: your best here, or how far from it', () => {
    expect(pointsLine(m)).toBe('Points 15,942 · your best score here');
    expect(pointsLine({ ...m, newBest: false, best: 17942 })).toBe('Points 15,942 · your best score 17,942');
    expect(pointsLine({ ...m, comboPaid: false })).toBeNull();
  });
});

describe('the gate\'s row on an upright phone (round 12, q2)', () => {
  it('stands on two lines, the middle tag over the outer two, inside the screen, when side by side it is wider than the screen', () => {
    const out: number[] = [];
    const up: number[] = [];
    // (Three tags of 167 px over arches at 110, 195 and 280 on a 390 px screen: side by side 513 px.)
    expect(fitRow([110, 195, 280], [167, 167, 167], 390, out, up)).toBe(2);
    expect(up).toEqual([0, 1, 0]);
    for (let k = 0; k < 3; k++) {
      expect(out[k] - 167 / 2).toBeGreaterThanOrEqual(8);
      expect(out[k] + 167 / 2).toBeLessThanOrEqual(390 - 8);
    }
    // (The lower two do not overlap; the upper stands over its arch.)
    expect(out[2] - out[0]).toBeGreaterThanOrEqual(167 + 6);
    expect(out[1]).toBe(195);
  });

  it('keeps a landscape row as it was, and a narrowest screen one tag a line', () => {
    const out: number[] = [];
    const up: number[] = [];
    expect(fitRow([300, 450, 600], [167, 167, 167], 907, out, up)).toBe(1);
    expect(out).toEqual(partTags([300, 450, 600], [167, 167, 167]));
    expect(up).toEqual([0, 0, 0]);
    // (A row whose arches spread past the edges near the gate is left where its arches are.)
    expect(fitRow([-200, 450, 1100], [167, 167, 167], 907, out, up)).toBe(1);
    expect(out).toEqual([-200, 450, 1100]);
    // (Round 12, q5: a landscape row over an edge comes inside too, tag by tag, as far as the edge makes it: qa's 907x510
    // row stood its left tag off the screen. It stood at its arches, partTags.)
    fitRow([60, 230, 400], [167, 167, 167], 907, out, up);
    expect(out[0] - 167 / 2).toBeCloseTo(8, 6);
    expect(out[1] - out[0]).toBeCloseTo(167 + 6, 6);
    expect(out[2] - out[1]).toBeCloseTo(167 + 6, 6);
    fitRow([20, 120], [150, 150], 390, out, up, true);
    expect(up).toEqual([0, 0]);
    expect(out[0] - 150 / 2).toBeCloseTo(8, 6);
    // (A line wider than the screen, over the left edge only, moves right only until its right side meets the margin.)
    fitRow([-100, 300], [150, 150], 390, out, up, true);
    expect(out[1] + 150 / 2).toBeCloseTo(390 - 8, 6);
    expect(out[1] - out[0]).toBe(400);
    expect(fitRow([100, 160, 220], [200, 200, 200], 300, out, up)).toBe(3);
    // (Round 12, q4: a stair reads down as the arches stand across, the leftmost on top.)
    expect(up).toEqual([2, 1, 0]);
  });

  // (Decision 6 at the critics' recheck: c3, c4.)
  it('slides each pointer toward its arch inside its tag, and stands none on a tag of the line under it', () => {
    const out: number[] = [];
    const up: number[] = [];
    const pts: Array<number | null> = [];
    const tips = (xs: number[], ws: number[], w: number): Array<number | null> => {
      fitRow(xs, ws, w, out, up);
      return pointers(xs, out, ws, up, pts).map((p, k) => (p === null ? null : Math.round(out[k] + p)));
    };
    // (The phone's two lines, 148 and 158 px under arches at 159 and 231: the lower pointers on their arches, the middle
    // one in the gap between them.)
    const two = tips([159, 195, 231], [148, 150, 158], 390);
    expect(up).toEqual([0, 1, 0]);
    expect(two[0]).toBe(159);
    expect(two[2]).toBe(231);
    expect(two[1]).toBe(195);
    // (Unequal outer tags, 110 and 230 px: the lower pair's gap stands off the middle arch, and the middle tag's pointer
    // would stand on a lower tag: none.)
    const uneven = tips([150, 195, 240], [110, 150, 230], 390);
    expect(up).toEqual([0, 1, 0]);
    expect(uneven[1]).toBeNull();
    expect(uneven[0]).not.toBeNull();
    expect(uneven[2]).not.toBeNull();
    // (A stair: the upper two stand none; the lowest, the right arch's since q4, points at its arch as far as its tag goes.)
    expect(tips([100, 160, 220], [200, 200, 200], 300)).toEqual([null, null, 220]);
    // (A landscape row whose arches lie outside their parted tags: each pointer goes to its tag's edge, no further.)
    const wide = tips([300, 330, 360], [167, 167, 167], 907);
    expect(up).toEqual([0, 0, 0]);
    expect(wide[1]).toBe(330);
    expect(wide[0]).toBe(Math.round(out[0] + 167 / 2 - 15 - 5));
    expect(wide[2]).toBe(Math.round(out[2] - 167 / 2 + 15 + 5));
  });

  // (The critics' second recheck t2: at about 9 m on an upright phone the stair's upper line rose off the screen's top,
  // and its tags under the place's and the time's boxes were hushed with the whole row.)
  it("keeps every line inside the screen's top edge, and hushes only a tag under a HUD box", () => {
    // (A tag is 30 px tall over its 5 px pointer; a line up is 36 px. One line: its top 8 px in; three: two lines more.)
    expect(rowFloor(1) - 5 - 30).toBe(8);
    expect(rowFloor(3) - rowFloor(1)).toBe(72);
    expect(rowFloor(0)).toBe(rowFloor(1));
    // (The time's box at the top right of a 390 px phone: a tag under it hits, the middle tag between the corners not.)
    const time = [{ x0: 300, y0: 8, x1: 382, y1: 52 }];
    expect(tagHits(330, 150, 24, 60, time)).toBe(true);
    expect(tagHits(195, 150, 24, 60, time)).toBe(false);
    expect(tagHits(330, 150, 24, 120, time)).toBe(false);
    expect(tagHits(330, 0, 24, 60, time)).toBe(false);
    expect(tagHits(330, 150, 24, 60, undefined)).toBe(false);
  });
});
