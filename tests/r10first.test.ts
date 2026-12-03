import { describe, expect, it } from 'vitest';
import type { ResultsModel } from '../src/ui/contract';
import { DAILY_FROM_RUNS, levelOf, nextGoals, primaryButton } from '../src/game/goals';
import { defaultSave } from '../src/game/save';
import { rankBar } from '../src/game/spineview';
import { factText, resultsMoment, storyButton, storyReward } from '../src/ui/sequence';
import { paidFor } from '../src/ui/results';
import { HINT } from '../src/ui/deck/hint';
import { RESULTS } from '../src/ui/deck/results';

// Round 10 (D1): the first results send a new player back down the hill. A first finish's one button is Run Again,
// its reason the next mountain's ghosts; its card is the next mountain and the ghosts passed; the Daily waits for the
// third run; the level is shown from 1. And every lesson is three words or fewer.

const DAY = '2026-11-29';
const ctx = (dailyReady = true) => ({ key: 'pinecrest', mi: 0, day: DAY, board: null, lostTo: { name: 'Old Wren', kind: 'rival' as const, seconds: 0.6, metres: null }, duelWon: false, dailyReady });

function model(over: Partial<ResultsModel> = {}): ResultsModel {
  return { score: 1, distance: 4540, finishZ: 4500, finish: { seconds: 151.4, medal: 0, splits: [], bestTime: null, newBest: true }, best: 0, newBest: true, giftsEarned: 54, wallet: 54, ghosts: [], ghostsPassed: 2, missions: [], crashCause: '', bestCombo: 0, perfects: 0, maxAir: 0, mountain: 'Pinecrest', mood: '', canRevive: false, canDouble: false, doubled: false, canChallenge: false, unlocked: [], ...over };
}

describe('the first finish', () => {
  it('is Run Again with the next mountain as its reason: never a rematch, a mission or the Daily', () => {
    const d = defaultSave('Ada');
    d.runs = 1;
    d.ghostsPassed = 2;
    const goals = nextGoals(d, ctx());
    expect(goals.map((g) => g.kind)).toEqual(['unlock']);
    const p = primaryButton(goals);
    // (Round 11, clear3: "beat", the ghosts behind you at the line, as the count now is.)
    expect(p).toMatchObject({ kind: 'again', text: 'Run Again', sub: 'Beat 2\u00a0more ghosts to open Frostfang' });
  });

  it('offers the Daily from the third run, and a rematch from the second', () => {
    const d = defaultSave('Ada');
    d.ghostsPassed = 2;
    for (const runs of [2, DAILY_FROM_RUNS]) {
      d.runs = runs;
      const kinds = nextGoals(d, ctx()).map((g) => g.kind);
      expect(kinds.includes('daily'), `run ${runs}`).toBe(runs >= DAILY_FROM_RUNS);
      expect(kinds).toContain('rematch');
    }
  });

  it('turns over the next mountain and the ghosts passed, not a prize the player has not met', () => {
    const m = model({ runs: 1, nextUnlock: { kind: 'mountain', name: 'Frostfang Glacier', biome: 'glacier', have: 2, need: 4 }, spine: { ticks: [{ source: 'ride', label: 'Finished', xp: 110 }], before: rankBar(0), after: rankBar(700), opened: [{ kind: 'gate', name: 'A second charm gate', page: 1, chapter: null }], stickers: [], flame: { lit: true, streak: 1, calendarDay: 1, embered: false, emberEarned: false }, contracts: { met: [], bonus: false, form: null, today: [], formNext: null }, league: null, primary: { kind: 'again', text: 'Run Again', sub: 'Overtake 2 more ghosts to open Frostfang', aria: 'Run again' }, swap: null } });
    expect(storyReward(m)).toEqual({ kind: 'next', name: 'Frostfang Glacier', biome: 'glacier', have: 2, need: 4 });
    expect(storyButton({ ...m, runAgainLabel: { text: 'Run Again', aria: 'Run again' } })).toMatchObject({ label: 'Run Again', why: 'Overtake 2 more ghosts to open Frostfang' });
    // From the second run, the prize is the card again, named by the level from 1.
    // (Round 10, wave B, DECISIONS 425: the level whose reward it is. Page 1's prize comes with level 2; the bar stands at
    // level 3 here, so the card says "Level 2 reward" over the bar's own "Level 3", not "Level 3" over level 2's prize.)
    expect(rankBar(700).page).toBe(2);
    expect(storyReward({ ...m, runs: 2 })).toMatchObject({ kind: 'prize', kicker: `Level ${levelOf(1)} reward`, own: false });
    const now = { ...m, runs: 2, spine: { ...m.spine!, opened: [{ kind: 'gate' as const, name: 'A second charm gate', page: 2, chapter: null }] } };
    expect(storyReward(now)).toMatchObject({ kind: 'prize', kicker: `Level ${levelOf(rankBar(700).page)}`, own: true });
    // (The fifth reader round: a reward new to a level already passed, told on a later run, says it is new; the sixth
    // read "New for" as "why now?", so it says it was added.)
    const told = { ...m, runs: 21, spine: { ...m.spine!, opened: [{ kind: 'hour' as const, name: 'Gablefall at Evensong', page: 1, chapter: null, from: 'A level reward' }] } };
    expect(storyReward(told)).toMatchObject({ kind: 'prize', kicker: `Added to level ${levelOf(1)}`, own: false });
  });

  it('says the ghosts it overtook under the place, the count its card goes on with', () => {
    // (Round 10, wave B, the sixth reader round: "on the way down", a pass counting when it is made, though the ghost may
    // pass you back: "You overtook 3 ghosts" beside a fall from 3rd to 4th read as wrong.)
    // (Round 11, clear3: the ghosts behind you at the line, the place's own count.)
    expect(factText(resultsMoment(model({ runs: 1, ghostsPassed: 3 })).fact!)).toBe('You beat 3\u00a0ghosts to the line');
    expect(factText(resultsMoment(model({ runs: 1, ghostsPassed: 0 })).fact!)).toBe('Your first finish');
    expect(factText(resultsMoment(model({ runs: 4, ghostsPassed: 3 })).fact!)).toBe('Your first finish here');
  });

  it('shows the level from 1: a fresh save is level 1, its first page level 2', () => {
    expect(levelOf(0)).toBe(1);
    expect(levelOf(rankBar(700).page)).toBe(rankBar(700).page + 1);
  });
});

describe('what it paid', () => {
  it('says what most of the XP was for, in plain words', () => {
    expect(paidFor({ source: 'best', label: 'A new best time' })).toBe('your new best');
    expect(paidFor({ source: 'ride', label: 'Finished' })).toBe('finishing the run');
    expect(paidFor({ source: 'ride', label: '2 stage lines' })).toBe('the stages you rode');
    expect(paidFor({ source: 'firstOfDay', label: "The day's first run" })).toBe('your first run today');
    expect(paidFor({ source: 'duel', label: 'The last race' })).toBe('the last race');
    expect(paidFor({ source: 'nothing-known', label: '' })).toBe('finishing the run');
  });
});

describe('the words', () => {
  const words = (s: string): number => s.trim().split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;

  it('every lesson is three words or fewer, the verb first', () => {
    for (const [id, s] of Object.entries(HINT)) {
      if (!/^hint\.(steer|crouch|jump|land|drift|spin|flip|ring)/.test(id)) continue;
      expect(words(s), `${id}: ${s}`).toBeLessThanOrEqual(3);
    }
  });

  // Round 11 (teach1, T3: the brief's section 2, DECISIONS 435): a first-time tip (the boost, the gate, the wake, the
  // line, the gift) is four words or fewer, its glyph first ("Tap here to boost", "Stay in their wake").
  it('every first-time tip is four words or fewer', () => {
    for (const [id, s] of Object.entries(HINT)) {
      if (!/^hint\.(boost|draft|charm|line|gift|combo|lights)/.test(id) || /\.chip$/.test(id)) continue;
      expect(words(s), `${id}: ${s}`).toBeLessThanOrEqual(4);
    }
  });

  it('every button is three words or fewer, and no results sentence is over 14 words', () => {
    for (const [id, e] of Object.entries(RESULTS)) {
      const forms = typeof e === 'string' ? [e] : Object.values(e);
      for (const s of forms) {
        if (/\.(button|foot)\./.test(id)) expect(words(s.replace(/\{\w+\}/g, 'Name')), id).toBeLessThanOrEqual(3);
        expect(words(s), id).toBeLessThanOrEqual(14);
      }
    }
  });
});
