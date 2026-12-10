import { describe, expect, it } from 'vitest';
import { LANDING_RUN, PIECE_ASK_RUN, pieceAsked } from '../src/game/reached';
import { START_GATE_Z } from '../src/sim/charms';
import { hudTeachOf } from '../src/game/teach';
import { HOLD_GATE_M, holdGateZ } from '../src/game/voice';
import { HUD } from '../src/ui/deck/hud';
import { minShowMs } from '../src/ui/notices';
import { NAMES } from '../src/ui/deck/names';

// Round 11 (first2): the first five minutes read as one lesson. The race's words never contradict, nothing is asked
// before it is taught, and run 2's start belongs to its first gate.

describe('the race says each of its parts in its own words', () => {
  it('keeps "You beat" and "beat you" for the finish alone', () => {
    const mid = ['hud.call.leftBehind', 'hud.call.heldOff', 'hud.call.pulledAway', 'hud.call.lightLost', 'hud.call.lightWon', 'style.showdown'] as const;
    const words = { ...HUD, ...NAMES } as unknown as Record<string, string>;
    for (const id of mid) expect(words[id], id).not.toMatch(/\bbeat\b|\bwon\b|\brace\b/i);
    expect(HUD['hud.call.beat']).toBe('You beat {name}');
  });

  it('never says "Light stolen"', () => {
    for (const v of Object.values({ ...HUD, ...NAMES })) expect(typeof v === 'string' ? v : JSON.stringify(v)).not.toMatch(/stolen/i);
  });
});

describe('a first-time card keeps its time', () => {
  it('is never hurried off by the card behind it', () => {
    expect(minShowMs('first')).toBe(2000);
    expect(minShowMs('stage')).toBeLessThan(2000);
  });
});

describe('nothing asked before it is taught', () => {
  it('asks no set piece on run 1, those whose move run 1 teaches from run 2, and the others from run 3', () => {
    for (const v of ['rings', 'collapse', 'race', 'gates', 'shatter', 'surge', 'follow', 'kindle', 'carry', 'chain', 'washing', 'stacks', 'beam', 'soar', 'split', 'peal'] as const) {
      expect(pieceAsked(v, 1), v).toBe(false);
      expect(pieceAsked(v, 2), v).toBe(true);
    }
    for (const v of Object.keys(PIECE_ASK_RUN) as Array<keyof typeof PIECE_ASK_RUN>) {
      expect(pieceAsked(v, 1), v).toBe(false);
      expect(pieceAsked(v, 2), v).toBe(false);
      expect(pieceAsked(v, LANDING_RUN), v).toBe(true);
    }
  });
});

describe('a fall says the lantern was empty only once its save is known', () => {
  it("tells the HUD the save's card has been met", () => {
    expect(hudTeachOf({ steer: 1, crouch: 1, pop: 1 }, {}, 0).ward).toBe(false);
    expect(hudTeachOf({ steer: 1, crouch: 1, pop: 1, 'card.ward': 1 }, {}, 0).ward).toBe(true);
  });
});

describe("run 2's start belongs to its first gate", () => {
  const gate = (z: number, offers: number[]) => ({ charmGates: [{ z, offers }] });

  // (Round 12, q1: the rule the game uses, voice.ts holdGateZ: a gate under HOLD_GATE_M holds, 110 m does, 150 m does not.)
  it('holds the start for a first gate near it that offers something', () => {
    expect(START_GATE_Z).toBeLessThan(HOLD_GATE_M);
    expect(holdGateZ(gate(START_GATE_Z, [2, -1, 7]))).toBe(START_GATE_Z);
    expect(holdGateZ(gate(START_GATE_Z, [-1, -1, -1]))).toBe(-1);
    expect(holdGateZ(gate(HOLD_GATE_M, [2, 3, 7]))).toBe(-1);
    expect(holdGateZ({ charmGates: [] })).toBe(-1);
    expect(holdGateZ({})).toBe(-1);
  });
});
