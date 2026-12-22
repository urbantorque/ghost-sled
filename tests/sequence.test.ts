import { describe, expect, it } from 'vitest';
import type { ResultsGhost, ResultsModel, RewardCard } from '../src/ui/contract';
import { rankBar } from '../src/game/spineview';
import { STORY_TIMING, SettleOnce, barSegments, fillPlan, nearLine, rivalOffers, storyButton, storyReward } from '../src/ui/sequence';

// The results in three beats (round 9, U2): how you did, the one reward that matters most turned over with Rider
// Rank's bar at its foot, and the one button with its reason, in about 2.5 s. These pin the story's arithmetic: what
// each beat says and when it lands.

const FINISH_Z = 4500;
const plain = (t: string | null): string | null => (t === null ? null : t.replace(/ /g, ' '));

function ghost(name: string, time: number | null, distance = FINISH_Z + 60, kind: ResultsGhost['kind'] = 'pool'): ResultsGhost {
  return { name, kind, score: 1000, time, distance, passed: false };
}

function model(over: Partial<ResultsModel> = {}): ResultsModel {
  return {
    score: 12000,
    distance: FINISH_Z + 40,
    finishZ: FINISH_Z,
    finish: { seconds: 171.4, medal: 0, splits: [], bestTime: null, newBest: false },
    best: 0,
    newBest: false,
    giftsEarned: 40,
    wallet: 400,
    ghosts: [],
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

describe('the nearest rider', () => {
  it('names the rider just ahead and the margin as the rows read', () => {
    const n = nearLine(model({ ghosts: [ghost('Rook', 166.8), ghost('Old Wren', 171.0), ghost('Mika', 175.2)] }));
    expect(n).toMatchObject({ side: 'behind', name: 'Old Wren' });
    expect(plain(n!.gap)).toBe('0.4 s');
  });

  it('a winner is told how far clear of the next', () => {
    const n = nearLine(model({ ghosts: [ghost('Mika', 173.2), ghost('Rook', 180)] }));
    expect(n).toMatchObject({ side: 'clear', name: 'Mika' });
    expect(plain(n!.gap)).toBe('1.8 s');
  });

  it('a rider who stopped short of a finisher above is told how far short of the line', () => {
    const n = nearLine(model({ finish: null, distance: 3212, ghosts: [ghost('Rook', 166.8)] }));
    expect(n?.side).toBe('short');
    expect(plain(n!.gap)).toBe('1,288 m');
  });

  it('between riders who did not finish, metres', () => {
    const n = nearLine(model({ finish: null, distance: 2140, ghosts: [ghost('Juniper', null, 2310, 'grudge'), ghost('Mika', null, 1980)] }));
    expect(n).toMatchObject({ side: 'behind', name: 'Juniper', kind: 'grudge' });
    expect(plain(n!.gap)).toBe('170 m');
  });

  it('says nothing with nobody to race', () => {
    expect(nearLine(model())).toBeNull();
  });
});

describe('the rank bar', () => {
  it('fills within a page and stops short of the next', () => {
    const segs = barSegments(rankBar(2100), rankBar(2610));
    expect(segs).toHaveLength(1);
    expect(segs[0].page).toBe(rankBar(2100).page);
    expect(segs[0].to).toBeLessThan(1);
    expect(segs[0].to).toBeGreaterThan(segs[0].from);
  });

  it('a page turned fills to the top, then on from empty on the next page', () => {
    const before = rankBar(1900);
    const after = rankBar(2400);
    expect(after.page).toBe(before.page + 1);
    const segs = barSegments(before, after);
    expect(segs.map((s) => s.page)).toEqual([before.page, after.page]);
    expect(segs[0].to).toBe(1);
    expect(segs[1].from).toBe(0);
  });

  it('shows at most two whole pages between, however many a returning save opens', () => {
    const segs = barSegments(rankBar(0), rankBar(12000));
    expect(segs.length).toBeLessThanOrEqual(4);
    expect(segs[segs.length - 1].page).toBe(rankBar(12000).page);
  });

  it('nothing moved, nothing fills', () => {
    expect(barSegments(rankBar(500), rankBar(500))).toEqual([]);
  });
});

describe('the timeline', () => {
  it('lands in about 2.5 s, every beat in order, the fill between the card and the button', () => {
    const T = STORY_TIMING;
    expect(T.FIGURE_MS).toBeLessThan(T.WORD_MS);
    expect(T.WORD_MS).toBeLessThan(T.FACT_MS);
    expect(T.FACT_MS).toBeLessThan(T.CARD_MS);
    expect(T.CARD_MS).toBeLessThan(T.FILL_AT);
    expect(T.FILL_AT + T.FILL_MS).toBeLessThan(T.BUTTON_MS);
    expect(T.BUTTON_MS).toBeLessThan(T.FOOT_MS);
    expect(T.END_MS).toBeGreaterThan(T.FOOT_MS);
    expect(T.END_MS).toBeLessThanOrEqual(2600);
  });

  it('shares the fill between its stretches by their length, inside the one stretch of time', () => {
    const plan = fillPlan(barSegments(rankBar(1900), rankBar(2400)));
    expect(plan[0].at).toBe(STORY_TIMING.FILL_AT);
    expect(plan[1].at).toBe(plan[0].at + plan[0].ms);
    const end = plan[plan.length - 1].at + plan[plan.length - 1].ms;
    expect(end).toBeLessThanOrEqual(STORY_TIMING.FILL_AT + STORY_TIMING.FILL_MS + 120);
  });

  // (Round 12: the "button" beat, the results' settle signal. The bot jobs do not read it: they run from the results'
  // first frame, ghosts.ts jobsWait, tests/botjobs.test.ts.)
  it('sends the settle signal once a results, however often the story lands, and every other beat each time', () => {
    const gate = new SettleOnce();
    expect(gate.pass('card')).toBe(true);
    expect(gate.pass('button')).toBe(true);
    // (Drawn again in place, the ad's double; or back from the reel: the story lands again.)
    expect(gate.pass('button')).toBe(false);
    expect(gate.pass('fill')).toBe(true);
    expect(gate.pass('card')).toBe(true);
    gate.reset();
    expect(gate.pass('button')).toBe(true);
  });
});

describe('the one reward', () => {
  const page = (n: number, kind: RewardCard['kind'], name: string): RewardCard => ({ kind, name, page: n, chapter: null });

  it('a mountain first', () => {
    const r = storyReward(model({ unlockedMountains: [{ id: 'ember', name: 'Ember Peak', biome: 'volcanic', tagline: '' }], spine: { ...spineStub(), opened: [page(4, 'charm', 'Charm: Ember Step')] } }));
    expect(r).toMatchObject({ kind: 'mountain', mountain: { id: 'ember' } });
  });

  it('else the page prize that changes play most, named in words by the rank the bar reached', () => {
    const r = storyReward(model({ spine: { ...spineStub(5), opened: [page(4, 'charm', 'Power-up: Ghost Grapple'), page(5, 'sled', 'A new sled')] } }));
    // (Round 10: Rider Rank reads as the level, shown from 1: page 5 is level 6.)
    expect(r).toMatchObject({ kind: 'prize', name: 'A new sled', kicker: 'Level 6' });
    const c = storyReward(model({ spine: { ...spineStub(5), opened: [page(4, 'charm', 'Power-up: Ghost Grapple')] } }));
    expect(c).toMatchObject({ name: 'The Ghost Grapple power-up' });
  });

  it('a system met for the first time says what it is, in one line', () => {
    const r = storyReward(model({ spine: { ...spineStub(2), opened: [page(2, 'feature', 'Daily contracts')] } }));
    expect(r).toMatchObject({ name: 'Daily contracts', line: 'Three goals each day' });
  });

  it('a run that opened nothing turns over the bar alone', () => {
    expect(storyReward(model({ spine: spineStub() }))).toBeNull();
  });

  // (The merge of the garage: a mountain's set piece is no page's, so it says where it came from, as the garage lane's
  // RewardCard.from has it, never "Reached Rider Rank".)
  it('a set piece says the mountain whose board gave it', () => {
    const r = storyReward(model({ spine: { ...spineStub(3), opened: [{ kind: 'garage', name: 'Pine Chevron', page: 0, chapter: null, from: "Pinecrest's set" }] } }));
    expect(r).toMatchObject({ kind: 'prize', name: 'Pine Chevron', kicker: 'Pinecrest’s set' });
  });

  it('a sled made affordable is turned over at the garage’s price, not the sim’s older one', () => {
    // The Lodge Toboggan: 300 in the garage, 260 in sim/sleds.ts. A wallet of 290 before this run's 40 cannot buy it.
    const u = { kind: 'sled' as const, name: 'Lodge Toboggan', gifts: 0, price: 300, piece: 'sled:2' };
    expect(storyReward(model({ nextUnlock: u, wallet: 330, giftsEarned: 40 }))).toEqual({ kind: 'sled', name: 'Lodge Toboggan' });
    // A wallet that could already buy it before this run: not this run's news.
    expect(storyReward(model({ nextUnlock: u, wallet: 380, giftsEarned: 40 }))).toBeNull();
  });
});

describe('the one button', () => {
  it('is always the run: a mission is its reason, never "Finish the mission"', () => {
    const b = storyButton(model({ runAgainLabel: { text: 'Run Again', aria: 'Run again' }, spine: { ...spineStub(), primary: { kind: 'mission', text: 'Run Again', sub: 'Mission: ride 800 m in one run. 12 m short', aria: 'Run again' } } }));
    expect(b.label).toBe('Run Again');
    expect(plain(b.why)).toBe('Mission: ride 800 m in one run. 12 m short');
  });

  it('a mountain this run opened is the button when the choice was a plain run again', () => {
    const b = storyButton(model({ unlockedMountains: [{ id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier', tagline: 'Blue hour, aurora, dawn' }], runAgainLabel: { text: 'Run Again', aria: 'Run again' }, spine: spineStub() }));
    // (The card above it names the mountain; the button rides it by its short name, and a reader hears the whole name.
    // Round 10: "Ride It" read as riding the card.)
    expect(b.label).toBe('Ride Frostfang');
    expect(b.aria).toMatch(/Frostfang Glacier/);
    // (Round 10: the mountain just opened is the button whatever else the spine would ride, while the label is the
    // spine's own; a friend's challenge keeps its own.)
    const duel = storyButton(model({ unlockedMountains: [{ id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier', tagline: '' }], runAgainLabel: { text: 'Next Duel: Old Wren', aria: 'Duel Old Wren' }, spine: { ...spineStub(), primary: { kind: 'duel', text: 'Next Duel: Old Wren', sub: 'On Pinecrest, head to head', aria: 'Duel Old Wren' } } }));
    expect(duel.label).toBe('Ride Frostfang');
    const friend = storyButton(model({ unlockedMountains: [{ id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier', tagline: '' }], runAgainLabel: { text: 'Accept', aria: 'Accept the challenge' }, spine: spineStub() }));
    expect(friend.label).toBe('Accept');
  });

  it("a rematch's reason is the rival's own time to beat", () => {
    const b = storyButton(model({ ghosts: [ghost('Pip Thistle', 166.1)], runAgainLabel: { text: 'Rematch Pip Thistle', aria: 'Rematch Pip Thistle, 5.3 s behind, run again' }, spine: { ...spineStub(), primary: { kind: 'rematch', text: 'Rematch Pip Thistle', sub: '5.3 s behind', aria: 'Rematch Pip Thistle, 5.3 s behind, run again' } } }));
    expect(b.why).toBe('2:46.1 to beat');
    // (Beat one names the rider just ahead, so the button does not say the name again.)
    expect(b.label).toBe('Rematch');
    expect(b.aria).toMatch(/Pip Thistle/);
    // (The name says what the button shows: r1's recheck LOOK heard "5.3 s behind" under "2:46.1 to beat".)
    expect(b.aria).toBe('Rematch Pip Thistle, 2:46.1 to beat, run again');
  });

  // (r1, the recheck's n15: the time the rider rides next, its own run, never where this race took a rider reading you;
  // and none your best has beaten.)
  it("a rematch's reason is the time the rival rides next, and no time your best has beaten", () => {
    const rematch = (g: ResultsGhost, best: number | null) =>
      storyButton(model({ finish: { seconds: 171.4, medal: 0, splits: [], bestTime: best, newBest: false }, ghosts: [g], runAgainLabel: { text: 'Rematch Pip Thistle', aria: 'Rematch Pip Thistle' }, spine: { ...spineStub(), primary: { kind: 'rematch', text: 'Rematch Pip Thistle', sub: '5.3 s behind', aria: 'Rematch Pip Thistle' } } }));
    expect(rematch({ ...ghost('Pip Thistle', 166.1), real: 168.4 }, null).why).toBe('2:48.4 to beat');
    expect(rematch({ ...ghost('Pip Thistle', 166.1), real: 168.4 }, 165).why).not.toMatch(/to beat/);
    expect(rematch(ghost('Pip Thistle', 166.1), 170).why).toBe('2:46.1 to beat');
  });

  // (r1, the recheck's n10, n15: Details offers "Make Rival" on what the game's own check reads.)
  it('Details offers a rider ahead of this run and of your best on the time they ride next, never your best or a friend', () => {
    const fin = { seconds: 171.4, medal: 0, splits: [], bestTime: 169, newBest: false };
    const ghosts = [ghost('Ina Corrie', 160), { ...ghost('Kaito Mori', 165), real: 170 }, ghost('Tam Skerry', 168.5, FINISH_Z + 60, 'grudge'), ghost('Your best', 169, FINISH_Z + 60, 'you'), ghost('Bo', 150, FINISH_Z + 60, 'friend'), ghost('Juno Vale', 175)];
    expect(rivalOffers(model({ finish: fin, ghosts, rivalCall: { called: null, open: true } }))).toEqual(['Ina Corrie', 'Tam Skerry']);
    // (None where no new call can ride next, and none with no call at all.)
    expect(rivalOffers(model({ finish: fin, ghosts, rivalCall: { called: null, open: false } }))).toEqual([]);
    expect(rivalOffers(model({ finish: fin, ghosts }))).toEqual([]);
    // (A run that beat your best: the rider must be ahead of this run.)
    expect(rivalOffers(model({ finish: { ...fin, seconds: 162, newBest: true }, ghosts: ghosts.filter((g) => g.kind !== 'you'), rivalCall: { called: null, open: true } }))).toEqual(['Ina Corrie']);
  });

  it("a Daily's reason is the next medal's mark and how far off it was", () => {
    const b = storyButton(model({ finish: { seconds: 150.2, medal: 1, splits: [], bestTime: null, newBest: false }, raceLine: { text: 'Daily: Bronze. Silver at 2:27.6.', tone: 'event' }, runAgainLabel: { text: 'Run Again', aria: 'Run again' }, spine: spineStub() }));
    expect(plain(b.why)).toBe('Silver at 2:27.6, 2.6 s faster');
  });
});

function spineStub(after = 0): NonNullable<ResultsModel['spine']> {
  return {
    ticks: [],
    before: rankBar(0),
    after: { ...rankBar(0), page: after },
    opened: [],
    stickers: [],
    flame: { lit: false, streak: 0, calendarDay: 0, embered: false, emberEarned: false },
    contracts: { met: [], bonus: false, form: null, today: [], formNext: null },
    league: null,
    primary: { kind: 'again', text: 'Run Again', sub: null, aria: 'Run Again' },
    swap: null,
  };
}
