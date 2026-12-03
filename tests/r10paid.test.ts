import { describe, expect, it } from 'vitest';
import type { MissionView, ResultsLadder, ResultsModel, ResultsSpine } from '../src/ui/contract';
import { reachAt } from '../src/game/reached';
import { rankBar } from '../src/game/spineview';
import { STAR_GIFTS } from '../src/game/mastery';
import { CALENDAR_GIFTS } from '../src/game/flame';
import { paidLines } from '../src/ui/paid';

// Round 10, wave B (the deck3 lane, DECISIONS 425): Details names every gift a run paid, a line each and in plain words,
// so Details and the Garage door add up. The ladder's prizes, its top included, are said as what they are for before
// the ladder is named (run 11). The run's own gifts are the paid section's sum row; paidLines says the rest and the
// total.

const N = ' ';

function model(over: Partial<ResultsModel> = {}): ResultsModel {
  return { score: 1, distance: 4540, finishZ: 4500, finish: { seconds: 151.4, medal: 0, splits: [], bestTime: null, newBest: true }, best: 0, newBest: true, giftsEarned: 57, wallet: 57, ghosts: [], ghostsPassed: 2, missions: [], crashCause: '', bestCombo: 0, perfects: 0, maxAir: 0, mountain: 'Frostfang Glacier', mood: '', canRevive: false, canDouble: false, doubled: false, canChallenge: false, unlocked: [], runs: 21, ...over };
}

function spine(over: Partial<ResultsSpine> = {}): ResultsSpine {
  return { ticks: [], before: rankBar(0), after: rankBar(0), opened: [], stickers: [], flame: { lit: false, streak: 1, calendarDay: 1, embered: false, emberEarned: false }, contracts: { met: [], bonus: false, form: null, today: [], formNext: null }, league: null, primary: { kind: 'again', text: 'Run Again', sub: '', aria: 'Run again' }, swap: null, ...over };
}

const mission = (reward: number, justCompleted = true): MissionView => ({ text: 'Ride 800 m in one run', progress: 1, target: 1, done: true, justCompleted, reward } as MissionView);
const ladder = (over: Partial<ResultsLadder> = {}): ResultsLadder => ({ rank: 3, of: 12, top: false, next: null, up: 0, medals: { stages: [0, 0, 0], run: 0 } as ResultsLadder['medals'], fresh: [], moment: null, topNow: false, gifts: 0, ...over });

describe('Details names every gift a run paid', () => {
  it('says nothing more for a run that paid only its own gifts', () => {
    expect(paidLines(model(), reachAt(21))).toEqual([]);
  });

  it('says a level prize, the missions, the place here, the stars, a race of The Twelve and the seventh day, then the total', () => {
    const m = model({
      spine: spine({ opened: [{ kind: 'gifts', name: `70${N}gifts`, page: 16, chapter: null }, { kind: 'hour', name: 'Gablefall at Evensong', page: 16, chapter: null }], flame: { lit: true, streak: 7, calendarDay: 7, embered: false, emberEarned: false } }),
      missions: [mission(80), mission(25, false)],
      ladder: ladder({ gifts: 40, fresh: [0], up: 2 }),
      mastery: { got: 7, of: 13, fresh: ['medal:1', 'gate:3'] },
      twelve: { tone: 'fell', line: '', rider: { key: 'bram', name: 'Bram Oakhollow', hat: '', emblem: '', accent: '' }, says: null, beaten: 3, of: 12, gifts: 100 },
    });
    const all = 57 + 70 + 80 + 40 + 2 * STAR_GIFTS + 100 + CALENDAR_GIFTS;
    expect(paidLines(m, reachAt(21))).toEqual([
      `+70${N}gifts from level 17`,
      `+80${N}gifts from a mission`,
      `+40${N}gifts for your times and place here`,
      `+${2 * STAR_GIFTS}${N}gifts for 2${N}new stars`,
      `+100${N}gifts for beating Bram Oakhollow`,
      `+${CALENDAR_GIFTS}${N}gifts for day 7${N}of riding`,
      `${all}${N}gifts this run in all`,
    ]);
  });

  it("says the ladder's top prize and the stars in plain words before they are named", () => {
    const m = model({ runs: 3, ladder: ladder({ gifts: 150, topNow: true, top: true, rank: 1 }), mastery: { got: 3, of: 13, fresh: ['clean'] } });
    expect(paidLines(m, reachAt(3))).toEqual([`+150${N}gifts for the fastest time here`, `+${STAR_GIFTS}${N}gifts for a goal on Frostfang Glacier`, `${57 + 150 + STAR_GIFTS}${N}gifts this run in all`]);
    // (Nothing says "ladder" or "star" before run 11 and 13.)
    for (const l of paidLines(m, reachAt(3))) expect(l).not.toMatch(/ladder|star/i);
  });

  // (Round 11, clear3: the medals are said as the times they are for, one or many: a medal is the ladder's, named at
  // run 11, and "for your medals here" on run 2 named a thing no screen had shown.)
  it('says new medals as the times they are for', () => {
    const m = model({ ladder: ladder({ gifts: 20, fresh: [3] }) });
    expect(paidLines(m, reachAt(1))[0]).toBe(`+20${N}gifts for your times here`);
    expect(paidLines(model({ ladder: ladder({ gifts: 35, fresh: [0, 3] }) }), reachAt(1))[0]).toBe(`+35${N}gifts for your times here`);
  });

  it('counts the missions done this run, not those done before', () => {
    const m = model({ missions: [mission(30), mission(50), mission(25, false)] });
    expect(paidLines(m, reachAt(21))).toEqual([`+80${N}gifts from 2${N}missions`, `137${N}gifts this run in all`]);
  });

  it("names a chapter's prize of gifts by its month", () => {
    const m = model({ spine: spine({ opened: [{ kind: 'gifts', name: `120${N}gifts`, page: 4, chapter: '2026-11' }] }) });
    expect(paidLines(m, reachAt(21))[0]).toBe(`+120${N}gifts from this month’s rewards`);
  });
});
