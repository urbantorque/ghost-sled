import { describe, expect, it } from 'vitest';
import type { MountainCard, TitleModel } from '../src/ui/contract';
import { type RunGoalInput, MISSION_GOAL_FROM, goalRider, runGoal, runGoalWords as goalWhy } from '../src/game/goals';
import { type Board } from '../src/game/ladder';
import { type SaveData, defaultSave } from '../src/game/save';
import type { RecentRun } from '../src/game/spinesave';
import { duelStartLine, TWELVE } from '../src/game/twelve';
import { titleAim, titleRide } from '../src/ui/title';

// Round 12 (R1, DECISIONS 454): one goal a run, chosen once from what goals.ts ranks, the same on the title and at the
// press. Readers knew the goal 10 of 10 where Ride named a rider or a count to beat, and 0 of 10 where Ride named only
// a mountain (notes/r12-r0.md). These pin the rule's order and the words Ride says for each goal.

const plain = (t: string | null): string => (t ?? '').replace(/ /g, ' ');
const DAY = '2026-12-09';

function input(over: Partial<RunGoalInput> = {}): RunGoalInput {
  return { key: 'pinecrest', mi: 0, day: DAY, biome: 'alpine', board: null, friend: null, duel: null, final: false, called: null, rematch: null, grudge: null, ...over };
}

function save(over: Partial<SaveData> = {}): SaveData {
  return { ...defaultSave('tester'), ...over };
}

function recent(k: string, t: number | null, ghostsPassed = 0): RecentRun {
  return { k, t, ss: [40, 42, 44], s: { finished: t !== null, ghostsPassed }, won: 0, tricks: 0, xp: 100 };
}

/** A ladder of riders, quickest first. */
function board(times: Array<[string, number]>): Board {
  return { riders: times.map(([name, time]) => ({ name, score: 1000, distance: 4560, record: `rec-${name}`, standing: { time, distance: 4560 } })), stages: [null, null, null], run: null };
}

describe('the run’s one goal', () => {
  it('a fresh save’s first run: the ghosts that open Frostfang, all four to beat', () => {
    const g = runGoal(save(), input());
    expect(g).toMatchObject({ kind: 'unlock', id: 'frostfang', n: 4, of: 4, text: 'Frostfang' });
  });

  it('a first finish names only what the run showed: the next mountain’s ghosts, never a grudge (D1)', () => {
    const d = save({ runs: 1, ghostsPassed: 1 });
    const g = runGoal(d, input({ grudge: { name: 'Snowdrop', time: null } }));
    expect(g).toMatchObject({ kind: 'unlock', n: 3, of: 4 });
  });

  it('a rider the player called, then a rematch, then the grudge', () => {
    const d = save({ runs: 6, ghostsPassed: 6 });
    const all = input({ called: { name: 'Mila', time: 131.2 }, rematch: { name: 'Rook', time: 129 }, grudge: { name: 'Snowdrop', time: null } });
    expect(runGoal(d, all)).toMatchObject({ kind: 'rider', why: 'called', name: 'Mila', time: 131.2 });
    expect(runGoal(d, { ...all, called: null })).toMatchObject({ kind: 'rider', why: 'rematch', name: 'Rook' });
    expect(runGoal(d, { ...all, called: null, rematch: null })).toMatchObject({ kind: 'grudge', name: 'Snowdrop' });
  });

  it('a friend’s challenge and The Twelve come first, and a run with its own reason has none', () => {
    const d = save({ runs: 6 });
    expect(runGoal(d, input({ friend: 'Pat', called: { name: 'Mila', time: null } }))).toMatchObject({ kind: 'friend', name: 'Pat' });
    expect(runGoal(d, input({ duel: { name: 'Bram Oakhollow', time: 143.6 }, called: { name: 'Mila', time: null } }))).toMatchObject({ kind: 'duel', name: 'Bram Oakhollow' });
    expect(runGoal(d, input({ final: true }))).toMatchObject({ kind: 'final' });
    expect(runGoal(d, input({ mi: -1, key: `daily:${DAY}` }))).toBeNull();
  });

  it('the rider above you on the ladder, within reach, is the goal, by name, and is the one the field must ride', () => {
    const d = save({ runs: 8, ghostsPassed: 9, best: { pinecrest: { score: 1, distance: 4560, record: '', time: 130 } }, recent: [recent('pinecrest', 130)] });
    const b = board([
      ['Quick', 120],
      ['Swift Kenji', 128.8],
      ['Slow', 140],
    ]);
    const g = runGoal(d, input({ board: b }));
    expect(g).toMatchObject({ kind: 'rider', why: 'rung', name: 'Swift Kenji', time: 128.8 });
    expect(goalRider(g)).toBe('Swift Kenji');
    // (Out of reach, 2 s or more: not the goal. The next mountain's ghosts are.)
    const far = board([['Quick', 120]]);
    expect(runGoal(d, input({ board: far }))?.kind).toBe('unlock');
  });

  it('a mission close to done from the save’s fourth run, on a mountain that serves it', () => {
    const base = save({ ghostsPassed: 9 });
    base.missions = { ...base.missions, active: [{ id: 'dist800', tier: 0, best: 750 } as never] };
    const d = (runs: number): SaveData => ({ ...base, runs, recent: [{ ...recent('pinecrest', null), s: { finished: false, distance: 750, ghostsPassed: 0 } }] });
    // (50 m short of 800: within 15%, and a recent run came that close.)
    expect(runGoal(d(MISSION_GOAL_FROM - 1), input())).toMatchObject({ kind: 'mission', id: 'dist800' });
    expect(runGoal(d(MISSION_GOAL_FROM - 2), input())?.kind).toBe('unlock');
  });

  it('with every mountain open by ghosts: your best here, else a first time here', () => {
    const d = save({ runs: 40, ghostsPassed: 40, best: { pinecrest: { score: 1, distance: 4560, record: '', time: 131.4 } } });
    expect(runGoal(d, input())).toMatchObject({ kind: 'best', time: 131.4 });
    expect(runGoal(d, input({ key: 'ember', mi: 2 }))).toMatchObject({ kind: 'first' });
  });
});

function card(id: string, name: string, over: Partial<MountainCard> = {}): MountainCard {
  return { id, name, tagline: 'Its own feeling', biome: 'alpine', locked: false, unlockText: '', best: 0, ...over };
}

function title(over: Partial<TitleModel> = {}): TitleModel {
  return {
    mountains: [card('pinecrest', 'Pinecrest'), card('frostfang', 'Frostfang Glacier', { locked: true, unlockText: 'Beat 3 more ghosts to unlock' })],
    selected: 'pinecrest',
    daily: { key: DAY, best: 0, ready: true },
    best: 0,
    wallet: 0,
    sledName: 'Pine Flyer',
    challenge: null,
    missions: [],
    inputMode: 'keyboard',
    firstVisit: false,
    ghostsPassed: 1,
    ...over,
  };
}

describe('Ride names the goal', () => {
  it('on a first visit: the ghosts that open Frostfang, never the mountain alone', () => {
    const r = titleRide(title({ firstVisit: true, ghostsPassed: 0, goal: { kind: 'unlock', key: 'pinecrest', id: 'frostfang', n: 4, of: 4, text: 'Frostfang' } }));
    expect(plain(r.why)).toBe('Beat 4 ghosts to open Frostfang');
  });

  it('the ghosts still to beat, and the quiet line says how many are beaten so far', () => {
    const m = title({ goal: { kind: 'unlock', key: 'pinecrest', id: 'frostfang', n: 3, of: 4, text: 'Frostfang' } });
    expect(plain(titleRide(m).why)).toBe('Beat 3 more ghosts to open Frostfang');
    expect(plain(titleAim(m).text)).toBe('1 of 4 ghosts beaten so far');
  });

  it('a grudge, by what to do (the old pattern never matched the greeting and never fired)', () => {
    const r = titleRide(title({ greet: 'Snowdrop beat you and waits on Pinecrest', goal: { kind: 'grudge', key: 'pinecrest', name: 'Snowdrop' } }));
    expect(r.why).toBe('Beat Snowdrop, who beat you here');
    expect(r.who).toBe('Snowdrop');
  });

  it('a rider called or promised, with whose time it is', () => {
    expect(goalWhy({ kind: 'rider', why: 'called', key: 'pinecrest', name: 'Mila', time: 131.2 })).toBe('Beat Mila’s 2:11.2 here');
    expect(goalWhy({ kind: 'rider', why: 'rematch', key: 'pinecrest', name: 'Mila' })).toBe('Beat Mila here');
  });

  it('your best, a first time, and a mission, each a thing to beat', () => {
    expect(goalWhy({ kind: 'best', key: 'pinecrest', time: 131.4 })).toBe('Beat your best: 2:11.4');
    expect(goalWhy({ kind: 'first', key: 'ember' })).toBe('Set your first time here');
    expect(goalWhy({ kind: 'mission', key: 'pinecrest', text: 'Ride 2,000 m in one run' })).toBe('Mission: ride 2,000 m in one run');
  });

  it("the results' plain Run Again before a race with one of The Twelve names the race, as the title's Race does", () => {
    // (Captured run 51 from mid-50: the button said "elif.twirl is 0.9 s ahead", a ladder rider met in no race.)
    expect(goalWhy({ kind: 'duel', key: 'ember', name: 'Suki Ember', time: 109.85 })).toBe('Race Suki Ember');
    expect(goalWhy({ kind: 'final', key: 'lanternfall' })).toBe('All twelve at once');
    expect(goalWhy({ kind: 'friend', key: 'pinecrest', name: 'Pat' })).toBe('Beat Pat here');
  });
});

describe('a race with one of The Twelve as it starts', () => {
  const duel = { kind: 'duel' as const, rider: TWELVE[1] };
  it('names the time to beat when it is quicker than your best there', () => {
    expect(plain(duelStartLine(duel, { time: 120, distance: 4560 }, 130).sub)).toMatch(/^Beat 2:00\.0 on /);
  });
  it('never a time slower than your best: "Beat 2:23.6" beside a best of 2:02.0 read as done', () => {
    expect(plain(duelStartLine(duel, { time: 143.6, distance: 4560 }, 122).sub)).toMatch(/^Finish ahead on /);
    expect(plain(duelStartLine(duel, { time: 143.6, distance: 4560 }).sub)).toMatch(/^Beat 2:23\.6 on /);
  });
});

describe("a best kept from before the window's rules", () => {
  it('Ride says it is from before the update, never "Old best"', () => {
    expect(goalWhy({ kind: 'best', key: 'pinecrest', time: 112.2, old: true })).toBe('Beat your best from before the update: 1:52.2');
    expect(goalWhy({ kind: 'best', key: 'pinecrest', time: 112.2 })).toBe('Beat your best: 1:52.2');
  });
});
