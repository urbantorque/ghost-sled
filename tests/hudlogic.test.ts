import { describe, expect, it } from 'vitest';
import { BEST_IN_M, callName, COMBO_MOVES, COMBO_STAKE, comboWorth, FINISH_M, FLOW_SNUFF_MS, GAP_DWELL_MS, gapShown, isNewsKey, lanternShown, metresToLine, newsKey, OF_STABLE_MS, OF_WAIT_MS, PILL_LINGER_MS, PILL_NEAR_M, pillGap, pillWanted, placeSettled, RANK_SETTLE_MS, rankSettled, SCORE_MS } from '../src/ui/hud';
import { HUD, tr } from '../src/ui/deck/hud';
import { slotsOf } from '../src/ui/deck';

// The overlay's small decisions, away from the DOM. Round 10 (D2): the four things always on (the place, the time, the
// lantern from run 2, pause), and when each transient shows. (Round 10 retired the race pill's flash queue, its duel
// routing and the score's hold for a flying cash-in: passes and a paid combo are callout lines now, fx.ts.)

describe('the four things always on', () => {
  // (Round 11, DECISIONS 435: run 1 brings the lantern in once its three lessons are done, or as a cell first lights; from
  // run 2 it is there from the start.)
  it('brings the lantern in on run 1 once its lessons are done or a cell lights, and from the start of run 2 on', () => {
    expect(lanternShown(1, false)).toBe(false);
    expect(lanternShown(1, false, true)).toBe(true);
    expect(lanternShown(1, true)).toBe(true);
    expect(lanternShown(2, false)).toBe(true);
    expect(lanternShown(3, false)).toBe(true);
    expect(lanternShown(50, false)).toBe(true);
  });
});

describe('when a transient shows', () => {
  it('shows the race pill for a rider within 10 m, a race on, or the last 300 m, and never with no rider', () => {
    expect(PILL_NEAR_M).toBe(10);
    expect(FINISH_M).toBe(300);
    expect(PILL_LINGER_MS).toBeLessThanOrEqual(2000);
    expect(pillWanted(null, true, 50)).toBe(false);
    expect(pillWanted(8, false, null)).toBe(true);
    expect(pillWanted(-10, false, null)).toBe(true);
    expect(pillWanted(-10.5, false, null)).toBe(false);
    expect(pillWanted(40, true, null)).toBe(true);
    expect(pillWanted(40, false, 1200)).toBe(false);
    expect(pillWanted(40, false, 300)).toBe(true);
  });

  it('shows the combo once it is worth keeping: 3 moves or 1,500 at stake', () => {
    expect(COMBO_MOVES).toBe(3);
    expect(COMBO_STAKE).toBe(1500);
    expect(comboWorth(1, 200)).toBe(false);
    expect(comboWorth(2, 1499)).toBe(false);
    expect(comboWorth(3, 120)).toBe(true);
    expect(comboWorth(1, 1500)).toBe(true);
  });

  it('reads the metres to the line from the stage line (its progress is the distance over the line)', () => {
    // 4,470 m of course, 4,350 ridden: 120 m to go.
    expect(metresToLine(4350, 4350 / 4470)).toBeCloseTo(120, 6);
    expect(metresToLine(0, 0)).toBeNull();
    expect(metresToLine(400, 0)).toBeNull();
    expect(metresToLine(4470, 1)).toBe(0);
  });

  it('keeps the score under the time for 2 s after a combo pays, and says your best once at 100 m', () => {
    expect(SCORE_MS).toBe(2000);
    expect(BEST_IN_M).toBe(100);
  });

  it('greys a snuffed flow for a short beat only', () => {
    expect(FLOW_SNUFF_MS).toBe(150);
  });

  it('keys race news apart from passes, so news is the first dropped', () => {
    expect(isNewsKey(newsKey('Tess', 'Tess wiped out'))).toBe(true);
    expect(isNewsKey('Tess')).toBe(false);
    expect(isNewsKey(undefined)).toBe(false);
  });
});

describe('the HUD deck', () => {
  it('words its lines plainly, four words or fewer with the figure as one, and fills every slot', () => {
    const words = (s: string): number => s.split(/[\s\u00a0]+/).filter((w) => /[A-Za-z0-9{]/.test(w)).length;
    for (const [id, e] of Object.entries(HUD)) {
      const forms = typeof e === 'string' ? [e] : Object.values(e);
      for (const f of forms) {
        // (The screen-reader lines and a card's line are sentences; the HUD's own lines are four words at most.)
        if (id.startsWith('hud.') && !id.endsWith('.sr') && !id.endsWith('.srBoost')) expect(words(f), id).toBeLessThanOrEqual(4);
        expect(f, id).not.toMatch(/[–—!]/);
        expect(words(f), id).toBeLessThanOrEqual(14);
      }
    }
    expect(slotsOf(HUD['hud.call.passed'])).toEqual(['name']);
    expect(tr('hud.call.passed', { name: 'Old Wren' })).toBe('You passed Old Wren');
    expect(tr('hud.call.falls', { n: 2 })).toBe('2\u00a0falls left');
    expect(tr('hud.call.falls', { n: 1 })).toBe('1\u00a0fall left');
    expect(tr('hud.call.falls', { n: 0 })).toBe('No falls left');
    expect(tr('hud.score', { n: 15942 })).toBe('15,942\u00a0points');
    expect(tr('hud.combo.x', { x: 3 })).toBe('×3');
  });

  it('names no term before its time: no stake, flow, showdown, duel, stomp, dash or slipstream on the HUD', () => {
    for (const [id, e] of Object.entries(HUD)) {
      if (id === 'hud.combo.flow' || id === 'hud.call.flow') continue;
      const forms = typeof e === 'string' ? [e] : Object.values(e);
      for (const f of forms) expect(f, id).not.toMatch(/\b(at stake|flow|showdown|duel|stomp|dash|slipstream|ward|get-ups?)\b/i);
    }
  });
});

describe('pillGap', () => {
  it("shows the game's held whole-metre gap unchanged, so the pill and the edge chip read alike", () => {
    // The chip rounds the same number: 'SparkleCedar 10 m behind' beside a chip reading '9 m' is gone.
    expect(pillGap(-9, 10, 0)).toBe(9);
    expect(pillGap(14, 13, 10)).toBe(14);
    expect(pillGap(13, 14, 10)).toBe(13);
  });

  it('holds a raw gap itself (C12) when the game sends one with a fraction', () => {
    expect(pillGap(5.52, 5)).toBe(gapShown(5.52, 5));
    expect(pillGap(-15.2, 13, GAP_DWELL_MS - 1)).toBe(13);
  });
});

describe('placeSettled', () => {
  it("waits for the field's count to hold before the place pill shows, or gives up waiting", () => {
    // '1st of 2' at 500 ms, then 'of 4', 'of 5', 'of 6' by 570 ms.
    expect(placeSettled(500, 570, 600)).toBe(false);
    expect(placeSettled(500, 570, 570 + OF_STABLE_MS)).toBe(true);
    // A count that keeps moving still shows by OF_WAIT_MS.
    expect(placeSettled(500, 500 + OF_WAIT_MS - 20, 500 + OF_WAIT_MS - 1)).toBe(false);
    expect(placeSettled(500, 500 + OF_WAIT_MS - 20, 500 + OF_WAIT_MS)).toBe(true);
    expect(OF_WAIT_MS).toBeLessThanOrEqual(1000);
  });
});

describe('rankSettled', () => {
  it('holds a new place for the settle, except the first place shown', () => {
    expect(RANK_SETTLE_MS).toBe(180);
    // A bunched pack swaps places every frame: a new place waits until it has held.
    expect(rankSettled(3, 1000, 1050, false)).toBe(false);
    expect(rankSettled(3, 1000, 1000 + RANK_SETTLE_MS - 1, false)).toBe(false);
    expect(rankSettled(3, 1000, 1000 + RANK_SETTLE_MS, false)).toBe(true);
    expect(rankSettled(-1, 1000, 1000, false)).toBe(true);
  });

  it("steps the place on a wreck pass's frame, so the chip and the pill agree", () => {
    // r2-rivals-05 f80: '1st of 8' beside 'SparkleCedar PASSED YOU', the chip reading '2nd' only at
    // f96. The standings crossed a frame or two before the wreck pass: on its frame the place shows.
    expect(rankSettled(1, 1000, 1033, true)).toBe(true);
    expect(rankSettled(1, 1033, 1033, true)).toBe(true);
  });
});

describe('gapShown', () => {
  it('rounds to whole metres, and moves only once the gap is a metre from the shown number', () => {
    expect(gapShown(5.4, Number.NaN)).toBe(5);
    expect(gapShown(5.52, 5)).toBe(5);
    expect(gapShown(5.48, 6)).toBe(6);
    expect(gapShown(5.7, 5)).toBe(5);
    expect(gapShown(5.99, 5)).toBe(5);
    expect(gapShown(6.0, 5)).toBe(6);
    expect(gapShown(4.3, 5)).toBe(5);
    expect(gapShown(4.0, 5)).toBe(4);
    expect(gapShown(12, 5)).toBe(12);
  });

  it('holds each number at least the dwell, so a 0.9 m jitter never shimmers', () => {
    expect(gapShown(15, 13, GAP_DWELL_MS - 1)).toBe(13);
    expect(gapShown(15, 13, GAP_DWELL_MS)).toBe(15);
    // The measured jitter (13.1 to 13.9 m every frame) holds one number.
    let shown = Number.NaN;
    let at = 0;
    let changes = 0;
    for (let f = 0; f < 120; f++) {
      const now = f * 16.7;
      const r = gapShown(13.5 + (f % 2 ? 0.42 : -0.42), shown, now - at);
      if (r !== shown) {
        if (Number.isFinite(shown)) changes++;
        shown = r;
        at = now;
      }
    }
    expect(changes).toBe(0);
  });
});

describe('callName', () => {
  it('names a rider in passing by the first word, unless that word is no name on its own', () => {
    expect(callName('Juno Vale', 'pool')).toBe('Juno');
    expect(callName('Old Wren', 'pool')).toBe('Old Wren');
    expect(callName('Pip Thistle', 'pool')).toBe('Pip Thistle');
    expect(callName('vik_rides', 'friend')).toBe('vik_rides');
    expect(callName('Noor Frostberg', 'you')).toBe('Your best');
  });
});
