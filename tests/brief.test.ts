import { describe, expect, it } from 'vitest';
import { type Ask, BRIEF_NEWS_MS, NEWS_MS, RANK, unsaid, Voice } from '../src/game/voice';

// DECISIONS 511: one message at a time. The game's own runs are brief: they speak only of the race and of you, one thing
// stands at once, and a new one comes at most every three seconds unless it matters more than the last.

const FRAME = 1000 / 60;
function rig(run = 5) {
  const v = new Voice();
  v.settleMs = 0;
  v.start(run, false, true);
  let t = 0;
  const step = (asks: Ask[] = [], ms = FRAME) => {
    t += ms;
    v.frame(t);
    return asks.map((a) => v.state(a));
  };
  return { v, step };
}
const pill: Ask = { id: 'pill', place: 'top', rank: RANK.pill, sys: 'race', words: 'Juno Vale 4 m ahead' };
const lesson: Ask = { id: 'lesson', place: 'low', rank: RANK.lesson, words: 'Space to jump' };
const reveal: Ask = { id: 'reveal', place: 'top', rank: RANK.reveal, words: 'Lantern Night' };

describe('a brief run', () => {
  it('says no points, combo, praise, stage card, set piece, chatter or graveyard; and all of the race and of you', () => {
    const never = ['piece', 'first', 'pillLine', 'stage', 'paid', 'chip', 'score', 'jump', 'landing', 'toLine', 'news', 'grave', 'best', 'world', 'line', 'chatter'] as const;
    const said = ['danger', 'fall', 'row', 'lesson', 'chase', 'reveal', 'take', 'raceCard', 'raceWord', 'pill', 'name'] as const;
    expect([...never, ...said].sort()).toEqual(Object.keys(RANK).sort());
    for (const k of never) expect(unsaid({ rank: RANK[k] }), k).toBe(true);
    for (const k of said) expect(unsaid({ rank: RANK[k] }), k).toBe(false);
    // (Right of way is always said: your own press answered, the avalanche behind you.)
    expect(unsaid({ rank: RANK.chip, right: true })).toBe(false);
  });

  it('never stands a combo, however long it is asked', () => {
    const { v, step } = rig();
    const chip: Ask = { id: 'combo', place: 'top', rank: RANK.chip, words: 'x2 400 points' };
    for (let i = 0; i < 600; i++) step([chip]);
    expect(v.stands('combo')).toBe(false);
    expect(v.said.size).toBe(0);
  });

  it('stands one thing at a time, top or low', () => {
    const { v, step } = rig();
    v.state(lesson);
    for (let i = 0; i < 400; i++) {
      step([lesson, pill]);
      expect(Number(v.stands('lesson')) + Number(v.stands('pill')), `${i}`).toBeLessThanOrEqual(1);
    }
    expect(v.stands('lesson')).toBe(true);
  });

  it('waits three seconds before a lesser thing, and half that before one that matters more', () => {
    const at = (first: Ask, then: Ask): number => {
      const { v, step } = rig();
      v.state(first);
      for (let i = 0; i < 40; i++) step([first]);
      const from = v.lastNew;
      for (let i = 0; i < 600 && !v.stands(then.id); i++) step([then]);
      expect(v.stands(then.id)).toBe(true);
      return v.lastNew - from;
    };
    const lesser = at(reveal, pill);
    expect(lesser).toBeGreaterThanOrEqual(BRIEF_NEWS_MS);
    expect(lesser).toBeLessThan(BRIEF_NEWS_MS + 100);
    const greater = at(pill, lesson);
    expect(greater).toBeGreaterThanOrEqual(NEWS_MS);
    expect(greater).toBeLessThan(NEWS_MS + 100);
  });

  it('labels one rider at a time by name, without holding a message up', () => {
    const { v, step } = rig();
    const name = (id: string): Ask => ({ id, place: 'side', rank: RANK.name, kind: 'name', words: id });
    for (let i = 0; i < 60; i++) step([name('Juno Vale'), name('Old Wren')]);
    expect(Number(v.stands('Juno Vale')) + Number(v.stands('Old Wren'))).toBe(1);
    step([name('Juno Vale'), name('Old Wren'), lesson]);
    step([name('Juno Vale'), name('Old Wren'), lesson]);
    expect(v.stands('lesson')).toBe(true);
  });

  it('is only for the game\u2019s own runs: a new Voice says all it did', () => {
    const v = new Voice();
    v.start(5);
    expect(v.brief).toBe(false);
  });
});
