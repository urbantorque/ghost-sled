// Round 12, q5 (notes/r12-q5.md): the faults qa found on the round's candidate (notes/r12-qa.md, "For the main lane").
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ArchTags, COAST_REACH_M, fitRow, KEEP_OUT_FROM_M, KEEP_OUT_RAMP_M, keepTags, partTags, rowSpeed } from '../src/render/archtags';
import { NEWS_MS, NEWS_SETTLE_MS, RANK, ROW_LEAD_S, rowDue, rowReserveDue, rowReserveOn, Voice, voice, type Ask } from '../src/game/voice';
import { coastFrom, coastTable } from '../src/sim/moments';
import { MOUNTAINS } from '../src/sim/mountains';
import { packInput } from '../src/sim/input';
import { Sim } from '../src/sim/sim';
import { PAID_LINE_WAIT_MS } from '../src/ui/fx';
import { lensBox } from '../src/ui/results';
import { sheetGivesBack } from '../src/ui/kit9';
import { Title } from '../src/ui/title';
import { PerspectiveCamera, Vector3 } from 'three';
import { ChaseCamera, FINISH_HEAD_M } from '../src/render/camera';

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

// ------------------------------------------------------------------------------- item 2: a pill and the row's reserve

describe("item 2: a race's pill just come no longer holds the gate's row back (archtags.ts reserveGate, voice.ts change)", () => {
  const FRAME = 1000 / 60;
  const pill: Ask = { id: 'pill', place: 'top', rank: RANK.pill, sys: 'race', words: 'Suki_on_Skis 4 m ahead', settle: 150 };
  const row: Ask = { id: 'row', place: 'low', rank: RANK.row, words: 'longer combos / a save each stage / faster boosts, no saves', hush: 'line' };
  const rig = () => {
    const v = new Voice();
    v.log = true;
    v.start(3);
    let t = 0;
    return { v, step: (ms = FRAME) => v.frame((t += ms)), now: () => t };
  };

  /** The trace (shots/r12/q5/looks/trace, Gablefall, a first visit's run 3), on the run's clock: the reckoning asked the
   *  reserve from 0.53 s on a draft, not from 0.73 s as the draft ended, again from 0.98 s; the race's pill was asked from
   *  0.55 s, under the reserve (it came up at 0.93 s); the row due at 2.02 s, its gate met ROW_LEAD_S later at the speed reckoned. `held`: as archtags.ts now asks it
   *  (once begun, to the row's rise, and while the row waits asked). The seconds the row stands before its gate, and when
   *  the pill came. */
  const play = (held: boolean): { lead: number; pillAt: number; rowAt: number } => {
    const { v, step, now } = rig();
    const due = 2020;
    const gate = due + ROW_LEAD_S * 1000;
    let began = false;
    let rowAt = -1;
    let pillAt = -1;
    while (now() < gate) {
      const t = now();
      const asked = t >= 530 && (t < 730 || t >= 980);
      began ||= asked;
      if (t < due ? asked || (held && began) : held && !v.stands('row')) v.reserve(RANK.row);
      step();
      if (now() >= 550) v.state(pill);
      if (now() >= due) v.state(row);
      if (pillAt < 0 && v.stands('pill')) pillAt = now();
      if (rowAt < 0 && v.stands('row')) rowAt = now();
    }
    return { lead: (gate - rowAt) / 1000, pillAt, rowAt };
  };

  it('as it was: the pill came up in the reserve’s gap and its 1.5 s held the row under three seconds', () => {
    const r = play(false);
    expect(r.pillAt).toBeGreaterThan(730);
    expect(r.pillAt).toBeLessThan(980);
    expect(r.rowAt - r.pillAt).toBeGreaterThanOrEqual(NEWS_MS);
    expect(r.lead).toBeLessThan(3);
  });

  it('held: the row is the one new thing at its due and stands three seconds and more; the pill comes 1.5 s after it', () => {
    const r = play(true);
    expect(r.rowAt).toBeLessThanOrEqual(2020 + NEWS_SETTLE_MS + 4 * FRAME);
    expect(r.lead).toBeGreaterThanOrEqual(3);
    expect(r.pillAt).toBeGreaterThanOrEqual(r.rowAt + NEWS_MS);
  });

  it('a pill’s change of rider waits under the reserve as a new pill does; a race’s rider (right of way) does not', () => {
    const { v, step } = rig();
    for (let i = 0; i < 60; i++) {
      step();
      v.state(pill);
    }
    expect(v.stands('pill')).toBe(true);
    step(NEWS_MS);
    v.state(pill);
    // (Half a second of frames under the reserve, the change asked in each: it never goes. As it was, it went on its settle.)
    let early = false;
    for (let i = 0; i < 30 && !early; i++) {
      v.reserve(RANK.row);
      step();
      v.state(pill);
      early = v.change('pill', 'Mila 3 m ahead');
    }
    expect(early).toBe(false);
    expect(v.change('pill', 'Mila 3 m ahead', true)).toBe(true);
    // (Unreserved and 1.5 s on, a change goes, on its settle.)
    step(NEWS_MS);
    v.state(pill);
    let went = false;
    for (let i = 0; i < 30 && !went; i++) {
      went = v.change('pill', 'Ravi 5 m ahead');
      step();
      v.state(pill);
    }
    expect(went).toBe(true);
  });

  it('archtags.ts holds the reserve once on (the critic’s M1: a second ahead, not through a fall), and while the row waits asked', () => {
    const src = readFileSync('src/render/archtags.ts', 'utf8');
    expect(src).toMatch(/if \(!due\) \{\s+if \(!down && rowReserveOn\(g === this\.reserveGate, dz, speed, secs\)\) \{\s+this\.reserveGate = g;\s+voice\.reserve\(RANK\.row\);\s+\} else if \(g === this\.reserveGate\) this\.reserveGate = null;/);
    expect(src).toMatch(/if \(!voice\.state\(this\.rowAsk\)\) \{[^}]*voice\.reserve\(RANK\.row\);\s+continue;/);
  });
});

// ------------------------------------------------------------------------------- item 6: the results' words and the hat

describe("item 6: in a wide frame the finish shot keeps the rider's hat under the results' words (camera.ts finishLow)", () => {
  type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
  /** A lens as the finish shot holds it on the results at 800x450 (FOV 60, the rider 5.2 m off, level with the lens at
   *  1.5 m), the rider in the left column at NDC x -0.5. Its hat's top (FINISH_HEAD_M, 2.67 m) projects at NDC y 0.39. */
  const lens = (box: { x0: number; x1: number; y1: number } | null, res = 1): Any => {
    const cam = new ChaseCamera() as Any;
    const c = cam.camera;
    c.fov = 60;
    c.aspect = 800 / 450;
    c.position.set(0, 1.5, 5.2);
    c.lookAt(0, 1.5, 0);
    c.updateProjectionMatrix();
    c.updateMatrixWorld(true);
    cam.finRes = res;
    cam.wordsBox = box;
    return cam;
  };
  const x = -0.5 * 5.2 * Math.tan(Math.PI / 6) * (800 / 450);
  const t = { pos: new Vector3(x, 0, 0) };
  const hat = (FINISH_HEAD_M - 1.5) / 5.2 / Math.tan(Math.PI / 6);

  it('words over the hat take the rider down until the hat stands 0.04 under them, eased over about a second', () => {
    const want = hat - (0.25 - 0.04);
    // (Eased: a frame's step is a twentieth of the way.)
    const first = lens({ x0: -0.97, x1: -0.01, y1: 0.25 }).finishLow(t, 1 / 60);
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(want * 0.1);
    const cam = lens({ x0: -0.97, x1: -0.01, y1: 0.25 });
    expect(cam.finishLow(t, 10)).toBeCloseTo(want, 5);
    // (Once the aim has taken the rider down by as much, its hat at the words' foot less the pad, it holds there.)
    const lowered = { pos: new Vector3(x, 1.5 + (0.25 - 0.04) * 5.2 * Math.tan(Math.PI / 6) - FINISH_HEAD_M, 0) };
    expect(cam.finishLow(lowered, 10)).toBeCloseTo(want, 5);
  });

  it('by at most 0.4: the sled stays on the screen', () => {
    const cam = lens({ x0: -0.97, x1: -0.01, y1: -0.3 });
    expect(cam.finishLow(t, 10)).toBeCloseTo(0.4, 5);
  });

  it('not when the words end over the hat, stand beside it, are gone, or the shot is still swinging to its column', () => {
    expect(lens({ x0: -0.97, x1: -0.01, y1: 0.6 }).finishLow(t, 10)).toBe(0);
    expect(lens({ x0: 0.2, x1: 0.9, y1: 0.25 }).finishLow(t, 10)).toBe(0);
    expect(lens(null).finishLow(t, 10)).toBe(0);
    expect(lens({ x0: -0.97, x1: -0.01, y1: 0.25 }, 0.4).finishLow(t, 10)).toBe(0);
    // (Gone, it eases back.)
    const cam = lens({ x0: -0.97, x1: -0.01, y1: 0.25 });
    const low = cam.finishLow(t, 10);
    cam.wordsBox = null;
    expect(cam.finishLow(t, 1 / 60)).toBeLessThan(low);
    expect(cam.finishLow(t, 10)).toBeCloseTo(0, 5);
  });

  it('the results measure the words once laid out, never per frame; the app sends them on the results only; the world turns them for a mirrored run', () => {
    const res = readFileSync('src/ui/results.ts', 'utf8');
    expect(res).toMatch(/new ResizeObserver\(/);
    expect(res).toMatch(/return this\.layer\.open \? this\.moBox : null;/);
    expect(readFileSync('src/game/app.ts', 'utf8')).toMatch(/words: this\.phase === 'results' \? this\.ui\.resultsWords\(\) : null,/);
    const world = readFileSync('src/render/world.ts', 'utf8');
    expect(world).toMatch(/n\.x0 = \(2 \* wd\.x0\) \/ this\.width - 1;/);
    expect(res).toMatch(/lensBox\(r, document\.documentElement\.clientWidth, this\.el\.classList\.contains\('is-flipped'\), \(this\.moBox \?\?= \{ x0: 0, x1: 0, y1: 0 \}\)\);/);
    // (An upright phone's results card leaves the rider its own band: the shot is not lowered there.)
    expect(readFileSync('src/render/camera.ts', 'utf8')).toMatch(/ndc - \(portrait \? 0 : this\.finishLow\(t, dt\)\)/);
  });
});

// ------------------------------------------------------------------------------- item 8: the title's doors at 907x510

describe("item 8: a short frame up to 960 px keeps the four doors in one row by their words (screens.css)", () => {
  it('the doors drop their glyphs and wear the New badge on their corner up to 960 px wide and 560 px tall', () => {
    const css = readFileSync('src/ui/screens.css', 'utf8').replace(/\r\n/g, '\n');
    const m = css.match(/@media \(min-aspect-ratio: 1\/1\) and \(max-height: 560px\) and \(max-width: 960px\) \{([\s\S]*?)\n\}/);
    expect(m).not.toBeNull();
    expect(m![1]).toMatch(/\.gs9-door > \.gs9-i \{\s+display: none;/);
    expect(m![1]).toMatch(/\.gs9-new \{\s+position: absolute;/);
    // (The critic's n4: a dot, its word not drawn, inside the door's padding (0.85em, about 12 px): no first line runs
    // under it, the Daily and Cup door's included.)
    const dot = m![1].match(/\.gs9-new \{([^}]*)\}/)![1];
    expect(dot).toMatch(/width: 10px;/);
    expect(dot).toMatch(/height: 10px;/);
    expect(dot).toMatch(/font-size: 0;/);
    expect(dot).toMatch(/right: -1px;/);
  });
});

// ------------------------------------------------------------------------------- item 1, the blind critic: a rise past an edge

describe('item 1 (the blind critic): far from the gate a tag stays whole at an edge its arch has gone past (fitRow follow)', () => {
  // (At 800x450, Frostfang's first gate on run 2 at 2.85 s, 71 m out: the camera swung by a jump, two arches past the left
  // edge; the tags as the stills measured them.)
  const xs = [-57, -10, 36];
  const ws = [161, 184, 230];
  const share = (dz: number): number => Math.min(1, Math.max(0, (KEEP_OUT_FROM_M - dz) / KEEP_OUT_RAMP_M));

  it('as the row rises far out every tag stands whole inside the edges; at the gate the left one goes out with its arch', () => {
    const out: number[] = [];
    const up: number[] = [];
    fitRow(xs, ws, 800, out, up, false, undefined, undefined, share(71));
    for (let k = 0; k < 3; k++) {
      expect(out[k] - ws[k] / 2).toBeGreaterThanOrEqual(8 - 1e-9);
      expect(out[k] + ws[k] / 2).toBeLessThanOrEqual(800 - 8 + 1e-9);
    }
    fitRow(xs, ws, 800, out, up, false, undefined, undefined, share(5));
    expect(out[0] - ws[0] / 2).toBeLessThan(0);
  });

  it('the share grows with the metres to the gate, so no tag jumps as it does', () => {
    const out: number[] = [];
    const up: number[] = [];
    let last: number[] | null = null;
    let most = 0;
    for (let dz = 40; dz >= 0; dz -= 0.1) {
      fitRow(xs, ws, 800, out, up, false, undefined, undefined, share(dz));
      if (last) for (let k = 0; k < 3; k++) most = Math.max(most, Math.abs(out[k] - last[k]));
      last = out.slice();
    }
    expect(most).toBeLessThan(3);
    expect(share(KEEP_OUT_FROM_M)).toBe(0);
    expect(share(KEEP_OUT_FROM_M - KEEP_OUT_RAMP_M)).toBe(1);
  });

  it('keepTags with no share holds a tag in whatever its arch; the draw gives the share from the distance', () => {
    const p = [-60, 120, 330];
    keepTags(p, xs, ws, 800, undefined, undefined, 0);
    expect(p[0] - ws[0] / 2).toBeGreaterThanOrEqual(8 - 1e-9);
    expect(readFileSync('src/render/archtags.ts', 'utf8')).toMatch(/fitRow\(ox, ow, w, placed, up, w < h, GAP_PX, EDGE_PX, Math\.min\(1, Math\.max\(0, \(KEEP_OUT_FROM_M - dz\) \/ KEEP_OUT_RAMP_M\)\)\)/);
  });
});

// ---------------------------------------------------------------- the critic's M1: the reserve's hold, a fall and a revive
describe("the critic's M1: a row's reserve holds a second ahead of its reckoning, and a fall or a crash lets it go (archtags.ts, voice.ts rowReserveOn)", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type Any = any;
  const POOL = (1 << 24) - 1;
  /** Gablefall's first gate (110 m), as a first visit's run 3 rides it: the course and the coast's table archtags.ts reads. */
  const gablefall = (): Any => {
    const m = MOUNTAINS.find((x) => x.id === 'gablefall')!;
    return new Sim({ seed: m.seed, chaos: { mood: 0, event: 0, seed: 77 }, sled: 0, charmPool: POOL, mech: { lines: true }, window: true } as Any) as Any;
  };
  /** The real draw's reserve, read off the Voice it asks: a batch that is ready and draws no words. */
  const reserveNow = (tags: ArchTags, sim: Any, down = sim.s.tumble > 0 || sim.s.crashed): boolean => {
    (voice as Any).reservedAsk = 0;
    tags.draw({ ready: true, run: () => null } as Any, new PerspectiveCamera(60, 907 / 510, 0.1, 2000), 907, 510, sim.charmGates, sim.s.z, sim.course, undefined, rowSpeed(sim), down);
    return (voice as Any).reservedAsk === RANK.row;
  };
  const dueNow = (sim: Any, table: Any): boolean => {
    const g = sim.charmGates[0];
    const sp = rowSpeed(sim);
    const dz = g.z - sim.s.z;
    return rowDue(dz, sp, dz <= COAST_REACH_M ? coastFrom(table, sim.s.z, g.z, sp) : Infinity);
  };
  const plainNow = (sim: Any, table: Any): boolean => {
    const g = sim.charmGates[0];
    const sp = rowSpeed(sim);
    const dz = g.z - sim.s.z;
    return rowReserveDue(dz, sp, dz <= COAST_REACH_M ? coastFrom(table, sim.s.z, g.z, sp) : Infinity);
  };

  it("holds through the trace's draft flicker: the reckoning out from 0.73 s to 0.98 s, held a second ahead", () => {
    const sim = gablefall();
    const g = sim.charmGates[0];
    expect(g.z).toBe(110);
    const table = coastTable(sim.course, g.z - COAST_REACH_M, g.z, true);
    const at = (z: number, v: number): { due: boolean; held: boolean } => {
      const secs = coastFrom(table, z, g.z, v);
      return { due: rowReserveDue(g.z - z, v, secs), held: rowReserveOn(true, g.z - z, v, secs) };
    };
    // (0.70 s, in the draft at 21 m/s: asked. 0.73 to 0.93 s, out of it at 15: not asked, held. 0.98 s: asked again.)
    expect(at(11.8, 21).due).toBe(true);
    for (const [z, v] of [[12.3, 15], [13.2, 15.1], [14.7, 15.2], [15.2, 15.2]]) expect(at(z, v)).toEqual({ due: false, held: true });
    expect(at(15.9, 15.3).due).toBe(true);
    // (Not held: it does not come on a second early.)
    expect(rowReserveOn(false, g.z - 12.3, 15, coastFrom(table, 12.3, g.z, 15))).toBe(false);
  });

  it('a fall inside the window lets the reserve go at once; down it stays off, and it comes back only as its reckoning asks', () => {
    const sim = gablefall();
    const g = sim.charmGates[0];
    const table = coastTable(sim.course, g.z - COAST_REACH_M, g.z, true);
    const tags = new ArchTags();
    let onAt = -1;
    let fellAt = -1;
    let heldDown = 0;
    let offAt = -1;
    let back = -1;
    while (sim.tick < 60 * 10 && !dueNow(sim, table)) {
      const on = reserveNow(tags, sim);
      if (on && onAt < 0) onAt = sim.tick;
      // (The fall 40 ticks into the reserve, 84.7 m out at 14.6 m/s: the coast from a standstill there reads 5.6 s, inside
      // the second's look-ahead, so the hold alone would keep it through the fall.)
      if (onAt >= 0 && fellAt < 0 && sim.tick === onAt + 40) {
        sim.wipeout('landing');
        fellAt = sim.tick;
      }
      // (The draw ran before the fall on its own tick: from the next frame on.)
      if (fellAt >= 0 && sim.tick > fellAt && sim.s.tumble > 0) {
        if (!on && offAt < 0) offAt = sim.tick;
        if (on && sim.s.speed < 1) heldDown++;
        // (Down, no reserve at all: the critic's n1.)
        expect(on).toBe(false);
      }
      if (fellAt >= 0 && sim.s.tumble === 0 && back < 0 && on) {
        back = sim.tick;
        expect(plainNow(sim, table)).toBe(true);
      }
      sim.step(packInput(4, false, false));
    }
    expect(fellAt).toBeGreaterThan(0);
    expect(heldDown).toBe(0);
    expect(offAt).toBe(fellAt + 1);
    expect(back).toBeGreaterThan(fellAt);
    // (As it was, held from its start to the due: through the whole fall.)
    expect(rowReserveOn(true, 81.7, 0, coastFrom(table, g.z - 81.7, g.z, 0))).toBe(true);
  });

  it("a fall in the window's last ticks keeps no reserve while the rider is down (the critic's n1: Gablefall's and Pinecrest's first gates)", () => {
    for (const id of ['gablefall', 'pinecrest']) {
      const ride = (): Any => {
        const m = MOUNTAINS.find((x) => x.id === id)!;
        return new Sim({ seed: m.seed, chaos: { mood: 0, event: 0, seed: 77 }, sled: 0, charmPool: POOL, mech: { lines: true }, window: true } as Any) as Any;
      };
      // (With no fall: the tick the reserve comes on and the tick the row is due.)
      const free = ride();
      const table = coastTable(free.course, free.charmGates[0].z - COAST_REACH_M, free.charmGates[0].z, true);
      const tags = new ArchTags();
      let on0 = -1;
      while (free.tick < 60 * 12 && !dueNow(free, table)) {
        if (reserveNow(tags, free) && on0 < 0) on0 = free.tick;
        free.step(packInput(4, false, false));
      }
      const due0 = free.tick;
      expect(on0).toBeGreaterThan(0);
      expect(due0 - on0).toBeGreaterThan(60);
      // (A fall at each of the window's last 30 ticks, the coast from a standstill inside its 4.8 s there.)
      let falls = 0;
      for (let at = due0 - 30; at < due0; at++) {
        const sim = ride();
        const t2 = new ArchTags();
        let fell = false;
        while (sim.tick < 60 * 14 && !dueNow(sim, table)) {
          const on = reserveNow(t2, sim);
          if (sim.tick === at) {
            sim.wipeout('landing');
            fell = sim.s.tumble > 0;
          }
          if (fell && sim.tick > at && (sim.s.tumble > 0 || sim.s.crashed)) expect(on).toBe(false);
          sim.step(packInput(4, false, false));
        }
        if (fell) falls++;
      }
      expect(falls).toBe(30);
    }
  });

  it("world.ts tells the draw when the rider is down (the critic's n2: the argument is required, and the call passes it)", () => {
    const world = readFileSync('src/render/world.ts', 'utf8');
    expect(world).toMatch(/v\.sim\.charmGates, s\.z, this\.course, v\.occluders, rowSpeed\(v\.sim\), v\.sim\.s\.tumble > 0 \|\| v\.sim\.s\.crashed\);/);
    expect(readFileSync('src/render/archtags.ts', 'utf8')).toMatch(/occluders: ReadonlyArray<\{ x0: number; y0: number; x1: number; y1: number \}> \| undefined, speed: number, down: boolean\): void \{/);
  });

  it('a crash lets the hold go, so a revive asks afresh; a frame with no tags lets it go too', () => {
    const sim = gablefall();
    const table = coastTable(sim.course, sim.charmGates[0].z - COAST_REACH_M, sim.charmGates[0].z, true);
    const tags = new ArchTags() as Any;
    while (!reserveNow(tags, sim)) sim.step(packInput(4, false, false));
    expect(tags.reserveGate).toBe(sim.charmGates[0]);
    sim.crash('landing');
    expect(sim.s.crashed).toBe(true);
    reserveNow(tags, sim);
    expect(tags.reserveGate).toBe(null);
    sim.revive();
    expect(sim.s.crashed).toBe(false);
    // (The first frame after the revive: on only if its reckoning asks, at the revive's 12 m/s.)
    expect(reserveNow(tags, sim)).toBe(plainNow(sim, table));
    tags.reserveGate = sim.charmGates[0];
    tags.clear();
    expect(tags.reserveGate).toBe(null);
  });
});

// ------------------------------------------------------- the critic's m2 and m12: the moment's box, the lens's way round
describe("the critic's m2 and m12: the moment's box holds through a resize that keeps its size, and through an update (results.ts lensBox)", () => {
  it('a mirrored moment is measured from the right edge it is anchored to, so entering fullscreen leaves it right', () => {
    // (800 px wide, the turned-over moment anchored 12 px from the right, 300 wide; the lens sees it from its own left.)
    const b = lensBox({ left: 488, right: 788, bottom: 160 }, 800, true, { x0: 0, x1: 0, y1: 0 });
    expect(b).toEqual({ x0: 12, x1: 312, y1: 160 });
    // (Fullscreen at 1000: the moment keeps its size, so no ResizeObserver fires; on the page it now stands 688 to 988.
    // The lens turns the page over at the new width: 1000 - 988 = 12, as kept. The page's own x, kept, read 212.)
    const page = { left: 688, right: 988 };
    expect(b.x0).toBe(1000 - page.right);
    expect(b.x1).toBe(1000 - page.left);
    expect(1000 - 788).not.toBe(b.x0);
    // (Not mirrored: anchored left, kept from the left.)
    expect(lensBox({ left: 12, right: 312, bottom: 160 }, 800, false, { x0: 0, x1: 0, y1: 0 })).toEqual({ x0: 12, x1: 312, y1: 160 });
  });

  it('an update keeps the last box until the new one is measured; hiding lets it go', () => {
    const res = readFileSync('src/ui/results.ts', 'utf8').replace(/\r\n/g, '\n');
    const watch = res.slice(res.indexOf('private watchMoment('), res.indexOf('wordsBox(): '));
    expect(watch).not.toMatch(/this\.moBox = null/);
    const hide = res.slice(res.indexOf('  hide(): void {'), res.indexOf('  hide(): void {') + 200);
    expect(hide).toMatch(/this\.moBox = null;/);
  });
});
