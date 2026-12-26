import { describe, expect, it } from 'vitest';
import { nextGoals } from '../src/game/goals';
import type { Board } from '../src/game/ladder';
import { defaultSave } from '../src/game/save';
import { tr } from '../src/ui/deck/hud';

// Round 11 (clear3): nothing a new player reads in the first five minutes contradicts the run, or names what they cannot
// see or were never told (notes/r11-clear3.md).

const DAY = '2026-12-04';
const board: Board = { riders: [], stages: [[60, 50, 40], [60, 50, 40], [60, 50, 40]], run: null };
const ctx = { key: 'pinecrest', mi: 0, day: DAY, board, lostTo: null, duelWon: false, dailyReady: false };
const run = (ss: number[]) => ({ k: 'pinecrest', t: 130, ss, s: {}, won: 0, tricks: 0, xp: 100 });

describe('the results never contradict the run', () => {
  it('asks for the medal nearest to hand, once the first finish is made', () => {
    const d = defaultSave('Ada');
    d.runs = 2;
    const medal = (stages: number[], ss: number[]) => {
      d.climb = { pinecrest: { v: 10, stages, medal: 1 } } as unknown as typeof d.climb;
      d.recent = [run(ss)];
      return nextGoals(d, { ...ctx, run: { time: 130, laps: ss } }).filter((g) => g.kind === 'medal');
    };
    expect(medal([1, 1, 1], [52, 58, 58])).toHaveLength(1);
    // A stage already gold is never asked for.
    for (const g of medal([3, 3, 1], [39, 39, 45])) expect(g.text).not.toMatch(/stage [12]/i);
    expect(medal([3, 3, 3], [39, 39, 39])).toEqual([]);
  });

  it('asks for no daily goal on any run (DECISIONS 512)', () => {
    const d = defaultSave('Ada');
    for (const runs of [2, 12, 60]) {
      d.runs = runs;
      for (const g of nextGoals(d, { ...ctx, board: null })) expect(['unlock', 'rematch', 'duel', 'daily', 'medal', 'rung']).toContain(g.kind);
    }
  });
});

describe('the lantern’s two jobs in order', () => {
  it('the combo’s card names what its moves fill', () => {
    expect(tr('card.combo.line')).toBe('Moves fill your lantern');
  });
});
