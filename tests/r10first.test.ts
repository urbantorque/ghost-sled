import { describe, expect, it } from 'vitest';
import type { ResultsModel } from '../src/ui/contract';
import { DAILY_FROM_RUNS, levelOf, nextGoals, primaryButton } from '../src/game/goals';
import { defaultSave } from '../src/game/save';
import { rankBar } from '../src/game/spineview';
import { factText, resultsMoment, storyButton, storyReward } from '../src/ui/sequence';
import { HINT } from '../src/ui/deck/hint';
import { RESULTS } from '../src/ui/deck/results';

// Round 10 (D1): the first results send a new player back down the hill. A first finish's one button is Ride Again,
// its reason the next mountain's ghosts; its card says what the lantern is for (DECISIONS 513); the Daily waits for
// the third run. And every lesson is three words or fewer.

const DAY = '2026-11-29';
const ctx = (dailyReady = true) => ({ key: 'pinecrest', mi: 0, day: DAY, board: null, lostTo: { name: 'Old Wren', kind: 'rival' as const, seconds: 0.6, metres: null }, duelWon: false, dailyReady });

function model(over: Partial<ResultsModel> = {}): ResultsModel {
  return { score: 1, distance: 4540, finishZ: 4500, finish: { seconds: 151.4, medal: 0, splits: [], bestTime: null, newBest: true }, best: 0, newBest: true, giftsEarned: 54, wallet: 54, ghosts: [], ghostsPassed: 2, missions: [], crashCause: '', bestCombo: 0, perfects: 0, maxAir: 0, mountain: 'Pinecrest', mood: '', canRevive: false, canDouble: false, doubled: false, canChallenge: false, unlocked: [], ...over };
}

describe('the first finish', () => {
  it('is Again with the next mountain as its reason: never a rematch, a mission or the Daily', () => {
    const d = defaultSave('Ada');
    d.runs = 1;
    d.ghostsPassed = 2;
    const goals = nextGoals(d, ctx());
    expect(goals.map((g) => g.kind)).toEqual(['unlock']);
    const p = primaryButton(goals);
    expect(p).toMatchObject({ kind: 'again', text: 'Again', sub: 'Beat Bram to open Frostfang' });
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

  it('shows no card for a run that opened nothing, and one button', () => {
    const m = model({ runs: 1, nextUnlock: { kind: 'mountain', name: 'Frostfang Glacier', biome: 'glacier', from: 'pinecrest' }, runAgainLabel: { text: 'Ride Again', aria: 'Ride again' } });
    expect(storyReward(m)).toBeNull();
    expect(storyButton({ ...m, runAgainWhy: undefined } as ResultsModel).label).toBe('Ride Again');
  });

  it('says it is a first finish, ever or here', () => {
    expect(factText(resultsMoment(model({ runs: 1, ghostsPassed: 3 })).fact!)).toBe('Your first finish');
    expect(factText(resultsMoment(model({ runs: 4, ghostsPassed: 3 })).fact!)).toBe('Your first finish here');
  });

  it('shows the level from 1: a fresh save is level 1, its first page level 2', () => {
    expect(levelOf(0)).toBe(1);
    expect(levelOf(rankBar(700).page)).toBe(rankBar(700).page + 1);
  });
});

describe('the words', () => {
  const words = (s: string): number => s.trim().split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;

  // (DECISIONS 523: four for the crouch's, which now says why: "Hold to go faster", where "Hold to crouch" gave no reason.)
  it('every lesson is three words or fewer, the verb first, four where it gives the reason', () => {
    for (const [id, s] of Object.entries(HINT)) {
      if (!/^hint\.(steer|crouch|jump|land|drift|spin|flip|ring)/.test(id)) continue;
      expect(words(s), `${id}: ${s}`).toBeLessThanOrEqual(/crouch|ring\.hold/.test(id) ? 4 : 3);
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
