import { describe, expect, it } from 'vitest';
import type { MountainCard, ResultsModel, TitleModel, TitleTwelve, TwelveRung } from '../src/ui/contract';
import { bareFigures } from '../scripts/playtest/r9-screenbars';
import { type NextGoal, primaryButton } from '../src/game/goals';
import { rankBar } from '../src/game/spineview';
import { factText, momentText, prizeTitle, resultsMoment, storyButton, storyReward } from '../src/ui/sequence';
import { paidTotal } from '../src/ui/paid';
import { pickerOrder, shortName, titleAim, titleHead, titleRide } from '../src/ui/title';

// Round 9 (the ui lane): the words the new title and results say, held to section 2's copy bars without a browser.
// Ride's reason is the run's purpose, never a duel the run is not and never the rider's time (DECISIONS 391); the
// quiet line is one goal in words; the results' beats and button carry no "+1", no "Page N", no "done before" and no
// figure without its word.

const plain = (t: string): string => t.replace(/\u00a0/g, ' ');
const bare = (t: string): number => bareFigures([{ t: plain(t), box: 0 }]).length;

function card(id: string, name: string, over: Partial<MountainCard> = {}): MountainCard {
  return { id, name, tagline: 'Its own feeling', biome: 'alpine', locked: false, unlockText: '', best: 0, ...over };
}

function rung(name: string, state: TwelveRung['state']): TwelveRung {
  return { key: name, name, hat: 'crown', emblem: 'leaf', accent: '#FFFFFF', bio: 'A bio.', mountain: 'Ember Peak', time: '2:07.0', state };
}

function twelve(rides: boolean, here = true): TitleTwelve {
  return { beaten: 10, of: 12, tally: '10 of 12 beaten', next: { ...rung('Suki Ember', 'next'), mountainId: 'ember', here }, final: null, waiting: null, hook: null, crowned: false, rungs: [], rides };
}

function title(over: Partial<TitleModel> = {}): TitleModel {
  return {
    mountains: [card('pinecrest', 'Pinecrest', { bestTime: 124 }), card('frostfang', 'Frostfang Glacier'), card('ember', 'Ember Peak'), card('sakura', 'Sakura Ridge', { locked: true, unlockText: 'Beat Old Wren on Old Run to unlock' }), card('lanternfall', 'Lanternfall', { locked: true, unlockText: 'Win 12 more medals or beat 6 more of The Twelve to unlock' })],
    selected: 'pinecrest',
    daily: { key: '2026-11-23', best: 0, ready: true },
    best: 0,
    wallet: 90,
    sledName: 'Pine Flyer',
    challenge: null,
    missions: [],
    inputMode: 'keyboard',
    firstVisit: false,
    ...over,
  };
}

describe("Ride's reason", () => {
  it('names the duel when the next run is one, as the duel and never with the rider time', () => {
    // (DECISIONS 517: what beating them opens is the reason, when the goal says it; The Twelve are never a "duel".)
    const w = titleRide(title({ selected: 'ember', twelve: twelve(true) }));
    expect(w).toMatchObject({ verb: 'Ride', why: 'Beat Suki', who: 'Suki Ember' });
    expect(titleRide(title({ selected: 'ember', twelve: twelve(true), goal: { kind: 'duel', key: 'ember', name: 'Suki Ember', id: 'oldrun', text: 'Old Run' } })).why).toBe('Beat Suki to open Old Run');
    expect(w.why).not.toMatch(/\d:\d\d/);
  });

  it('never promises a duel the run is not (a save before its third run)', () => {
    expect(titleRide(title({ selected: 'ember', twelve: twelve(false) })).verb).toBe('Ride');
  });

  it("names the rung above you, and never the picked chip's name a second time", () => {
    // (Round 12, R1: from the run's goal, goals.ts runGoal, which the press promises to the field; a goal of none, a
    // model from before round 12, keeps the mountain's line.)
    expect(plain(titleRide(title({ goal: { kind: 'rider', why: 'rung', key: 'pinecrest', name: 'valo_rides', time: 126.3, short: '0.1 s' } })).why)).toBe('Beat valo_rides’s best time here: 0.1 s faster than yours'); // (Round 10, wave B: a time on this mountain to beat, whose is faster said. Round 12, q2: a best time, not the race's; no system named before its time.)
    const w = titleRide(title());
    expect(w.why).not.toMatch(/Pinecrest/);
    // (Round 10, W2: each mountain's reason is the deck's plain line for it, its tagline only for one the deck lacks.)
    expect(w.why).toBe('Pine woods and big jumps');
    expect(titleRide(title({ mountains: [card('pinecrest', 'Pinecrest'), card('elsewhere', 'Elsewhere')], selected: 'elsewhere' })).why).toBe('Its own feeling');
  });

  it('says the Daily and the Cup when they are chosen', () => {
    // (DECISIONS 520: Today's Race says its next try and what that try is for.)
    const today = { day: '2026-11-23', hill: 'ember', sled: 3, tries: [128], left: 2, best: 128, squares: null, friend: { name: 'Mara', time: 126.4 }, half: 125, beat: 4, of: 12, before: null, hours: 9 };
    expect(plain(titleRide(title({ selected: 'daily', today })).why)).toBe('1.6 s to beat Mara');
    expect(titleHead(title({ selected: 'daily', today })).name).toBe('Ember');
    expect(titleRide(title({ selected: 'cup', cup: { key: 'w', week: 48, ready: true, mood: 'Powder Day', event: null, best: 0, medal: 0 } })).why).toBe('This week\u2019s Cup');
  });
});

describe('the picker of eight', () => {
  // Phase B appends Gablefall, the Old Run and Gullhaven to MOUNTAINS (indices 5 to 7): the picker keys on the unlock
  // path, the finale last, not on the index.
  const eight: MountainCard[] = [
    card('pinecrest', 'Pinecrest', { unlockGhosts: 0 }),
    card('frostfang', 'Frostfang Glacier', { unlockGhosts: 4 }),
    card('ember', 'Ember Peak', { unlockGhosts: 12 }),
    card('sakura', 'Sakura Ridge', { unlockGhosts: 24, locked: true, unlockText: 'Beat Old Wren on Old Run to unlock' }),
    card('lanternfall', 'Lanternfall', { unlockGhosts: 48, finale: true, biome: 'lantern', locked: true, unlockText: 'Win 12 more medals or beat 9 more of The Twelve to unlock' }),
    card('gablefall', 'Gablefall', { unlockGhosts: 8 }),
    card('oldrun', 'The Old Run', { unlockGhosts: 18 }),
    card('gullhaven', 'Gullhaven', { unlockGhosts: 32, locked: true, unlockText: 'Beat Nessa on Sakura to unlock' }),
  ];

  it('orders the chips on the unlock path, the finale last, whatever their index', () => {
    expect(pickerOrder(eight).map((c) => c.id)).toEqual(['pinecrest', 'frostfang', 'gablefall', 'ember', 'oldrun', 'sakura', 'gullhaven', 'lanternfall']);
    // (The five today, which carry no order yet in an old model, keep theirs.)
    expect(pickerOrder(title().mountains.map((c) => ({ ...c, unlockGhosts: undefined }))).map((c) => c.id)).toEqual(['pinecrest', 'frostfang', 'ember', 'sakura', 'lanternfall']);
  });

  it('gives every mountain a short name a player says', () => {
    expect(eight.map(shortName)).toEqual(['Pinecrest', 'Frostfang', 'Ember', 'Sakura', 'Lanternfall', 'Gablefall', 'Old Run', 'Gullhaven']);
  });

});

describe('a locked mountain, pressed', () => {
  it('says what opens it, in medals or riders, one or many', () => {
    const m = title();
    expect(titleAim(m, m.mountains[3])).toBe('Beat Old Wren on Old Run to open Sakura Ridge');
    expect(plain(titleAim(m, m.mountains[4]))).toBe('Lanternfall: 12 more medals, or 6 more of The Twelve');
    const lf = (unlockText: string) => plain(titleAim(m, card('lanternfall', 'Lanternfall', { locked: true, unlockText })));
    expect(lf('Win 1 more medal or beat 1 more of The Twelve to unlock')).toBe('Lanternfall: 1 more medal, or 1 more of The Twelve');
    expect(titleAim(m, card('oldrun', 'The Old Run', { locked: true, unlockText: 'Beat Suki on Ember to unlock' }))).toBe('Beat Suki on Ember to open The Old Run');
  });
});

describe("the results' words", () => {
  const FINISH_Z = 4500;
  const base = (over: Partial<ResultsModel> = {}): ResultsModel => ({
    score: 12000,
    distance: FINISH_Z + 40,
    finishZ: FINISH_Z,
    finish: { seconds: 150, medal: 1, splits: [], bestTime: 152, newBest: true },
    best: 0,
    newBest: false,
    giftsEarned: 40,
    wallet: 400,
    ghosts: [{ name: 'Mika', kind: 'pool', score: 1, time: 149, distance: FINISH_Z + 60, passed: false }],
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
    runAgainLabel: { text: 'Ride Again', aria: 'Ride Again' },
    ...over,
  });
  const spine = (primary: NonNullable<ResultsModel['spine']>['primary'], opened: NonNullable<ResultsModel['spine']>['opened'] = []): NonNullable<ResultsModel['spine']> => ({
    ticks: [{ source: 'finish', label: 'Finished', xp: 110 }],
    before: rankBar(900),
    after: rankBar(1400),
    opened,
    stickers: [],
    flame: { lit: true, streak: 2, calendarDay: 2, embered: false, emberEarned: false },
    contracts: { met: [], bonus: false, form: null, today: [], formNext: null },
    league: null,
    primary,
  });
  const cases: ResultsModel[] = [
    base({ spine: spine({ kind: 'again', text: 'Ride Again', sub: 'Silver is 3.4 s away', aria: 'Ride Again' }, [{ kind: 'hour', name: 'Pinecrest at night', mountain: 'pinecrest', page: 5, chapter: null }, { kind: 'flourish', name: 'A flourish for Spinning Top', page: 5, chapter: null }]) }),
    base({ spine: spine({ kind: 'again', text: 'Ride Again', sub: 'Gold in stage 2 is 0.4 s away', aria: 'Ride again' }) }),
    base({ runAgainLabel: { text: 'Next Duel: Old Wren', aria: 'Duel' }, spine: spine({ kind: 'duel', text: 'Next Duel: Old Wren', sub: 'On Pinecrest, head to head', aria: 'Duel' }, [{ kind: 'charm', name: 'Power-up: Ghost Grapple', page: 2, chapter: null }]) }),
    base({ finish: null, distance: 2140, crashCause: 'Hugged a tree', spine: spine({ kind: 'again', text: 'Ride Again', sub: null, aria: 'Ride Again' }) }),
    base({ raceLine: { text: 'Daily: Bronze. Silver at 2:27.6.', tone: 'event' }, spine: spine({ kind: 'again', text: 'Ride Again', sub: null, aria: 'Ride Again' }) }),
  ];

  it('say every figure with its word, and never "+1", "Page N" or "done before"', () => {
    for (const m of cases) {
      const mo = resultsMoment(m);
      const r = storyReward(m);
      const b = storyButton(m);
      const said = [momentText(mo), r?.kind === 'prize' ? `${r.name} ${r.line ?? ''}` : '', b.label, b.why ?? ''];
      for (const t of said) {
        expect(bare(t), t).toBe(0);
        expect(t).not.toMatch(/\+1\b|\bPage \d|done before/);
      }
    }
  });

  it('say that a sky or a mirror has come, not only its name', () => {
    const r = { page: 3, chapter: null };
    expect(prizeTitle({ ...r, kind: 'hour', name: 'x', mountain: 'gablefall' }, 'Gablefall at day’s end')).toEqual(['New Sky for Gablefall', false]);
    expect(prizeTitle({ ...r, kind: 'mirror', name: 'x', mountain: 'pinecrest' }, 'Mirror Pinecrest')).toEqual(['Mirror Pinecrest is Open', false]);
  });

  it('name every prize of a page in words', () => {
    expect(storyReward(cases[0])).toMatchObject({ name: 'Pinecrest at night' });
    expect(storyReward(cases[2])).toMatchObject({ name: 'The Ghost Grapple power-up' });
  });

  it('say the gifts as one figure: a prize of gifts joins the run’s own and is not turned over', () => {
    // (A chapter's "70 gifts" on a card over the bar's "+54 gifts" read as two hauls that disagree.)
    const chapter = base({ giftsEarned: 54, spine: spine({ kind: 'again', text: 'Ride Again', sub: null, aria: 'Ride Again' }, [{ kind: 'gifts', name: '70 gifts', page: 3, chapter: '2026-11' }]) });
    expect(storyReward(chapter)).toBeNull();
    expect(paidTotal(chapter)).toBe(124);
    const both = base({ giftsEarned: 40, spine: spine({ kind: 'again', text: 'Ride Again', sub: null, aria: 'Ride Again' }, [{ kind: 'gifts', name: '1,200 gifts', page: 30, chapter: null }, { kind: 'mirror', name: 'Mirror Pinecrest', mountain: 'pinecrest', page: 30, chapter: null }]) });
    expect(storyReward(both)).toMatchObject({ name: 'Pinecrest, mirrored' });
    expect(paidTotal(both)).toBe(1240);
  });

});

describe('the results of a Long Night', () => {
  const night = (line: string): ResultsModel =>
    ({ score: 1, distance: 4540, finishZ: 4500, finish: { seconds: 150, medal: 0, splits: [], bestTime: null, newBest: true }, best: 0, newBest: false, giftsEarned: 40, wallet: 400, ghosts: [{ name: 'Mika', kind: 'pool', score: 1, time: 155, distance: 4400, passed: true }], ghostsPassed: 1, missions: [], crashCause: '', bestCombo: 0, perfects: 0, maxAir: 0, mountain: 'Pinecrest', mood: '', canRevive: false, canDouble: false, doubled: false, canChallenge: false, unlocked: [], runAgainLabel: { text: 'Ride the Long Night', aria: 'Ride the Long Night again from its first leg' }, raceLine: { text: line, tone: 'event' } }) as ResultsModel;

  it('leads with the depth, not the last leg race, and the button says what it does', () => {
    const deepest = resultsMoment(night('The Long Night: 2 legs: your deepest night'));
    expect(plain(deepest.figure)).toBe('2 legs');
    expect(plain(momentText(deepest))).toMatch(/^Your deepest night/);
    expect(storyButton(night('The Long Night: 2 legs: your deepest night')).label).toBe('Ride the Long Night');
    const short = resultsMoment(night('The Long Night: 1 leg. Your deepest: 2 legs and 340 m'));
    expect(plain(short.figure)).toBe('1 leg');
    expect(plain(factText(short.fact!))).toContain('2 legs and 340 m');
  });
});

describe("the results' button and its reason", () => {
  const goal = (kind: NextGoal['kind'], text: string, gap: number, reachable = true): NextGoal => ({ kind, text, short: '', reachable, gap, names: [text] });

  it('is the ride again for the medal nearest to hand, and today\u2019s race only once nothing here is near', () => {
    expect(primaryButton([goal('daily', 'Today\u2019s Race', 0.1), goal('medal', 'Silver is 3.4 s away', 0.2)])).toMatchObject({ kind: 'again', text: 'Again', sub: 'Silver is 3.4 s away' });
    expect(primaryButton([goal('daily', 'Today\u2019s Race', 0.1)])).toMatchObject({ kind: 'daily', text: 'Today\u2019s Race' });
    expect(primaryButton([goal('rung', 'Beat Mika for 2nd', 0.3, false)])).toMatchObject({ kind: 'again', text: 'Again', sub: null });
  });
});
