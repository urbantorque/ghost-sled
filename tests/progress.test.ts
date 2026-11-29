import { describe, expect, it } from 'vitest';
import { challengeShareTitle, crashLine, ellipsize, eventNote, friendBeatenText, friendLine, liveMissionViews, livePassed, nextUnlock, resultsRaceLine, revealGoal, runAgainLabel, titleGreeting, unlockCrossed, unlockTease } from '../src/game/progress';
import type { MissionState, RunSummary } from '../src/game/missions';
import { defaultSave } from '../src/game/save';
import { progFigures } from '../src/ui/fmt';
import { ChaosEvent } from '../src/sim/chaos';

function returning(p: Partial<ReturnType<typeof defaultSave>> = {}) {
  return { ...defaultSave('Rider'), runs: 3, ...p };
}

describe('title greeting', () => {
  it('says nothing on a first visit', () => {
    expect(titleGreeting(defaultSave('New'), 'pinecrest', 'Pinecrest')).toBeNull();
  });

  it('a grudge on this mountain comes first, a nemesis says so', () => {
    const d = returning({ ghostsPassed: 3 });
    d.grudge.pinecrest = { name: 'Mila', score: 900, record: 'rec' };
    expect(titleGreeting(d, 'pinecrest', 'Pinecrest')).toBe('Mila beat you and waits on Pinecrest');
    d.grudge.pinecrest.streak = 3;
    expect(titleGreeting(d, 'pinecrest', 'Pinecrest')).toBe('Mila beat you 3\u00a0times and waits on Pinecrest');
    // Another mountain's grudge does not greet here; a grudge that can no longer ride does not either.
    expect(titleGreeting(d, 'frostfang', 'Frostfang Glacier')).not.toContain('Mila');
    d.grudge.pinecrest.record = '';
    expect(titleGreeting(d, 'pinecrest', 'Pinecrest')).not.toContain('Mila');
  });

  it('a daily grudge waits on the Daily Mountain', () => {
    const d = returning();
    d.grudge['daily:2026-10-26'] = { name: 'Tess', score: 1, record: 'rec' };
    expect(titleGreeting(d, 'daily:2026-10-26', 'Daily Mountain')).toBe('Tess beat you and waits on the Daily Mountain');
  });

  it('then the next mountain when 2 ghosts or fewer open it', () => {
    expect(titleGreeting(returning({ ghostsPassed: 2 }), 'pinecrest', 'Pinecrest')).toBe('Overtake 2\u00a0more ghosts to open Frostfang Glacier');
    expect(titleGreeting(returning({ ghostsPassed: 3 }), 'pinecrest', 'Pinecrest')).toBe('Overtake 1\u00a0more ghost to open Frostfang Glacier');
    expect(titleGreeting(returning({ ghostsPassed: 11 }), 'pinecrest', 'Pinecrest')).toBe('Overtake 1\u00a0more ghost to open Ember Peak');
  });

  it('then the closest open mission, with how far along it is', () => {
    const d = returning({ ghostsPassed: 5 });
    d.missions.active = [{ id: 'dist800', best: 540.6 }, { id: 'perfect2', best: 1 }, { id: 'pass1', best: 0 }];
    expect(titleGreeting(d, 'pinecrest', 'Pinecrest')).toBe('Ride 800\u00a0m in one run: 540\u00a0of\u00a0800\u00a0m');
    d.missions.active[1].best = 1.9;
    d.missions.active[0].best = 0;
    expect(titleGreeting(d, 'pinecrest', 'Pinecrest')).toBe('Land 2\u00a0jumps perfectly: 1\u00a0of\u00a02');
    d.missions.active = [{ id: 'air15', best: 1.24 }];
    // (Round 10, W2: the missions' words are the deck's, a figure and its unit joined by a non-breaking space.)
    expect(titleGreeting(d, 'pinecrest', 'Pinecrest')).toBe('Stay in the air for 1.5\u00a0seconds: 1.2\u00a0of\u00a01.5\u00a0s');
    d.missions.active = [{ id: 'pass3', best: 0, tier: 2 }];
    expect(titleGreeting(d, 'pinecrest', 'Pinecrest')).toBe('Pass 4\u00a0ghosts in one run');
  });
});

describe('run again label', () => {
  it('rematches an unbeaten friend, else the grudge, else runs again', () => {
    expect(runAgainLabel({ name: 'Mila', beaten: false }, { name: 'Tess' })).toEqual({ text: 'Rematch Mila', aria: 'Rematch Mila, run again' });
    expect(runAgainLabel({ name: 'Mila', beaten: true }, { name: 'Tess' })).toEqual({ text: 'Rematch Tess', aria: 'Rematch Tess, run again' });
    expect(runAgainLabel({ name: 'Mila', beaten: true }, null)).toEqual({ text: 'Run Again', aria: 'Run Again' });
    expect(runAgainLabel(null, null)).toEqual({ text: 'Run Again', aria: 'Run Again' });
  });

  it('ellipsizes a long name on the button and keeps it whole in the accessible name', () => {
    const r = runAgainLabel(null, { name: 'KestrelHailstone' });
    expect(r.text).toBe('Rematch KestrelHail…');
    expect([...r.text.slice('Rematch '.length)]).toHaveLength(12);
    expect(r.aria).toBe('Rematch KestrelHailstone, run again');
    expect(ellipsize('Exactly12chr')).toBe('Exactly12chr');
  });
});

describe('results race line', () => {
  it('shows one line by priority: friend, Daily medal, settled or nemesis grudge, crash, event note, other grudge', () => {
    const tess = { text: 'Tess beat you by 3 m. Tess will be waiting.', strong: false };
    const settled = { text: 'Grudge settled with Tess.', strong: true };
    const daily = 'Daily: Bronze. Silver at 2,916 m.';
    const yeti = 'The yeti was 220 m away.';
    const crash = 'You led when you crashed. Mila rode past.';
    expect(resultsRaceLine({ friend: 'You beat Mila by 120 m.', daily, grudge: settled, crash, event: yeti })).toEqual({ text: 'You beat Mila by 120 m.', tone: 'friend' });
    expect(resultsRaceLine({ friend: null, daily, grudge: settled, crash, event: yeti })).toEqual({ text: daily, tone: 'event' });
    expect(resultsRaceLine({ friend: null, grudge: settled, crash, event: yeti })).toEqual({ text: settled.text, tone: 'grudge' });
    // Why the card's place is not the HUD's: the crash line outranks the event note and a fresh grudge.
    expect(resultsRaceLine({ friend: null, grudge: tess, crash, event: yeti })).toEqual({ text: crash, tone: 'crash' });
    // A fresh grudge line exists after almost every run: the event note outranks it.
    expect(resultsRaceLine({ friend: null, grudge: tess, crash: null, event: yeti })).toEqual({ text: yeti, tone: 'event' });
    expect(resultsRaceLine({ friend: null, grudge: tess, event: null })).toEqual({ text: tess.text, tone: 'grudge' });
    expect(resultsRaceLine({ friend: null, daily: null, grudge: null, event: null })).toBeNull();
  });

  it('friend lines read in race-gap grammar, a loss in the past tense, with the rows as shown', () => {
    const fell = (distance: number) => ({ time: null, distance });
    expect(friendLine('Mila', fell(2340), fell(2460))).toBe('You beat Mila by 120\u00a0m.');
    expect(friendLine('Mila', fell(2340), fell(2000))).toBe('Mila beat you by 340\u00a0m.');
    // Rows of 760 m and 753 m: 7 m, never the raw gap's 8 m.
    expect(friendLine('fjord348', fell(759.6), fell(752.5))).toBe('fjord348 beat you by 7\u00a0m.');
    expect(friendLine('fjord348', fell(752.4), fell(760.4))).toBe('You beat fjord348 by 8\u00a0m.');
    // Both rows read the same distance: less than a metre in it.
    expect(friendLine('Mila', fell(500.2), fell(500.1))).toBe('Mila beat you by less than 1\u00a0m.');
    expect(friendLine('Mila', fell(500.1), fell(500.3))).toBe('You beat Mila by less than 1\u00a0m.');
    expect(friendBeatenText('Mila', fell(2340))).toBe('Beat Mila\u2019s 2,340 m');
  });

  it('a finish is decided on the clock, whoever stopped further down the square', () => {
    const done = (time: number, distance: number) => ({ time, distance });
    // You were faster and stopped short of where the friend stopped: you won.
    expect(friendLine('Mila', done(172, 4720), done(170.8, 4560))).toBe('You beat Mila by 1.2 s.');
    expect(friendLine('Mila', done(170.8, 4560), done(172, 4720))).toBe('Mila beat you by 1.2 s.');
    expect(friendLine('Mila', done(170, 4600), { time: null, distance: 4100 })).toBe('Mila beat you to the finish.');
    expect(friendLine('Mila', { time: null, distance: 4100 }, done(170, 4600))).toBe('You beat Mila to the finish.');
    expect(friendLine('Mila', done(170, 4600), done(170, 4620))).toBe('You and Mila tied.');
    expect(friendBeatenText('Mila', done(151.4, 4600))).toBe('Beat Mila\u2019s 2:31.4');
  });
});

describe('the crash line', () => {
  it('says where you stood as you fell and who rode on past: the passes shown, two names at most', () => {
    expect(crashLine(1, ['SparkleCedar', 'RidgeUlla'], 2)).toBe('You led when you crashed. SparkleCedar and RidgeUlla rode past.');
    expect(crashLine(1, ['Your best'], 1)).toBe('You led when you crashed. Your best rode past.');
    expect(crashLine(3, ['Mila'], 1)).toBe('3rd\u00a0when you crashed. Mila rode past.');
    expect(crashLine(11, ['Mila'], 1)).toBe('11th\u00a0when you crashed. Mila rode past.');
    expect(crashLine(22, ['Mila'], 1)).toBe('22nd\u00a0when you crashed. Mila rode past.');
    // Three shown: two names, and the third counted.
    expect(crashLine(2, ['fox84', 'Your best', 'Mila'], 3)).toBe('2nd\u00a0when you crashed. fox84, Your best and 1\u00a0more ghost rode past.');
  });

  it('names only the passes the HUD showed and counts the rest (r2-rivals-06)', () => {
    // One 'passed you' played before the card opened; two more rode past the wreck after it.
    expect(crashLine(1, ['SparkleCedar', 'RidgeUlla', 'fjord348'], 1)).toBe('You led when you crashed. SparkleCedar and 2\u00a0more ghosts rode past.');
    expect(crashLine(2, ['SparkleCedar', 'RidgeUlla'], 1)).toBe('2nd\u00a0when you crashed. SparkleCedar and 1\u00a0more ghost rode past.');
    expect(crashLine(1, ['SparkleCedar', 'RidgeUlla', 'fjord348', 'Mila'], 2)).toBe('You led when you crashed. SparkleCedar, RidgeUlla and 2\u00a0more ghosts rode past.');
    // None shown (reduced motion opens the card at once): a count, never a name.
    expect(crashLine(2, ['fox84', 'Your best', 'Mila'], 0)).toBe('2nd\u00a0when you crashed. 3\u00a0ghosts rode past.');
    expect(crashLine(1, ['Mila'], 0)).toBe('You led when you crashed. 1\u00a0ghost rode past.');
    // A shown count past the list names only the list.
    expect(crashLine(1, ['Mila'], 4)).toBe('You led when you crashed. Mila rode past.');
  });

  it('is null when nobody rode past (the place held)', () => {
    expect(crashLine(1, [], 0)).toBeNull();
    expect(crashLine(4, [], 2)).toBeNull();
    expect(crashLine(0, ['Mila'], 1)).toBeNull();
  });
});

describe('live missions (the pause card)', () => {
  const sum = (p: Partial<RunSummary> = {}): RunSummary => ({
    seconds: 0,
    finished: false,
    finishSeconds: 0,
    tumbles: 0,
    wallRides: 0,
    grinds: 0,
    mountain: 'pinecrest',
    biome: 'alpine',
    score: 0,
    distance: 0,
    gifts: 0,
    lights: 0,
    dashes: 0,
    phased: 0,
    skyGates: 0,
    wards: 0,
    perfects: 0,
    maxAirtime: 0,
    maxHalfTurns: 0,
    flips: 0,
    driftSeconds: 0,
    draftSeconds: 0,
    nearMisses: 0,
    bestCombo: 0,
    maxSpeed: 0,
    smashes: 0,
    gates: 0,
    yetiHop: false,
    outranAvalanche: false,
    ghostsPassed: 0,
    grudgeBeaten: false,
    chaos: false,
    ...p,
  });
  const state = (active: MissionState['active']): MissionState => ({ active, cursor: 3, completed: 0 });
  const alpine = { unlockedBiomes: new Set(['alpine']) };

  it('shows the active missions in order, each at the better of its stored best and this run', () => {
    const s = state([{ id: 'dist800', best: 540 }, { id: 'perfect2', best: 1 }, { id: 'pass1', best: 0 }]);
    const v = liveMissionViews(s, sum({ distance: 312.7, perfects: 1 }), alpine, new Set());
    expect(v.map((x) => x.id)).toEqual(['dist800', 'perfect2', 'pass1']);
    expect(v[0]).toMatchObject({ text: 'Ride 800\u00a0m in one run', progress: 540, target: 800, done: false });
    expect(v[1]).toMatchObject({ progress: 1, target: 2, done: false });
    const w = liveMissionViews(s, sum({ distance: 753, perfects: 2 }), alpine, new Set());
    expect(w[0]).toMatchObject({ progress: 753, done: false });
    // Reached its target this run: done.
    expect(w[1]).toMatchObject({ progress: 2, done: true });
    // Display only: the save's mission state is untouched.
    expect(s.active[0].best).toBe(540);
  });

  it('marks a mission that popped this run done, and counts a biome mission only on its open biome', () => {
    const s = state([{ id: 'pass1', best: 0 }, { id: 'smash3', best: 1 }, { id: 'gates3', best: 0 }]);
    const v = liveMissionViews(s, sum({ smashes: 2, gates: 3 }), alpine, new Set(['pass1']));
    expect(v[0]).toMatchObject({ id: 'pass1', done: true, progress: 1 });
    expect(v[1]).toMatchObject({ id: 'smash3', progress: 2, done: false });
    // Spirit gates count on the blossom mountain only: here the stored best stands.
    expect(v[2]).toMatchObject({ id: 'gates3', progress: 0, done: false });
    // On a locked biome its own metric does not count either.
    const locked = liveMissionViews(s, sum({ biome: 'blossom', gates: 3 }), alpine, new Set());
    expect(locked[2]).toMatchObject({ progress: 0, done: false });
    const open = liveMissionViews(s, sum({ biome: 'blossom', gates: 3 }), { unlockedBiomes: new Set(['alpine', 'blossom']) }, new Set());
    expect(open[2]).toMatchObject({ progress: 3, done: true });
  });
});

describe('next unlock', () => {
  it('moves from the next mountain to the next sled to nothing', () => {
    expect(nextUnlock({ ...defaultSave('A'), ghostsPassed: 2 })).toEqual({ kind: 'mountain', name: 'Frostfang Glacier', biome: 'glacier', have: 2, need: 4 });
    // (Round 9: the Old Run opens at 18, before Sakura's 24.)
    expect(nextUnlock({ ...defaultSave('A'), ghostsPassed: 13 })).toEqual({ kind: 'mountain', name: 'The Old Run', biome: 'oldrun', have: 13, need: 18 });
    expect(nextUnlock({ ...defaultSave('A'), ghostsPassed: 19 })).toEqual({ kind: 'mountain', name: 'Sakura Ridge', biome: 'blossom', have: 19, need: 24 });
    // (Round 9: the garage's prices, and the Whirl Saucer is the Almanac's, never the shop's.)
    expect(nextUnlock({ ...defaultSave('A'), ghostsPassed: 60, gifts: 50 })).toEqual({ kind: 'sled', name: 'Lodge Toboggan', gifts: 250, price: 300, piece: 'sled:2' });
    expect(nextUnlock({ ...defaultSave('A'), ghostsPassed: 60, gifts: 500, ownedSleds: [0, 1] })).toEqual({ kind: 'sled', name: 'Lodge Toboggan', gifts: 0, price: 300, piece: 'sled:2' });
    expect(nextUnlock({ ...defaultSave('A'), ghostsPassed: 60, gifts: 500, ownedSleds: [0, 2] })).toEqual({ kind: 'sled', name: 'Comet Bob', gifts: 100, price: 600, piece: 'sled:3' });
    expect(nextUnlock({ ...defaultSave('A'), ghostsPassed: 60, ownedSleds: [0, 1, 2, 3, 4, 5] })).toBeNull();
  });
});

describe('challenge share title and reveal goal', () => {
  it('answers a friend back, or opens a challenge', () => {
    const fell = (distance: number) => ({ time: null, distance });
    expect(challengeShareTitle('Mila', fell(2340), 'Pinecrest', 'by 120 m')).toBe('Mila, I beat your 2,340 m on Pinecrest by 120 m. Your move.');
    expect(challengeShareTitle('Me', fell(1810), 'Frostfang Glacier', null)).toBe('Beat my 1,810 m on Frostfang Glacier in Ghost Sled');
    expect(challengeShareTitle('Mila', fell(900), 'Daily Mountain', 'by 40 m')).toBe('Mila, I beat your 900 m on the Daily Mountain by 40 m. Your move.');
    expect(challengeShareTitle('Me', fell(0), 'Pinecrest', null)).toBe('Beat my Ghost Sled run');
    expect(challengeShareTitle('Mila', { time: 151.4, distance: 4600 }, 'Pinecrest', 'by 1.2 s')).toBe('Mila, I beat your 2:31.4 on Pinecrest by 1.2 s. Your move.');
    expect(challengeShareTitle('Me', { time: 151.4, distance: 4600 }, 'Pinecrest', null)).toBe('Beat my 2:31.4 on Pinecrest in Ghost Sled');
  });

  it('names what each event pays', () => {
    // (Round 10: the names deck's words. "style" is "points", the hop a jump, the slipstream a wake.)
    expect(revealGoal(ChaosEvent.Avalanche)).toBe('Outrun it: +2,000\u00a0points');
    expect(revealGoal(ChaosEvent.Yeti)).toBe('Jump it: +1,500\u00a0points');
    expect(revealGoal(ChaosEvent.GiftStorm)).toBe('Catch all 48\u00a0gifts');
    expect(revealGoal(ChaosEvent.GhostTrain)).toBe('Ride in its wake');
    expect(revealGoal(ChaosEvent.None)).toBeNull();
  });
});

describe('mid-run unlocks and event notes', () => {
  it('counts this run live, minus what a revive already settled', () => {
    expect(livePassed(3, 2, 0)).toBe(5);
    expect(livePassed(5, 2, 2)).toBe(5);
    expect(livePassed(5, 3, 2)).toBe(6);
    expect(livePassed(5, 0, 2)).toBe(5);
  });

  it('pops the mountain a pass just opened, once', () => {
    expect(unlockCrossed(3, 4)).toEqual({ id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier' });
    expect(unlockCrossed(4, 5)).toBeNull();
    expect(unlockCrossed(4, 4)).toBeNull();
    expect(unlockCrossed(11, 13)?.name).toBe('Ember Peak');
  });

  it('teases the next mountain with one ghost to go', () => {
    expect(unlockTease(3)).toBe('1\u00a0more opens Frostfang Glacier');
    expect(unlockTease(2)).toBeNull();
    expect(unlockTease(23)).toBe('1\u00a0more opens Sakura Ridge');
    expect(unlockTease(30)).toBeNull();
  });

  it('names an event the run never reached, with its distance', () => {
    expect(eventNote(ChaosEvent.Yeti, 220.4)).toBe('The yeti was 220 m away.');
    expect(eventNote(ChaosEvent.GhostTrain, 1340)).toBe('The Spirit Train was 1,340 m away.');
    expect(eventNote(ChaosEvent.None, 200)).toBeNull();
    expect(eventNote(ChaosEvent.Avalanche, 0.2)).toBeNull();
  });
});
describe('mission progress figures', () => {
  it('floors the progress and reads a mission in seconds in tenths', () => {
    expect(progFigures(799.6, 800)).toEqual(['799', '800']);
    expect(progFigures(1.9, 2, 1)).toEqual(['1.9', '2']);
    expect(progFigures(1.25, 1.5)).toEqual(['1.2', '1.5']);
    expect(progFigures(4.96, 5, 1)).toEqual(['4.9', '5']);
    expect(progFigures(2, 2, 1)).toEqual(['2', '2']);
    expect(progFigures(1240, 2000)).toEqual(['1,240', '2,000']);
  });
});
