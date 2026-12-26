import { describe, expect, it } from 'vitest';
import type { MountainCard, TitleModel } from '../src/ui/contract';
import { type PrimaryButton, type RunGoalInput, buttonWithCall, callOpen, goalPromiseOf, goalRider, rematchGivesWay, runGoal, runGoalWords as goalWhy } from '../src/game/goals';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import { pickField } from '../src/game/field';
import { KING } from '../src/game/twelve';
import { type Board } from '../src/game/ladder';
import { type SaveData, defaultSave } from '../src/game/save';
import type { RecentRun } from '../src/game/spinesave';
import { duelStartLine, TWELVE } from '../src/game/twelve';
import { titleRide } from '../src/ui/title';

// Round 12 (R1, DECISIONS 454): one goal a run, chosen once from what goals.ts ranks, the same on the title and at the
// press. Readers knew the goal 10 of 10 where Ride named a rider or a count to beat, and 0 of 10 where Ride named only
// a mountain (notes/r12-r0.md). These pin the rule's order and the words Ride says for each goal.

const plain = (t: string | null): string => (t ?? '').replace(/ /g, ' ');
const DAY = '2026-12-09';

function input(over: Partial<RunGoalInput> = {}): RunGoalInput {
  return { key: 'pinecrest', mi: 0, day: DAY, board: null, friend: null, duel: null, final: false, called: null, rematch: null, grudge: null, ...over };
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
  it('a fresh save’s first run: beat Bram, which opens Frostfang', () => {
    const g = runGoal(save(), input());
    expect(g).toMatchObject({ kind: 'unlock', id: 'frostfang', name: 'Bram', text: 'Frostfang' });
  });

  it('a first run names only what it showed: the next mountain, never a grudge (D1)', () => {
    const d = save({ runs: 1, ghostsPassed: 1 });
    const g = runGoal(d, input({ grudge: { name: 'Snowdrop', time: null } }));
    expect(g).toMatchObject({ kind: 'unlock', id: 'frostfang' });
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
    const d = save({ runs: 8, opened: 999, best: { pinecrest: { score: 1, distance: 4560, record: '', time: 130 } }, recent: [recent('pinecrest', 130)] });
    const b = board([
      ['Quick', 120],
      ['Swift Kenji', 128.8],
      ['Slow', 140],
    ]);
    const g = runGoal(d, input({ board: b }));
    expect(g).toMatchObject({ kind: 'rider', why: 'rung', name: 'Swift Kenji', time: 128.8 });
    expect(goalRider(g)).toBe('Swift Kenji');
    // (The rider promised to the field is the rung's own, by its record: r1 n36. A withheld one never is: n21.)
    const rung = b.riders[1];
    expect(goalPromiseOf(g, 'pinecrest', { rematch: null, called: null, rung })).toEqual({ key: 'pinecrest', name: 'Swift Kenji', score: 1000, record: 'rec-Swift Kenji' });
    expect(goalPromiseOf(g, 'pinecrest', { rematch: null, called: null, rung, withheld: ['Swift Kenji'] })).toBeNull();
    expect(runGoal(d, input({ board: b, withheld: ['Swift Kenji'] }))?.kind).not.toBe('rider');
    // (Out of reach, 2 s or more: not the goal. Your best is; and a mountain still shut comes before either.)
    const far = board([['Quick', 120]]);
    expect(runGoal(d, input({ board: far }))?.kind).toBe('best');
    expect(runGoal({ ...d, opened: 0 }, input({ board: b }))?.kind).toBe('unlock');
  });

  it('the next medal here once every mountain is open: its time, the whole run\'s, and gold after silver (DECISIONS 512)', () => {
    const b: Board = { ...board([['Quick', 120], ['Swift Kenji', 128.8]]), run: [150, 125, 118] };
    const alone: Board = { ...board([['Quick', 120]]), run: [150, 125, 118] };
    const d = save({ runs: 40, opened: 999, best: { pinecrest: { score: 1, distance: 4560, record: '', time: 130 } }, recent: [recent('pinecrest', 130)] });
    expect(runGoal(d, input({ board: b }))).toMatchObject({ kind: 'medal', medal: 2, time: 125 });
    d.climb = { pinecrest: { v: 10, medal: 2 } } as unknown as typeof d.climb;
    // (Gold is 12 s off your best: the rider just above you first, and gold when nobody is that near.)
    expect(runGoal(d, input({ board: b }))).toMatchObject({ kind: 'rider', why: 'rung', name: 'Swift Kenji' });
    expect(runGoal(d, input({ board: alone }))).toMatchObject({ kind: 'medal', medal: 3, time: 118 });
    // (Every medal gold: the rider above you, as before.)
    d.climb = { pinecrest: { v: 10, medal: 3 } } as unknown as typeof d.climb;
    expect(runGoal(d, input({ board: b }))).toMatchObject({ kind: 'rider', why: 'rung', name: 'Swift Kenji' });
    // (A mountain never finished asks for the line, not for a medal's time.)
    expect(runGoal(save({ runs: 40, opened: 999 }), input({ board: b }))?.kind).toBe('first');
  });

  it('never a mission: they are settled and paid, and shown on no screen (DECISIONS 512)', () => {
    const d = save({ runs: 8 });
    d.missions = { ...d.missions, active: [{ id: 'dist800', tier: 0, best: 750 } as never] };
    d.recent = [{ ...recent('pinecrest', null), s: { finished: false, distance: 750, ghostsPassed: 0 } }];
    expect(runGoal(d, input())?.kind).toBe('unlock');
  });

  it('a called or rematch rider’s time only while your best has not beaten it; the rider stays the goal (r1, n12)', () => {
    const d = save({ runs: 6, ghostsPassed: 6, best: { pinecrest: { score: 1, distance: 4560, record: '', time: 112.2 } } });
    expect(runGoal(d, input({ called: { name: 'Mila Frost', time: 117.9 } }))).toEqual({ kind: 'rider', key: 'pinecrest', name: 'Mila Frost', why: 'called' });
    expect(runGoal(d, input({ rematch: { name: 'Rook', time: 112.2 } }))?.time).toBeUndefined();
    expect(runGoal(d, input({ called: { name: 'vik_sleds', time: 107.6 } }))).toMatchObject({ name: 'vik_sleds', time: 107.6 });
  });

  it('with every mountain open: your best here, else a first time here', () => {
    const d = save({ runs: 40, opened: 40, best: { pinecrest: { score: 1, distance: 4560, record: '', time: 131.4 } } });
    expect(runGoal(d, input())).toMatchObject({ kind: 'best', time: 131.4 });
    expect(runGoal(d, input({ key: 'ember', mi: 2 }))).toMatchObject({ kind: 'first' });
  });
});

function card(id: string, name: string, over: Partial<MountainCard> = {}): MountainCard {
  return { id, name, tagline: 'Its own feeling', biome: 'alpine', locked: false, unlockText: '', best: 0, ...over };
}

function title(over: Partial<TitleModel> = {}): TitleModel {
  return {
    mountains: [card('pinecrest', 'Pinecrest'), card('frostfang', 'Frostfang Glacier', { locked: true, unlockText: 'Beat Bram on Pinecrest to unlock' })],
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

// (r1, n1, n19: the results' rematch and a call held here.)
describe('a rival called here, and the results’ rematch', () => {
  const rematch = (name: string): Pick<PrimaryButton, 'kind' | 'goal'> => ({ kind: 'rematch', goal: { kind: 'rematch', names: [name] } });

  it('a call held on Ember, a duel with Suki Ember lost by 1.5 s: the next run is the duel, so the button stays "Rematch Suki Ember"', () => {
    const d = save({ runs: 30, ghostsPassed: 30 });
    const next = runGoal(d, input({ key: 'ember', mi: 2, duel: { name: 'Suki Ember', time: 121.6 }, called: { name: 'Tam Skerry', time: 118 } }));
    expect(next?.kind).toBe('duel');
    expect(rematchGivesWay(rematch('Suki Ember'), next)).toBe(false);
  });

  it('a rematch with another rider gives way to the call when the call is the next goal; never to a call of the same rider', () => {
    const d = save({ runs: 30, ghostsPassed: 30 });
    const next = runGoal(d, input({ called: { name: 'Tam Skerry', time: 118 } }));
    expect(rematchGivesWay(rematch('Juno Vale'), next)).toBe(true);
    expect(rematchGivesWay(rematch('Tam Skerry'), next)).toBe(false);
    expect(rematchGivesWay({ kind: 'again', goal: null }, next)).toBe(false);
    expect(rematchGivesWay(rematch('Juno Vale'), runGoal(d, input()))).toBe(false);
  });

  // (r1, the recheck's n9, n17: worked out from the spine's own button on every pick and every stop.)
  it('a rematch that gives way becomes a plain Again, never the Daily; with the call stopped, the rematch is back', () => {
    const d = save({ runs: 30, ghostsPassed: 30 });
    const raw: PrimaryButton = { kind: 'rematch', text: 'Rematch Juno Vale', sub: '1.4 s behind', aria: 'Rematch Juno Vale', goal: { kind: 'rematch', names: ['Juno Vale'] } };
    const held = buttonWithCall(raw, runGoal(d, input({ called: { name: 'Tam Skerry', time: 118 } })));
    expect(held.kind).toBe('again');
    expect(held.text).toBe('Again');
    expect(held.goal).toBeNull();
    expect(buttonWithCall(raw, runGoal(d, input()))).toBe(raw);
    // (A duel's rematch keeps its button whatever is called: the duel rides next.)
    const duel = runGoal(d, input({ key: 'ember', mi: 2, duel: { name: 'Suki Ember', time: 121.6 }, called: { name: 'Tam Skerry', time: 118 } }));
    const duelRaw: PrimaryButton = { ...raw, text: 'Rematch Suki Ember', goal: { kind: 'rematch', names: ['Suki Ember'] } };
    expect(buttonWithCall(duelRaw, duel)).toBe(duelRaw);
  });

  // (r1, the recheck's n16, n18: Ride Again's promise of the ladder's next rider took The Hollow King into a field.)
  it('the field refuses a withheld rider whoever promised them', () => {
    const pool = (JSON.parse(readFileSync(join(process.cwd(), 'src', 'data', 'ghosts', 'pinecrest.json'), 'utf8')) as { ghosts: Array<{ name: string; score: number; record: string; distance: number; ticks: number; finishTick?: number }> }).ghosts;
    const king = { key: 'pinecrest', name: KING.name, score: pool[pool.length - 1].score, record: pool[pool.length - 1].record };
    for (const seed of [1, 2, 3, 4, 5]) {
      const base = { pool: pool as unknown as Parameters<typeof pickField>[0]['pool'], kind: 'pool' as const, mood: Mood.None, event: ChaosEvent.None, count: 8, anchor: 130, seed, bestScore: 0, you: null, grudge: null, friend: null, promised: king, key: 'pinecrest' };
      expect(pickField({ ...base, withheld: [KING.name] }).map((f) => f.name)).not.toContain(KING.name);
      expect(pickField(base).map((f) => f.name)).toContain(KING.name);
    }
  });

  it('a call is offered only where the next run can carry it: not before a duel, the final or a friend’s challenge', () => {
    const d = save({ runs: 30, ghostsPassed: 30 });
    expect(callOpen(runGoal(d, input()))).toBe(true);
    expect(callOpen(runGoal(d, input({ called: { name: 'Tam Skerry', time: 118 } })))).toBe(true);
    expect(callOpen(runGoal(d, input({ duel: { name: 'Suki Ember', time: 121.6 } })))).toBe(false);
    expect(callOpen(runGoal(d, input({ final: true })))).toBe(false);
    expect(callOpen(null)).toBe(false);
  });

  it('the rider called is promised to the field, and the field holds them beside a grudge and a full field', () => {
    const pool = (JSON.parse(readFileSync(join(process.cwd(), 'src', 'data', 'ghosts', 'pinecrest.json'), 'utf8')) as { ghosts: Array<{ name: string; score: number; record: string; distance: number; ticks: number; finishTick?: number }> }).ghosts;
    const [called, grudge] = [pool[3], pool[9]];
    const d = save({ runs: 30, ghostsPassed: 30 });
    const g = runGoal(d, input({ called: { name: called.name, time: null } }));
    const promised = goalPromiseOf(g, 'pinecrest', { rematch: null, called, rung: null });
    expect(promised).toMatchObject({ key: 'pinecrest', name: called.name, record: called.record });
    // (Not a rider a withheld list names, nor a goal for another key.)
    expect(goalPromiseOf(g, 'pinecrest', { rematch: null, called: { ...called, name: KING.name }, rung: null })).toBeNull();
    expect(goalPromiseOf(g, 'ember', { rematch: null, called, rung: null })).toBeNull();
    for (const seed of [1, 2, 3, 4, 5]) {
      const field = pickField({ pool: pool as unknown as Parameters<typeof pickField>[0]['pool'], kind: 'pool', mood: Mood.None, event: ChaosEvent.None, count: 8, anchor: 130, seed, bestScore: 0, you: null, grudge: { name: grudge.name, score: grudge.score, record: grudge.record }, friend: null, promised, key: 'pinecrest' });
      expect(field.map((f) => f.name)).toContain(called.name);
    }
  });
});

describe('Ride names the goal', () => {
  it('on a first visit: the rider who opens Frostfang, said once', () => {
    const r = titleRide(title({ firstVisit: true, ghostsPassed: 0, goal: { kind: 'unlock', key: 'pinecrest', id: 'frostfang', name: 'Bram', text: 'Frostfang' } }));
    expect(plain(r.why)).toBe('Beat Bram to open Frostfang');
  });

  it('a grudge, by what to do (the old pattern never matched the greeting and never fired)', () => {
    const r = titleRide(title({ goal: { kind: 'grudge', key: 'pinecrest', name: 'Snowdrop' } }));
    expect(r.why).toBe('Beat Snowdrop, who beat you here');
    expect(r.who).toBe('Snowdrop');
  });

  it('a rider called or promised, with whose time it is', () => {
    expect(goalWhy({ kind: 'rider', why: 'called', key: 'pinecrest', name: 'Mila', time: 131.2 })).toBe('Beat Mila’s 2:11.2 here');
    expect(goalWhy({ kind: 'rider', why: 'rematch', key: 'pinecrest', name: 'Mila' })).toBe('Beat Mila here');
  });

  it('your best, a first time, and a medal, each a thing to do', () => {
    expect(goalWhy({ kind: 'best', key: 'pinecrest', time: 131.4 })).toBe('Beat your best: 2:11.4');
    expect(goalWhy({ kind: 'first', key: 'ember' })).toBe('Your first ride here');
    expect(plain(goalWhy({ kind: 'medal', key: 'pinecrest', medal: 2, time: 125 }))).toMatch(/silver/i);
    expect(plain(goalWhy({ kind: 'medal', key: 'pinecrest', medal: 2, time: 125 }))).toContain('2:05.0');
  });

  it("the results' plain Ride Again before a race with one of The Twelve names the race, as the title's Race does", () => {
    // (Captured run 51 from mid-50: the button said "elif.twirl is 0.9 s ahead", a ladder rider met in no race.)
    expect(goalWhy({ kind: 'duel', key: 'lanternfall', name: 'The Hollow King', time: 109.85 })).toBe('Beat the King');
    // (A guard's race says what beating them opens, or the sled they ride.)
    expect(goalWhy({ kind: 'duel', key: 'ember', name: 'Suki Ember', id: 'oldrun', text: 'Old Run' })).toBe('Beat Suki to open Old Run');
    expect(goalWhy({ kind: 'duel', key: 'gullhaven', name: 'Tavi Rook', sled: 'Wisp' })).toBe('Beat Tavi to win the Wisp');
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
