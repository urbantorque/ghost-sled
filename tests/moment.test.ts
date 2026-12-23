import { describe, expect, it } from 'vitest';
import type { ResultsGhost, ResultsModel } from '../src/ui/contract';
import { type Moment, factText, momentText, resultsMoment as moment } from '../src/ui/sequence';

const plain = (t: string): string => t.replace(/\u00a0/g, ' ');
/** The moment with its no-break spaces read as spaces ("2,140 m" never breaks before its unit on screen). */
function resultsMoment(m: ResultsModel): Moment & { said: string | null; line: string } {
  const mo = moment(m);
  return { ...mo, figure: plain(mo.figure), figureSaid: plain(mo.figureSaid), said: mo.fact === null ? null : plain(factText(mo.fact)), line: plain(momentText(mo)) };
}

// The results lead with the place and one sentence (DECISIONS 513): the medal the time is worth, the time, and the best
// thing the run did.

const FINISH_Z = 4500;

function ghost(name: string, time: number | null, distance = FINISH_Z + 60, kind: ResultsGhost['kind'] = 'pool'): ResultsGhost {
  return { name, kind, score: 1000, time, distance, passed: false };
}

function model(over: Partial<ResultsModel> = {}): ResultsModel {
  return {
    score: 12000,
    distance: FINISH_Z + 80,
    finish: { seconds: 150, medal: 0, splits: [], bestTime: 152.9, newBest: false },
    finishZ: FINISH_Z,
    best: 12000,
    newBest: false,
    giftsEarned: 30,
    wallet: 100,
    ghosts: [ghost('a', 140), ghost('b', 145), ghost('c', 148), ghost('d', 155), ghost('e', 160), ghost('f', null, 2000)],
    ghostsPassed: 0,
    missions: [],
    crashCause: '',
    bestCombo: 0,
    perfects: 0,
    maxAir: 0,
    mountain: 'Pinecrest',
    mood: '',
    canRevive: false,
    canDouble: false,
    doubled: false,
    canChallenge: false,
    unlocked: [],
    ...over,
  };
}

const withTime = (seconds: number, over: Partial<NonNullable<ResultsModel['finish']>> = {}): Partial<ResultsModel> => ({ finish: { seconds, medal: 0, splits: [], bestTime: 152.9, newBest: false, ...over } });

describe('the kind of ending', () => {
  it('first across the line is a win', () => {
    expect(resultsMoment(model(withTime(139)))).toMatchObject({ kind: 'win', figure: '1st', figureSaid: '1st of 7', line: '2:19.0, 1.0 s ahead of a' });
  });

  it('second or third of four or more is a podium', () => {
    expect(resultsMoment(model(withTime(142)))).toMatchObject({ kind: 'podium', figure: '2nd' });
    expect(resultsMoment(model(withTime(146)))).toMatchObject({ kind: 'podium', figure: '3rd' });
  });

  it('third of three is a finish: a podium needs somebody off it', () => {
    const m = model({ ...withTime(150), ghosts: [ghost('a', 140), ghost('b', 145)] });
    expect(resultsMoment(m)).toMatchObject({ kind: 'finish', figure: '3rd', figureSaid: '3rd of 3' });
  });

  it('any other finish leads with the place, and its sentence opens on the medal its time is worth', () => {
    expect(resultsMoment(model(withTime(150, { medal: 2 })))).toMatchObject({ kind: 'finish', figure: '4th', medal: 2, line: 'Silver in 2:30.0, 2.0 s behind c' });
  });

  it('a finish with nobody to race leads with its time, and never says it twice', () => {
    expect(resultsMoment(model({ ghosts: [] }))).toMatchObject({ kind: 'finish', figure: '2:30.0', time: null, line: 'Across the line' });
    expect(resultsMoment(model({ ...withTime(150, { medal: 1, newBest: true, bestTime: null }), ghosts: [] })).line).toBe('Bronze, your first finish here');
    expect(resultsMoment(model({ ...withTime(150, { newBest: true, bestTime: null }), ghosts: [] })).line).toBe('Your first finish here');
  });

  it("a short first run is worth its first stage's medal", () => {
    const m = model({ ...withTime(55), stageOnly: true, stages: { rows: [{ name: 'Stage 1', seconds: 55, medal: 1, best: null }] } as unknown as ResultsModel['stages'] });
    expect(resultsMoment(m).medal).toBe(1);
  });

  it('a wreck leads with how far it got, and says how it ended and how far from the line in one sentence', () => {
    const mo = resultsMoment(model({ finish: null, distance: 2140, crashCause: 'Hugged a tree' }));
    expect(mo).toMatchObject({ kind: 'wreck', figure: '2,140 m', time: null, line: 'Hugged a tree, 2,360 m from the line' });
  });

  it('a wreck is never a win, wherever it stood', () => {
    expect(resultsMoment(model({ finish: null, distance: 4400, ghosts: [ghost('f', null, 2000)] })).kind).toBe('wreck');
  });
});

describe('the sentence', () => {
  const rider = { key: 'bram', name: 'Bram Oakhollow', hat: 'antlers', emblem: 'leaf', accent: '#CFE8B8' };
  const fell: NonNullable<ResultsModel['twelve']> = { tone: 'fell', line: 'Bram Oakhollow falls. 3 of 12 beaten.', rider, says: 'Good on you.', beaten: 3, of: 12, gifts: 40 };

  it('a rider of The Twelve beaten comes before everything, named in their colour', () => {
    const mo = resultsMoment(model({ ...withTime(139, { newBest: true }), twelve: fell }));
    expect(mo.said).toBe('Bram Oakhollow beaten');
    expect(mo.fact).toMatchObject({ who: 'rider', name: 'Bram Oakhollow' });
  });

  it('a duel lost says who was ahead, and by how much', () => {
    const held = { ...fell, tone: 'held' as const, line: 'Bram Oakhollow held you off by 1.2 s.', gifts: 0 };
    const mo = resultsMoment(model({ ...withTime(149.2, { newBest: true }), ghosts: [ghost('Bram Oakhollow', 148), ghost('b', 155)], twelve: held }));
    expect(mo.said).toBe('1.2 s behind Bram Oakhollow');
    expect(mo.fact?.who).toBe('rider');
  });

  it('then a new best, with how much quicker, or the first finish here', () => {
    expect(resultsMoment(model(withTime(150, { newBest: true, medal: 1 }))).line).toBe('Bronze in 2:30.0, your best by 2.9 s');
    expect(resultsMoment(model(withTime(150, { newBest: true, bestTime: null }))).said).toBe('your first finish here');
    expect(resultsMoment(model({ ...withTime(150, { newBest: true, bestTime: null }), runs: 1 })).said).toBe('your first finish');
  });

  it('else the nearest rider, the gap and the name: the rider just ahead, or for a winner the one just behind', () => {
    expect(resultsMoment(model()).said).toBe('2.0 s behind c');
    expect(resultsMoment(model(withTime(139))).said).toBe('1.0 s ahead of a');
    const mo = resultsMoment(model({ ...withTime(150), ghosts: [ghost('Juniper', 149.6, FINISH_Z + 60, 'grudge')] }));
    expect(mo.said).toBe('0.4 s behind Juniper');
    expect(mo.fact?.who).toBe('grudge');
  });

  it("a Daily's own medal is the one its sentence says", () => {
    const mo = resultsMoment(model({ ...withTime(146, { medal: 3 }), raceLine: { text: 'Daily: Silver. Gold at 2:21.4.', tone: 'event' } }));
    expect(mo).toMatchObject({ kind: 'podium', figure: '3rd', medal: 2 });
    expect(mo.line).toMatch(/^Silver in 2:26\.0, /);
  });

  it('a Trial leads with its own figure, lit by its medal', () => {
    const mo = resultsMoment(model({ trial: { medal: 2, line: 'Trial: Silver. Gold at 19.', figure: '17', unit: 'perfects', word: 'Silver in the Trial', fact: '17 perfects, 2 short of gold' } }));
    expect(mo).toMatchObject({ kind: 'podium', figure: '17 perfects', medal: 2, line: 'Silver in the Trial' });
  });

  it('carries no em dash and no emoji in any of its words', () => {
    const all = [model(), model(withTime(139)), model(withTime(142)), model({ finish: null, distance: 900, crashCause: 'Found a rock' }), model({ ghosts: [] })].map(resultsMoment);
    for (const mo of all) expect(`${mo.figureSaid}${mo.line}`).not.toMatch(/[–—]|\p{Extended_Pictographic}/u);
  });
});
