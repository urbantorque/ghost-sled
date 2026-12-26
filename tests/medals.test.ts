import { describe, expect, it } from 'vitest';
import { PAGES, pageAt, xpToPage } from '../src/game/almanac';
import { DUEL_MEDAL, heldOn, medalWorth, medalsAt, medalsToNext, medalsToStep, stepCost, trackAt, worthOn } from '../src/game/medals';
import { MOUNTAINS } from '../src/sim/mountains';
import type { RunSummary } from '../src/game/missions';
import { type SpineRun, settleSpine } from '../src/game/rank';
import { type SaveData, defaultSave } from '../src/game/save';
import { FINISH_Z } from '../src/game/standing';

// DECISIONS 512: the one ladder. Every medal counts toward the next thing you open. A finish alone is none (DECISIONS 517:
// no prizes for losing); the bronzes a save won by finishing before that are kept, as medals held.

const save = (over: Partial<SaveData> = {}): SaveData => ({ ...defaultSave('tester'), ...over });
const best = (time?: number) => ({ score: 1, distance: 4560, record: '', ...(time ? { time } : {}) });

describe('what a medal is worth', () => {
  it('nothing with nothing ridden, and nothing for a finish alone', () => {
    expect(medalWorth(save())).toBe(0);
    expect(heldOn(save({ best: { pinecrest: best(140) } }), 'pinecrest')).toEqual({ stages: [0, 0, 0], run: 0 });
    // (A run that never reached the line is none.)
    expect(worthOn(save({ best: { pinecrest: best() } }), 'pinecrest')).toBe(0);
  });

  it('bronze 1, silver 2, gold 3, on three stages and the run: 12 a mountain at the most', () => {
    const climb = { v: 10, stages: [1, 2, 3], medal: 2 } as unknown as NonNullable<SaveData['climb']>[string];
    expect(worthOn(save({ climb: { pinecrest: climb }, best: { pinecrest: best(140) } }), 'pinecrest')).toBe(8);
    const all = Object.fromEntries(MOUNTAINS.map((m) => [m.id, { v: 10, stages: [3, 3, 3], medal: 3 }])) as unknown as SaveData['climb'];
    expect(medalWorth(save({ climb: all }))).toBe(12 * MOUNTAINS.length);
  });

  it('a rider of The Twelve is a gold, and so is the last race', () => {
    const twelve = { beaten: ['oldwren', 'bram'], crowned: true } as unknown as SaveData['twelve'];
    expect(medalWorth(save({ twelve }))).toBe(3 * DUEL_MEDAL);
  });
});

describe('the track they open', () => {
  it('the first two steps cost one medal each, so a first finish opens something', () => {
    expect([1, 2, 3, 30, 31].map(stepCost)).toEqual([1, 1, 2, 2, 4]);
    expect(pageAt(trackAt(1)).page).toBe(1);
    expect(pageAt(trackAt(2)).page).toBe(2);
    expect(pageAt(trackAt(3)).page).toBe(2);
    expect(pageAt(trackAt(4)).page).toBe(3);
  });

  it('reads back to the same count, at every count there is', () => {
    const end = medalsToStep(PAGES);
    let was = -1;
    for (let n = 0; n <= end; n++) {
      const at = trackAt(n);
      expect(medalsAt(at), `${n}`).toBe(n);
      expect(at, `${n}`).toBeGreaterThan(was);
      was = at;
    }
    expect(trackAt(end + 50)).toBe(xpToPage(PAGES));
  });

  it('says how many are left, counting down to the step and never nought before it', () => {
    for (let n = 0; n < medalsToStep(PAGES); n++) {
      const left = medalsToNext(trackAt(n));
      expect(left, `${n}`).toBeGreaterThan(0);
      expect(pageAt(trackAt(n + left)).page, `${n}`).toBe(pageAt(trackAt(n)).page + 1);
      if (left > 1) expect(medalsToNext(trackAt(n + 1)), `${n}`).toBe(left - 1);
    }
    expect(medalsToNext(trackAt(medalsToStep(PAGES)))).toBe(0);
  });
});

const DAY = '2026-12-03';

function sum(p: Partial<RunSummary> = {}): RunSummary {
  return { mountain: 'pinecrest', biome: 'alpine', score: 9000, distance: FINISH_Z, gifts: 30, lights: 30, dashes: 3, phased: 0, skyGates: 0, wards: 0, perfects: 3, maxAirtime: 1.4, maxHalfTurns: 2, flips: 0, driftSeconds: 4, draftSeconds: 3, nearMisses: 4, bestCombo: 2000, maxSpeed: 34, smashes: 0, gates: 0, yetiHop: false, outranAvalanche: false, ghostsPassed: 4, grudgeBeaten: false, chaos: false, seconds: 130, finished: true, finishSeconds: 130, tumbles: 0, wallRides: 0, grinds: 0, ...p };
}

function spine(p: Partial<SpineRun> = {}): SpineRun {
  return { key: 'pinecrest', mi: 0, mountainId: 'pinecrest', mirror: false, day: DAY, week: '2026-W49', sum: sum(), time: 130, stageSeconds: [42, 44, 44], beaten: 3, passed: 4, tricks: [], moments: [], showdownsWon: 0, charms: [], synergies: [], legend: 0, mood: 0, missions: [], rungs: 0, stageMedals: [], runMedal: 0, dayMedal: 0, stars: 0, duelWon: null, crowned: false, newBestTime: false, lostTo: null, board: null, open: ['pinecrest'], dailyReady: false, ...p };
}

describe('a run settled on the ladder', () => {
  const medals = (worth: number, rise: number, day = 0) => ({ medals: { worth, rise, day } });

  it('pays its medals and nothing else: a run that wins none moves nothing', () => {
    const d = save({ runs: 1 });
    expect(settleSpine(d, spine({ ...medals(1, 1), missions: [1, 1, 1], stars: 6, beaten: 8 })).pageAfter).toBe(1);
    const at = d.rank!.xp;
    const o = settleSpine(d, spine({ ...medals(1, 0), missions: [1, 1, 1], stars: 6, beaten: 8 }));
    expect(d.rank!.xp).toBe(at);
    expect(o.ticks).toEqual([]);
  });

  it('starts an old save on the step it stood on, and its next medal moves it', () => {
    // (Page 9 by the old levels, holding medals worth 7 as it starts the run, and one more won in it.)
    const d = save({ runs: 60, rank: { xp: xpToPage(9), claimed: 9 } as SaveData['rank'] });
    settleSpine(d, spine(medals(8, 1)));
    expect(medalsAt(d.rank!.xp)).toBe(medalsToStep(9) + 1);
    settleSpine(d, spine(medals(9, 1)));
    expect(medalsAt(d.rank!.xp)).toBe(medalsToStep(9) + 2);
    expect(pageAt(d.rank!.xp).page).toBe(10);
  });

  it('counts today\u2019s race as it comes, on top of the medals held for good', () => {
    const d = save({ runs: 3 });
    settleSpine(d, spine(medals(4, 4)));
    settleSpine(d, spine({ ...medals(4, 0, 2), key: 'daily:' + DAY, mi: -1 }));
    expect(medalsAt(d.rank!.xp)).toBe(6);
    settleSpine(d, spine(medals(5, 1)));
    expect(medalsAt(d.rank!.xp)).toBe(7);
  });

  it('a revived run settled again counts its medals once', () => {
    const d = save({ runs: 3 });
    settleSpine(d, spine(medals(4, 4)));
    const first = settleSpine(d, spine({ ...medals(4, 0, 1), key: 'daily:' + DAY, mi: -1 }));
    settleSpine(d, spine({ ...medals(4, 0, 3), key: 'daily:' + DAY, mi: -1 }), first.settlement);
    expect(medalsAt(d.rank!.xp)).toBe(7);
  });

  it('opens one thing a run, however many steps its medals turned', () => {
    const d = save({ runs: 1 });
    const o = settleSpine(d, spine(medals(8, 8)));
    expect(o.pageAfter).toBeGreaterThan(2);
    expect(d.rank!.claimed).toBe(1);
  });
});
