import { describe, expect, it } from 'vitest';
import type { MissionView, ResultsLadder, ResultsModel, ResultsSpine } from '../src/ui/contract';
import { rankBar } from '../src/game/spineview';
import { STAR_GIFTS } from '../src/game/mastery';
import { CALENDAR_GIFTS } from '../src/game/flame';
import { paidTotal } from '../src/ui/paid';

// Every gift a run paid, in one figure (DECISIONS 513): the results say it on the garage's button, and it is all of them.

const N = ' ';

function model(over: Partial<ResultsModel> = {}): ResultsModel {
  return { score: 1, distance: 4540, finishZ: 4500, finish: { seconds: 151.4, medal: 0, splits: [], bestTime: null, newBest: true }, best: 0, newBest: true, giftsEarned: 57, wallet: 57, ghosts: [], ghostsPassed: 2, missions: [], crashCause: '', bestCombo: 0, perfects: 0, maxAir: 0, mountain: 'Frostfang Glacier', mood: '', canRevive: false, canDouble: false, doubled: false, canChallenge: false, unlocked: [], runs: 21, ...over };
}

function spine(over: Partial<ResultsSpine> = {}): ResultsSpine {
  return { ticks: [], before: rankBar(0), after: rankBar(0), opened: [], stickers: [], flame: { lit: false, streak: 1, calendarDay: 1, embered: false, emberEarned: false }, contracts: { met: [], bonus: false, form: null, today: [], formNext: null }, league: null, primary: { kind: 'again', text: 'Ride Again', sub: '', aria: 'Ride again' }, ...over };
}

const mission = (reward: number, justCompleted = true): MissionView => ({ text: 'Ride 800 m in one run', progress: 1, target: 1, done: true, justCompleted, reward } as MissionView);
const ladder = (over: Partial<ResultsLadder> = {}): ResultsLadder => ({ rank: 3, of: 12, top: false, next: null, up: 0, medals: { stages: [0, 0, 0], run: 0 } as ResultsLadder['medals'], fresh: [], moment: null, topNow: false, gifts: 0, ...over });

describe('the gifts a run paid', () => {
  it('are the run\'s own, on a run that paid nothing more', () => {
    expect(paidTotal(model())).toBe(57);
  });

  it('add a step\'s prize of gifts, the missions, the place here, the stars, a race of The Twelve and the seventh day', () => {
    const m = model({
      spine: spine({ opened: [{ kind: 'gifts', name: `70${N}gifts`, page: 16, chapter: null }, { kind: 'hour', name: 'Gablefall at Evensong', page: 16, chapter: null }], flame: { lit: true, streak: 7, calendarDay: 7, embered: false, emberEarned: false } }),
      missions: [mission(80), mission(25, false)],
      ladder: ladder({ gifts: 40, fresh: [0], up: 2 }),
      mastery: { got: 7, of: 13, fresh: ['medal:1', 'gate:3'] },
      twelve: { tone: 'fell', line: '', rider: { key: 'bram', name: 'Bram Oakhollow', hat: '', emblem: '', accent: '' }, says: null, beaten: 3, of: 12, gifts: 100 },
    });
    expect(paidTotal(m)).toBe(57 + 70 + 80 + 40 + 2 * STAR_GIFTS + 100 + CALENDAR_GIFTS);
  });

  it('counts the missions done this run, not those done before', () => {
    const m = model({ missions: [mission(30), mission(50), mission(25, false)] });
    expect(paidTotal(m)).toBe(137);
  });

  it("count a month's prize of gifts, its thousands too", () => {
    expect(paidTotal(model({ spine: spine({ opened: [{ kind: 'gifts', name: `1,200${N}gifts`, page: 4, chapter: null }] }) }))).toBe(1257);
    const m = model({ spine: spine({ opened: [{ kind: 'gifts', name: `120${N}gifts`, page: 4, chapter: '2026-11' }] }) });
    expect(paidTotal(m)).toBe(177);
  });
});
