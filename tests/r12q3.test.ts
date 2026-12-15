import { describe, expect, it } from 'vitest';
import { charmTakeLine } from '../src/game/charmcopy';
import { beatenOverRuns } from '../src/game/progress';
import { hushes, RANK, Voice, type Ask } from '../src/game/voice';
import { ROW_HUSH_CHIP } from '../src/render/archtags';
import { tr as tres } from '../src/ui/deck/results';
import { tr as th } from '../src/ui/deck/hud';
import { chipHeld, hudAsks, stepSays } from '../src/ui/hud';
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
    expect(stepSays(1, 3, pass(false), 100, 3500)).toBe('many');
    expect(stepSays(4, 2, pass(true), 100, 3500)).toBe('many');
    // With nothing waiting too: "4th" down 2 said nothing (item 9).
    expect(stepSays(2, 4, null, 100, 3500)).toBe('many');
    expect(stepSays(3, 1, { lead: true, passed: true, at: 0 }, 100, 3500)).toBe('lead');
    expect(th('hud.call.passedByN', { n: 2 })).toBe('2 riders passed you');
    expect(th('hud.call.passedN', { n: 2 })).toBe('You passed 2 riders');
    expect(th('hud.call.passedByN', { n: 2 }).split(' ').length).toBeLessThanOrEqual(4);
  });
  it('a one-place step names its rider only when the pass agrees and is fresh', () => {
    expect(stepSays(3, 2, pass(true), 100, 3500)).toBe('pass');
    expect(stepSays(3, 4, pass(true), 100, 3500)).toBe('none');
    expect(stepSays(3, 2, pass(true), 5000, 3500)).toBe('none');
    expect(stepSays(3, 2, null, 100, 3500)).toBe('none');
    expect(stepSays(-1, 2, pass(true), 100, 3500)).toBe('none');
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
