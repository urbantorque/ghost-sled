import { describe, expect, it } from 'vitest';
import type { ResultsGhost, ResultsModel, ResultsRival, RewardCard } from '../src/ui/contract';
import { rankBar } from '../src/game/spineview';
import { xpToPage } from '../src/game/almanac';
import { trackAt } from '../src/game/medals';
import { STORY_TIMING, SettleOnce, factText, nearLine, nextLine, resultsMoment, storyButton, storyReward, storyRow } from '../src/ui/sequence';

// The results' story (DECISIONS 513): one sentence, one gap, one button, and a card only when the run opened something,
// won a medal, or was a save's first. These pin what each says and when it lands.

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

describe('the timeline', () => {
  it('lands in a second and a half, every beat in order', () => {
    const T = STORY_TIMING;
    expect(T.FIGURE_MS).toBeLessThan(T.LINE_MS);
    expect(T.LINE_MS).toBeLessThan(T.CARD_MS);
    expect(T.CARD_MS).toBeLessThan(T.BUTTON_MS);
    expect(T.BUTTON_MS).toBeLessThanOrEqual(1000);
    expect(T.BUTTON_MS).toBeLessThan(T.ICONS_MS);
    expect(T.END_MS).toBeGreaterThan(T.ICONS_MS);
    expect(T.END_MS).toBeLessThanOrEqual(1600);
  });

  // (Round 12: the "button" beat, the results' settle signal. The bot jobs do not read it: they run from the results'
  // first frame, ghosts.ts jobsWait, tests/botjobs.test.ts.)
  it('sends the settle signal once a results, however often the story lands, and every other beat each time', () => {
    const gate = new SettleOnce();
    expect(gate.pass('card')).toBe(true);
    expect(gate.pass('button')).toBe(true);
    // (Drawn again in place, the ad's double; or back from the reel: the story lands again.)
    expect(gate.pass('button')).toBe(false);
    expect(gate.pass('card')).toBe(true);
    gate.reset();
    expect(gate.pass('button')).toBe(true);
  });
});

describe('the one card', () => {
  const rival = (over: Partial<ResultsRival>): ResultsRival => ({
    name: 'Bram', duel: true, accent: '#FFC59E', won: false, gap: 5.4, curve: [0, 0.2, 0.4, 1, 2, 4.4, 5, 5.4], step: 600, finishZ: 4200,
    bad: { from: 2400, to: 3000, z: 2700, lost: 2.4, cause: 'fall' as const, name: 'The Ice Bridge' }, opens: null, sled: null, wins: null, losses: 1, ...over,
  });
  const prize = (kind: RewardCard['kind'], name: string, more: Partial<RewardCard> = {}): RewardCard => ({ kind, name, page: 1, chapter: null, ...more });
  const FROST = { id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier' as const, tagline: '' };
  const rose = (from: number, to: number, opened: RewardCard[] = []): NonNullable<ResultsModel['spine']> => ({ ...spineStub(), before: rankBar(trackAt(from)), after: rankBar(trackAt(to)), opened });
  const ladder = (stages: number[], run: number, fresh: number[]): ResultsModel['ladder'] => ({ medals: { stages, run }, fresh }) as unknown as ResultsModel['ladder'];

  it('is a mountain before anything the medals opened, and lists nothing beside it', () => {
    const r = storyReward(model({ runs: 3, unlockedMountains: [FROST], spine: rose(0, 3, [prize('hour', 'Pinecrest at night')]) }));
    expect(r).toMatchObject({ kind: 'mountain', mountain: { id: 'frostfang' }, line: null });
  });

  it('is the sled a rider handed over before that, with what it does and what else opened', () => {
    const r = storyReward(model({ runs: 3, unlockedMountains: [FROST], rival: rival({ won: true, gap: -1.2, sled: { id: 2, name: 'Lodge Toboggan' } }) }));
    expect(r).toMatchObject({ kind: 'sled', id: 2, name: 'Lodge Toboggan', line: 'Frostfang is open too.' });
    expect((r as { does: string }).does).toMatch(/Nothing knocks it over/);
  });

  it('is the gap to the rider raced on any other run, with one row for what beating them opens', () => {
    const m = model({ runs: 3, rival: rival({}), nextGoal: { kind: 'duel', key: 'pinecrest', name: 'Bram Oakhollow', id: 'frostfang', text: 'Frostfang' } as never });
    expect(storyReward(m)).toMatchObject({ kind: 'gap', rival: { name: 'Bram' } });
    expect(storyRow(m)).toEqual({ kind: 'lock', text: 'Beat Bram to open Frostfang Glacier' });
    // (The short first run: beaten or not on it, the gate is the whole mountain's.)
    expect(storyRow({ ...m, stageOnly: true })).toEqual({ kind: 'lock', text: 'Beat Bram all the way to open Frostfang' });
    // (Nothing to open: the medal this run won takes the row; and with neither, no row.)
    expect(storyRow(model({ runs: 9, rival: rival({}), ladder: ladder([1, 3, 0], 1, [1]), spine: rose(4, 6) }))).toMatchObject({ kind: 'medal', medal: 3, text: 'Gold in Stage 2' });
    expect(storyRow(model({ runs: 9, rival: rival({}) }))).toBeNull();
    // (Too short a run to draw: no gap.)
    expect(storyReward(model({ runs: 9, rival: rival({ curve: [0, 0.2] }) }))).toBeNull();
  });

  it('says who won, by how much, and where it was lost', () => {
    const fin = { seconds: 141.2, medal: 0, splits: [], bestTime: null, newBest: false };
    const lost = resultsMoment(model({ finish: fin, rival: rival({}) }));
    expect(lost).toMatchObject({ kind: 'finish', figure: 'Bram won by 5.4', who: { name: 'Bram' } });
    expect(plain(factText(lost.fact!))).toBe('You lost the most at the Ice Bridge, when you fell');
    const won = resultsMoment(model({ finish: fin, rival: rival({ won: true, gap: -1.24 }) }));
    expect(won).toMatchObject({ kind: 'win', figure: 'You beat Bram' });
    expect(plain(factText(won.fact!))).toBe('By 1.2 s, in 2:21.2');
    expect(storyButton(model({ finish: fin, rival: rival({}) }))).toMatchObject({ label: 'Again', why: 'Bram is waiting at the top' });
    expect(storyButton(model({ finish: fin, rival: rival({ won: true, gap: -1.2, sled: { id: 2, name: 'Lodge Toboggan' } }), unlockedMountains: [FROST] }))).toMatchObject({ label: 'Ride It', why: 'On Frostfang' });
    // (A race with nobody of The Twelve keeps your place as its headline.)
    expect(resultsMoment(model({ finish: fin, rival: rival({ duel: false }) })).who).toBeUndefined();
  });

  it('then what the medals opened, the biggest first, gifts never a card of their own', () => {
    const r = storyReward(model({ runs: 9, spine: rose(8, 10, [prize('hour', 'Pinecrest at night'), prize('open', 'Lanternfall Summit')]) }));
    expect(r).toMatchObject({ kind: 'prize', reward: { kind: 'open' } });
    expect(storyReward(model({ runs: 9, spine: rose(8, 10, [prize('gifts', '100 gifts')]) }))).toBeNull();
  });

  it('names nothing a player no longer meets', () => {
    for (const p of [prize('feature', 'Daily contracts'), prize('feature', 'The Spirit Album'), prize('feature', 'Trials'), prize('legs', 'The Long Night to 5 legs')]) expect(storyReward(model({ runs: 30, spine: rose(8, 10, [p]) })), p.name).toBeNull();
  });

  it('else the medals won, each by its name, and what the next ones open', () => {
    const one = storyReward(model({ runs: 9, ladder: ladder([1, 3, 0], 1, [1]), spine: rose(4, 6) }));
    expect(one).toMatchObject({ kind: 'medal', medal: 3, name: 'Gold in Stage 2' });
    const whole = storyReward(model({ runs: 9, ladder: ladder([1, 1, 1], 2, [3]), spine: rose(4, 6) }));
    expect(whole).toMatchObject({ kind: 'medal', medal: 2, name: 'Silver on Pinecrest' });
    const many = storyReward(model({ runs: 9, ladder: ladder([1, 2, 1], 1, [0, 1, 2, 3]), spine: rose(0, 5) }));
    expect(many).toMatchObject({ kind: 'medal', medal: 2, name: '4\u00a0New Medals' });
    expect(plain((many as { line: string | null }).line)).toBe(plain(nextLine(model({ runs: 9, spine: rose(0, 5) }))));
  });

  it('says how many more medals the next reward takes, in one line', () => {
    const line = nextLine(model({ runs: 9, spine: rose(0, 1) }));
    expect(plain(line)).toMatch(/^1 more medal opens .+/);
    expect(nextLine(model({ runs: 9, spine: { ...spineStub(), after: rankBar(xpToPage(50)) } }))).toBeNull();
  });

  it('is nothing on a run with nothing to show', () => {
    expect(storyReward(model({ runs: 1, spine: spineStub() }))).toBeNull();
    expect(storyReward(model({ runs: 2, ladder: ladder([2, 0, 0], 0, [0]), spine: rose(1, 2) }))).toMatchObject({ kind: 'medal' });
  });

  it('is nothing at all on a run that won nothing', () => {
    expect(storyReward(model({ runs: 9, spine: spineStub() }))).toBeNull();
  });
});

describe('the one button', () => {
  it('is always the run, and its reason the gap to the next medal', () => {
    const b = storyButton(model({ nextGoal: { kind: 'medal', key: 'pinecrest', medal: 2, time: 168 } as ResultsModel['nextGoal'], runAgainLabel: { text: 'Ride Again', aria: 'Ride again' }, spine: { ...spineStub(), primary: { kind: 'again', text: 'Ride Again', sub: 'Silver is 3.4 s away', aria: 'Ride again' } } }));
    expect(b.label).toBe('Ride Again');
    expect(plain(b.why)).toBe('Silver is 3.4 s away');
    expect(plain(b.aria)).toBe('Ride again. Silver is 3.4 s away');
  });

  it('a mountain this run opened is the button when the choice was a plain run again', () => {
    const b = storyButton(model({ unlockedMountains: [{ id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier', tagline: 'Blue hour, aurora, dawn' }], runAgainLabel: { text: 'Ride Again', aria: 'Ride again' }, spine: spineStub() }));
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
    const b = storyButton(model({ ghosts: [ghost('Pip Thistle', 166.1)], runAgainLabel: { text: 'Rematch Pip Thistle', aria: 'Rematch Pip Thistle, 5.3 s behind, ride again' }, spine: { ...spineStub(), primary: { kind: 'rematch', text: 'Rematch Pip Thistle', sub: '5.3 s behind', aria: 'Rematch Pip Thistle, 5.3 s behind, ride again' } } }));
    expect(b.why).toBe('2:46.1 to beat');
    // (Beat one names the rider just ahead, so the button does not say the name again.)
    expect(b.label).toBe('Rematch');
    expect(b.aria).toMatch(/Pip Thistle/);
    // (The name says what the button shows: r1's recheck LOOK heard "5.3 s behind" under "2:46.1 to beat".)
    expect(b.aria).toBe('Rematch Pip Thistle, 2:46.1 to beat, ride again');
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

  it("a Daily's reason is the next medal's mark and how far off it was", () => {
    const b = storyButton(model({ finish: { seconds: 150.2, medal: 1, splits: [], bestTime: null, newBest: false }, raceLine: { text: 'Daily: Bronze. Silver at 2:27.6.', tone: 'event' }, runAgainLabel: { text: 'Ride Again', aria: 'Ride again' }, spine: spineStub() }));
    expect(plain(b.why)).toBe('Silver is 2.6 s away');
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
    primary: { kind: 'again', text: 'Ride Again', sub: null, aria: 'Ride again' },
  };
}
