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
  it('asks a stage gold only once the ladder shows it, and never of a stage ridden under gold', () => {
    const d = defaultSave('Ada');
    d.ghostsPassed = 99;
    d.recent = [run([39, 40.4, 45])];
    for (const runs of [2, 6, NAMED_FROM.ladder - 1]) {
      d.runs = runs;
      expect(nextGoals(d, ctx).filter((g) => g.kind === 'gold'), `run ${runs}`).toEqual([]);
    }
    d.runs = NAMED_FROM.ladder;
    // Stage 1 was ridden under gold (a first ride takes no stage medal): no "a little faster" for it.
    expect(nextGoals(d, ctx).filter((g) => g.kind === 'gold').map((g) => g.names[0])).toEqual(['Stage 2', 'Stage 3']);
  });

  it('names no contract before contracts are reached', () => {
    const d = defaultSave('Ada');
    d.ghostsPassed = 99;
    d.contracts = { day: DAY, list: [{ id: 'c1', on: 'any', metric: 'finish', target: 1 }], done: 0, form: { id: 'f1', on: 'any', metric: 'passes', target: 2 } };
    d.runs = NAMED_FROM.contracts - 1;
    expect(nextGoals(d, { ...ctx, board: null }).filter((g) => g.kind === 'contract' || g.kind === 'form')).toEqual([]);
    d.runs = NAMED_FROM.contracts;
    expect(nextGoals(d, { ...ctx, board: null }).filter((g) => g.kind === 'contract' || g.kind === 'form').length).toBe(2);
  });

  it('turns over no prize whose system is not named yet: the bar shows the level alone', () => {
    const spine = (name: string, page = 2) => ({ ticks: [{ source: 'ride' as const, label: 'Finished', xp: 110 }], before: rankBar(0), after: rankBar(700), opened: [{ kind: 'feature' as const, name, page, chapter: null }], stickers: [], flame: { lit: true, streak: 1, calendarDay: 1, embered: false, emberEarned: false }, contracts: { met: [], bonus: false, form: null, today: [], formNext: null }, league: null, primary: { kind: 'again' as const, text: 'Run Again', sub: null, aria: 'Run again' }, swap: null });
    const m = (runs: number, name: string): ResultsModel => ({ runs, score: 1, distance: 4540, finishZ: 4500, finish: { seconds: 151.4, medal: 0, splits: [], bestTime: 150, newBest: true }, best: 0, newBest: true, giftsEarned: 54, wallet: 54, ghosts: [], ghostsPassed: 0, missions: [], crashCause: '', bestCombo: 0, perfects: 0, maxAir: 0, mountain: 'Pinecrest', mood: '', canRevive: false, canDouble: false, doubled: false, canChallenge: false, unlocked: [], spine: spine(name) }) as ResultsModel;
    expect(storyReward(m(NAMED_FROM.contracts - 1, 'Daily contracts'))).toBeNull();
    expect(storyReward(m(NAMED_FROM.contracts, 'Daily contracts'))).toMatchObject({ kind: 'prize' });
    expect(storyReward(m(3, 'The Spirit Album'))).toBeNull();
    expect(storyReward(m(NAMED_FROM.album, 'The Spirit Album'))).toMatchObject({ kind: 'prize' });
  });
});

describe('the lantern’s two jobs in order', () => {
  it('the combo’s card names what its moves fill', () => {
    expect(tr('card.combo.line')).toBe('Moves fill your lantern');
  });
});
