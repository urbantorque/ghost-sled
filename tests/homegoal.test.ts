import { describe, expect, it } from 'vitest';
import { homeGoal, medalGoalWords, nextGoals, primaryButton } from '../src/game/goals';
import { type Board, NEAR_MEDAL_S, NEAR_RUNG_S, nextMedal } from '../src/game/ladder';
import { type SaveData, defaultSave } from '../src/game/save';

// DECISIONS 512: the one button never tells a rider to give up. A medal one good run away says how far off it was; one
// further off says its time, and gives way to the rider just above. After today's race with nothing left near there, the
// button takes you to the mountain where a goal is nearest.

const plain = (t: string | null | undefined): string => (t ?? '').replace(/\u00a0/g, ' ');
const board = (times: Array<[string, number]>, run: Board['run'], stages: Board['stages'] = [null, null, null]): Board => ({ riders: times.map(([name, time]) => ({ name, score: 1000, distance: 4560, record: `rec-${name}`, standing: { time, distance: 4560 } })), stages, run });
const best = (time: number) => ({ score: 1, distance: 4560, record: '', time });
const save = (over: Partial<SaveData> = {}): SaveData => ({ ...defaultSave('tester'), runs: 40, ghostsPassed: 999, ...over });
const ctx = { key: 'pinecrest', mi: 0, day: '2026-12-23', lostTo: null, duelWon: false, dailyReady: false };
const none = { stages: [0, 0, 0], run: 1 };

describe('the next medal', () => {
  const b = board([], [150, 125, 118], [[50, 42, 39], [52, 44, 41], [50, 42, 39]]);

  it('is the nearest to hand, a stage counted by how long a stage is', () => {
    expect(nextMedal(b, none, { time: 128, laps: [42.4, 47, 48] })).toMatchObject({ at: 0, medal: 2, near: true });
    expect(nextMedal(b, none, { time: 125.6, laps: [44, 47, 48] })).toMatchObject({ at: 3, medal: 2, near: true });
  });

  it('says how far off it was only within one good run, and its time beyond that', () => {
    const near = nextMedal(b, none, { time: 125 + NEAR_MEDAL_S - 0.1, laps: [] });
    const far = nextMedal(b, { stages: [0, 0, 0], run: 2 }, { time: 158.2, laps: [] });
    expect(plain(medalGoalWords(near!))).toBe('Silver is 5.9 s away');
    expect(far).toMatchObject({ medal: 3, near: false });
    expect(plain(medalGoalWords(far!))).toBe('Gold is 1:58.0');
  });

  it('is never a stage the run already beat on a first ride there (its stages win none)', () => {
    const n = nextMedal(b, none, { time: 140, laps: [41, 48, 49] });
    expect(n).toMatchObject({ at: 3, medal: 2 });
    expect(n!.gap).toBeCloseTo(15, 5);
  });

  it('is nothing with every medal gold', () => {
    expect(nextMedal(b, { stages: [3, 3, 3], run: 3 }, { time: 110, laps: [36, 37, 37] })).toBeNull();
  });
});

describe('the button after a run', () => {
  it('names the rider just ahead while the next medal is more than one good run away', () => {
    const d = save({ best: { pinecrest: best(130) } });
    const b = board([['Quick', 110], ['Swift Kenji', 129.4]], [150, 118, 112]);
    const p = primaryButton(nextGoals(d, { ...ctx, board: b, run: { time: 152, laps: [] } }).filter((g) => g.kind === 'medal' || g.kind === 'rung'));
    expect(p.kind).toBe('again');
    expect(plain(p.sub)).toBe('Swift Kenji is 0.6 s ahead');
  });

  it('names the medal once your best is one good run from it, whatever the last run was', () => {
    const d = save({ best: { pinecrest: best(121) } });
    const b = board([['Quick', 110], ['Swift Kenji', 120.4]], [150, 118, 112]);
    const p = primaryButton(nextGoals(d, { ...ctx, board: b, run: { time: 152, laps: [] } }).filter((g) => g.kind === 'medal' || g.kind === 'rung'));
    expect(plain(p.sub)).toBe('Silver is 1:58.0');
  });
});

describe('home after today\u2019s race', () => {
  const boards: Record<string, Board> = {
    pinecrest: board([['Quick', 100], ['Old Wren', 129]], [150, 125, 118]),
    frostfang: board([['Jin Drift', 111.6]], [140, 110, 104]),
  };
  const on = (id: string): Board | null => boards[id] ?? null;

  it('is the open mountain where a medal or a rider is nearest your best', () => {
    const d = save({ best: { pinecrest: best(128.5), frostfang: best(112) } });
    expect(homeGoal(d, ['pinecrest', 'frostfang'], on)).toMatchObject({ id: 'frostfang', names: ['Jin Drift'] });
    expect(homeGoal(d, ['pinecrest'], on)).toMatchObject({ id: 'pinecrest', names: ['Silver'] });
  });

  it('is nowhere with nothing one good run away, and never a mountain shut or not yet finished', () => {
    const d = save({ best: { pinecrest: best(100 + NEAR_RUNG_S + 25 + NEAR_MEDAL_S) } });
    expect(homeGoal({ ...d, best: { pinecrest: best(140) } }, ['pinecrest'], on)).toBeNull();
    expect(homeGoal(save(), ['pinecrest', 'frostfang'], on)).toBeNull();
    expect(homeGoal(save({ best: { frostfang: best(112) } }), ['pinecrest'], on)).toBeNull();
  });

  it('is the button, by the mountain\u2019s name and why; a rematch still comes first', () => {
    const d = save({ best: { pinecrest: best(128.5), frostfang: best(112) }, twelve: undefined });
    const home = homeGoal(d, ['pinecrest', 'frostfang'], on);
    const day = { ...ctx, key: 'daily:2026-12-23', mi: -1, board: null, home };
    const p = primaryButton(nextGoals(d, day).filter((g) => g.kind !== 'duel'));
    expect(p).toMatchObject({ kind: 'home', text: 'Ride Frostfang', goal: { id: 'frostfang' } });
    expect(plain(p.sub)).toBe('Jin Drift is 0.4 s ahead');
    expect(primaryButton(nextGoals(d, { ...day, lostTo: { name: 'Mila Frost', kind: 'rival', seconds: 0.4, metres: null } })).kind).toBe('rematch');
  });
});
