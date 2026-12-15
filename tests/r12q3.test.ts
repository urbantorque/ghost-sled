import { describe, expect, it } from 'vitest';
import { charmTakeLine } from '../src/game/charmcopy';
import { beatenOverRuns } from '../src/game/progress';
import { hushes, RANK, Voice, type Ask } from '../src/game/voice';
import { ROW_HUSH_CHIP, tagHits } from '../src/render/archtags';
import { tr as tres } from '../src/ui/deck/results';
import { tr as th } from '../src/ui/deck/hud';
import { chipFrame, chipHeld, hudAsks, PaidHold, PassBook, stepSays, writePaid, type ChipFrame } from '../src/ui/hud';
import { CHIP_BOX, pushBox, pushRect } from '../src/ui/rects';
import { Txt } from '../src/ui/dom';
import type { ScreenRect } from '../src/ui/contract';
import { momentLine } from '../src/ui/momentcopy';
import { giftsSaid } from '../src/ui/sequence';
import { readFileSync } from 'node:fs';
import { CHARM } from '../src/sim/charms';

// Round 12 (q3): what m1's readers and critics found wrong on the merged build's screen (notes/r12-q3.md).

describe("a live combo's chip given way is held, not gone (item 1)", () => {
  it('holds once it has stood this combo, while wanted and not standing; never before it stood, nor after its combo', () => {
    const st = { stood: false };
    // Wanted, not yet granted: it waits, nothing shows.
    expect(chipHeld(st, true, false, true)).toBe(false);
    // Stood, then a pass line takes the top: held.
    expect(chipHeld(st, true, true, true)).toBe(false);
    expect(chipHeld(st, true, false, true)).toBe(true);
    expect(chipHeld(st, true, false, true)).toBe(true);
    // Back whole.
    expect(chipHeld(st, true, true, true)).toBe(false);
    // The combo paid or lost: not wanted, nothing held, and the next combo starts clean.
    expect(chipHeld(st, false, false, true)).toBe(false);
    expect(chipHeld(st, true, false, true)).toBe(false);
    // With the Voice off the chip is never refused, so never held.
    const off = { stood: true };
    expect(chipHeld(off, true, false, false)).toBe(false);
  });
});

describe("the gate's row where it meets the chip (item 5)", () => {
  it('a hush of kinds covers each kind, and only whole kinds', () => {
    expect(hushes('line', 'line')).toBe(true);
    expect(hushes(ROW_HUSH_CHIP, 'line')).toBe(true);
    expect(hushes(ROW_HUSH_CHIP, 'chip')).toBe(true);
    expect(hushes('line', 'chip')).toBe(false);
    expect(hushes('lines chip', 'line')).toBe(false);
    expect(hushes('chips line', 'chip')).toBe(false);
    expect(hushes(undefined, 'line')).toBe(false);
    expect(hushes('line', undefined)).toBe(false);
  });

  it("the chip is a chip to the Voice: under a row that hushes chips it waits, and a callout line still waits too", () => {
    const asks = hudAsks();
    expect(asks.combo.kind).toBe('chip');
    expect(asks.paid.kind).toBe('chip');
    const v = new Voice();
    v.start(3);
    let t = 10_000;
    const row: Ask = { id: 'row', place: 'low', rank: RANK.row, words: 'a / b / c', hush: ROW_HUSH_CHIP };
    for (let i = 0; i < 40; i++) {
      v.frame((t += 16));
      v.state(row);
    }
    expect(v.stands('row')).toBe(true);
    let chip = false;
    let line = false;
    v.event({ id: 'line:1', place: 'top', rank: RANK.raceWord, words: 'You passed Old Wren', kind: 'line', wait: 3000 }, { show: () => (line = true) });
    for (let i = 0; i < 200; i++) {
      v.frame((t += 16));
      v.state(row);
      chip = v.state(asks.combo) || chip;
    }
    expect(chip).toBe(false);
    expect(line).toBe(false);
    // The row gone: the chip may stand.
    for (let i = 0; i < 200; i++) {
      v.frame((t += 16));
      chip = v.state(asks.combo) || chip;
    }
    expect(chip).toBe(true);
  });
});

describe('the words (items 2, 4 and 7)', () => {
  it("a mountain opened says your own count over your runs, never the mountain's mark", () => {
    expect(beatenOverRuns(6, 4)).toBe(6);
    expect(beatenOverRuns(4, 4)).toBe(4);
    // (A count read before the settle credited it is never under the mark that opened it.)
    expect(beatenOverRuns(3, 4)).toBe(4);
    expect(tres('results.card.newBy', { n: 6 }).replace(/ /g, ' ')).toBe('Now open · 6 ghosts beaten over your runs');
  });

  it("Slipstream Lantern's tag says what to do and what it gives, in four words or fewer", () => {
    const line = charmTakeLine(CHARM.slip);
    expect(line).toBe('Slipstream Lantern charm: lantern fills behind ghosts');
    const gist = line.split(': ')[1];
    expect(gist.split(' ').length).toBeLessThanOrEqual(4);
  });

  it("the Great Leap missed says its name once: the card's name, the line what came of it", () => {
    const lost = momentLine('soar', 'greatgeo', 'lost', 0, 1);
    expect(lost).toBe('Missed');
    expect(lost).not.toMatch(/Leap/);
  });
});

describe('race words true to the place seen (item 3)', () => {
  const pass = (passed: boolean, at = 0) => ({ lead: false, passed, at });
  it('a step of two or more places says how many, never one name; the lead is the lead', () => {
    // m1's sheet, keys run 1 at 151.7 s: 1st to 3rd with one pass waiting, said as "Juno Vale passed you".
    expect(stepSays(1, 3, pass(false), 100, 3500, 2)).toBe('many');
    expect(stepSays(4, 2, pass(true), 100, 3500, 2)).toBe('many');
    // With nothing waiting too: "4th" down 2 said nothing (item 9).
    expect(stepSays(2, 4, null, 100, 3500, 2)).toBe('many');
    expect(stepSays(3, 1, { lead: true, passed: true, at: 0 }, 100, 3500, 2)).toBe('lead');
    // (Round 12, q3, the critic's q4: fewer passes seen than places stepped is ghosts come ready, no rider went by: the
    // place says it.)
    expect(stepSays(3, 5, null, 100, 3500, 0)).toBe('none');
    expect(stepSays(3, 5, pass(false), 100, 3500, 1)).toBe('none');
    expect(stepSays(5, 2, pass(true), 100, 3500, 2)).toBe('none');
    expect(stepSays(5, 2, pass(true), 100, 3500, 3)).toBe('many');
    expect(th('hud.call.passedByN', { n: 2 })).toBe('2\u00a0riders passed you');
    expect(th('hud.call.passedN', { n: 2 })).toBe('You passed 2\u00a0riders');
    expect(th('hud.call.passedByN', { n: 2 }).split(/[\s\u00a0]+/).length).toBeLessThanOrEqual(4);
  });
  it('a one-place step names its rider only when the pass agrees and is fresh', () => {
    expect(stepSays(3, 2, pass(true), 100, 3500, 1)).toBe('pass');
    expect(stepSays(3, 4, pass(true), 100, 3500, 1)).toBe('none');
    expect(stepSays(3, 2, pass(true), 5000, 3500, 1)).toBe('none');
    expect(stepSays(3, 2, null, 100, 3500, 1)).toBe('none');
    expect(stepSays(-1, 2, pass(true), 100, 3500, 1)).toBe('none');
  });
});

describe('a figure or a door with nothing to tie it to (items 8 and 9)', () => {
  it('the results say what gifts buy only where the Garage button is: never on a first finish', () => {
    expect(giftsSaid(124, 1, false)).toBe(false);
    expect(giftsSaid(124, 1, true)).toBe(false);
    expect(giftsSaid(220, 2, true)).toBe(true);
    expect(giftsSaid(220, 3, true)).toBe(true);
    expect(giftsSaid(220, 4, true)).toBe(false);
    expect(giftsSaid(0, 2, true)).toBe(false);
    expect(giftsSaid(220, 2, false)).toBe(false);
  });

  it("a paid chip never shows the combo's lantern cell beside its figure", () => {
    const css = readFileSync('src/ui/teach.css', 'utf8');
    const lan = css.indexOf('.gs-combo.has-lan .gs-combo-lan');
    const paid = css.indexOf('.gs-combo.is-paid .gs-combo-lan');
    expect(lan).toBeGreaterThan(0);
    // (Later in the file than the rule it overrides, at the same weight.)
    expect(paid).toBeGreaterThan(lan);
    expect(css.slice(paid, css.indexOf('}', paid))).toMatch(/display:\s*none/);
  });
});

// Round 12 (q3): the critic's read of c7be3f03 (shots/r12/critics/q3-code.json, by its "q").
describe("the chip in Hud.update: held, hushed by the row, and its paid figure (the critic's q1 and q6)", () => {
  /** A frame of the chip to write into (the Hud owns one: no object a frame, the critics' recheck r2). */
  const cf0 = (): ChipFrame => ({ live: false, held: false, yields: false, paid: false });
  /** A row standing in the low place that hushes chips, as the arches ask it (archtags.ts). */
  const rowUp = (v: Voice, t: { now: number }, hush: string): Ask => {
    const row: Ask = { id: 'row', place: 'low', rank: RANK.row, words: 'a / b / c', hush };
    for (let i = 0; i < 40; i++) {
      v.frame((t.now += 16));
      v.state(row);
    }
    expect(v.stands('row')).toBe(true);
    return row;
  };

  it('a chip that has stood, given way under a row that hushes chips, is held out of sight; back whole when the row goes', () => {
    const asks = hudAsks();
    const v = new Voice();
    v.start(3);
    const t = { now: 10_000 };
    const st = { stood: false };
    const out = cf0();
    const hold = new PaidHold(asks.paid);
    let f = chipFrame(out, st, hold, asks.combo, true, false, t.now, v);
    for (let i = 0; i < 40 && !f.live; i++) {
      v.frame((t.now += 16));
      f = chipFrame(out, st, hold, asks.combo, true, false, t.now, v);
    }
    expect(f).toEqual({ live: true, held: false, yields: false, paid: false });
    // (Written into the frame given, never a new one.)
    expect(f).toBe(out);
    // (The row is a new thing: it waits out the 1.5 s since the chip came up, then stands.)
    const row: Ask = { id: 'row', place: 'low', rank: RANK.row, words: 'a / b / c', hush: ROW_HUSH_CHIP };
    for (let i = 0; i < 300 && !v.stands('row'); i++) {
      v.frame((t.now += 16));
      v.state(row);
      f = chipFrame(out, st, hold, asks.combo, true, false, t.now, v);
    }
    for (let i = 0; i < 10; i++) {
      v.frame((t.now += 16));
      v.state(row);
      f = chipFrame(out, st, hold, asks.combo, true, false, t.now, v);
    }
    expect(f).toEqual({ live: false, held: true, yields: true, paid: false });
    // A row that hushes the line alone leaves the chip standing.
    const v2 = new Voice();
    v2.start(3);
    const t2 = { now: 10_000 };
    const st2 = { stood: false };
    const out2 = cf0();
    const line = rowUp(v2, t2, 'line');
    const hold2 = new PaidHold(asks.paid);
    // (A new thing after the row: it waits out the 1.5 s, then stands beside it.)
    let g = chipFrame(out2, st2, hold2, asks.combo, true, false, t2.now, v2);
    for (let i = 0; i < 200 && !g.live; i++) {
      v2.frame((t2.now += 16));
      v2.state(line);
      g = chipFrame(out2, st2, hold2, asks.combo, true, false, t2.now, v2);
    }
    expect(g.live).toBe(true);
    // The row gone: the chip is back whole.
    for (let i = 0; i < 200 && !f.live; i++) {
      v.frame((t.now += 16));
      f = chipFrame(out, st, hold, asks.combo, true, false, t.now, v);
    }
    expect(f).toEqual({ live: true, held: false, yields: false, paid: false });
  });

  it("a paid figure waits under a row that hushes chips, and stands once it goes", () => {
    const asks = hudAsks();
    const v = new Voice();
    v.start(3);
    const t = { now: 10_000 };
    const row = rowUp(v, t, ROW_HUSH_CHIP);
    const st = { stood: false };
    const out = cf0();
    const hold = new PaidHold(asks.paid);
    hold.paid(2_220, t.now);
    let paid = false;
    for (let i = 0; i < 60; i++) {
      v.frame((t.now += 16));
      v.state(row);
      paid = chipFrame(out, st, hold, asks.combo, false, false, t.now, v).paid || paid;
    }
    expect(paid).toBe(false);
    for (let i = 0; i < 60 && !paid; i++) {
      v.frame((t.now += 16));
      paid = chipFrame(out, st, hold, asks.combo, false, false, t.now, v).paid;
    }
    expect(paid).toBe(true);
  });

  it('the paid figure is written on any frame its figure is not the one shown: a second pay while the first stands shows its own', () => {
    const el = { textContent: '' };
    const txt = new Txt(el as unknown as HTMLElement);
    const st = { pts: -1 };
    expect(writePaid(txt, true, 2_220, st)).toBe(true);
    expect(el.textContent.replace(/\D/g, '')).toBe('2220');
    // (The same figure: no words made, nothing written.)
    expect(writePaid(txt, true, 2_220, st)).toBe(false);
    expect(st.pts).toBe(2_220);
    expect(writePaid(txt, true, 161, st)).toBe(true);
    expect(el.textContent.replace(/\D/g, '')).toBe('161');
    // Not paid: nothing written, and the next paid figure is written again, the same or not (the live chip wrote its
    // own figure in between).
    expect(writePaid(txt, false, 99, st)).toBe(false);
    expect(el.textContent.replace(/\D/g, '')).toBe('161');
    txt.num(4_270);
    expect(writePaid(txt, true, 161, st)).toBe(true);
    expect(el.textContent.replace(/\D/g, '')).toBe('161');
  });

  it('Hud.update runs the chip by chipFrame and writes the figure each frame, not only as the chip turns paid', () => {
    const src = readFileSync('src/ui/hud.ts', 'utf8');
    const upd = src.slice(src.indexOf('  update(m: HudModel'));
    expect(upd.indexOf('chipFrame(this.chipF, this.chipStood, this.paidHold')).toBeGreaterThan(0);
    const flip = upd.indexOf('if (this.comboPaidF.set(paid)) {');
    const flipEnd = upd.indexOf('\n    }', flip);
    const write = upd.indexOf('writePaid(this.comboPts, paid, this.paidHold.pts, this.paidSt)');
    expect(flip).toBeGreaterThan(0);
    expect(write).toBeGreaterThan(flipEnd);
    expect(upd.slice(flip, flipEnd)).not.toMatch(/hud\.combo\.plus|comboPts/);
  });
});

describe("the row's chip hush only where a tag meets the chip (the critic's q2 and q8)", () => {
  const el = (x0: number, y0: number, x1: number, y1: number): Element => ({ getBoundingClientRect: () => ({ left: x0, top: y0, right: x1, bottom: y1, width: x1 - x0, height: y1 - y0 }) }) as unknown as Element;

  it("a box keeps its kind, and a reused slot loses the last box's", () => {
    const out: ScreenRect[] = [];
    let n = pushRect(out, 0, el(100, 50, 200, 80), CHIP_BOX);
    n = pushRect(out, n, el(0, 0, 60, 30));
    expect(out[0].k).toBe(CHIP_BOX);
    expect(out[1].k).toBeUndefined();
    pushRect(out, 0, el(0, 0, 60, 30));
    expect(out[0].k).toBeUndefined();
    pushRect(out, 1, el(0, 0, 60, 30), CHIP_BOX);
    pushBox(out, 1, 0, 0, 10, 10);
    expect(out[1].k).toBeUndefined();
  });

  it("a tag meets the chip's box only when the box it meets is the chip's", () => {
    const out: ScreenRect[] = [];
    // A corner's box at the tag, the chip's away from it.
    let n = pushRect(out, 0, el(300, 30, 400, 70));
    n = pushRect(out, n, el(100, 30, 200, 70), CHIP_BOX);
    expect(tagHits(350, 80, 24, 70, out.slice(0, n))).toBe(true);
    expect(tagHits(350, 80, 24, 70, out.slice(0, n), CHIP_BOX)).toBe(false);
    expect(tagHits(150, 80, 24, 70, out.slice(0, n), CHIP_BOX)).toBe(true);
  });

  it("the arches set the chip's hush on a chip box alone; the HUD's chip, flow tag and held clock are chip boxes", () => {
    const arch = readFileSync('src/render/archtags.ts', 'utf8');
    expect(arch).toMatch(/if \(hit && tagHits\([^)]*occluders, CHIP_BOX\)\) this\.blockGate = g;/);
    expect(arch).not.toMatch(/if \(hit\) this\.blockGate = g;/);
    const hud = readFileSync('src/ui/hud.ts', 'utf8');
    expect(hud).toMatch(/pushRect\(out, n, this\.comboEl, CHIP_BOX\)/);
    expect(hud).toMatch(/pushRect\(out, n, this\.flowTag, CHIP_BOX\)/);
    // (A held chip's clock, out of sight under a row as it yields: no box then.)
    expect(hud).toMatch(/else if \(this\.comboOn\.on && !this\.comboYieldF\.on\) n = pushRect\(out, n, this\.comboTrack, CHIP_BOX\);/);
  });
});

describe("a run's passes between the place's steps (the critic's q4 and q7)", () => {
  it('counts the passes that stood since the last step, the way the place went', () => {
    const b = new PassBook();
    b.pass('Juno', true);
    b.pass('Mila', true);
    b.pass('Mila', false);
    expect(b.seen(true)).toBe(1);
    expect(b.seen(false)).toBe(0);
    b.pass('Wren', false);
    expect(b.seen(false)).toBe(1);
    b.stepped();
    expect(b.seen(true)).toBe(0);
    expect(b.seen(false)).toBe(0);
  });

  it('owes a pass back once shown; a step with your pass of them, or a race result, answers it', () => {
    const b = new PassBook();
    b.pass('Juno', false);
    expect(b.owed.has('Juno')).toBe(false);
    b.shown('Juno');
    expect(b.owed.has('Juno')).toBe(true);
    b.stepped();
    expect(b.owed.has('Juno')).toBe(true);
    b.pass('Juno', true);
    b.stepped();
    expect(b.owed.has('Juno')).toBe(false);
    b.shown('Juno');
    b.answered('Juno');
    expect(b.owed.has('Juno')).toBe(false);
    b.shown('Juno');
    b.reset();
    expect(b.owed.size).toBe(0);
  });

  it("the step's hook carries the step's words, and is their only way out; ui.ts gives it Fx.placeStepped", () => {
    const ui = readFileSync('src/ui/ui.ts', 'utf8');
    expect(ui).toMatch(/run\.hud\.onPlaceStep = \(w\) => run\.fx\.placeStepped\(w\);/);
    const hud = readFileSync('src/ui/hud.ts', 'utf8');
    const why = hud.slice(hud.indexOf('  private placeWhy('), hud.indexOf('  private sayPass('));
    expect(why).toMatch(/this\.onPlaceStep\(this\.stepWord\(stepSays\(/);
    expect(why).not.toMatch(/onSideLine/);
  });
});
