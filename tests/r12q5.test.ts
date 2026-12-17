// Round 12, q5 (notes/r12-q5.md): the faults qa found on the round's candidate (notes/r12-qa.md, "For the main lane").
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fitRow, keepTags, partTags } from '../src/render/archtags';
import { NEWS_MS } from '../src/game/voice';
import { PAID_LINE_WAIT_MS } from '../src/ui/fx';
import { sheetGivesBack } from '../src/ui/kit9';
import { Title } from '../src/ui/title';

// ------------------------------------------------------------------------------- item 1: the row inside the edges

describe('item 1: a landscape row keeps every tag on the screen while its arch is on it (archtags.ts keepTags)', () => {
  const W = 907;
  const inside = (out: number[], ws: number[], w: number): void => {
    for (let k = 0; k < out.length; k++) {
      expect(out[k] - ws[k] / 2, `tag ${k}'s left edge`).toBeGreaterThanOrEqual(8 - 1e-9);
      expect(out[k] + ws[k] / 2, `tag ${k}'s right edge`).toBeLessThanOrEqual(w - 8 + 1e-9);
    }
  };
  const apart = (out: number[], ws: number[]): void => {
    for (let k = 1; k < out.length; k++) expect(out[k] - out[k - 1]).toBeGreaterThanOrEqual((ws[k] + ws[k - 1]) / 2 + 6 - 1e-9);
  };

  it('qa’s moment: Frostfang’s first gate at 907x510, its arches left of the middle as the row rose, every tag whole', () => {
    // (shots/r12/qa/matrix/chrome-907/chrome-907-first-run2-row.png: arches at about 230 to 300 px, the row one block
    // of three tags, "faster boosts, no saves" cut at the left edge.)
    const xs = [232, 266, 300];
    const ws = [190, 182, 234];
    const out: number[] = [];
    const up: number[] = [];
    expect(fitRow(xs, ws, W, out, up)).toBe(1);
    expect(up).toEqual([0, 0, 0]);
    // (It stood as partTags put it: the left tag over the edge.)
    const was = partTags(xs, ws);
    expect(was[0] - ws[0] / 2).toBeLessThan(0);
    inside(out, ws, W);
    apart(out, ws);
    // (Moved only as far as the edge makes it: the left tag on the margin, the others packed after it.)
    expect(out[0] - ws[0] / 2).toBeCloseTo(8, 6);
    expect(out[1] - out[0]).toBeCloseTo((ws[0] + ws[1]) / 2 + 6, 6);
  });

  it('moves only the tags the edge makes it move: a parted row with its left tag over the edge', () => {
    const xs = [40, 420, 720];
    const ws = [190, 170, 230];
    const out: number[] = [];
    const up: number[] = [];
    fitRow(xs, ws, W, out, up);
    expect(out[0]).toBeCloseTo(8 + 95, 6);
    expect(out[1]).toBe(420);
    expect(out[2]).toBe(720);
    // (And the right edge the same way round.)
    const ys = [187, 487, 867];
    fitRow(ys, ws, W, out, up);
    expect(out[0]).toBe(187);
    expect(out[1]).toBe(487);
    expect(out[2]).toBeCloseTo(W - 8 - 115, 6);
    // (A tag pushed pushes the next only where they would meet.)
    fitRow([20, 150, 600], ws, W, out, up);
    expect(out[0]).toBeCloseTo(103, 6);
    expect(out[1]).toBeCloseTo(103 + 95 + 6 + 85, 6);
    expect(out[2]).toBe(600);
  });

  it('a tag follows its arch out once the arch has gone past the edge, and stands where partTags put it once both have gone', () => {
    const ws = [190, 170, 230];
    const out: number[] = [];
    const up: number[] = [];
    // (The arch's middle on the edge: the tag still whole.)
    fitRow([0, 420, 720], ws, W, out, up);
    expect(out[0] - 95).toBeCloseTo(8, 6);
    // (Half way out: the tag half its way out with it.)
    fitRow([-51.5, 420, 720], ws, W, out, up);
    expect(out[0]).toBeCloseTo(103 - 103, 6);
    // (Its arch its half width and the margin past the edge: the tag off the screen whole, where its arch is.)
    fitRow([-103, 420, 720], ws, W, out, up);
    expect(out[0] + 95).toBeLessThanOrEqual(-8 + 1e-9);
    expect(out[0]).toBeCloseTo(-103, 6);
    // (The row whose arches spread past both edges near the gate: as partTags has it.)
    fitRow([-200, 450, 1100], [167, 167, 167], W, out, up);
    expect(out).toEqual([-200, 450, 1100]);
  });

  it('never jumps: the arches swept across the screen and spread toward the gate, each tag moves with them', () => {
    const ws = [190, 182, 234];
    const out: number[] = [];
    const up: number[] = [];
    let last: number[] | null = null;
    let most = 0;
    // (The gate's middle from 1,100 px to -200 px in 1 px steps, its arches spreading from 35 px apart to 600.)
    for (let c = 1100; c >= -200; c -= 1) {
      const spread = 35 + ((1100 - c) / 1300) * 565;
      fitRow([c - spread, c, c + spread], ws, W, out, up);
      if (last) for (let k = 0; k < 3; k++) most = Math.max(most, Math.abs(out[k] - last[k]));
      last = out.slice();
    }
    // (A pixel's step of the arches moves no tag more than a few pixels: twice its arch's pace and the spread's.)
    expect(most).toBeLessThan(4);
  });

  it('keeps the order and the gaps, and leaves an upright screen’s lines and a row on two lines as they were', () => {
    const p = [100, 300, 500];
    keepTags(p, [100, 300, 500], [150, 150, 150], W);
    expect(p).toEqual([100, 300, 500]);
    const out: number[] = [];
    const up: number[] = [];
    // (q2's two lines on a 390 px phone and q4's stair: the whole line moved in, as before.)
    expect(fitRow([110, 195, 280], [167, 167, 167], 390, out, up, true)).toBe(2);
    expect(up).toEqual([0, 1, 0]);
    expect(out[1]).toBe(195);
    fitRow([-100, 300], [150, 150], 390, out, up, true);
    expect(out[1] + 75).toBeCloseTo(390 - 8, 6);
    expect(out[1] - out[0]).toBe(400);
  });
});

// ------------------------------------------------------------------------------- item 7: Settings' focus on a click
const src = (f: string): string => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe("item 7: Settings opened by a click give the title's own focus as they close (menus.ts giveDefault)", () => {
  class El {
    focused = 0;
    constructor(readonly fk: string) {}
    focus(): void {
      this.focused++;
    }
  }
  const title = (open: boolean, room: unknown = null) => {
    const ride = new El('ride');
    const door = new El('door-settings');
    const main = { querySelector: (q: string) => (q.includes('"ride"') ? ride : q.includes('"door-settings"') ? door : null) };
    const self = { layer: { open }, room, main };
    const give = (d: string | null, touch: boolean): void => Title.prototype.focusDefault.call(self as unknown as Title, d, touch);
    return { ride, door, give };
  };

  it("by a mouse or a reader's click on a desk: the title's Ride, as a room gives; on touch the Settings door", () => {
    const a = title(true);
    a.give('door-settings', false);
    expect(a.ride.focused).toBe(1);
    expect(a.door.focused).toBe(0);
    const b = title(true);
    b.give('door-settings', true);
    expect(b.door.focused).toBe(1);
    expect(b.ride.focused).toBe(0);
  });

  it('nothing with the title gone or a room over it', () => {
    const a = title(false);
    a.give('door-settings', false);
    const b = title(true, { door: 'progress' });
    b.give('door-settings', true);
    expect(a.ride.focused + a.door.focused + b.ride.focused + b.door.focused).toBe(0);
  });

  it('menus.ts gives it only when Settings close with nothing remembered and no other sheet open; ui.ts wires the title', () => {
    const m = src('menus.ts');
    const at = m.indexOf('private closeSheet(l: Layer)');
    const body = m.slice(at, m.indexOf('\n  }\n', at));
    // (Read before the hide, which empties nothing, and before restore(), which empties the memory.)
    expect(body).toMatch(/const none = l === this\.settings && this\.returnFocus === null;\s*l\.hide\(\);/);
    expect(body).toMatch(/this\.restore\(\);\s*if \(none\) this\.giveDefault\(\);/);
    // (Over the pause card it is the pause card's Settings, as before.)
    expect(body.indexOf('this.pauseSettings.focus')).toBeLessThan(body.indexOf('this.giveDefault()'));
    expect(src('ui.ts')).toMatch(/menus\.giveDefault = \(\) => this\.title\.focusDefault\('door-settings', this\.inputMode === 'touch'\);/);
  });
});

// ------------------------------------------------------------------------------- item 9: the sweep's points

describe("item 9 (a): on touch, Details and a title's room give focus back to the button that opened them", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  it('touch: back to the opener, held or not; on a desk, as q4 chose (only an opener that held focus)', () => {
    const body = { dataset: {} };
    vi.stubGlobal('document', { activeElement: body, body });
    vi.stubGlobal('HTMLElement', Object);
    const from = { dataset: { fk: 'details' } } as unknown as HTMLElement;
    expect(sheetGivesBack(from, true)).toBe(true);
    expect(sheetGivesBack(from, false)).toBe(false);
    expect(sheetGivesBack(from)).toBe(false);
    expect(sheetGivesBack(null, true)).toBe(false);
  });
  it('the results and the title read the input as the button is pressed', () => {
    expect(src('results.ts')).toContain("if (fresh) this.detGive = sheetGivesBack(from, this.inputMode === 'touch');");
    expect(src('title.ts')).toContain("const give = sheetGivesBack(from, m.inputMode === 'touch');");
  });
});

describe("item 9 (f): the paid line's ordinary wait is one constant (fx.ts PAID_LINE_WAIT_MS)", () => {
  it('the wait and the retire read it; the take line keeps its own', () => {
    expect(PAID_LINE_WAIT_MS).toBe(NEWS_MS + 1000);
    const fx = src('fx.ts');
    expect(fx).toContain('performance.now() - this.bankAt > PAID_LINE_WAIT_MS) this.retireBank();');
    expect(fx).toContain(': PAID_LINE_WAIT_MS, dest: DEST.detailsPoints };');
    // (The definition and the take's line.)
    expect(fx.split('NEWS_MS + 1000').length - 1).toBe(2);
  });
});
