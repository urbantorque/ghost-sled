import { describe, expect, it } from 'vitest';
import type { MountainCard, ResultsModel, TitleModel, TitleTwelve, TwelveRung } from '../src/ui/contract';
import { bareFigures } from '../scripts/playtest/r9-screenbars';
import { type NextGoal, primaryButton } from '../src/game/goals';
import { rankBar } from '../src/game/spineview';
import { factText, resultsMoment, storyButton, storyGifts, storyReward } from '../src/ui/sequence';
import { pickerOrder, shortName, titleAim, titleRide } from '../src/ui/title';

/** The quiet line, where it must say something. */
const aimOf = (...a: Parameters<typeof titleAim>): NonNullable<ReturnType<typeof titleAim>> => titleAim(...a)!;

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
    mountains: [card('pinecrest', 'Pinecrest', { bestTime: 124 }), card('frostfang', 'Frostfang Glacier'), card('ember', 'Ember Peak'), card('sakura', 'Sakura Ridge', { locked: true, unlockText: 'Finish Old Run to unlock' }), card('lanternfall', 'Lanternfall', { locked: true, unlockText: 'Reach level 22 or beat 6 more of The Twelve to unlock' })],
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
    // (Round 10, W2: the word list says what to do, "Race Suki Ember"; The Twelve are the set's one name, never "duel".)
    const w = titleRide(title({ selected: 'ember', twelve: twelve(true) }));
    expect(w).toMatchObject({ verb: 'Race', why: 'Suki Ember' });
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
    // (Round 10, W2: "keeps your flame lit" was a metaphor, and named the streak before its time.)
    expect(titleRide(title({ selected: 'daily' })).why).toBe('Today\u2019s Daily');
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
    card('sakura', 'Sakura Ridge', { unlockGhosts: 24, locked: true, unlockText: 'Finish Old Run to unlock' }),
    card('lanternfall', 'Lanternfall', { unlockGhosts: 48, finale: true, biome: 'lantern', locked: true, unlockText: 'Reach level 22 or beat 9 more of The Twelve to unlock' }),
    card('gablefall', 'Gablefall', { unlockGhosts: 8 }),
    card('oldrun', 'The Old Run', { unlockGhosts: 18 }),
    card('gullhaven', 'Gullhaven', { unlockGhosts: 32, locked: true, unlockText: 'Finish Sakura to unlock' }),
  ];

  it('orders the chips on the unlock path, the finale last, whatever their index', () => {
    expect(pickerOrder(eight).map((c) => c.id)).toEqual(['pinecrest', 'frostfang', 'gablefall', 'ember', 'oldrun', 'sakura', 'gullhaven', 'lanternfall']);
    // (The five today, which carry no order yet in an old model, keep theirs.)
    expect(pickerOrder(title().mountains.map((c) => ({ ...c, unlockGhosts: undefined }))).map((c) => c.id)).toEqual(['pinecrest', 'frostfang', 'ember', 'sakura', 'lanternfall']);
  });

  it('gives every mountain a short name a player says', () => {
    expect(eight.map(shortName)).toEqual(['Pinecrest', 'Frostfang', 'Ember', 'Sakura', 'Lanternfall', 'Gablefall', 'Old Run', 'Gullhaven']);
  });

  it('says what opens the nearest locked one in the quiet line', () => {
    // (Round 10: the reader test asked what to do with the ghosts; the line says it, "Overtake 6 more ghosts to open".
    // Wave B: "Overtake", the results' verb for the same count.)
    expect(aimOf(title({ mountains: eight })).text).toBe('Finish Old Run to open Sakura Ridge');
  });
});

describe('the quiet line', () => {
  it('is one goal in words: the next mountain first', () => {
    expect(aimOf(title()).text).toBe('Finish Old Run to open Sakura Ridge');
  });

  it('then Lanternfall by The Twelve, then the next Rider Rank named as a prize', () => {
    const open = title().mountains.map((c) => (c.id === 'sakura' ? { ...c, locked: false, unlockText: '' } : c));
    // (Round 10, wave B, DECISIONS 425: Lanternfall's two ways in, named together.)
    expect(aimOf(title({ mountains: open })).text).toBe('Lanternfall: level\u00a022 or 6\u00a0more of The Twelve');
    const all = open.map((c) => ({ ...c, locked: false, unlockText: '' }));
    const bar = rankBar(31299);
    const spine = { bar } as unknown as NonNullable<TitleModel['spine']>;
    const t = plain(aimOf(title({ mountains: all, spine })).text);
    // (DECISIONS 504: this page's charm is gifts now.)
    expect(t).toMatch(/^[\d,]+ XP to (the |\d+ gifts$)/);
    expect(bare(t)).toBe(0);
  });

  it('a locked chip pressed says what opens it, as the line says it', () => {
    const m = title();
    expect(aimOf(m, m.mountains[3]).text).toBe('Finish Old Run to open Sakura Ridge');
    expect(aimOf(m, m.mountains[4]).text).toBe('Lanternfall: level\u00a022 or 6\u00a0more of The Twelve');
    expect(aimOf(m, card('oldrun', 'The Old Run', { locked: true, unlockText: 'Finish Ember to unlock' })).text).toBe('Finish Ember to open The Old Run');
  });

  // Round 9, the polish lane: ART.md 10 gives the line a glyph and at most nine words. "1,281 XP to Rider Rank 26: the
  // Crane's Memory charm" was ten; the line says how far and the prize, every page of the Almanac within nine.
  it('is nine words at most, on every page of the Almanac and for every locked chip', () => {
    const count = (t: string): number => plain(t).split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
    const open = title().mountains.map((c) => ({ ...c, locked: false, unlockText: '' }));
    let xp = 0;
    let most = 0;
    for (let p = 0; p < 50; p++) {
      const bar = rankBar(xp);
      most = Math.max(most, count(aimOf(title({ mountains: open, spine: { bar } as unknown as NonNullable<TitleModel['spine']> })).text));
      xp += bar.need + 1;
    }
    const locked = [card('oldrun', 'The Old Run', { locked: true, unlockText: 'Finish Ember to unlock' }), card('lanternfall', 'Lanternfall', { locked: true, unlockText: 'Reach level 22 or beat 12 more of The Twelve to unlock' })];
    for (const c of locked) most = Math.max(most, count(aimOf(title(), c).text));
    console.log(`  the quiet line's longest: ${most} words`);
    expect(most).toBeLessThanOrEqual(9);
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
    runAgainLabel: { text: 'Run Again', aria: 'Run Again' },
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
    swap: null,
  });
  const cases: ResultsModel[] = [
    base({ spine: spine({ kind: 'again', text: 'Run Again', sub: '300 XP to Rider Rank 8', aria: 'Run Again' }, [{ kind: 'sled', name: 'A new sled', page: 5, chapter: null }, { kind: 'flourish', name: 'A flourish for Spinning Top', page: 5, chapter: null }]) }),
    base({ spine: spine({ kind: 'mission', text: 'Run Again', sub: 'Mission: ride 800 m in one run. 12 m short', aria: 'Run again' }) }),
    base({ runAgainLabel: { text: 'Next Duel: Old Wren', aria: 'Duel' }, spine: spine({ kind: 'duel', text: 'Next Duel: Old Wren', sub: 'On Pinecrest, head to head', aria: 'Duel' }, [{ kind: 'charm', name: 'Power-up: Ghost Grapple', page: 2, chapter: null }]) }),
    base({ finish: null, distance: 2140, crashCause: 'Hugged a tree', spine: spine({ kind: 'again', text: 'Run Again', sub: null, aria: 'Run Again' }) }),
    base({ raceLine: { text: 'Daily: Bronze. Silver at 2:27.6.', tone: 'event' }, spine: spine({ kind: 'again', text: 'Run Again', sub: null, aria: 'Run Again' }) }),
  ];

  it('say every figure with its word, and never "+1", "Page N" or "done before"', () => {
    for (const m of cases) {
      const mo = resultsMoment(m);
      const r = storyReward(m);
      const b = storyButton(m);
      const said = [mo.word, mo.fact ? factText(mo.fact) : '', r?.kind === 'prize' ? `${r.kicker} ${r.name} ${r.line ?? ''}` : '', b.label, b.why ?? ''];
      for (const t of said) {
        expect(bare(t), t).toBe(0);
        expect(t).not.toMatch(/\+1\b|\bPage \d|done before/);
      }
    }
  });

  it('name every prize of a page in words', () => {
    expect(storyReward(cases[0])).toMatchObject({ name: 'A new sled' });
    expect(storyReward(cases[2])).toMatchObject({ name: 'The Ghost Grapple power-up' });
  });

  it('say the gifts as one figure: a prize of gifts joins the run’s own and is not turned over', () => {
    // (A chapter's "70 gifts" on a card over the bar's "+54 gifts" read as two hauls that disagree.)
    const chapter = base({ giftsEarned: 54, spine: spine({ kind: 'again', text: 'Run Again', sub: null, aria: 'Run Again' }, [{ kind: 'gifts', name: '70 gifts', page: 3, chapter: '2026-11' }]) });
    expect(storyReward(chapter)).toBeNull();
    expect(storyGifts(chapter)).toBe(124);
    const both = base({ giftsEarned: 40, spine: spine({ kind: 'again', text: 'Run Again', sub: null, aria: 'Run Again' }, [{ kind: 'gifts', name: '1,200 gifts', page: 30, chapter: null }, { kind: 'sled', name: 'A new sled', page: 30, chapter: null }]) });
    expect(storyReward(both)).toMatchObject({ name: 'A new sled' });
    expect(storyGifts(both)).toBe(1240);
  });

  it('say a Trial without a medal was the Trial', () => {
    const trial = base({ trial: { medal: 0, line: '', figure: '0', unit: 'perfects', word: null, fact: '13 short of bronze' } });
    expect(resultsMoment(trial)).toMatchObject({ figure: '0', of: 'perfects', word: 'This week’s Trial' });
  });
});

describe('the results of a Long Night', () => {
  const night = (line: string): ResultsModel =>
    ({ score: 1, distance: 4540, finishZ: 4500, finish: { seconds: 150, medal: 0, splits: [], bestTime: null, newBest: true }, best: 0, newBest: false, giftsEarned: 40, wallet: 400, ghosts: [{ name: 'Mika', kind: 'pool', score: 1, time: 155, distance: 4400, passed: true }], ghostsPassed: 1, missions: [], crashCause: '', bestCombo: 0, perfects: 0, maxAir: 0, mountain: 'Pinecrest', mood: '', canRevive: false, canDouble: false, doubled: false, canChallenge: false, unlocked: [], runAgainLabel: { text: 'Ride the Long Night', aria: 'Ride the Long Night again from its first leg' }, raceLine: { text: line, tone: 'event' } }) as ResultsModel;

  it('leads with the depth, not the last leg race, and the button says what it does', () => {
    const deepest = night('The Long Night: 2 legs: your deepest night');
    expect(resultsMoment(deepest)).toMatchObject({ figure: '2', of: 'legs', word: 'Your deepest night', time: null });
    expect(factText(resultsMoment(deepest).fact!)).toBe('1st\u00a0of\u00a02\u00a0on the last leg');
    expect(storyButton(deepest)).toMatchObject({ label: 'Ride the Long Night', why: 'From its first leg' });
    const short = night('The Long Night: 1 leg. Your deepest: 2 legs and 340 m');
    expect(resultsMoment(short)).toMatchObject({ figure: '1', of: 'leg', word: 'Through the Long Night' });
    expect(factText(resultsMoment(short).fact!)).toBe('Your deepest: 2 legs and 340 m');
  });
});

describe("the results' button and where its reason is served", () => {
  const contract = (text: string, here: boolean, toDaily = false): NextGoal => ({ kind: 'contract', text, short: '', reachable: true, gap: 0.2, names: [text], here, toDaily });

  it("never gives Run Again a reason only another place serves: a contract on the Daily is the Daily's button", () => {
    // (A Cup's results said "Run Again / Contract: pass 5 ghosts on the Daily.", and Run Again rides the Cup.)
    // (Round 10: the button's words come from the results' deck, with its curly apostrophe.)
    expect(primaryButton([contract('Pass 5 ghosts on the Daily.', false, true)])).toMatchObject({ kind: 'daily', text: 'Today’s Daily', sub: 'Today’s goal: pass 5 ghosts.' });
    expect(primaryButton([contract('Pass 3 ghosts on Frostfang.', false)])).toMatchObject({ kind: 'again', text: 'Run Again', sub: null });
  });

  it('names a goal served here before one served elsewhere', () => {
    expect(primaryButton([contract('Pass 5 ghosts on the Daily.', false, true), contract('Land a trick.', true)])).toMatchObject({ kind: 'again', sub: 'Today’s goal: land a trick.' });
  });
});
