import { describe, expect, it } from 'vitest';
import type { ResultsModel } from '../src/ui/contract';
import { nextGoals } from '../src/game/goals';
import type { Board } from '../src/game/ladder';
import { NAMED_FROM } from '../src/game/reached';
import { defaultSave } from '../src/game/save';
import { rankBar } from '../src/game/spineview';
import { storyReward } from '../src/ui/sequence';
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

  it('asks for no daily goal, and turns over no system no screen shows, on any run (DECISIONS 512)', () => {
    const d = defaultSave('Ada');
    d.contracts = { day: DAY, list: [{ id: 'c1', on: 'any', metric: 'finish', target: 1 }], done: 0, form: { id: 'f1', on: 'any', metric: 'passes', target: 2 } };
    for (const runs of [2, 12, 60]) {
      d.runs = runs;
      for (const g of nextGoals(d, { ...ctx, board: null })) expect(['unlock', 'rematch', 'duel', 'daily', 'medal', 'rung']).toContain(g.kind);
    }
    for (const k of ['contracts', 'streak', 'album', 'stars', 'cup', 'trial', 'longNight', 'league'] as const) expect(NAMED_FROM[k], k).toBe(Infinity);
    const spine = (name: string) => ({ ticks: [], before: rankBar(0), after: rankBar(700), opened: [{ kind: 'feature' as const, name, page: 2, chapter: null }], stickers: [], flame: { lit: true, streak: 1, calendarDay: 1, embered: false, emberEarned: false }, contracts: { met: [], bonus: false, form: null, today: [], formNext: null }, league: null, primary: { kind: 'again' as const, text: 'Ride Again', sub: null, aria: 'Ride again' } });
    const m = (runs: number, name: string): ResultsModel => ({ runs, score: 1, distance: 4540, finishZ: 4500, finish: { seconds: 151.4, medal: 0, splits: [], bestTime: 150, newBest: true }, best: 0, newBest: true, giftsEarned: 54, wallet: 54, ghosts: [], ghostsPassed: 0, missions: [], crashCause: '', bestCombo: 0, perfects: 0, maxAir: 0, mountain: 'Pinecrest', mood: '', canRevive: false, canDouble: false, doubled: false, canChallenge: false, unlocked: [], spine: spine(name) });
    for (const runs of [3, 12, 60]) for (const name of ['Daily contracts', 'The Spirit Album']) expect(storyReward(m(runs, name)), `${name}, run ${runs}`).toBeNull();
  });
});

describe('the lantern’s two jobs in order', () => {
  it('the combo’s card names what its moves fill', () => {
    expect(tr('card.combo.line')).toBe('Moves fill your lantern');
  });
});
